// Tests du moteur et de l'équilibre : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NIVEAUX, ROBOTS, GLOUBS } from '../js/donnees.js';
import { creerPartie, avancer, poser, recycler, ramasser, etoiles } from '../js/moteur.js';
import { jouer } from './joueur-robot.mjs';
import { cartesDispo } from './bilan.mjs';

test('les données sont cohérentes', () => {
  assert.equal(NIVEAUX.length, 10);
  for (const n of NIVEAUX) {
    for (const v of n.vagues) for (const g of (Array.isArray(v) ? v : v.g)) assert.ok(GLOUBS[g], `${n.id} : Gloub ${g}`);
    for (const c of n.cartes || []) assert.ok(ROBOTS[c]);
    if (n.gain) assert.ok(ROBOTS[n.gain]);
    assert.ok(n.lignes.every((l) => l >= 0 && l < 5));
  }
  assert.equal(Object.keys(ROBOTS).length, 7, '7 robots au lot 1');
  assert.equal(Object.keys(GLOUBS).length, 6, '6 Gloubs au lot 1');
});

test('la même graine donne la même partie', () => {
  const a = jouer(NIVEAUX[3], { graine: 5, cartes: cartesDispo(3) });
  const b = jouer(NIVEAUX[3], { graine: 5, cartes: cartesDispo(3) });
  assert.deepEqual(a, b);
});

test('sans défense, on perd (après les drones)', () => {
  const s = creerPartie(NIVEAUX[0], { graine: 1 });
  while (!s.fin && s.t < 400) avancer(s, 0.5);
  assert.equal(s.fin, 'defaite');
  assert.equal(s.stats.drones, 1);
});

test('poser, refuser, recycler, ramasser', () => {
  const s = creerPartie(NIVEAUX[1], { graine: 2 });
  assert.equal(poser(s, 0, 0, 0), 'case', 'couloir fermé');
  assert.equal(poser(s, 1, 2, 0), null, 'capteur posé');
  assert.equal(poser(s, 0, 2, 0), 'energie', 'plus assez');
  s.energie = 500;
  assert.equal(poser(s, 0, 2, 0), 'occupe');
  assert.equal(poser(s, 1, 2, 1), 'recharge');
  assert.ok(recycler(s, 2, 0));
  assert.equal(s.energie, 510);
  while (!s.cristaux.length) avancer(s, 0.1);
  const e = s.energie;
  assert.ok(ramasser(s, s.cristaux[0].id));
  assert.equal(s.energie, e + 25);
});

test('chaque niveau se gagne en jouant bien, et pas trop facilement', () => {
  NIVEAUX.forEach((n, i) => {
    let malin = 0, paresseux = 0;
    for (let g = 1; g <= 6; g++) {
      const r = jouer(n, { graine: g, cartes: cartesDispo(i) });
      if (r.fin === 'victoire') malin++;
      if (jouer(n, { graine: g, style: 'paresseux', cartes: cartesDispo(i) }).fin === 'victoire') paresseux++;
    }
    assert.ok(malin >= 4, `${n.id} : le joueur robot gagne ${malin}/6`);
    if (i >= 5) assert.ok(paresseux <= 3, `${n.id} : trop facile avec des tourelles seules (${paresseux}/6)`);
  });
});

test('les étoiles et le défi', () => {
  const r = jouer(NIVEAUX[0], { graine: 1, cartes: ['tourelle'] });
  assert.deepEqual(r.etoiles, [true, true, true]);
  const s = creerPartie(NIVEAUX[0], { graine: 1 });
  assert.deepEqual(etoiles(s), [false, false, false]);
});

test('le vaisseau-mère arrive et peut être vaincu', () => {
  const r = [1, 2, 3, 4].map((g) => jouer(NIVEAUX[9], { graine: g, cartes: cartesDispo(9) }));
  assert.ok(r.some((x) => x.fin === 'victoire'));
});
