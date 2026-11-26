# 🌐 Subnet Trainer

[![tests](https://github.com/t800lostinhumanity-svg/subnet-trainer/actions/workflows/tests.yml/badge.svg)](https://github.com/t800lostinhumanity-svg/subnet-trainer/actions/workflows/tests.yml)

**Practise IPv4 subnetting until it becomes automatic.** Endless exercises, instant correction, and a step-by-step explanation using the "magic number" method taught in network courses.

**▶️ [Use it in the browser](https://t800lostinhumanity-svg.github.io/subnet-trainer/)** — nothing to install, nothing sent anywhere, works on a phone.

![Subnet Trainer](screenshot.png)

## Features

| Mode | What you do |
|---|---|
| **Training** | 4 exercise types: analyse an address (network, broadcast, first/last host, hosts, mask), mask ↔ CIDR, smallest prefix for N hosts, "same network?" · 3 difficulty levels · score, streak and personal best |
| **Calculator** | Any IP + prefix or mask → full analysis with the explanation |
| **VLSM** | Split a network for a list of needs (largest first, aligned boundaries) · random statements to practise on paper |

Every answer comes with the method, not just the result: block size, which octet matters, binary of that octet, host count formula.

## Why I built it

I'm training as a Systems & Network Technician (TSSR, AFPA Corte, France). Subnetting is the skill every network exam and interview checks, and practising on paper gets slow. This tool lets me (and my classmates) drill fast and understand each mistake.

## Tech

- Plain **HTML / CSS / JavaScript**, no framework, no build step, no tracking
- Calculation engine in [`subnet.js`](subnet.js), shared by the page and the tests
- Tests with Node's built-in runner: `node --test` (edge cases /8, /20, /31, /32, VLSM, 2,000 generated exercises checked for consistency)
- Dark mode, keyboard-friendly (Enter to check, Enter again for the next exercise)

## 🇫🇷 En bref

Entraîneur au calcul de sous-réseaux IPv4 : exercices infinis sur 3 niveaux, correction expliquée avec la méthode du nombre magique, calculatrice et découpage VLSM. Tout fonctionne dans le navigateur, sans rien envoyer.

---

**Author:** Antoine Ricci — Systems & Network Technician in training · AI × cybersecurity · [GitHub](https://github.com/t800lostinhumanity-svg) · [LinkedIn](https://www.linkedin.com/in/antoine-ricci-389471452/) · MIT licence
