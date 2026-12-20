// Rempart lunaire : l'application (écrans, commandes, sauvegarde, affichage de la partie).

import { ROBOTS, GLOUBS, BOSS, NIVEAUX, CHAPITRES, ATELIER, GAINS, DEFIS, EMPLACEMENTS_DEPART } from './donnees.js';
import { creerPartie, avancer, poser, peutPoser, recycler, ramasser, robotEn, etoiles, avancement, drapeaux, statsRobot, COLONNES } from './moteur.js';
import { dessinerRobot, dessinerGloub, dessinerCristal, dessinerTir, dessinerDrone, dessinerDecor, arrondi, dessinerBoss, dessinerObstacle } from './dessin.js';
import { vue, PROFONDEUR } from './vue.js';
import { jouer as son, reveillerSon, reglerVolumes, demarrerMusique, intensiteMusique } from './son.js';

const $ = (s) => document.querySelector(s);
const CLE = 'rempart-lunaire';

// ---------- Sauvegarde ----------

function lireSauvegarde() {
  try {
    const d = JSON.parse(localStorage.getItem(CLE));
    if (d && d.v === 1) return d;
  } catch { /* sauvegarde illisible : on repart de zéro */ }
  return { v: 1, niveaux: {}, pieces: 0, atelier: {}, son: true, choix: [] };
}
const save = lireSauvegarde();
const ecrire = () => { try { localStorage.setItem(CLE, JSON.stringify(save)); } catch { /* stockage plein ou interdit */ } };
if (save.volSons == null) { save.volSons = save.son === false ? 0 : 0.8; save.volMusique = save.son === false ? 0 : 0.5; }
reglerVolumes(save.volSons, save.volMusique);
// Démarre le son au premier geste (les navigateurs l'exigent), avec la musique des menus.
function eveil() { reveillerSon(); demarrerMusique(s && !s.fin ? 1 : 0); }
addEventListener('pointerdown', eveil, { capture: true });
addEventListener('keydown', eveil, { capture: true });

// Les deux réglages de volume (accueil et pause).
function reglagesHtml() {
  return `<div class="reglages">
    <label>Musique <input type="range" min="0" max="100" step="5" id="r-musique" value="${Math.round(save.volMusique * 100)}"></label>
    <label>Bruitages <input type="range" min="0" max="100" step="5" id="r-sons" value="${Math.round(save.volSons * 100)}"></label>
  </div>`;
}
function brancherReglages() {
  const maj = () => {
    save.volMusique = $('#r-musique').value / 100;
    save.volSons = $('#r-sons').value / 100;
    reglerVolumes(save.volSons, save.volMusique);
    ecrire();
  };
  $('#r-musique').oninput = maj;
  $('#r-sons').oninput = maj;
  $('#r-sons').onchange = () => son('ramasse');
}

const gagne = (id) => !!save.niveaux[id]?.victoires;
const ouvert = (i) => i === 0 || (gagne(NIVEAUX[i - 1].id) && chapitreOuvert(CHAPITRES[chapitreDe(NIVEAUX[i]) - 1]));
const totalEtoiles = () => Object.values(save.niveaux).reduce((a, n) => a + (n.etoiles || []).filter(Boolean).length, 0);
function robotsDebloques() {
  const r = ['tourelle'];
  for (const n of NIVEAUX) if (n.gain && gagne(n.id)) r.push(n.gain);
  return r;
}
const emplacements = () => EMPLACEMENTS_DEPART + (save.atelier.emplacement || 0);
const chapitreDe = (n) => Number(n.id.split('-')[0]);
const theme = (n) => CHAPITRES[chapitreDe(n) - 1].theme;
// Un chapitre s'ouvre quand le boss du chapitre d'avant est vaincu et qu'on a assez d'étoiles.
function chapitreOuvert(ch) {
  if (ch.id === 1) return true;
  return gagne(`${ch.id - 1}-10`) && totalEtoiles() >= ch.etoiles;
}

// ---------- Écrans ----------

function montrer(id) {
  if (id) intensiteMusique(0);
  document.querySelectorAll('.ecran').forEach((e) => e.classList.toggle('actif', e.id === id));
  const enJeu = id === null;
  $('#hud').hidden = !enJeu;
  if (!enJeu) { $('#conseil').hidden = true; $('#tourner').hidden = true; }
  if (id === 'accueil') demarrerScene(); else arreterScene();
}

function fenetre(html) {
  $('#fenetre-boite').innerHTML = html;
  $('#fenetre').hidden = false;
}
function fermerFenetre() { $('#fenetre').hidden = true; }

function iconeRobot(type, taille = 64) {
  const c = document.createElement('canvas');
  const r = devicePixelRatio || 1;
  c.width = c.height = taille * r;
  c.style.width = c.style.height = taille + 'px';
  const x = c.getContext('2d');
  x.scale(r, r);
  dessinerRobot(x, type, taille / 2, taille / 2 + taille * 0.04, taille * 0.95, { t: 0.4 });
  return c;
}
function iconeGloub(type, taille = 64) {
  const c = document.createElement('canvas');
  const r = devicePixelRatio || 1;
  c.width = c.height = taille * r;
  c.style.width = c.style.height = taille + 'px';
  const x = c.getContext('2d');
  x.scale(r, r);
  const ech = GLOUBS[type].echelle || 1;
  const e = 0.95 / Math.max(1, ech * 0.82) * (type === 'mini' ? 1.3 : 1);
  const bas = (type === 'ballon' ? 0.22 : 0) + (ech > 1 ? 0.1 : 0.02);
  dessinerGloub(x, { type, phase: 1 }, taille / 2, taille / 2 + taille * bas, taille * e * (type === 'ballon' ? 0.75 : 1), 0.3,
    { armure: GLOUBS[type].armure ? 1 : 0, immobile: true });
  return c;
}

// Accueil.
function majAccueil() {
  const n = NIVEAUX.filter((x) => gagne(x.id)).length;
  $('#accueil-resume').textContent = n ? `${n} niveau${n > 1 ? 'x' : ''} sur ${NIVEAUX.length} gagné${n > 1 ? 's' : ''} · ★ ${totalEtoiles()} · ${save.pieces} pièces de lune` : 'Cinq chapitres, cinquante niveaux. Premier arrêt : la Mer de la Tranquillité.';
}
$('#b-jouer').onclick = () => { reveillerSon(); son('clic'); ouvrirCarte(); };
$('#b-atelier-accueil').onclick = () => { reveillerSon(); ouvrirAtelier('accueil'); };
$('#b-son-accueil').onclick = () => {
  son('clic');
  fenetre(`<h2>Réglages</h2>${reglagesHtml()}<div class="boutons"><button class="btn btn-grand" id="r-ok">OK</button></div>`);
  brancherReglages();
  $('#r-ok').onclick = fermerFenetre;
};

// Carte.
let chapitreVu = 0;
function ouvrirCarte() {
  if (!chapitreVu) {
    const suivant = NIVEAUX.find((n, i) => ouvert(i) && !gagne(n.id));
    chapitreVu = suivant ? chapitreDe(suivant) : 1;
  }
  montrer('carte');
  $('#carte-etoiles').textContent = `★ ${totalEtoiles()}`;
  $('#carte-pieces').textContent = save.pieces;
  const nav = $('#chapitres');
  nav.innerHTML = '';
  for (const ch of CHAPITRES) {
    const b = document.createElement('button');
    const ok = chapitreOuvert(ch);
    b.className = 'chapitre' + (ch.id === chapitreVu ? ' actif' : '') + (ok ? '' : ' ferme');
    b.textContent = `${ok ? '' : '🔒 '}${ch.id}. ${ch.nom}`;
    b.onclick = () => { chapitreVu = ch.id; son('clic'); ouvrirCarte(); };
    nav.appendChild(b);
  }
  const ch = CHAPITRES[chapitreVu - 1];
  $('#carte-titre').textContent = `Chapitre ${ch.id} : ${ch.nom}`;
  $('#carte-texte').textContent = ch.texte;
  const box = $('#niveaux');
  box.innerHTML = '';
  if (!chapitreOuvert(ch)) {
    const boss = gagne(`${ch.id - 1}-10`);
    box.innerHTML = `<div class="chapitre-ferme" style="grid-column:1/-1"><b>Chapitre fermé</b>${ch.texte}<br><br>
      Pour l'ouvrir : ${boss ? '✅' : '⬜'} vaincre le boss du chapitre ${ch.id - 1} ·
      ${totalEtoiles() >= ch.etoiles ? '✅' : '⬜'} avoir ${ch.etoiles} étoiles (tu en as ${totalEtoiles()}).<br>
      <small>Rejoue les niveaux pour gagner des étoiles : sans drone balai, et avec le défi.</small></div>`;
    return;
  }
  const suivant = NIVEAUX.findIndex((n, i) => ouvert(i) && !gagne(n.id));
  NIVEAUX.forEach((n, i) => {
    if (chapitreDe(n) !== ch.id) return;
    const b = document.createElement('button');
    const et = save.niveaux[n.id]?.etoiles || [];
    b.className = 'niveau' + (ouvert(i) ? '' : ' ferme') + (n.boss ? ' boss' : '') + (n.special ? ' special' : '') + (i === suivant ? ' suivant' : '');
    b.innerHTML = `${n.boss ? '<span class="tag">BOSS</span>' : n.special ? '<span class="tag">SPÉCIAL</span>' : ''}
      <span class="num">${n.id.split('-')[1]}</span><span class="nom">${n.nom}</span>
      <span class="etoiles">${[0, 1, 2].map((k) => `<span class="${et[k] ? 'on' : ''}">★</span>`).join('')}</span>`;
    b.disabled = !ouvert(i);
    b.onclick = () => { son('clic'); preparer(i); };
    box.appendChild(b);
  });
}
$('#b-carte-retour').onclick = () => { son('clic'); montrer('accueil'); majAccueil(); };
$('#b-atelier').onclick = () => { son('clic'); ouvrirAtelier('carte'); };

