// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const S = require('../subnet.js');

test('analyse /27', () => {
  const r = S.analyse('192.168.37.200', 27);
  assert.deepStrictEqual(
    [r.mask, r.network, r.broadcast, r.first, r.last, r.hosts],
    ['255.255.255.224', '192.168.37.192', '192.168.37.223', '192.168.37.193', '192.168.37.222', 30]);
});

test('analyse /20 (third octet)', () => {
  const r = S.analyse('172.16.45.10', 20);
  assert.strictEqual(r.network, '172.16.32.0');
  assert.strictEqual(r.broadcast, '172.16.47.255');
  assert.strictEqual(r.hosts, 4094);
});

test('analyse /8 and /31 /32 edge cases', () => {
  assert.strictEqual(S.analyse('10.200.3.4', 8).broadcast, '10.255.255.255');
  assert.strictEqual(S.analyse('10.0.0.7', 31).hosts, 2);
  assert.strictEqual(S.analyse('10.0.0.7', 32).first, '10.0.0.7');
});

test('mask conversions', () => {
  assert.strictEqual(S.cidrToMask(22), '255.255.252.0');
  assert.strictEqual(S.maskToCidr('255.255.255.240'), 28);
  assert.throws(() => S.maskToCidr('255.0.255.0'));
});

test('smallest prefix for N hosts', () => {
  assert.strictEqual(S.cidrForHosts(50), 26);
  assert.strictEqual(S.cidrForHosts(62), 26);
  assert.strictEqual(S.cidrForHosts(63), 25);
  assert.strictEqual(S.cidrForHosts(2), 30);
});

test('same network', () => {
  assert.strictEqual(S.sameNetwork('192.168.1.10', '192.168.1.70', 26), false);
  assert.strictEqual(S.sameNetwork('192.168.1.10', '192.168.1.60', 26), true);
});

test('VLSM allocates biggest first without overlap', () => {
  const out = S.vlsm('192.168.10.0/24', [
    { name: 'Wi-Fi invités', hosts: 20 }, { name: 'Utilisateurs', hosts: 100 },
    { name: 'Serveurs', hosts: 10 }, { name: 'Lien routeur', hosts: 2 }]);
  assert.deepStrictEqual(out.map(o => `${o.name} ${o.network}/${o.cidr}`), [
    'Utilisateurs 192.168.10.0/25', 'Wi-Fi invités 192.168.10.128/27',
    'Serveurs 192.168.10.160/28', 'Lien routeur 192.168.10.176/30']);
  assert.deepStrictEqual(out.map(o => [o.need, o.hosts]), [[100, 126], [20, 30], [10, 14], [2, 2]]);
  assert.throws(() => S.vlsm('192.168.10.0/26', [{ name: 'Trop', hosts: 100 }]));
});

test('explanations mention the magic number', () => {
  const steps = S.explain('192.168.37.200', 27).join(' ');
  assert.match(steps, /256 − 224 = 32/);
  assert.match(steps, /192 → 223/);
});

test('generated exercises are self-consistent', () => {
  let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) {
    for (const t of ['analyse', 'mask', 'hosts', 'same']) {
      const ex = S.exercise(t, 1 + (i % 3), rng);
      if (t === 'analyse') assert.strictEqual(S.analyse(ex.answer.network, ex.cidr).network, ex.answer.network);
      if (t === 'hosts') assert.ok(S.usableHosts(ex.answer) >= ex.hosts && (ex.answer === 30 || S.usableHosts(ex.answer + 1) < ex.hosts));
    }
  }
});
