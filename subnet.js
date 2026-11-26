/* Subnet Trainer — calculation engine (no dependencies).
   Works in the browser (window.Subnet) and in Node (module.exports) for the tests. */
(function (root) {
  'use strict';

  function ipToInt(ip) {
    const p = ip.trim().split('.');
    if (p.length !== 4) throw new Error('Adresse invalide : ' + ip);
    return p.reduce((acc, o) => {
      if (!/^\d{1,3}$/.test(o) || +o > 255) throw new Error('Octet invalide : ' + o);
      return acc * 256 + +o;
    }, 0);
  }
  function intToIp(n) {
    return [24, 16, 8, 0].map(s => Math.floor(n / 2 ** s) % 256).join('.');
  }
  function maskInt(cidr) { return cidr === 0 ? 0 : (2 ** 32 - 2 ** (32 - cidr)); }
  function cidrToMask(cidr) { return intToIp(maskInt(cidr)); }
  function maskToCidr(mask) {
    const bits = ipToInt(mask).toString(2).padStart(32, '0');
    if (!/^1*0*$/.test(bits)) throw new Error('Masque non contigu : ' + mask);
    return bits.indexOf('0') === -1 ? 32 : bits.indexOf('0');
  }
  function usableHosts(cidr) {
    if (cidr >= 31) return cidr === 31 ? 2 : 1; // RFC 3021 point-to-point, /32 host route
    return 2 ** (32 - cidr) - 2;
  }

  function analyse(ip, cidr) {
    const n = ipToInt(ip);
    const size = 2 ** (32 - cidr);
    const network = Math.floor(n / size) * size;
    const broadcast = network + size - 1;
    const first = cidr >= 31 ? network : network + 1;
    const last = cidr >= 31 ? broadcast : broadcast - 1;
    return {
      ip, cidr, mask: cidrToMask(cidr),
      network: intToIp(network), broadcast: intToIp(broadcast),
      first: intToIp(first), last: intToIp(last),
      hosts: usableHosts(cidr), blockSize: size,
    };
  }

  function cidrForHosts(hosts) {
    for (let c = 30; c >= 0; c--) if (usableHosts(c) >= hosts) return c;
    throw new Error('Trop d\'hôtes');
  }

  function sameNetwork(a, b, cidr) {
    return analyse(a, cidr).network === analyse(b, cidr).network;
  }

  /* VLSM: allocate the biggest needs first inside the parent network. */
  function vlsm(parent, needs) {
    const [netIp, c] = parent.split('/');
    const base = analyse(netIp, +c);
    let cursor = ipToInt(base.network);
    const end = ipToInt(base.broadcast);
    const order = needs.map((n, i) => ({ ...n, i })).sort((a, b) => b.hosts - a.hosts);
    const out = [];
    for (const need of order) {
      const cidr = cidrForHosts(need.hosts);
      const size = 2 ** (32 - cidr);
      cursor = Math.ceil(cursor / size) * size;
      if (cursor + size - 1 > end) throw new Error('Le réseau ' + parent + ' est trop petit');
      out.push({ ...analyse(intToIp(cursor), cidr), name: need.name, need: need.hosts });
      cursor += size;
    }
    return out;
  }

  /* Step-by-step explanation with the "magic number" method used in class. */
  function explain(ip, cidr) {
    const r = analyse(ip, cidr);
    const octetIndex = cidr === 32 ? 3 : Math.min(3, Math.floor(cidr / 8));
    const maskOctets = r.mask.split('.').map(Number);
    const ipOctets = ip.split('.').map(Number);
    const m = maskOctets[octetIndex];
    const magic = 256 - m;
    const v = ipOctets[octetIndex];
    const start = Math.floor(v / magic) * magic;
    const names = ['1er', '2e', '3e', '4e'];
    const steps = [
      `/${cidr} = ${cidr} bits à 1 → masque ${r.mask}.`,
      cidr % 8 === 0
        ? `Le masque tombe pile sur un octet : le ${names[Math.max(0, octetIndex - 1)]} octet délimite le réseau.`
        : `L'octet « intéressant » est le ${names[octetIndex]} (masque ${m}). Nombre magique : 256 − ${m} = ${magic}.`,
    ];
    if (cidr % 8 !== 0) {
      steps.push(`Les réseaux avancent de ${magic} en ${magic} : ${v} se trouve dans le bloc ${start} → ${start + magic - 1}.`);
    }
    steps.push(`Adresse réseau : ${r.network} · broadcast : ${r.broadcast}.`);
    steps.push(cidr >= 31
      ? `Cas particulier /${cidr} : ${r.hosts} adresse(s) utilisable(s).`
      : `Hôtes : 2^${32 - cidr} − 2 = ${r.hosts}, de ${r.first} à ${r.last}.`);
    steps.push(`Binaire du ${names[octetIndex]} octet : IP ${v.toString(2).padStart(8, '0')} · masque ${m.toString(2).padStart(8, '0')}.`);
    return steps;
  }

  /* Random exercise generators (rng injectable for the tests). */
  function randInt(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function randomPrivateIp(rng) {
    const pick = randInt(rng, 0, 2);
    if (pick === 0) return `10.${randInt(rng, 0, 255)}.${randInt(rng, 0, 255)}.${randInt(rng, 1, 254)}`;
    if (pick === 1) return `172.${randInt(rng, 16, 31)}.${randInt(rng, 0, 255)}.${randInt(rng, 1, 254)}`;
    return `192.168.${randInt(rng, 0, 255)}.${randInt(rng, 1, 254)}`;
  }
  function exercise(type, level, rng) {
    rng = rng || Math.random;
    const cidrRange = level === 1 ? [24, 30] : level === 2 ? [17, 30] : [8, 30];
    if (type === 'analyse') {
      const ip = randomPrivateIp(rng), cidr = randInt(rng, ...cidrRange);
      return { type, ip, cidr, answer: analyse(ip, cidr) };
    }
    if (type === 'mask') {
      const cidr = randInt(rng, ...cidrRange);
      return rng() < 0.5
        ? { type, ask: 'mask', cidr, answer: cidrToMask(cidr) }
        : { type, ask: 'cidr', mask: cidrToMask(cidr), answer: cidr };
    }
    if (type === 'hosts') {
      const hosts = level === 1 ? randInt(rng, 2, 250) : randInt(rng, 2, 4000);
      return { type, hosts, answer: cidrForHosts(hosts) };
    }
    if (type === 'same') {
      const ip = randomPrivateIp(rng), cidr = randInt(rng, ...cidrRange);
      const r = analyse(ip, cidr);
      const delta = randInt(rng, -r.blockSize, r.blockSize);
      const other = intToIp(Math.min(2 ** 32 - 1, Math.max(0, ipToInt(ip) + delta)));
      return { type, a: ip, b: other, cidr, answer: sameNetwork(ip, other, cidr) };
    }
    throw new Error('Type inconnu : ' + type);
  }

  const api = { ipToInt, intToIp, cidrToMask, maskToCidr, usableHosts, analyse, cidrForHosts, sameNetwork, vlsm, explain, exercise };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Subnet = api;
})(this);