// Atelier.
let retourAtelier = 'carte';
function ouvrirAtelier(retour) {
  if (retour) retourAtelier = retour;
  montrer('atelier');
  $('#atelier-pieces').textContent = save.pieces;
  const liste = $('#atelier-liste');
  liste.innerHTML = '';
  const debloques = robotsDebloques();
  for (const a of ATELIER) {
    const cran = save.atelier[a.id] || 0;
    const max = cran >= a.prix.length;
    const prix = a.prix[cran];
    const bloque = a.robot && !debloques.includes(a.robot);
    const d = document.createElement('div');
    d.className = 'amelioration' + (bloque ? ' bloque' : '');
    if (a.robot) d.appendChild(iconeRobot(a.robot, 64));
    else {
      const ico = document.createElement('div');
      ico.className = 'ico';
      ico.textContent = { carte: '🃏', cristal: '💎', aimant: '🧲' }[a.icone] || '⚙️';
      d.appendChild(ico);
    }
    const inf = document.createElement('div');
    inf.className = 'infos';
    inf.innerHTML = `<b>${a.nom}</b><small>${bloque ? `Débloque d'abord : ${ROBOTS[a.robot].nom}.` : a.texte}</small>
      <div class="crans">${a.prix.map((_, k) => `<i class="${k < cran ? 'on' : ''}"></i>`).join('')}</div>`;
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = max ? 'Au maximum' : `Améliorer · ${prix}`;
    b.disabled = max || bloque || save.pieces < prix;
    b.onclick = () => {
      save.pieces -= prix;
      save.atelier[a.id] = cran + 1;
      ecrire();
      son('achat');
      ouvrirAtelier();
    };
    inf.appendChild(b);
    d.appendChild(inf);
    liste.appendChild(d);
  }
}
$('#b-atelier-retour').onclick = () => { son('clic'); if (retourAtelier === 'accueil') { montrer('accueil'); majAccueil(); } else ouvrirCarte(); };

// Préparation.
let niveauChoisi = 0;
let cartesChoisies = [];
function gloubsDuNiveau(n) {
  const t = new Set();
  for (const v of n.vagues) for (const g of (Array.isArray(v) ? v : v.g)) t.add(g);
  if (n.boss) [...n.boss.renforts, ...n.boss.renfortsGros].forEach((g) => t.add(g));
  return [...t];
}
function preparer(i) {
  niveauChoisi = i;
  const n = NIVEAUX[i];
  if (n.cartes || n.special === 'tapis') { lancer(n.cartes || []); return; }
  montrer('choix');
  $('#choix-titre').textContent = `${n.id} · ${n.nom}`;
  $('#choix-defi').textContent = `Défi : ${DEFIS[n.defi[0]](n.defi[1])}`;
  const vus = new Set();
  NIVEAUX.slice(0, i).forEach((m) => gloubsDuNiveau(m).forEach((g) => vus.add(g)));
  const types = gloubsDuNiveau(n);
  const box = $('#choix-gloubs');
  box.innerHTML = '';
  for (const t of types) {
    const d = document.createElement('div');
    d.className = 'gloub-icone' + (vus.has(t) ? '' : ' neuf');
    d.appendChild(iconeGloub(t, 60));
    d.appendChild(document.createTextNode(GLOUBS[t].nom));
    box.appendChild(d);
  }
  const neufs = types.filter((t) => !vus.has(t));
  const pn = $('#choix-nouveau');
  pn.hidden = !neufs.length || i === 0;
  pn.innerHTML = neufs.map((t) => `<b>Nouveau : ${GLOUBS[t].nom}.</b> ${GLOUBS[t].texte}`).join('<br>');
  if (n.boss) { const B = BOSS[n.boss.type]; pn.hidden = false; pn.innerHTML = `<b>Boss : ${B.nom}.</b> ${B.texte}`; }

  const dispo = robotsDebloques();
  const places = emplacements();
  cartesChoisies = (save.choix || []).filter((c) => dispo.includes(c)).slice(0, places);
  for (const c of dispo) if (cartesChoisies.length < places && !cartesChoisies.includes(c)) cartesChoisies.push(c);
  majChoix();
}
function majChoix() {
  const dispo = robotsDebloques();
  const places = emplacements();
  $('#choix-places').textContent = `(${cartesChoisies.length} sur ${places} places)`;
  const box = $('#choix-cartes');
  box.innerHTML = '';
  for (const id of dispo) {
    const R = ROBOTS[id];
    const b = document.createElement('button');
    b.className = 'carte-robot' + (cartesChoisies.includes(id) ? ' pris' : '');
    b.appendChild(iconeRobot(id, 58));
    b.insertAdjacentHTML('beforeend', `<span>${R.nom}</span><span class="cout">${R.cout}</span>`);
    b.onclick = () => {
      son('clic');
      $('#choix-description').textContent = `${R.nom} (${R.cout} cristaux) : ${R.texte}`;
      if (cartesChoisies.includes(id)) { if (cartesChoisies.length > 1) cartesChoisies = cartesChoisies.filter((c) => c !== id); }
      else if (cartesChoisies.length < places) cartesChoisies.push(id);
      else $('#choix-description').textContent = `Plus de place : repose d'abord un robot. (L'atelier peut t'en donner plus.)`;
      majChoix();
    };
    box.appendChild(b);
  }
}
$('#b-choix-retour').onclick = () => { son('clic'); ouvrirCarte(); };
$('#b-partir').onclick = () => {
  son('clic');
  save.choix = cartesChoisies.slice();
  ecrire();
  // Ordre des cartes : celui des robots (capteur d'abord).
  const ordre = Object.keys(ROBOTS);
  lancer(cartesChoisies.slice().sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b)));
};

// ---------- La partie ----------

const cv = $('#terrain');
const ctx = cv.getContext('2d');
let L = null; // mise en page
let decor = null;
let s = null; // état du moteur
let vitesse = 1;
let enPause = false;
let sel = null; // index de carte choisie, ou 'recycler'
let doigt = null; // {x, y, bas, glisse, depart}
let survol = null; // {l, c}
let particules = [];
let bannieres = [];
let fantomes = []; // Gloubs qui disparaissent
let secousse = 0;
let tuto = null;
let derniereFrame = 0;
let finAffichee = false;
let arrivee = 0;

let dtImage = 0;
let calmeMusique = null;
function lancer(cartes) {
  avanceAffichee = 0;
  const n = NIVEAUX[niveauChoisi];
  s = creerPartie(n, { cartes, ameliorations: save.atelier, graine: (Date.now() % 100000) + 1 });
  particules = []; bannieres = []; fantomes = []; sel = null; doigt = null; survol = null;
  enPause = false; finAffichee = false; vitesse = 1; secousse = 0;
  $('#b-vitesse').textContent = '×1';
  arrivee = performance.now();
  montrer(null);
  fermerFenetre();
  mettreEnPage();
  intensiteMusique(1);
  tuto = n.id === '1-1' ? { etape: 0 } : null;
  verifierOrientation();
  if (n.conseil && !tuto) {
    // Le conseil s'affiche avant de commencer : rien ne cache le terrain pendant la partie.
    enPause = true;
    fenetre(`<h2>${n.id} · ${n.nom}</h2><p class="conseil-texte">${n.conseil}</p>
      <ul class="objectifs"><li>Gagner le niveau</li><li>Sans utiliser de drone balai</li><li>${DEFIS[n.defi[0]](n.defi[1])}</li></ul>
      <p class="petit-aide">Astuce : un appui long sur un robot ou un Gloub affiche sa fiche.</p>
      <div class="boutons"><button class="btn btn-grand" id="c-partir">C'est parti !</button></div>`);
    $('#c-partir').onclick = () => { reprendre(); arrivee = performance.now(); banniere(`${n.id} · ${n.nom}`, 2.2, '#fff'); };
  } else banniere(`${n.id} · ${n.nom}`, 2.4, '#fff');
}
$('#conseil').onclick = () => { $('#conseil').hidden = true; };
$('#tourner').onclick = () => { $('#tourner').hidden = true; };

function verifierOrientation() {
  const portrait = innerHeight > innerWidth * 1.15 && innerWidth < 700;
  $('#tourner').hidden = !(s && portrait && !s.fin);
}

