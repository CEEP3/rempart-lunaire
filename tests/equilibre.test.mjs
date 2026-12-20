// Tests du moteur et de l'équilibre : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NIVEAUX, ROBOTS, GLOUBS, BOSS } from '../js/donnees.js';
import { creerPartie, avancer, poser, recycler, ramasser, etoiles } from '../js/moteur.js';
import { jouer } from './joueur-robot.mjs';
import { cartesDispo, options } from './bilan.mjs';

test('les données sont cohérentes', () => {
  assert.equal(NIVEAUX.length, 50, '5 chapitres de 10 niveaux');
  for (const n of NIVEAUX) {
    for (const v of n.vagues) for (const g of (Array.isArray(v) ? v : v.g)) assert.ok(GLOUBS[g], `${n.id} : Gloub ${g}`);
    for (const c of n.cartes || []) assert.ok(ROBOTS[c]);
    if (n.gain) assert.ok(ROBOTS[n.gain]);
    assert.ok(n.lignes.every((l) => l >= 0 && l < 5));
    for (const [l, c] of [...(n.bouches || []), ...(n.crateres || [])]) assert.ok(n.lignes.includes(l) && c >= 0 && c < 9, `${n.id} : obstacle`);
    if (n.boss) assert.ok(BOSS[n.boss.type], `${n.id} : boss`);
  }
  assert.equal(Object.keys(ROBOTS).length, 17, '17 robots');
  assert.equal(Object.keys(GLOUBS).length, 15, '15 Gloubs');
  // Chaque robot se gagne une seule fois (sauf la tourelle, donnée au départ).
  const gains = NIVEAUX.map((n) => n.gain).filter(Boolean);
  assert.equal(new Set(gains).size, gains.length);
  assert.equal(gains.length + 1, Object.keys(ROBOTS).length);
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
      if (jouer(n, options(i, g)).fin === 'victoire') malin++;
      if (!n.special && jouer(n, options(i, g, 'paresseux')).fin === 'victoire') paresseux++;
    }
    assert.ok(malin >= 4, `${n.id} : le joueur robot gagne ${malin}/6`);
    // Dans la seconde moitié de chaque chapitre, les nouvelles cartes doivent servir.
    const max = Number(n.id.split('-')[1]) < 6 ? 6 : i < 10 ? 3 : 4;
    assert.ok(paresseux <= max, `${n.id} : trop facile avec des tourelles seules (${paresseux}/6)`);
  });
});

test('les étoiles et le défi', () => {
  const r = jouer(NIVEAUX[0], { graine: 1, cartes: ['tourelle'] });
  assert.deepEqual(r.etoiles, [true, true, true]);
  const s = creerPartie(NIVEAUX[0], { graine: 1 });
  assert.deepEqual(etoiles(s), [false, false, false]);
});

test('les boss arrivent et peuvent être vaincus', () => {
  NIVEAUX.forEach((n, i) => {
    if (!n.boss) return;
    const r = [1, 2, 3, 4].map((g) => jouer(n, options(i, g)));
    assert.ok(r.some((x) => x.fin === 'victoire'), n.id);
  });
});

test('obstacles, foreuse, souffleur, dôme, aimant', () => {
  const n2 = NIVEAUX.find((n) => n.id === '2-2');
  const s = creerPartie(n2, { graine: 1, cartes: ['tourelle', 'foreuse', 'souffleur', 'dome', 'aimant'] });
  s.energie = 2000;
  s.cartes.forEach((c) => { c.attente = 0; });
  assert.equal(poser(s, 0, 1, 6), 'obstacle', 'pas de robot sur une bouche');
  assert.equal(poser(s, 1, 2, 2), 'bouche', 'la foreuse ne sert que sur une bouche');
  assert.equal(poser(s, 1, 1, 6), null);
  assert.equal(poser(s, 0, 1, 6), null, 'case libre après la foreuse');
  assert.equal(s.stats.bouches, 1);
  // Le souffleur emporte les volants et repousse les autres.
  s.gloubs.push({ id: 900, type: 'jetpack', l: 2, x: 4, pv: 280, pvMax: 280, armure: 0, vitesse: 0.36, morsure: 70, vol: true, lentJusqua: 0, etourdi: 0, compte: true });
  s.gloubs.push({ id: 901, type: 'base', l: 3, x: 4, pv: 190, pvMax: 190, armure: 0, vitesse: 0.21, morsure: 70, lentJusqua: 0, etourdi: 0, freine: true, aSaute: true, compte: true });
  assert.equal(poser(s, 2, 0, 0), null);
  assert.ok(s.gloubs[0].pv <= 0, 'volant emporté');
  assert.equal(s.gloubs[1].x, 5, 'repoussé d\'une case');
});
