// Parcours dans un vrai navigateur (Playwright) : accueil, carte, niveau 1-1 joué, préparation, atelier.
// Lancer avec le jeu servi sur ADRESSE (par défaut http://127.0.0.1:8765/).
import { chromium } from 'playwright';
import fs from 'node:fs';

const ADRESSE = process.env.ADRESSE || 'http://127.0.0.1:8765/';
const CAPT = process.env.CAPTURES || 'tests/ui/captures';
fs.mkdirSync(CAPT, { recursive: true });
const erreurs = [];
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 900, height: 480 } });
p.on('pageerror', (e) => erreurs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
await p.goto(ADRESSE);
await p.waitForTimeout(600);
await p.screenshot({ path: `${CAPT}/1-accueil.png` });
await p.click('#b-jouer');
await p.screenshot({ path: `${CAPT}/2-carte.png` });
await p.click('.niveau:not([disabled])');
await p.waitForTimeout(500);

// Joue le niveau 1-1 en accéléré : ramasse les cristaux, pose des tourelles dans le couloir.
const res = await p.evaluate(async () => {
  const R = window.__rempart;
  const M = await import('./js/moteur.js');
  const s = R.etat;
  let cap = 0;
  while (!s.fin && s.t < 400) {
    M.avancer(s, 0.2);
    for (const c of [...s.cristaux]) if (c.y >= c.sol) M.ramasser(s, c.id);
    for (const col of [0, 1, 2]) if (!M.robotEn(s, 2, col)) M.poser(s, 0, 2, col);
    if (s.t > 60 && !cap) { cap = 1; await new Promise((r) => setTimeout(r, 400)); }
  }
  return { fin: s.fin, t: Math.round(s.t) };
});
await p.waitForTimeout(400);
await p.screenshot({ path: `${CAPT}/3-fin-1-1.png` });
console.log('1-1 :', JSON.stringify(res));
if (res.fin !== 'victoire') erreurs.push('1-1 non gagné');
await p.waitForSelector('#f-suivant', { timeout: 5000 });

// Niveau suivant puis 1-3 (écran de préparation).
await p.evaluate(() => { const s = window.__rempart.save; s.niveaux['1-2'] = { etoiles: [true, false, false], victoires: 1 }; });
await p.click('#f-carte');
await p.evaluate(() => document.querySelectorAll('.niveau')[2].removeAttribute('disabled'));
await p.click('.niveau >> nth=2');
await p.waitForSelector('#choix.actif');
await p.screenshot({ path: `${CAPT}/4-preparation.png` });
await p.click('#b-partir');
await p.waitForTimeout(300);
await p.screenshot({ path: `${CAPT}/4b-conseil.png` });
await p.click('#c-partir');

// Une partie en cours, avec du monde sur le terrain, en interaction réelle (clics).
await p.evaluate(async () => {
  const M = await import('./js/moteur.js');
  const s = window.__rempart.etat;
  s.energie = 2000;
  for (let i = 0; i < 260; i++) M.avancer(s, 0.25);
});
const L = await p.evaluate(() => { const L = window.__rempart.L(); return { cs: L.cs, cx0: L.cx0, cw: L.cw, ty: L.ty, th: L.th }; });
const caseEcran = (l, c) => p.evaluate(([l, c]) => { const L = window.__rempart.L(); return { x: L.X(c + 0.5, l + 0.5), y: L.Y(l + 0.5) }; }, [l, c]);
const carte = (i) => ({ x: L.cx0 + i * (L.cw + L.cs * 0.06) + L.cw / 2, y: L.ty + L.th / 2 });
for (const [i, l, c] of [[0, 0, 0], [1, 0, 1], [1, 1, 1], [2, 2, 6], [1, 3, 2], [0, 4, 0], [1, 4, 1]]) {
  const k = carte(i);
  await p.evaluate(() => { const s = window.__rempart.etat; s.cartes.forEach((c) => (c.attente = 0)); s.cristaux.length = 0; });
  await p.mouse.click(k.x, k.y);
  const q = await caseEcran(l, c);
  await p.mouse.click(q.x, q.y);
}
// Glisser une carte sur une case.
await p.evaluate(() => { const s = window.__rempart.etat; s.cartes.forEach((c) => (c.attente = 0)); s.cristaux.length = 0; });
const k = carte(1);
await p.mouse.move(k.x, k.y); await p.mouse.down();
const q2 = await caseEcran(1, 2);
await p.mouse.move(q2.x, q2.y, { steps: 6 }); await p.mouse.up();
await p.waitForTimeout(1500);
const nb = await p.evaluate(() => window.__rempart.etat.robots.length);
console.log('robots posés à la main :', nb);
if (nb < 7) erreurs.push(`poses à la main : ${nb}`);
await p.screenshot({ path: `${CAPT}/5-partie.png` });

// Appui long sur une carte : la fiche du robot (le jeu se met en pause).
const k2 = carte(1);
await p.mouse.move(k2.x, k2.y); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.up();
await p.waitForSelector('#fiche-ok', { timeout: 3000 });
await p.screenshot({ path: `${CAPT}/5b-fiche.png` });
await p.click('#fiche-ok');

// Pause puis atelier.
await p.click('#b-pause');
await p.screenshot({ path: `${CAPT}/6-pause.png` });
await p.click('#p-quitter');
await p.evaluate(() => { window.__rempart.save.pieces = 500; });
await p.click('#b-atelier');
await p.click('.amelioration .btn:not([disabled])');
await p.screenshot({ path: `${CAPT}/7-atelier.png` });
const pieces = await p.evaluate(() => JSON.parse(localStorage.getItem('rempart-lunaire')).pieces);
console.log('pièces après achat :', pieces);

// Téléphone en paysage, et le boss.
await p.setViewportSize({ width: 740, height: 360 });
await p.click('#b-atelier-retour');
await p.evaluate(() => document.querySelector('#carte.actif #b-carte-retour'))

await p.evaluate(async () => {
  window.__rempart.lancerNiveau(9, ['capteur', 'tourelle', 'mur', 'mine', 'cryo', 'double']);
  document.querySelector('#c-partir')?.click();
  const M = await import('./js/moteur.js');
  const s = window.__rempart.etat;
  s.energie = 5000;
  for (let l = 0; l < 5; l++) for (let c = 0; c < 4; c++) { s.cartes.forEach((x) => (x.attente = 0)); M.poser(s, c === 0 ? 0 : c === 3 ? 4 : 1 + (c % 2) * 4, l, c); }
  for (let i = 0; i < 560; i++) M.avancer(s, 0.25);
});
await p.waitForTimeout(800);
await p.screenshot({ path: `${CAPT}/8-boss-telephone.png` });

await b.close();
console.log(erreurs.length ? 'ERREURS :\n' + erreurs.join('\n') : 'Aucune erreur JavaScript.');
process.exit(erreurs.length ? 1 : 0);