function mettreEnPage() {
  const W = innerWidth, H = innerHeight;
  const r = Math.min(devicePixelRatio || 1, 2.5);
  cv.width = Math.round(W * r); cv.height = Math.round(H * r);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const largeur = 10.75, hauteur = 2.6 + PROFONDEUR + 0.5;
  const cs = Math.max(24, Math.min(W / largeur, H / hauteur));
  const ox = (W - largeur * cs) / 2;
  const total = hauteur * cs;
  const oy = Math.max(0, (H - total) / 2);
  L = vue({ W, H, r, cs, ox, cxm: ox + cs * 5.45, fy: oy + cs * 2.6, ty: oy + cs * 0.15, th: cs * 1.15 });
  // Bac des cartes.
  const n = s ? Math.max(s.cartes.length, s.tapis ? s.tapis.max : 0) : 6;
  const dispo = largeur * cs - (s?.tapis ? 0.4 : 1.2) * cs - 1.0 * cs - 1.25 * cs;
  L.cw = Math.min(cs * 0.95, dispo / Math.max(n, 1) - cs * 0.06);
  L.cx0 = ox + (s?.tapis ? 0.15 : 1.3) * cs;
  // Décor dessiné une fois.
  decor = document.createElement('canvas');
  decor.width = cv.width; decor.height = cv.height;
  const d = decor.getContext('2d');
  d.scale(r, r);
  dessinerDecor(d, L, W, H, s ? s.niveau.lignes : [0, 1, 2, 3, 4],
    s ? { theme: theme(s.niveau), nuit: !!s.niveau.nuit, glace: s.niveau.glace || [] } : {});
  iconesCartes = {};
}
addEventListener('resize', () => { if (s) { mettreEnPage(); verifierOrientation(); } });

let iconesCartes = {};
function iconeCarte(type) {
  if (!iconesCartes[type]) {
    const t = Math.round(L.cw * L.r);
    const c = document.createElement('canvas');
    c.width = c.height = t;
    const x = c.getContext('2d');
    dessinerRobot(x, type, t / 2, t / 2 + t * 0.02, t * 0.92, { t: 0.4 });
    iconesCartes[type] = c;
  }
  return iconesCartes[type];
}

// Vue en perspective : le fond du terrain (ligne 0) est plus petit que le devant (ligne 5).
const X = (x, y = 2.5) => L.X(x, y);
const Y = (y) => L.Y(y);
const K = (y) => L.K(y); // taille d'une case à cette profondeur

// Chemin d'un quadrilatère de cases (colonnes c0..c1, lignes l0..l1).
function quad(c0, l0, c1, l1) {
  ctx.beginPath();
  ctx.moveTo(X(c0, l0), Y(l0)); ctx.lineTo(X(c1, l0), Y(l0));
  ctx.lineTo(X(c1, l1), Y(l1)); ctx.lineTo(X(c0, l1), Y(l1)); ctx.closePath();
}

function caseSous(px, py) {
  const k = L.inverse(px, py);
  const c = Math.floor(k.x), l = Math.floor(k.y);
  if (c < 0 || c >= COLONNES || l < 0 || l > 4) return null;
  return { l, c };
}
function rectCarte(i) {
  return { x: L.cx0 + i * (L.cw + L.cs * 0.06), y: L.ty, w: L.cw, h: L.th };
}
function rectRecycler() {
  return { x: L.ox + 10.75 * L.cs - 2.35 * L.cs, y: L.ty + L.th * 0.1, w: L.cs * 0.9, h: L.th * 0.8 };
}
const dans = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function banniere(texte, duree = 2.5, couleur = '#ffd54a') {
  bannieres.push({ texte, debut: performance.now() / 1000, duree, couleur });
}

function particule(p) { particules.push({ vie: 0, ...p }); }

function eclats(x, y, couleur, n = 8, force = 2.5, taille = 0.06) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, v = force * (0.4 + Math.random());
    particule({ sorte: 'goutte', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: 6, max: 0.5 + Math.random() * 0.3, couleur, taille: taille * (0.6 + Math.random()) });
  }
}

// Les événements du moteur deviennent des effets et des sons.
function traiterEvenements() {
  for (const e of s.evenements) {
    switch (e.type) {
      case 'tir': son('tir', 0.13); break;
      case 'impact':
        eclats(e.x, e.l + 0.4, e.lent ? '#bdf0ff' : e.armure ? '#ffe08a' : '#a6f07a', 4, 1.6, 0.04);
        son('impact', 0.05);
        break;
      case 'impactBoss': eclats(e.x, e.l + 0.4, '#d6b6ff', 5, 2, 0.05); son('impact', 0.05); break;
      case 'armure': {
        const sorte = e.armure;
        particule({ sorte: 'piece', piece: sorte, x: e.x, y: e.l + 0.2, vx: 1.2, vy: -3, g: 9, max: 0.9, rot: 0, vr: 6 });
        son('armure');
        break;
      }
      case 'mort': {
        const G = GLOUBS[e.gloub];
        const gros = !!G.ecrase;
        eclats(e.x, e.l + 0.4 - (e.vol ? 0.6 : 0), G.couleur, gros ? 22 : 12, gros ? 3.5 : 2.6, 0.07);
        particule({ sorte: 'onde', x: e.x, y: e.l + 0.45, max: 0.4, couleur: G.couleur, r: gros ? 0.8 : 0.5 });
        fantomes.push({ g: { type: e.gloub, phase: 0 }, x: e.x, l: e.l, debut: s.t });
        son('mort', 0.05);
        break;
      }
      case 'ramasse': {
        particule({ sorte: 'vol', x: e.x, y: e.y, max: 0.55, valeur: e.valeur });
        son('ramasse', 0.03);
        break;
      }
      case 'pose':
        eclats(e.c + 0.5, e.l + 0.8, '#c9c3b5', 7, 1.4, 0.05);
        son('pose');
        break;
      case 'recycle':
        eclats(e.c + 0.5, e.l + 0.5, '#9be7ff', 10, 2, 0.05);
        son('pose');
        break;
      case 'robotDetruit':
        eclats(e.c + 0.5, e.l + 0.5, '#c9d3e6', 12, 2.6, 0.06);
        son('robotDetruit');
        break;
      case 'explosion':
        secousse = e.sorte === 'meteore' ? 0.45 : 0.3;
        particule({ sorte: 'boum', x: e.c + 0.5, y: e.l + 0.5, max: 0.6, r: e.sorte === 'meteore' ? 1.6 : 1 });
        eclats(e.c + 0.5, e.l + 0.5, '#8a7a66', 18, 4, 0.08);
        eclats(e.c + 0.5, e.l + 0.5, '#ffb347', 10, 3, 0.06);
        if (e.sorte === 'meteore') particule({ sorte: 'cratere', x: e.c + 0.5, y: e.l + 0.6, max: 6 });
        son('explosion');
        break;
      case 'meteore': particule({ sorte: 'chute', x: e.c + 0.5, y: e.l + 0.5, max: 0.9 }); son('meteore'); break;
      case 'drone': banniere('Drone balai !', 1.6, '#ffb347'); son('drone'); break;
      case 'alerte':
        banniere(e.boss ? 'Renforts du boss !' : e.derniere ? 'Dernière vague !' : 'Une grosse vague arrive !', 3, '#ff7b5a');
        son('alerte');
        intensiteMusique(2);
        clearTimeout(calmeMusique);
        if (!s.boss) calmeMusique = setTimeout(() => { if (s && !s.fin && !s.boss) intensiteMusique(1); }, 30000);
        break;
      case 'boss': banniere(`${BOSS[e.boss].nom} arrive !`, 3.2, '#d6b6ff'); son('boss'); intensiteMusique(2); secousse = 0.6; break;
      case 'laser': particule({ sorte: 'laser', x: e.c + 0.8, y: e.l + 0.5, fin: Math.min(9.6, e.c + 0.3 + e.portee), robot: e.robot, max: 0.22 }); son('tir', 0.13); break;
      case 'souffle': particule({ sorte: 'souffle', x: 0, y: 2.5, max: 0.9 }); son('souffle'); banniere('Bourrasque !', 1, '#bfeaff'); break;
      case 'rebouche': eclats(e.c + 0.5, e.l + 0.5, '#a6f07a', 10, 2, 0.05); eclats(e.c + 0.5, e.l + 0.5, '#9aa0b1', 8, 2, 0.05); son('pose'); break;
      case 'surgit': eclats(e.x, e.l + 0.6, '#b8a58a', 10, 2.2, 0.05); son('surgit'); break;
      case 'gel': particule({ sorte: 'onde', x: e.c + 0.5, y: e.l + 0.5, max: 0.5, couleur: '#bfeaff', r: 0.7 }); eclats(e.c + 0.5, e.l + 0.4, '#e6f8ff', 10, 2, 0.05); son('gel'); break;
      case 'pare': particule({ sorte: 'onde', x: e.c + 0.5, y: e.l + 0.4, max: 0.45, couleur: '#7fe9ff', r: 1.1 }); son('pare'); break;
      case 'alerteChute': son('vise'); break;
      case 'rage': eclats(e.x, e.l + 0.3, '#ff6b5a', 6, 1.5, 0.04); son('armure'); break;
      case 'division': eclats(e.x, e.l + 0.4, '#ffe58a', 8, 2, 0.05); break;
      case 'lance': particule({ sorte: 'lance', de: e.de, a: e.a, y: e.l + 0.5, max: 0.6 }); son('saut'); break;
      case 'aimant': particule({ sorte: 'aimant', x: e.c + 0.6, y: e.l + 0.4, gx: e.gx, gy: e.gl + 0.4, max: 0.35 }); son('armure'); break;
      case 'glissade': eclats(e.x - 0.3, e.l + 0.8, '#e6f8ff', 6, 1.4, 0.04); break;
      case 'vise': son('vise'); break;
      case 'rayon': particule({ sorte: 'rayon', x: e.c + 0.5, y: e.l + 0.5, max: 0.45 }); secousse = 0.2; son('rayon'); break;
      case 'bossVaincu':
        secousse = 1;
        for (let k = 0; k < 6; k++) particule({ sorte: 'boum', x: 9.6 + Math.random() * 0.8, y: 0.5 + k * 0.8, max: 0.9 + k * 0.1, r: 1.4 });
        son('explosion');
        banniere(`${BOSS[e.boss].nom} : vaincu !`, 3, '#7ed957');
        break;
      case 'saut': son('saut', 0.1); break;
      case 'victoire': setTimeout(finDePartie, 1400); break;
      case 'defaite': setTimeout(finDePartie, 900); break;
    }
  }
  s.evenements.length = 0;
}

// ---------- Commandes ----------

function point(e) {
  const r = cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function cristalSous(p, marge = 0.48) {
  let best = null, bd = marge * L.cs;
  for (const x of s.cristaux) {
    const d = Math.hypot(X(x.x, x.y) - p.x, Y(x.y) - p.y);
    if (d < bd) { bd = d; best = x; }
  }
  return best;
}

function essayerPoser(l, c) {
  if (sel === 'recycler') {
    if (recycler(s, l, c)) sel = null; else son('refus');
    return;
  }
  const raison = poser(s, sel, l, c);
  if (raison) {
    son('refus');
    if (raison === 'energie') banniere('Pas assez de cristaux', 1.1, '#ff9b8a');
    else if (raison === 'occupe') banniere('Case déjà prise', 1, '#ff9b8a');
    else if (raison === 'obstacle') banniere('On ne construit pas ici', 1, '#ff9b8a');
    else if (raison === 'bouche') banniere('La foreuse se pose sur une bouche de gelée', 1.4, '#ff9b8a');
    return;
  }
  sel = null;
  if (tuto && tuto.etape <= 2) tuto.etape = 3;
}

cv.addEventListener('pointerdown', (e) => {
  if (!s || s.fin || enPause) return;
  reveillerSon();
  const p = point(e);
  doigt = { ...p, bas: true, glisse: false, depart: p, carte: null };
  try { cv.setPointerCapture(e.pointerId); } catch { /* sans importance */ }
  // Bac des cartes.
  for (let i = 0; i < s.cartes.length; i++) {
    if (dans(p, rectCarte(i))) {
      const avant = sel;
      sel = sel === i ? null : i;
      doigt.carte = i;
      son('clic');
      // Appui long : la fiche du robot.
      doigt.appui = setTimeout(() => { if (doigt && !doigt.glisse) { sel = avant; doigt = null; ficheRobot(s.cartes[i].id); } }, 480);
      if (tuto && tuto.etape === 1 && sel !== null) tuto.etape = 2;
      return;
    }
  }
  if (!s.tapis && dans(p, rectRecycler())) { sel = sel === 'recycler' ? null : 'recycler'; son('clic'); return; }
  // Cristal.
  const x = cristalSous(p);
  if (x) { ramasser(s, x.id); if (tuto && tuto.etape === 0) tuto.etape = 1; doigt.ramasse = true; return; }
  // Case.
  const k = caseSous(p.x, p.y);
  if (k && sel !== null) { essayerPoser(k.l, k.c); return; }
  // Appui long sur un Gloub ou un robot : sa fiche.
  const g = gloubSous(p);
  const r = k && robotEn(s, k.l, k.c);
  if (g || r) doigt.appui = setTimeout(() => { if (doigt && !doigt.glisse) { doigt = null; g ? ficheGloub(g.type) : ficheRobot(r.type); } }, 480);
});
cv.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (!s || s.fin || enPause) return;
  const p = point(e);
  for (let i = 0; i < s.cartes.length; i++) if (dans(p, rectCarte(i))) { ficheRobot(s.cartes[i].id); return; }
  const g = gloubSous(p);
  const k = caseSous(p.x, p.y);
  const r = k && robotEn(s, k.l, k.c);
  if (g) ficheGloub(g.type); else if (r) ficheRobot(r.type);
});

function gloubSous(p) {
  let best = null, bd = Infinity;
  for (const g of s.gloubs) {
    const u = K(g.l + 0.5) * (g.type === 'grand' ? 1.4 : 1);
    const d = Math.hypot(X(g.x, g.l + 0.5) - p.x, Y(g.l + 0.5) - u * 0.2 - p.y);
    if (d < u * 0.42 && d < bd) { bd = d; best = g; }
  }
  return best;
}

// Fiches (le jeu se met en pause pendant la lecture).
function ficheRobot(id) {
  const R = statsRobot(id, save.atelier);
  const lignes = [`Coût : <b>${R.cout}</b> cristaux`];
  if (!s.tapis) lignes.push(`Recharge : <b>${R.recharge} s</b> entre deux poses`);
  if (R.pv) lignes.push(`Solidité : <b>${R.pv}</b>`);
  if (R.tir) lignes.push(`Dégâts : <b>${R.tir.degats}</b> par tir${R.tir.nb === 2 ? ', deux tirs' : ''}, toutes les ${R.tir.periode} s`);
  if (R.tir?.rayon && R.tir.rayon < 9) lignes.push(`Portée : <b>${R.tir.rayon} cases</b>, touche tous les Gloubs dedans`);
  if (R.tir?.rayon >= 9) lignes.push('Traverse <b>tout le couloir</b>');
  if (R.tir?.lob) lignes.push('Passe <b>par-dessus</b> les boucliers');
  if (R.tir?.tri) lignes.push('Tire dans <b>3 couloirs</b>');
  if (R.tir?.antiAerien) lignes.push('Touche les Gloubs <b>volants</b>');
  if (R.aimant) lignes.push(`Arrache une armure de métal toutes les <b>${R.aimant.periode} s</b> (portée ${R.aimant.portee} cases)`);
  if (R.protege) lignes.push('Protège les robots sur <b>3 × 3 cases</b>');
  if (R.tir?.lent) lignes.push(`Ralentit pendant <b>${R.tir.lent} s</b>`);
  if (R.production) lignes.push(`Fabrique <b>${R.production.valeur}</b> cristaux toutes les ${R.production.periode} s`);
  if (R.armement) lignes.push(`Prête après <b>${R.armement} s</b>, puis <b>${R.degats}</b> de dégâts`);
  if (R.instant && R.degats) lignes.push(`<b>${R.degats}</b> de dégâts sur 3 × 3 cases`);
  fiche(iconeRobot(id, 84), R.nom, ROBOTS[id].texte, lignes);
}
function ficheGloub(type) {
  const G = GLOUBS[type];
  const vie = G.pv + (G.armure?.pv || 0);
  const v = G.vitesse >= 0.45 ? 'rapide' : G.vitesse >= 0.2 ? 'moyenne' : 'lente';
  const lignes = [`Vie : <b>${vie}</b>${G.armure ? ` (dont ${G.armure.pv} de ${G.armure.type})` : ''}`, `Vitesse : <b>${v}</b>`];
  if (G.morsure) lignes.push(`Grignote <b>${G.morsure}</b> de solidité par seconde`);
  if (G.ecrase) lignes.push(`Écrase un robot en <b>${G.ecrase} s</b>`);
  if (G.vol) lignes.push('<b>Vole</b> : seuls le tri-canon, le souffleur et les météores l\'atteignent');
  if (G.souterrain) lignes.push('Passe <b>sous terre</b> et ressort près de la base');
  if (G.rage) lignes.push('Sans son antenne : <b>enragé</b>, rapide et vorace');
  if (G.division) lignes.push('Vaincu, il se coupe en <b>deux mini Gloubs</b>');
  if (G.lance) lignes.push('À moitié vaincu, il <b>lance un mini Gloub</b>');
  fiche(iconeGloub(type, 84), G.nom, G.texte, lignes);
}
function fiche(icone, nom, texte, lignes) {
  const deja = enPause;
  enPause = true;
  fenetre(`<div class="fiche-tete"></div><h2>${nom}</h2><p>${texte}</p>
    <ul class="fiche-stats">${lignes.map((l) => `<li>${l}</li>`).join('')}</ul>
    <div class="boutons"><button class="btn btn-grand" id="fiche-ok">OK</button></div>`);
  $('.fiche-tete').appendChild(icone);
  $('#fiche-ok').onclick = () => { if (deja) fermerFenetre(); else reprendre(); };
}
cv.addEventListener('pointermove', (e) => {
  if (!s) return;
  const p = point(e);
  survol = caseSous(p.x, p.y);
  if (!doigt) return;
  doigt.x = p.x; doigt.y = p.y;
  if (Math.hypot(p.x - doigt.depart.x, p.y - doigt.depart.y) > L.cs * 0.25) doigt.glisse = true;
  // Balayer les cristaux du doigt.
  if (doigt.bas && !s.fin && !enPause && (doigt.carte === null || doigt.ramasse)) {
    const x = cristalSous(p, 0.42);
    if (x) { ramasser(s, x.id); if (tuto && tuto.etape === 0) tuto.etape = 1; }
  }
});
function finDoigt(e) {
  if (doigt) clearTimeout(doigt.appui);
  if (!doigt || !s) { doigt = null; return; }
  const p = point(e);
  if (doigt.carte !== null && doigt.glisse && !s.fin && !enPause) {
    const k = caseSous(p.x, p.y);
    if (k) { sel = doigt.carte; essayerPoser(k.l, k.c); }
  }
  doigt = null;
  if (e.pointerType !== 'mouse') survol = null;
}
cv.addEventListener('pointerup', finDoigt);
cv.addEventListener('pointercancel', () => { doigt = null; });
addEventListener('keydown', (e) => {
  if (!s || s.fin) return;
  if (e.key === 'Escape') { if (enPause) reprendre(); else pause(); }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= s.cartes.length) sel = sel === n - 1 ? null : n - 1;
  if (e.key === 'r') sel = sel === 'recycler' ? null : 'recycler';
});

$('#b-vitesse').onclick = () => { vitesse = vitesse === 3 ? 1 : vitesse + 1; $('#b-vitesse').textContent = `×${vitesse}`; son('clic'); };
$('#b-pause').onclick = () => { son('clic'); pause(); };
function pause() {
  if (!s || s.fin) return;
  enPause = true;
  fenetre(`<h2>Pause</h2><p>${s.niveau.id} · ${s.niveau.nom}</p>
    <ul class="objectifs"><li>Gagner le niveau</li><li>Sans utiliser de drone balai</li><li>${DEFIS[s.niveau.defi[0]](s.niveau.defi[1])}</li></ul>
    <div class="boutons"><button class="btn btn-grand" id="p-reprendre">Reprendre</button>
    <button class="btn" id="p-recommencer">Recommencer</button>
    ${reglagesHtml()}
    <button class="btn btn-discret" id="p-quitter">Quitter le niveau</button></div>`);
  $('#p-reprendre').onclick = reprendre;
  $('#p-recommencer').onclick = () => { fermerFenetre(); lancer(cartesDe(s)); };
  brancherReglages();
  $('#p-quitter').onclick = () => { fermerFenetre(); s = null; ouvrirCarte(); };
}
function reprendre() { enPause = false; fermerFenetre(); derniereFrame = performance.now(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && s && !s.fin && !enPause) pause(); });

// ---------- Fin de niveau ----------

function finDePartie() {
  if (!s || finAffichee) return;
  finAffichee = true;
  const n = s.niveau;
  const victoire = s.fin === 'victoire';
  $('#tourner').hidden = true;
  $('#conseil').hidden = true;
  if (!victoire) {
    son('defaite');
    intensiteMusique(0);
    fenetre(`<h2>Les Gloubs sont entrés !</h2><p>Ils ont atteint la base par un couloir sans drone.</p>
      <p>Astuce : des robots producteurs tôt, puis au moins un tireur dans chaque couloir. L'atelier aide aussi !</p>
      <div class="boutons"><button class="btn btn-grand" id="f-rejouer">Réessayer</button><button class="btn" id="f-carte">Retour à la carte</button></div>`);
    $('#f-rejouer').onclick = () => lancer(cartesDe(s));
    $('#f-carte').onclick = () => { fermerFenetre(); s = null; ouvrirCarte(); };
    return;
  }
  son('victoire');
  intensiteMusique(0);
  const et = etoiles(s);
  const avant = save.niveaux[n.id] || { etoiles: [false, false, false], victoires: 0 };
  const neuves = et.filter((v, k) => v && !avant.etoiles[k]).length;
  const pieces = (avant.victoires ? GAINS.rejouer : GAINS.premiere) + neuves * GAINS.etoile;
  const premiere = !avant.victoires;
  save.niveaux[n.id] = { etoiles: et.map((v, k) => v || avant.etoiles[k]), victoires: avant.victoires + 1 };
  save.pieces += pieces;
  ecrire();
  const i = NIVEAUX.indexOf(n);
  const suivant = NIVEAUX[i + 1];
  const objectifs = ['Gagner le niveau', 'Sans utiliser de drone balai', DEFIS[n.defi[0]](n.defi[1])];
  const ch = chapitreDe(n), chSuivant = CHAPITRES[ch];
  fenetre(`<h2>${n.boss ? `Chapitre ${ch} terminé !` : 'Victoire !'}</h2>
    <div class="grosses-etoiles">${et.map((v, k) => `<span class="${v ? 'on' : ''}" style="animation-delay:${0.2 + k * 0.25}s">★</span>`).join('')}</div>
    <ul class="objectifs">${objectifs.map((o, k) => `<li class="${et[k] ? 'ok' : ''}">${o}</li>`).join('')}</ul>
    <p class="gain">+${pieces} pièces de lune</p>
    <div id="f-debloque"></div>
    ${n.boss && chSuivant ? `<p>Bravo ! Le chapitre ${chSuivant.id}, « ${chSuivant.nom} », demande ${chSuivant.etoiles} étoiles : tu en as ${totalEtoiles()}.</p>` : ''}
    ${n.boss && !chSuivant ? '<p>Le vaisseau amiral est tombé : la Lune est sauvée ! Merci d\'avoir défendu la base jusqu\'au bout. Reste à décrocher toutes les étoiles…</p>' : ''}
    <div class="boutons">${suivant ? '<button class="btn btn-grand" id="f-suivant">Niveau suivant</button>' : ''}
    <button class="btn" id="f-rejouer">Rejouer</button><button class="btn btn-discret" id="f-carte">Carte</button></div>`);
  et.forEach((v, k) => { if (v) setTimeout(() => son('etoile'), 250 + k * 250); });
  if (premiere && n.gain) {
    const d = document.createElement('div');
    d.className = 'debloque';
    d.appendChild(iconeRobot(n.gain, 64));
    d.insertAdjacentHTML('beforeend', `<div><b>Nouveau robot : ${ROBOTS[n.gain].nom}</b><br><small>${ROBOTS[n.gain].texte}</small></div>`);
    $('#f-debloque').appendChild(d);
  }
  if (suivant) $('#f-suivant').onclick = () => { fermerFenetre(); s = null; if (ouvert(i + 1)) preparer(i + 1); else { chapitreVu = chapitreDe(suivant); ouvrirCarte(); } };
  $('#f-rejouer').onclick = () => lancer(cartesDe(s));
  $('#f-carte').onclick = () => { fermerFenetre(); s = null; ouvrirCarte(); };
}
function cartesDe(p) {
  if (p.niveau.cartes || p.tapis) return p.niveau.cartes || [];
  return p.cartes.map((c) => c.id);
}

// ---------- Affichage ----------

function dessinerBac(t) {
  const { cs } = L;
  // Fond du bac.
  ctx.fillStyle = 'rgba(12,17,42,.62)';
  arrondi(ctx, L.ox, L.ty - cs * 0.08, 10.75 * cs, L.th + cs * 0.16, cs * 0.2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.stroke();
  if (!s.tapis) {
    // Réserve de cristaux.
    const ex = L.ox + cs * 0.1, ew = cs * 1.1;
    ctx.fillStyle = '#0a0f26';
    arrondi(ctx, ex, L.ty, ew, L.th, cs * 0.16); ctx.fill();
    dessinerCristal(ctx, ex + ew / 2, L.ty + L.th * 0.36, cs * 1.1, t);
    ctx.fillStyle = '#fff';
    ctx.font = `800 ${Math.round(cs * 0.32)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(s.energie), ex + ew / 2, L.ty + L.th * 0.8);
  } else {
    // Tapis roulant : bandes qui défilent.
    ctx.save();
    arrondi(ctx, L.ox + cs * 0.05, L.ty, 10.75 * cs - 1.3 * cs, L.th, cs * 0.14); ctx.clip();
    ctx.fillStyle = '#252a3d'; ctx.fillRect(L.ox, L.ty, 10.75 * cs, L.th);
    ctx.fillStyle = '#323850';
    const dec = (t * cs * 0.6) % (cs * 0.5);
    for (let x = L.ox - cs; x < L.ox + 11 * cs; x += cs * 0.5) ctx.fillRect(x - dec, L.ty, cs * 0.2, L.th);
    ctx.restore();
  }
  // Cartes.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < s.cartes.length; i++) {
    const c = s.cartes[i];
    const R = ROBOTS[c.id];
    const r = rectCarte(i);
    const choisie = sel === i;
    const y = r.y - (choisie ? cs * 0.08 : 0);
    ctx.fillStyle = choisie ? '#5a4a26' : '#2c3768';
    arrondi(ctx, r.x, y, r.w, r.h, cs * 0.14); ctx.fill();
    ctx.strokeStyle = choisie ? '#ffd27a' : 'rgba(255,255,255,.18)'; ctx.lineWidth = choisie ? 3 : 1.5; ctx.stroke();
    ctx.drawImage(iconeCarte(c.id), r.x, y + r.h * 0.02, r.w, r.w);
    if (!s.tapis) {
      ctx.fillStyle = '#9ff6ff';
      ctx.font = `800 ${Math.round(cs * 0.22)}px "Trebuchet MS", sans-serif`;
      ctx.fillText(String(R.cout), r.x + r.w / 2, y + r.h * 0.87);
      const manque = s.energie < R.cout;
      if (c.attente > 0) {
        const f = c.attente / c.max;
        ctx.fillStyle = 'rgba(5,8,20,.6)';
        ctx.fillRect(r.x, y, r.w, r.h * Math.min(1, f));
      }
      if (manque || c.attente > 0) { ctx.fillStyle = 'rgba(5,8,20,.35)'; arrondi(ctx, r.x, y, r.w, r.h, cs * 0.14); ctx.fill(); }
    }
    // Numéro de touche (PC).
    if (L.W > 900) {
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.font = `700 ${Math.round(cs * 0.15)}px sans-serif`;
      ctx.fillText(String(i + 1), r.x + r.w * 0.14, y + r.h * 0.1);
    }
  }
  // Recycler.
  if (!s.tapis) {
    const r = rectRecycler();
    ctx.fillStyle = sel === 'recycler' ? '#2b6a5a' : '#203050';
    arrondi(ctx, r.x, r.y, r.w, r.h, cs * 0.14); ctx.fill();
    ctx.strokeStyle = sel === 'recycler' ? '#7ff5d2' : 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#bff8e8';
    ctx.font = `${Math.round(cs * 0.42)}px sans-serif`;
    ctx.fillText('♻', r.x + r.w / 2, r.y + r.h * 0.42);
    ctx.font = `700 ${Math.round(cs * 0.14)}px "Trebuchet MS", sans-serif`;
    ctx.fillText('Recycler', r.x + r.w / 2, r.y + r.h * 0.82);
  }
}

// Barre d'avancement : elle se remplit de gauche à droite à mesure que les Gloubs sont vaincus.
let avanceAffichee = 0;
function dessinerBas(t, dt) {
  const { cs } = L;
  const y = Y(5) + cs * 0.17;
  const w = cs * 3.6, h = cs * 0.2;
  const x = X(9, 5) - w;
  avanceAffichee += (avancement(s) - avanceAffichee) * Math.min(1, dt * 4);
  const a = avanceAffichee;
  ctx.fillStyle = 'rgba(10,14,34,.8)';
  arrondi(ctx, x - cs * 0.12, y - cs * 0.06, w + cs * 0.24, h + cs * 0.12, cs * 0.12); ctx.fill();
  ctx.fillStyle = '#323a62';
  arrondi(ctx, x, y, w, h, h / 2); ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#4fae3a'); g.addColorStop(1, '#a6f07a');
  ctx.fillStyle = g;
  if (a > 0.005) { arrondi(ctx, x, y, Math.max(h, w * a), h, h / 2); ctx.fill(); }
  // Drapeaux : rouge = grosse vague à venir, orange = passée ; violet = le vaisseau-mère.
  for (const d of drapeaux(s)) {
    const fx = x + w * d.pos;
    ctx.fillStyle = d.boss ? '#c58bff' : d.passe ? '#ffb347' : '#ff6b5a';
    ctx.fillRect(fx - 1, y - h * 1.1, 2, h * 2);
    ctx.beginPath(); ctx.moveTo(fx + 1, y - h * 1.1); ctx.lineTo(fx + h * 1.1, y - h * 0.7); ctx.lineTo(fx + 1, y - h * 0.3); ctx.fill();
  }
  // Une tête de Gloub au bout du remplissage.
  const tx = x + w * a, ty = y + h / 2;
  ctx.fillStyle = '#7ed957';
  ctx.beginPath(); ctx.arc(tx, ty, h * 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2d6b22'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(tx - h * 0.3, ty - h * 0.15, h * 0.28, 0, Math.PI * 2); ctx.arc(tx + h * 0.25, ty - h * 0.15, h * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b1e2b';
  ctx.beginPath(); ctx.arc(tx - h * 0.38, ty - h * 0.12, h * 0.13, 0, Math.PI * 2); ctx.arc(tx + h * 0.18, ty - h * 0.12, h * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dfe6ff';
  ctx.font = `700 ${Math.round(cs * 0.19)}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText(`${s.niveau.id} · ${s.niveau.nom}`, x - cs * 0.25, y + h / 2);
  // Drones restants, à gauche de la barre.
  const reste = s.drones.filter(Boolean).length;
  ctx.textAlign = 'left';
  ctx.fillText(`Drones : ${reste}`, X(0, 5), y + h / 2);
}

function dessinerPartie(t) {
  const { cs } = L;
  ctx.save();
  ctx.setTransform(L.r, 0, 0, L.r, 0, 0);
  if (secousse > 0) ctx.translate((Math.random() - 0.5) * secousse * cs * 0.25, (Math.random() - 0.5) * secousse * cs * 0.25);
  ctx.drawImage(decor, 0, 0, L.W, L.H);

  // Cratères (sous tout le reste).
  for (const p of particules) if (p.sorte === 'cratere') {
    ctx.fillStyle = `rgba(40,36,34,${0.45 * (1 - p.vie / p.max)})`;
    ctx.beginPath(); ctx.ellipse(X(p.x, p.y), Y(p.y), K(p.y) * 0.9, K(p.y) * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Case visée.
  const visee = survol && sel !== null && !s.fin ? survol : null;
  if (visee && s.niveau.lignes.includes(visee.l)) {
    const ok = sel === 'recycler' ? !!robotEn(s, visee.l, visee.c) : peutPoser(s, sel, visee.l, visee.c) === null;
    ctx.fillStyle = ok ? 'rgba(255,255,255,.22)' : 'rgba(255,90,90,.22)';
    quad(visee.c, visee.l, visee.c + 1, visee.l + 1); ctx.fill();
    if (ok && typeof sel === 'number' && ROBOTS[s.cartes[sel]?.id]?.instant) {
      ctx.strokeStyle = 'rgba(255,170,60,.8)'; ctx.lineWidth = 3;
      quad(visee.c - 1, Math.max(0, visee.l - 1), visee.c + 2, Math.min(5, visee.l + 2)); ctx.stroke();
    }
  }
  // Tutoriel : couloir en surbrillance.
  if (tuto && tuto.etape === 2) {
    ctx.fillStyle = `rgba(255,214,90,${0.12 + 0.1 * Math.sin(t * 5)})`;
    quad(0, 2, 4, 3); ctx.fill();
  }

  // Rayon du vaisseau : cible.
  // Obstacles (bouches de gelée, cratères, brèches).
  for (const o of s.obstacles.values()) dessinerObstacle(ctx, o.type, X(o.c + 0.5, o.l + 0.5), Y(o.l + 0.5), K(o.l + 0.5), t, theme(s.niveau));
  // Cibles du boss et météores annoncés.
  const cible = (l, c, couleur) => {
    const cl = Math.sin(t * 18) > 0;
    ctx.strokeStyle = cl ? couleur : '#ffffff'; ctx.lineWidth = 3;
    const cx = X(c + 0.5, l + 0.5), cy = Y(l + 0.5), u = K(l + 0.5);
    ctx.beginPath(); ctx.ellipse(cx, cy, u * 0.42, u * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - u * 0.55, cy); ctx.lineTo(cx + u * 0.55, cy); ctx.moveTo(cx, cy - u * 0.45); ctx.lineTo(cx, cy + u * 0.45); ctx.stroke();
  };
  if (s.boss) for (const v of s.boss.vise) cible(v.l, v.c, BOSS[s.boss.type].attaque === 'gel' ? '#6fd8ff' : BOSS[s.boss.type].attaque === 'bouche' ? '#7ed957' : '#ff4d4d');
  for (const e of s.effets) if (e.type === 'chute') cible(e.l, e.c, '#ff8a3a');

  // Drones de la base.
  for (let l = 0; l < 5; l++) {
    if (s.drones[l]) dessinerDrone(ctx, X(-0.5, l + 0.5), Y(l + 0.5), K(l + 0.5), t, false);
  }
  for (const e of s.effets) if (e.type === 'drone') dessinerDrone(ctx, X(e.x, e.l + 0.5), Y(e.l + 0.5), K(e.l + 0.5) * 1.2, t, true);

  // Vaisseau-mère.
  if (s.boss && s.boss.pv > 0) {
    const entree = Math.min(1, (s.t - s.boss.arrive) / 2);
    dessinerBoss(ctx, s.boss.type, X(10.35, 1.2), Y(1.2) - cs * 1.05 - (1 - entree) * cs * 3, cs * 1.05, t, s.boss.pv / s.boss.pvMax);
  }

  // Robots et Gloubs, ligne par ligne (de haut en bas pour le chevauchement).
  for (let l = 0; l < 5; l++) {
    for (const r of s.robots) {
      if (r.l !== l) continue;
      const o = { t: s.t, phase: r.id, recul: r.recul, mordu: r.mordu, sante: r.pv / r.pvMax };
      if (s.fin === 'victoire') o.saute = Math.abs(Math.sin(t * 6 + r.id)) * K(r.l + 0.5) * 0.22;
      if (r.type === 'mine') o.arme = Math.min(1, (s.t - r.ne) / r.R.armement);
      if (r.R.production) o.pret = 1 - r.prod / r.R.production.periode;
      if (s.t < r.gele) o.gele = true;
      const apparition = Math.min(1, (s.t - r.ne) / 0.2);
      ctx.save();
      const rx = X(r.c + 0.5, r.l + 0.5), ry = Y(r.l + 0.5), u = K(r.l + 0.5);
      if (apparition < 1) { ctx.translate(rx, ry); ctx.scale(apparition, apparition); ctx.translate(-rx, -ry); }
      dessinerRobot(ctx, r.type, rx, ry, u, o);
      ctx.restore();
      if (r.pv < r.pvMax && !['mur', 'mine', 'dome'].includes(r.type)) {
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(rx - u * 0.3, ry + u * 0.42, u * 0.6, u * 0.05);
        ctx.fillStyle = '#ff7b6b'; ctx.fillRect(rx - u * 0.3, ry + u * 0.42, u * 0.6 * Math.max(0, r.pv / r.pvMax), u * 0.05);
      }
    }
    const gl = s.gloubs.filter((g) => g.l === l).sort((a, b) => b.x - a.x);
    for (const g of gl) {
      const G = GLOUBS[g.type];
      const o = {
        lent: s.t < g.lentJusqua, mange: !!g.mange, touche: g.touche && s.t - g.touche < 0.07,
        armure: g.armureMax ? g.armure / g.armureMax : 0,
        saut: g.saut ? Math.min(1, (s.t - g.saut.debut) / 0.8) : null,
        immobile: !!g.mange || s.t < g.etourdi,
        vol: g.vol, sous: g.sous, rage: g.enrage,
      };
      const vt = s.t * (o.lent ? 0.5 : 1);
      dessinerGloub(ctx, g, X(g.x, l + 0.5), Y(l + 0.5), K(l + 0.5), vt, o);
      barreDeVie(g, l);
      if (g.mange && !enPause && Math.random() < dtImage * 5) eclats(g.x - 0.45, l + 0.45, '#c9d3e6', 2, 1.3, 0.035);
      if (G.ecrase && g.ecrase > 0) {
        ctx.fillStyle = 'rgba(255,80,60,.8)';
        ctx.fillRect(X(g.x - 0.3, l + 0.02), Y(l + 0.02), K(l) * 0.6 * (g.ecrase / G.ecrase), K(l) * 0.05);
      }
    }
    for (const f of fantomes) {
      if (f.l !== l) continue;
      const a = 1 - (s.t - f.debut) / 0.35;
      if (a <= 0) continue;
      ctx.save();
      ctx.translate(X(f.x, l + 0.8), Y(l + 0.8));
      ctx.scale(1 + (1 - a) * 0.4, a);
      ctx.translate(-X(f.x, l + 0.8), -Y(l + 0.8));
      dessinerGloub(ctx, f.g, X(f.x, l + 0.5), Y(l + 0.5), K(l + 0.5), s.t, { alpha: a, immobile: true });
      ctx.restore();
    }
  }
  fantomes = fantomes.filter((f) => s.t - f.debut < 0.4);

  // Météores de la pluie ou du boss : ils tombent pendant la dernière seconde.
  for (const e of s.effets) if (e.type === 'chute') {
    const f = Math.min(1, Math.max(0, 1 - (e.fin - s.t) / 0.9));
    if (f <= 0) continue;
    const x = X(e.c + 0.5 + (1 - f) * 1.8, e.l + 0.5), y = Y(e.l + 0.5) - (1 - f) * cs * 4.5;
    dessinerRobot(ctx, 'meteore', x, y, cs * 1.1, { t });
  }
  // Cailloux de la catapulte (en cloche).
  for (const b of s.tirs) if (b.lob) {
    const f = Math.min(1, (s.t - b.depart) / b.duree);
    const x = b.x + (b.ax - b.x) * f, l = b.l + (b.al - b.l) * f;
    const h = Math.sin(Math.PI * f) * K(l + 0.5) * 1.3;
    ctx.fillStyle = '#7a5a3a';
    ctx.beginPath(); ctx.arc(X(x, l + 0.5), Y(l + 0.5) - K(l + 0.5) * 0.2 - h, K(l + 0.5) * 0.08, 0, Math.PI * 2); ctx.fill();
  }
  // Tirs.
  for (const b of s.tirs) if (!b.lob) dessinerTir(ctx, X(b.x, b.l + 0.5), Y(b.l + 0.5) - K(b.l + 0.5) * 0.08, K(b.l + 0.5), b.sorte);

  // Cristaux.
  for (const x of s.cristaux) {
    const fin = x.vie > 8 ? (Math.sin(t * 20) > 0 ? 1 : 0.35) : 1;
    dessinerCristal(ctx, X(x.x, x.y), Y(x.y), K(x.y), t + x.id, fin);
  }

  // Particules.
  for (const p of particules) dessinerParticule(p, t);

  // Barre de vie du vaisseau.
  if (s.boss && s.boss.pv > 0) {
    const w = cs * 5, x = L.cxm - cs * 2.5, y = L.fy - cs * 0.42;
    ctx.fillStyle = 'rgba(10,10,30,.8)'; arrondi(ctx, x - 4, y - 4, w + 8, cs * 0.16 + 8, 8); ctx.fill();
    ctx.fillStyle = '#4a2f7a'; ctx.fillRect(x, y, w, cs * 0.16);
    ctx.fillStyle = '#c58bff'; ctx.fillRect(x, y, w * s.boss.pv / s.boss.pvMax, cs * 0.16);
  }

  dessinerBac(t);
  dessinerBas(t, dtImage);

  // Carte en main qui suit le doigt.
  if (doigt && doigt.carte !== null && doigt.glisse && s.cartes[doigt.carte]) {
    const type = s.cartes[doigt.carte].id;
    dessinerRobot(ctx, type, doigt.x, doigt.y - cs * 0.3, cs, { t: s.t, alpha: 0.8 });
  }

  // Tutoriel.
  if (tuto) dessinerTuto(t);

  // Bannières.
  const now = performance.now() / 1000;
  bannieres = bannieres.filter((b) => now - b.debut < b.duree);
  bannieres.forEach((b, k) => {
    const p = (now - b.debut) / b.duree;
    const a = p < 0.12 ? p / 0.12 : p > 0.8 ? (1 - p) / 0.2 : 1;
    const sc = p < 0.12 ? 0.7 + 0.3 * (p / 0.12) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(L.cxm, L.fy + cs * (1.6 + k * 0.75));
    ctx.scale(sc, sc);
    ctx.font = `900 ${Math.round(cs * 0.5)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = cs * 0.12; ctx.strokeStyle = 'rgba(10,12,30,.85)'; ctx.lineJoin = 'round';
    ctx.strokeText(b.texte, 0, 0);
    ctx.fillStyle = b.couleur; ctx.fillText(b.texte, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

// Barre de vie au-dessus d'un Gloub touché : vert = sa vie, gris = son armure (casque, bouclier…).
function barreDeVie(g, l) {
  const tot = g.pvMax + g.armureMax;
  const reste = Math.max(0, g.pv) + g.armure;
  if (reste >= tot || g.sous) return;
  const G = GLOUBS[g.type];
  const u = K(l + 0.5), ech = G.echelle || 1;
  const w = u * 0.55 * Math.min(1.6, Math.max(0.8, ech));
  const x = X(g.x, l + 0.5) - w / 2;
  let y = Y(l + 0.5) - u * (0.3 + 0.45 * ech) - (g.vol ? u * 0.6 : 0) - (G.armure?.type === 'ballon' && g.armure > 0 ? u * 0.45 : 0);
  const h = Math.max(3, u * 0.07);
  ctx.fillStyle = 'rgba(10,12,28,.75)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const fv = Math.max(0, g.pv) / tot, fa = g.armure / tot;
  ctx.fillStyle = fv > 0.5 * (g.pvMax / tot) ? '#7ed957' : '#ffb347';
  ctx.fillRect(x, y, w * fv, h);
  ctx.fillStyle = '#c9d3e6';
  ctx.fillRect(x + w * fv, y, w * fa, h);
}

function dessinerParticule(p, t) {
  const { cs } = L;
  const f = p.vie / p.max;
  switch (p.sorte) {
    case 'goutte':
      ctx.fillStyle = p.couleur;
      ctx.globalAlpha = 1 - f;
      ctx.beginPath(); ctx.arc(X(p.x, p.y), Y(p.y), K(p.y) * p.taille, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      break;
    case 'onde':
      ctx.strokeStyle = p.couleur; ctx.globalAlpha = 1 - f; ctx.lineWidth = cs * 0.05;
      ctx.beginPath(); ctx.ellipse(X(p.x, p.y), Y(p.y), K(p.y) * p.r * (0.3 + f), K(p.y) * p.r * (0.15 + f * 0.5), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    case 'boum': {
      const r = K(p.y) * p.r * (0.3 + f * 0.9);
      const g = ctx.createRadialGradient(X(p.x, p.y), Y(p.y), 0, X(p.x, p.y), Y(p.y), r);
      g.addColorStop(0, `rgba(255,255,220,${1 - f})`); g.addColorStop(0.4, `rgba(255,170,60,${0.9 * (1 - f)})`); g.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(p.x, p.y), Y(p.y), r, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'chute': {
      // Météore qui tombe du ciel vers la case.
      const x = X(p.x + (1 - f) * 2.2, p.y), y = Y(p.y) - (1 - f) * cs * 4.5;
      ctx.save();
      ctx.translate(x, y);
      dessinerRobot(ctx, 'meteore', 0, 0, cs * 1.4, { t });
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,90,60,.6)'; ctx.lineWidth = 2;
      quad(Math.floor(p.x) - 1, Math.max(0, Math.floor(p.y) - 1), Math.floor(p.x) + 2, Math.min(5, Math.floor(p.y) + 2)); ctx.stroke();
      break;
    }
    case 'rayon': {
      ctx.strokeStyle = `rgba(255,90,90,${1 - f})`; ctx.lineWidth = cs * 0.25 * (1 - f);
      ctx.beginPath(); ctx.moveTo(X(10.35, 1.2), Y(1.2) - cs * 0.95); ctx.lineTo(X(p.x, p.y), Y(p.y)); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${1 - f})`; ctx.lineWidth = cs * 0.07 * (1 - f); ctx.stroke();
      break;
    }
    case 'laser': {
      const c = p.robot === 'laser' ? '255,90,90' : p.robot === 'torche' ? '255,170,70' : '255,126,182';
      const ep = (p.robot === 'torche' ? 0.3 : p.robot === 'laser' ? 0.16 : 0.1) * K(p.y) * (1 - f);
      const y = Y(p.y) - K(p.y) * 0.08;
      ctx.strokeStyle = `rgba(${c},${0.85 * (1 - f)})`; ctx.lineWidth = ep; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(p.x, p.y), y); ctx.lineTo(X(p.fin, p.y), y); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${1 - f})`; ctx.lineWidth = ep * 0.35; ctx.stroke();
      break;
    }
    case 'souffle': {
      ctx.strokeStyle = `rgba(220,245,255,${0.6 * (1 - f)})`; ctx.lineWidth = cs * 0.05; ctx.lineCap = 'round';
      for (let k = 0; k < 14; k++) {
        const l = (k * 0.37) % 5, x = (f * 12 + k * 0.7) % 11 - 1;
        ctx.beginPath(); ctx.moveTo(X(x, l + 0.3), Y(l + 0.3)); ctx.lineTo(X(x + 1.2, l + 0.3), Y(l + 0.3)); ctx.stroke();
      }
      break;
    }
    case 'lance': {
      const x = p.de + (p.a - p.de) * f, h = Math.sin(Math.PI * f) * K(p.y) * 2;
      dessinerGloub(ctx, { type: 'mini', phase: 0 }, X(x, p.y), Y(p.y) - h, K(p.y), t, { immobile: true });
      break;
    }
    case 'aimant': {
      ctx.strokeStyle = `rgba(255,214,90,${1 - f})`; ctx.lineWidth = cs * 0.04; ctx.setLineDash([cs * 0.08, cs * 0.06]);
      ctx.beginPath(); ctx.moveTo(X(p.x, p.y), Y(p.y) - K(p.y) * 0.3); ctx.lineTo(X(p.gx, p.gy), Y(p.gy) - K(p.gy) * 0.2); ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'piece': {
      ctx.save();
      ctx.translate(X(p.x, p.y), Y(p.y));
      ctx.rotate(p.rot);
      ctx.globalAlpha = 1 - f;
      ctx.fillStyle = { casque: '#ffb02e', bouclier: '#b8c2d8', cuirasse: '#a9b2c6', ballon: '#e03a4a', antenne: '#ff4d4d' }[p.piece] || '#ff8fc7';
      if (p.piece === 'casque') { ctx.beginPath(); ctx.ellipse(0, 0, cs * 0.2, cs * 0.13, 0, Math.PI, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-cs * 0.08, -cs * 0.25, cs * 0.16, cs * 0.5);
      ctx.restore();
      break;
    }
    case 'vol': {
      // Le cristal ramassé file vers la réserve.
      const tx = L.ox + cs * 0.65, ty = L.ty + L.th * 0.36;
      const e = f * f;
      const x = X(p.x, p.y) + (tx - X(p.x, p.y)) * e, y = Y(p.y) + (ty - Y(p.y)) * e;
      dessinerCristal(ctx, x, y, K(p.y) * (1 - f * 0.4), t, 1 - f * 0.3);
      if (f < 0.6) {
        ctx.fillStyle = '#c9fbff';
        ctx.font = `800 ${Math.round(cs * 0.22)}px "Trebuchet MS", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`+${p.valeur}`, X(p.x, p.y), Y(p.y) - cs * (0.3 + f * 0.5));
      }
      break;
    }
  }
}

function majParticules(dt) {
  for (const p of particules) {
    p.vie += dt;
    if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; }
    if (p.vr) p.rot += p.vr * dt;
  }
  particules = particules.filter((p) => p.vie < p.max);
}

function fleche(x, y, texte, t) {
  const { cs } = L;
  const d = Math.sin(t * 6) * cs * 0.08;
  ctx.fillStyle = '#ffd54a';
  ctx.beginPath(); ctx.moveTo(x, y - cs * 0.15 + d); ctx.lineTo(x - cs * 0.2, y - cs * 0.45 + d); ctx.lineTo(x + cs * 0.2, y - cs * 0.45 + d); ctx.fill();
  ctx.font = `800 ${Math.round(cs * 0.24)}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.lineWidth = cs * 0.08; ctx.strokeStyle = 'rgba(10,12,30,.9)'; ctx.lineJoin = 'round';
  ctx.strokeText(texte, x, y - cs * 0.5 + d);
  ctx.fillStyle = '#fff'; ctx.fillText(texte, x, y - cs * 0.5 + d);
}

function dessinerTuto(t) {
  const { cs } = L;
  if (tuto.etape === 0) {
    const x = s.cristaux.find((c) => c.y >= c.sol - 0.5);
    if (x) fleche(X(x.x, x.y), Y(x.y) - cs * 0.1, 'Touche le cristal', t);
    else if (s.energie >= 100) tuto.etape = 1;
  } else if (tuto.etape === 1) {
    if (s.energie >= 100) { const r = rectCarte(0); fleche(r.x + r.w / 2, r.y + r.h + cs * 0.65, 'Choisis la tourelle', t); }
    else { const x = s.cristaux.find((c) => c.y >= c.sol - 0.5); if (x) fleche(X(x.x, x.y), Y(x.y) - cs * 0.1, 'Ramasse encore des cristaux', t); }
  } else if (tuto.etape === 2) {
    fleche(X(1.5, 2.2), Y(2.2), 'Pose-la dans le couloir', t);
  } else if (tuto.etape === 3) {
    tuto.etape = 4; tuto.fin = t + 5;
    banniere('Bravo ! Les Gloubs arrivent par la droite.', 3.5, '#7ed957');
  } else if (t > tuto.fin) tuto = null;
}

function boucle(now) {
  requestAnimationFrame(boucle);
  if (!s || !L) { derniereFrame = now; return; }
  const dt = Math.min(0.1, (now - derniereFrame) / 1000);
  derniereFrame = now;
  dtImage = dt;
  if (!enPause && !s.fin) {
    // Petite pause d'arrivée pour lire le nom du niveau.
    if (now - arrivee > 400) avancer(s, dt * vitesse);
  } else if (s.fin && !enPause) {
    avancer(s, 0);
  }
  traiterEvenements();
  if (!enPause) majParticules(dt * (s.fin ? 1 : vitesse));
  secousse = Math.max(0, secousse - dt * 1.6);
  dessinerPartie(now / 1000);
}
requestAnimationFrame(boucle);

// ---------- Scène animée de l'accueil ----------

let sceneId = null;
function demarrerScene() {
  if (sceneId) return;
  const c = $('#scene-accueil');
  const x = c.getContext('2d');
  const gl = [{ type: 'base', phase: 0 }, { type: 'casque', phase: 2 }, { type: 'grand', phase: 4 }];
  const dessin = (now) => {
    sceneId = requestAnimationFrame(dessin);
    const r = Math.min(devicePixelRatio || 1, 2);
    const W = c.clientWidth, H = c.clientHeight;
    if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); }
    x.setTransform(r, 0, 0, r, 0, 0);
    const t = now / 1000;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070b1f'); g.addColorStop(1, '#1b2350');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 90; k++) {
      const sx = (k * 137.5) % W, sy = (k * 71.3) % (H * 0.7);
      x.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t * 0.7 + k))})`;
      x.fillRect(sx, sy, 1.5, 1.5);
    }
    // Terre.
    const er = Math.min(W, H) * 0.12;
    const eg = x.createRadialGradient(W * 0.82 - er * 0.4, H * 0.2 - er * 0.4, er * 0.1, W * 0.82, H * 0.2, er);
    eg.addColorStop(0, '#9ed2ff'); eg.addColorStop(0.6, '#2f6fd1'); eg.addColorStop(1, '#173e86');
    x.fillStyle = eg; x.beginPath(); x.arc(W * 0.82, H * 0.2, er, 0, Math.PI * 2); x.fill();
    // Sol.
    const sy = H * 0.8;
    x.fillStyle = '#8f95a6';
    x.beginPath(); x.moveTo(0, sy); for (let k = 0; k <= 20; k++) x.lineTo((k / 20) * W, sy + Math.sin(k * 1.7) * 6); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    const u = Math.min(W / 9, H / 5.5, 120);
    dessinerRobot(x, 'capteur', W * 0.1, sy - u * 0.05, u, { t, phase: 1 });
    dessinerRobot(x, 'tourelle', W * 0.22, sy - u * 0.05, u, { t, phase: 2, recul: Math.floor(t / 1.4) * 1.4 });
    dessinerRobot(x, 'mur', W * 0.36, sy - u * 0.05, u, { t });
    gl.forEach((G, k) => {
      const gx = W * (0.62 + k * 0.13) + Math.sin(t * 0.5 + k) * u * 0.2;
      dessinerGloub(x, G, gx, sy - u * 0.05, u * (G.type === 'grand' ? 0.85 : 1), t, { armure: G.type === 'casque' ? 1 : 0 });
    });
    dessinerCristal(x, W * 0.16, sy - u * 0.9 + Math.sin(t * 2) * 6, u, t);
  };
  sceneId = requestAnimationFrame(dessin);
}
function arreterScene() { if (sceneId) cancelAnimationFrame(sceneId); sceneId = null; }

// ---------- Démarrage ----------

majAccueil();
montrer('accueil');
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
// Pour les tests automatiques.
window.__rempart = { get etat() { return s; }, save, L: () => L, lancerNiveau: (i, cartes) => { niveauChoisi = i; lancer(cartes); } };
