// Rempart lunaire : le moteur du jeu, sans affichage.
// Pas fixe, hasard à graine : la même graine et les mêmes actions donnent la même partie.
// L'affichage lit l'état et la file `evenements` (tirs, impacts, morts…) pour les effets et les sons.

import { ROBOTS, GLOUBS, BOSS, NIVEAUX } from './donnees.js';

export const PAS = 1 / 30;
export const COLONNES = 9;
export const LIGNES = 5;
const VITESSE_TIR = 6;
const BORD_DROIT = 9.6; // au-delà : hors du terrain (côté arrivée)
const METAL = ['casque', 'bouclier', 'cuirasse'];

export function hasard(graine) {
  let a = (graine >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function niveauParId(id) {
  return NIVEAUX.find((n) => n.id === id);
}

// Caractéristiques d'un robot avec les améliorations de l'atelier.
export function statsRobot(id, am = {}) {
  const r = structuredClone(ROBOTS[id]);
  const cran = (k) => am[k] || 0;
  if (id === 'capteur') r.production.valeur += 5 * cran('capteur');
  if (id === 'pile') r.production.valeur += 4 * cran('capteur');
  if (r.tir && ['tourelle', 'double', 'tri'].includes(id)) r.tir.degats = Math.round(r.tir.degats * (1 + 0.2 * cran('tourelle')));
  if (id === 'mur') r.pv = Math.round(r.pv * (1 + 0.4 * cran('mur')));
  if (id === 'mine') r.armement = Math.max(5, r.armement - 3 * cran('mine'));
  if (id === 'cryo') r.tir.lent += 3 * cran('cryo');
  return r;
}

function normaliserVagues(v) {
  return v.map((g) => (Array.isArray(g) ? { g, grosse: false } : g));
}

const cle = (l, c) => l * 16 + c;
const emettre = (s, type, d = {}) => s.evenements.push({ type, t: s.t, ...d });
export const robotEn = (s, l, c) => s.grille.get(cle(l, c));
export const obstacleEn = (s, l, c) => s.obstacles.get(cle(l, c));

export function creerPartie(niveau, options = {}) {
  if (typeof niveau === 'string') niveau = niveauParId(niveau);
  const am = options.ameliorations || {};
  const rng = hasard(options.graine ?? 1);
  const tapis = niveau.special === 'tapis';
  const ids = tapis ? [] : (niveau.cartes || options.cartes || ['tourelle']);
  const s = {
    niveau, am, rng, t: 0, acc: 0, fin: null, prochainId: 1,
    energie: tapis ? 0 : niveau.energie + 50 * (am.energie || 0),
    cartes: ids.map((id) => ({ id, attente: ROBOTS[id].attenteDepart, max: ROBOTS[id].attenteDepart || 1 })),
    grille: new Map(), obstacles: new Map(), robots: [], gloubs: [], tirs: [], cristaux: [], effets: [], evenements: [],
    drones: Array.from({ length: LIGNES }, (_, l) => niveau.lignes.includes(l)),
    vagues: normaliserVagues(niveau.vagues), vague: 0,
    prochaineVague: niveau.debut ?? 22, derniereVagueT: -99, pvVague: 0, idsVague: [], alerte: null,
    ciel: !tapis && niveau.ciel !== false ? 3 : Infinity,
    cielPeriode: niveau.nuit ? 13 : niveau.cielRapide ? 5.5 : 7,
    tapis: tapis ? { prochain: 1.5, max: 8 } : null,
    pluie: niveau.pluie ? { prochain: niveau.pluie.premier ?? 30 } : null,
    glace: new Set(niveau.glace || []),
    boss: null, bossVenu: !niveau.boss,
    aimant: !!am.aimant || !!options.ramassageAuto,
    stats: { poses: 0, parType: {}, perdus: 0, depense: 0, drones: 0, minX: COLONNES, maxCapteurs: 0, vaincus: 0, bouches: 0 },
  };
  for (const [l, c] of niveau.bouches || []) s.obstacles.set(cle(l, c), { type: 'bouche', l, c });
  for (const [l, c] of niveau.crateres || []) s.obstacles.set(cle(l, c), { type: 'cratere', l, c });
  return s;
}

// ---------- Actions du joueur ----------

export function peutPoser(s, i, l, c) {
  const carte = s.cartes[i];
  if (!carte || s.fin) return 'fini';
  const R = ROBOTS[carte.id];
  if (!s.niveau.lignes.includes(l) || c < 0 || c >= COLONNES) return 'case';
  if (carte.attente > 0) return 'recharge';
  if (!s.tapis && s.energie < R.cout) return 'energie';
  const o = obstacleEn(s, l, c);
  if (R.effet === 'foreuse') return o?.type === 'bouche' ? null : 'bouche';
  if (!R.instant && (robotEn(s, l, c) || o)) return o ? 'obstacle' : 'occupe';
  return null;
}

export function poser(s, i, l, c) {
  const raison = peutPoser(s, i, l, c);
  if (raison) return raison;
  const carte = s.cartes[i];
  const id = carte.id;
  const R = statsRobot(id, s.am);
  if (!s.tapis) {
    s.energie -= R.cout;
    s.stats.depense += R.cout;
    carte.attente = R.recharge;
    carte.max = R.recharge;
  } else {
    s.cartes.splice(i, 1);
  }
  s.stats.poses++;
  s.stats.parType[id] = (s.stats.parType[id] || 0) + 1;
  if (R.instant) {
    if (R.effet === 'foreuse') {
      s.obstacles.delete(cle(l, c));
      s.stats.bouches++;
      emettre(s, 'rebouche', { l, c });
    } else if (R.effet === 'souffle') {
      souffler(s);
    } else {
      s.effets.push({ type: 'meteore', l, c, fin: s.t + 0.9, degats: R.degats, zone: R.zone });
      emettre(s, 'meteore', { l, c });
    }
    return null;
  }
  const r = {
    id: s.prochainId++, type: id, l, c, pv: R.pv, pvMax: R.pv, R, ne: s.t,
    cd: R.tir ? 0.4 + s.rng() * 0.6 : R.aimant ? 1 : 0,
    prod: R.production ? R.production.premier : 0,
    arme: id === 'mine' ? s.t + R.armement : 0,
    second: -1, gele: 0,
  };
  s.grille.set(cle(l, c), r);
  s.robots.push(r);
  if (R.production) {
    const n = s.robots.filter((x) => x.R.production).length;
    s.stats.maxCapteurs = Math.max(s.stats.maxCapteurs, n);
  }
  emettre(s, 'pose', { l, c, robot: id });
  return null;
}

export function recycler(s, l, c) {
  const r = robotEn(s, l, c);
  if (!r || s.fin) return false;
  retirerRobot(s, r);
  const rendu = s.tapis ? 0 : Math.floor((r.R.cout * 0.25) / 5) * 5;
  s.energie += rendu;
  emettre(s, 'recycle', { l, c, rendu });
  return true;
}

export function ramasser(s, idCristal) {
  const k = s.cristaux.findIndex((x) => x.id === idCristal);
  if (k < 0) return false;
  const x = s.cristaux[k];
  s.cristaux.splice(k, 1);
  s.energie += x.valeur;
  emettre(s, 'ramasse', { x: x.x, y: x.y, valeur: x.valeur });
  return true;
}

function souffler(s) {
  for (const g of s.gloubs) {
    if (g.pv <= 0) continue;
    if (g.vol) {
      g.emporte = true;
      blesser(s, g, 99999, 'souffle');
    } else if (!GLOUBS[g.type].ecrase && !g.sous) {
      g.x = Math.min(BORD_DROIT + 0.2, g.x + 1);
      g.etourdi = s.t + 0.6;
    }
  }
  emettre(s, 'souffle');
}

// ---------- Simulation ----------

export function avancer(s, dt) {
  s.acc += dt;
  let n = 0;
  while (s.acc >= PAS && n < 40) {
    s.acc -= PAS;
    pas(s);
    n++;
  }
  if (n >= 40) s.acc = 0;
}

function retirerRobot(s, r) {
  s.grille.delete(cle(r.l, r.c));
  const k = s.robots.indexOf(r);
  if (k >= 0) s.robots.splice(k, 1);
}

function detruireRobot(s, r, cause) {
  retirerRobot(s, r);
  s.stats.perdus++;
  emettre(s, 'robotDetruit', { l: r.l, c: r.c, robot: r.type, cause });
}

// Un dôme protecteur à une case ou moins de (l, c) ? Il pare le coup et s'use.
function dome(s, l, c) {
  return s.robots.find((r) => r.R.protege && Math.abs(r.l - l) <= 1 && Math.abs(r.c - c) <= 1);
}
function parer(s, d, usure) {
  d.pv -= usure;
  emettre(s, 'pare', { l: d.l, c: d.c });
  if (d.pv <= 0) detruireRobot(s, d, 'use');
}

function nouveauGloub(s, type, l, x, compte = true) {
  const G = GLOUBS[type];
  const g = {
    id: s.prochainId++, type, l, x, pv: G.pv, pvMax: G.pv,
    armure: G.armure ? G.armure.pv : 0, armureMax: G.armure ? G.armure.pv : 0,
    vitesse: G.vitesse, morsure: G.morsure, lentJusqua: 0, etourdi: 0, saut: null, aSaute: !G.saut,
    vol: !!G.vol, sous: !!G.souterrain, freine: !G.freine,
    mange: null, ecrase: 0, phase: s.rng() * 6.28, ne: s.t, compte,
  };
  s.gloubs.push(g);
  return g;
}

function choisirLigne(s, interdite) {
  const L = s.niveau.lignes;
  if (L.length === 1) return L[0];
  let l;
  for (let k = 0; k < 6; k++) {
    l = L[Math.floor(s.rng() * L.length)];
    if (l !== interdite) break;
  }
  return l;
}

function lancerGroupe(s, types, grosse, compte = true) {
  let derniere = -1;
  const ids = [];
  types.forEach((type, k) => {
    const l = choisirLigne(s, derniere);
    derniere = l;
    const g = nouveauGloub(s, type, l, BORD_DROIT + 0.2 + (grosse ? k * 0.35 : s.rng() * 0.6), compte);
    ids.push(g.id);
  });
  // Les bouches de gelée crachent un Gloub à chaque grosse vague.
  if (grosse) {
    for (const o of s.obstacles.values()) {
      if (o.type !== 'bouche') continue;
      nouveauGloub(s, s.niveau.bouchesType || 'base', o.l, o.c + 0.5, false);
      emettre(s, 'surgit', { l: o.l, x: o.c + 0.5 });
    }
  }
  return ids;
}

export function blesser(s, g, degats, source) {
  if (g.pv <= 0) return;
  const G = GLOUBS[g.type];
  // La catapulte passe par-dessus les boucliers.
  const contourne = source === 'lob' && G.armure?.type === 'bouclier';
  if (g.armure > 0 && !contourne) {
    const pris = Math.min(g.armure, degats);
    g.armure -= pris;
    degats -= pris;
    if (g.armure <= 0) perdreArmure(s, g);
  }
  g.pv -= degats;
  g.touche = s.t;
  if (g.pv <= 0) mourir(s, g, source);
  else if (G.lance && !g.alance && g.pv < g.pvMax / 2) {
    g.alance = true;
    const m = nouveauGloub(s, G.lance, g.l, Math.max(1.3, Math.min(g.x - 3, 2.5)), false);
    m.etourdi = s.t + 0.6;
    emettre(s, 'lance', { l: g.l, de: g.x, a: m.x });
  }
}

function perdreArmure(s, g) {
  const G = GLOUBS[g.type];
  g.armure = 0;
  const type = G.armure.type;
  emettre(s, 'armure', { l: g.l, x: g.x, gloub: g.type, armure: type });
  if (type === 'trottinette') g.vitesse = 0.21;
  if (type === 'ballon') g.vol = false;
  if (G.rage) { g.vitesse = G.rage.vitesse; g.morsure = G.rage.morsure; g.enrage = true; emettre(s, 'rage', { l: g.l, x: g.x }); }
}

function mourir(s, g, source) {
  const G = GLOUBS[g.type];
  if (g.compte) s.stats.vaincus++;
  emettre(s, 'mort', { l: g.l, x: g.x, gloub: g.type, source, vol: g.vol });
  if (G.division && source !== 'boss') {
    for (const dx of [-0.25, 0.3]) {
      const m = nouveauGloub(s, G.division, g.l, g.x + dx, false);
      m.etourdi = s.t + 0.4;
    }
    emettre(s, 'division', { l: g.l, x: g.x });
  }
}

const enAir = (g) => !!g.saut;
const touchable = (g, aerien) => g.pv > 0 && !g.saut && !g.sous && (!g.vol || aerien);

// Le robot qui bloque un Gloub : sa bouche (x - 0.35) est dans le corps du robot.
function robotDevant(s, g) {
  const c = Math.floor(g.x - 0.5);
  for (const cc of [c, c + 1]) {
    if (cc < 0 || cc >= COLONNES) continue;
    const r = robotEn(s, g.l, cc);
    if (r && g.x >= cc + 0.5 && g.x <= cc + 1.2) return r;
  }
  return null;
}

function lignesTir(s, r) {
  if (!r.R.tir.tri) return [r.l];
  return [r.l - 1, r.l, r.l + 1].filter((l) => s.niveau.lignes.includes(l));
}

function aUneCible(s, r) {
  const T = r.R.tir;
  const portee = T.rayon ? r.c + 0.3 + T.rayon : BORD_DROIT + 0.1;
  const L = lignesTir(s, r);
  if (s.gloubs.some((g) => L.includes(g.l) && touchable(g, T.antiAerien) && g.x >= r.c + 0.3 && g.x <= portee)) return true;
  return !T.rayon && !T.lob && s.boss && s.boss.pv > 0 && s.t - s.boss.arrive > 2;
}

function pas(s) {
  if (s.fin) return;
  const dt = PAS;
  s.t += dt;

  // Cartes : recharge (et tapis roulant).
  for (const c of s.cartes) if (c.attente > 0) c.attente = Math.max(0, c.attente - dt);
  if (s.tapis && s.t >= s.tapis.prochain) {
    s.tapis.prochain = s.t + 5.2 + s.rng() * 2;
    if (s.cartes.length < s.tapis.max) {
      const choix = s.niveau.tapis;
      s.cartes.push({ id: choix[Math.floor(s.rng() * choix.length)], attente: 0, max: 1 });
      emettre(s, 'tapis');
    }
  }

  // Cristaux du ciel.
  if (s.t >= s.ciel) {
    s.ciel = s.t + s.cielPeriode + s.rng() * 2.5;
    const L = s.niveau.lignes;
    const l = L[Math.floor(s.rng() * L.length)];
    s.cristaux.push({ id: s.prochainId++, x: 0.6 + s.rng() * 7.8, y: -1.2, sol: l + 0.55, vie: 0, valeur: 25, source: 'ciel' });
  }
  for (let k = s.cristaux.length - 1; k >= 0; k--) {
    const x = s.cristaux[k];
    if (x.y < x.sol) {
      x.y = Math.min(x.sol, x.y + 1.1 * dt);
    } else {
      x.vie += dt;
      if (s.aimant && x.vie > 1.2) ramasser(s, x.id);
      else if (x.vie > 11) s.cristaux.splice(k, 1);
    }
  }

  // Pluie de météores (chapitre 4).
  if (s.pluie && s.t >= s.pluie.prochain) {
    s.pluie.prochain = s.t + s.niveau.pluie.periode * (0.8 + s.rng() * 0.4);
    const n = s.niveau.pluie.nb || 1;
    for (let k = 0; k < n; k++) chute(s, 2);
  }

  // Vagues.
  if (s.vague < s.vagues.length) {
    const vivantsPv = s.gloubs.filter((g) => s.idsVague.includes(g.id)).reduce((a, g) => a + Math.max(0, g.pv) + g.armure, 0);
    const tot = s.t >= s.prochaineVague
      || (s.t - s.derniereVagueT > 6 && s.pvVague > 0 && vivantsPv < 0.3 * s.pvVague);
    const v = s.vagues[s.vague];
    if (tot && v.grosse && !s.alerte) {
      s.alerte = { fin: s.t + 4 };
      emettre(s, 'alerte', { derniere: s.vague === s.vagues.length - 1 && s.bossVenu });
    }
    if (tot && (!v.grosse || (s.alerte && s.t >= s.alerte.fin))) {
      s.alerte = null;
      s.idsVague = lancerGroupe(s, v.g, v.grosse);
      s.pvVague = v.g.reduce((a, type) => a + GLOUBS[type].pv + (GLOUBS[type].armure?.pv || 0), 0);
      s.derniereVagueT = s.t;
      s.prochaineVague = s.t + (s.niveau.intervalle ?? 22) + (v.grosse ? 6 : 0);
      s.vague++;
      emettre(s, 'vague', { n: s.vague, grosse: v.grosse });
    }
  }

  // Boss.
  if (!s.bossVenu && s.t >= s.niveau.boss.apres) {
    const B = BOSS[s.niveau.boss.type];
    s.boss = { type: s.niveau.boss.type, pv: B.pv, pvMax: B.pv, renfort: s.t + 6, attaque: s.t + 12, seuils: [0.66, 0.33], vise: [], arrive: s.t };
    s.bossVenu = true;
    emettre(s, 'boss', { boss: s.boss.type });
  }
  if (s.boss && s.boss.pv > 0) majBoss(s);

  // Robots : production, tirs, mines, aimants.
  for (const r of [...s.robots]) {
    const R = r.R;
    if (s.t < r.gele) continue;
    if (R.production) {
      r.prod -= dt;
      if (r.prod <= 0) {
        r.prod = R.production.periode * (s.niveau.nuit && r.type === 'capteur' ? 1.6 : 1);
        s.cristaux.push({ id: s.prochainId++, x: r.c + 0.5 + (s.rng() - 0.5) * 0.5, y: r.l + 0.45, sol: r.l + 0.6, vie: 0, valeur: R.production.valeur, source: 'robot' });
        emettre(s, 'production', { l: r.l, c: r.c });
      }
    }
    if (R.tir) {
      r.cd -= dt;
      if (r.second >= 0) {
        r.second -= dt;
        if (r.second < 0) tirer(s, r);
      }
      if (r.cd <= 0) {
        if (aUneCible(s, r)) {
          r.cd = R.tir.periode;
          tirer(s, r);
          if (R.tir.nb === 2) r.second = 0.16;
        } else r.cd = 0.1;
      }
    }
    if (R.aimant) {
      r.cd -= dt;
      if (r.cd <= 0) {
        const proies = s.gloubs.filter((g) => g.pv > 0 && g.armure > 0 && METAL.includes(GLOUBS[g.type].armure?.type)
          && Math.abs(g.l - r.l) <= 1 && Math.abs(g.x - (r.c + 0.5)) <= R.aimant.portee && !g.sous)
          .sort((a, b) => a.x - b.x);
        if (proies.length) {
          const g = proies[0];
          emettre(s, 'aimant', { l: r.l, c: r.c, gl: g.l, gx: g.x, armure: GLOUBS[g.type].armure.type });
          perdreArmure(s, g);
          r.cd = R.aimant.periode;
        } else r.cd = 0.3;
      }
    }
    if (r.type === 'mine' && s.t >= r.arme) {
      const proies = s.gloubs.filter((g) => g.l === r.l && g.pv > 0 && !enAir(g) && !g.vol && !g.sous && g.x >= r.c + 0.2 && g.x <= r.c + 1.3);
      if (proies.length) {
        for (const g of s.gloubs) if (g.l === r.l && g.pv > 0 && !g.vol && !g.sous && g.x >= r.c - 0.3 && g.x <= r.c + 1.7) blesser(s, g, R.degats, 'mine');
        retirerRobot(s, r);
        emettre(s, 'explosion', { l: r.l, c: r.c, sorte: 'mine' });
      }
    }
  }

  // Tirs (boules de plasma et cailloux de la catapulte).
  for (let k = s.tirs.length - 1; k >= 0; k--) {
    const b = s.tirs[k];
    if (b.lob) {
      const g = s.gloubs.find((x) => x.id === b.cible);
      if (g && g.pv > 0) { b.ax = g.x; b.al = g.l; }
      const p = (s.t - b.depart) / b.duree;
      if (p >= 1) {
        if (g && touchable(g, false)) {
          blesser(s, g, b.degats, 'lob');
          emettre(s, 'impact', { l: b.al, x: b.ax - 0.1, lob: true, armure: g.armure > 0 });
        }
        s.tirs.splice(k, 1);
      }
      continue;
    }
    const avant = b.x;
    b.x += VITESSE_TIR * dt;
    let cible = null;
    for (const g of s.gloubs) {
      if (g.l !== b.l || !touchable(g, b.aerien)) continue;
      if (g.x - 0.3 <= b.x && g.x + 0.3 >= avant && (!cible || g.x < cible.x)) cible = g;
    }
    if (cible) {
      blesser(s, cible, b.degats, 'tir');
      if (b.lent) cible.lentJusqua = s.t + b.lent;
      emettre(s, 'impact', { l: b.l, x: cible.x - 0.25, lent: !!b.lent, armure: cible.armure > 0, vol: cible.vol });
      s.tirs.splice(k, 1);
    } else if (b.x >= BORD_DROIT + 0.15 && s.boss && s.boss.pv > 0) {
      s.boss.pv -= b.degats;
      emettre(s, 'impactBoss', { l: b.l, x: b.x });
      s.tirs.splice(k, 1);
      if (s.boss.pv <= 0) bossVaincu(s);
    } else if (b.x > BORD_DROIT + 1) s.tirs.splice(k, 1);
  }

  // Effets à retardement (météores, chutes) et drones.
  for (let k = s.effets.length - 1; k >= 0; k--) {
    const e = s.effets[k];
    if (e.type === 'meteore' && s.t >= e.fin) {
      for (const g of s.gloubs) {
        if (g.pv > 0 && !g.sous && Math.abs(g.l - e.l) <= e.zone && g.x >= e.c - e.zone && g.x <= e.c + 1 + e.zone + 0.3) blesser(s, g, e.degats, 'meteore');
      }
      emettre(s, 'explosion', { l: e.l, c: e.c, sorte: 'meteore' });
      s.effets.splice(k, 1);
    } else if (e.type === 'chute' && s.t >= e.fin) {
      const d = dome(s, e.l, e.c);
      if (d) parer(s, d, 500);
      else {
        const r = robotEn(s, e.l, e.c);
        if (r) detruireRobot(s, r, 'chute');
        for (const g of s.gloubs) if (g.pv > 0 && g.l === e.l && !g.sous && Math.abs(g.x - e.c - 0.5) < 0.7) blesser(s, g, 400, 'chute');
        emettre(s, 'explosion', { l: e.l, c: e.c, sorte: 'chute' });
      }
      s.effets.splice(k, 1);
    } else if (e.type === 'drone') {
      e.x += 5 * dt;
      for (const g of s.gloubs) if (g.l === e.l && g.pv > 0 && g.x <= e.x + 0.3) blesser(s, g, 99999, 'drone');
      if (e.x > BORD_DROIT + 1) s.effets.splice(k, 1);
    }
  }

  // Gloubs.
  for (const g of s.gloubs) {
    if (g.pv <= 0) continue;
    const G = GLOUBS[g.type];
    const lent = (s.t < g.lentJusqua ? 0.5 : 1) * (s.glace.has(g.l) && !g.vol && !g.sous ? 1.25 : 1);
    if (g.saut) {
      const p = (s.t - g.saut.debut) / 0.8;
      g.x = g.saut.de + (g.saut.a - g.saut.de) * Math.min(1, p);
      if (p >= 1) { g.saut = null; g.vitesse = 0.21; }
      continue;
    }
    if (s.t < g.etourdi) continue;
    if (g.sous && g.x <= G.souterrain) {
      g.sous = false;
      g.etourdi = s.t + 1;
      emettre(s, 'surgit', { l: g.l, x: g.x });
      continue;
    }
    const r = g.vol || g.sous ? null : robotDevant(s, g);
    if (r) {
      if (!g.aSaute) {
        g.aSaute = true;
        if (r.type !== 'mur') {
          g.saut = { debut: s.t, de: g.x, a: r.c + 0.3 };
          emettre(s, 'saut', { l: g.l, x: g.x });
          continue;
        }
        g.vitesse = 0.21;
      }
      if (!g.freine) {
        g.freine = true;
        g.vitesse = 0.21;
        g.etourdi = s.t + 0.8;
        emettre(s, 'glissade', { l: g.l, x: g.x });
        continue;
      }
      if (g.armure > 0 && G.armure.type === 'trottinette') {
        perdreArmure(s, g);
        g.etourdi = s.t + 1;
        continue;
      }
      if (G.ecrase) {
        g.ecrase += dt * lent;
        g.mange = r.id;
        if (g.ecrase >= G.ecrase) {
          g.ecrase = 0;
          detruireRobot(s, r, 'ecrase');
          emettre(s, 'ecrase', { l: g.l, x: g.x });
        }
      } else {
        g.mange = r.id;
        r.pv -= g.morsure * dt * lent;
        r.mordu = s.t;
        if (r.pv <= 0) detruireRobot(s, r, 'mange');
      }
    } else {
      g.mange = null;
      g.ecrase = 0;
      g.x -= g.vitesse * lent * dt;
    }
    if (g.x < s.stats.minX) s.stats.minX = g.x;
    if (g.x < -0.2) {
      if (s.drones[g.l]) {
        s.drones[g.l] = false;
        s.stats.drones++;
        s.effets.push({ type: 'drone', l: g.l, x: -0.6 });
        emettre(s, 'drone', { l: g.l });
      } else if (g.x < -0.85) {
        s.fin = 'defaite';
        emettre(s, 'defaite', { l: g.l });
        return;
      }
    }
  }
  if (s.gloubs.some((g) => g.pv <= 0)) s.gloubs = s.gloubs.filter((g) => g.pv > 0);

  // Victoire.
  const bossFini = s.bossVenu && (!s.boss || s.boss.pv <= 0);
  if (s.vague >= s.vagues.length && bossFini && s.gloubs.length === 0) {
    s.fin = 'victoire';
    emettre(s, 'victoire');
  }
}

// Une chute de météore annoncée sur une case (pluie ou boss), à partir de la colonne cmin.
function chute(s, cmin = 2) {
  const L = s.niveau.lignes;
  const l = L[Math.floor(s.rng() * L.length)];
  const c = cmin + Math.floor(s.rng() * (COLONNES - cmin));
  s.effets.push({ type: 'chute', l, c, fin: s.t + 2.6, debut: s.t });
  emettre(s, 'alerteChute', { l, c });
}

function tirer(s, r) {
  const T = r.R.tir;
  r.recul = s.t;
  if (T.rayon) {
    // Rayon : touche d'un coup tous les Gloubs de la portée.
    const fin = r.c + 0.3 + T.rayon;
    for (const g of s.gloubs) if (g.l === r.l && touchable(g, false) && g.x >= r.c + 0.3 && g.x <= fin) blesser(s, g, T.degats, 'rayon');
    emettre(s, 'laser', { l: r.l, c: r.c, portee: T.rayon, robot: r.type });
    return;
  }
  if (T.lob) {
    const cible = s.gloubs.filter((g) => g.l === r.l && touchable(g, false) && g.x >= r.c + 0.3).sort((a, b) => a.x - b.x)[0];
    if (!cible) return;
    s.tirs.push({ id: s.prochainId++, lob: true, l: r.l, x: r.c + 0.6, cible: cible.id, ax: cible.x, al: cible.l, depart: s.t, duree: 0.75, degats: T.degats, sorte: r.type });
    emettre(s, 'tir', { l: r.l, c: r.c, robot: r.type });
    return;
  }
  for (const l of lignesTir(s, r)) {
    s.tirs.push({ id: s.prochainId++, l, x: r.c + 0.8, degats: T.degats, lent: T.lent || 0, aerien: !!T.antiAerien, sorte: r.type });
  }
  emettre(s, 'tir', { l: r.l, c: r.c, robot: r.type });
}

function majBoss(s) {
  const b = s.boss;
  const B = BOSS[b.type];
  const conf = s.niveau.boss;
  if (s.t >= b.renfort) {
    b.renfort = s.t + B.renfort;
    const n = 1 + Math.floor(s.rng() * 2);
    const types = Array.from({ length: n }, () => conf.renforts[Math.floor(s.rng() * conf.renforts.length)]);
    lancerGroupe(s, types, false, false);
    emettre(s, 'renfort');
  }
  while (b.seuils.length && b.pv / b.pvMax <= b.seuils[0]) {
    b.seuils.shift();
    const types = Array.from({ length: 6 }, () => conf.renfortsGros[Math.floor(s.rng() * conf.renfortsGros.length)]);
    lancerGroupe(s, types, true, false);
    emettre(s, 'alerte', { derniere: false, boss: true });
  }
  // Attaque spéciale : viser, prévenir, frapper.
  if (!b.vise.length && s.t >= b.attaque) {
    if (B.attaque === 'meteores') {
      for (let k = 0; k < (B.nb || 3); k++) chute(s, 3);
      b.attaque = s.t + B.periode;
    } else if (B.attaque === 'bouche') {
      const libres = [];
      for (const l of s.niveau.lignes) for (let c = 3; c <= 7; c++) if (!robotEn(s, l, c) && !obstacleEn(s, l, c)) libres.push([l, c]);
      if (libres.length) {
        const [l, c] = libres[Math.floor(s.rng() * libres.length)];
        b.vise.push({ l, c, fin: s.t + B.alerte });
        emettre(s, 'vise', { l, c });
      } else b.attaque = s.t + 3;
    } else {
      const cibles = s.robots.filter((r) => r.c >= 3 && !(B.attaque === 'gel' && s.t < r.gele)).sort((a, c) => c.c - a.c);
      const n = Math.min(cibles.length, B.double ? 2 : 1);
      for (let k = 0; k < n; k++) {
        const r = cibles.splice(Math.floor(s.rng() * Math.min(4, cibles.length)), 1)[0];
        b.vise.push({ l: r.l, c: r.c, fin: s.t + B.alerte });
        emettre(s, 'vise', { l: r.l, c: r.c });
      }
      if (!n) b.attaque = s.t + 3;
    }
  }
  if (b.vise.length && s.t >= b.vise[0].fin) {
    for (const v of b.vise) {
      if (B.attaque === 'bouche') {
        if (!robotEn(s, v.l, v.c) && !obstacleEn(s, v.l, v.c)) {
          s.obstacles.set(cle(v.l, v.c), { type: 'bouche', l: v.l, c: v.c });
          nouveauGloub(s, s.niveau.bouchesType || 'base', v.l, v.c + 0.5, false);
          emettre(s, 'surgit', { l: v.l, x: v.c + 0.5, bouche: true });
        }
        continue;
      }
      const d = dome(s, v.l, v.c);
      if (d) { parer(s, d, 700); continue; }
      const r = robotEn(s, v.l, v.c);
      if (B.attaque === 'gel') {
        if (r) { r.gele = s.t + (B.gel || 10); emettre(s, 'gel', { l: v.l, c: v.c }); }
      } else {
        if (r) detruireRobot(s, r, 'rayon');
        emettre(s, 'rayon', { l: v.l, c: v.c });
      }
    }
    b.vise = [];
    b.attaque = s.t + B.periode;
  }
}

function bossVaincu(s) {
  s.boss.pv = 0;
  emettre(s, 'bossVaincu', { boss: s.boss.type });
  for (const g of s.gloubs) blesser(s, g, 99999, 'boss');
  s.vague = s.vagues.length;
}

// ---------- Fin de niveau ----------

export function defiReussi(s) {
  const [type, n] = s.niveau.defi;
  const st = s.stats;
  switch (type) {
    case 'aucunePerte': return st.perdus === 0;
    case 'maxRobots': return st.poses <= n;
    case 'sans': return !st.parType[n];
    case 'minCapteurs': return st.maxCapteurs >= n;
    case 'maxDepense': return st.depense <= n;
    case 'barriere': return st.minX >= n;
    case 'bouches': return st.bouches >= n;
    default: return false;
  }
}

export function etoiles(s) {
  if (s.fin !== 'victoire') return [false, false, false];
  return [true, s.stats.drones === 0, defiReussi(s)];
}

// Nombre total de Gloubs des vagues prévues du niveau.
export function totalGloubs(s) {
  return s.vagues.reduce((a, v) => a + v.g.length, 0);
}

// Avancement du niveau (0 à 1), pour la barre du bas : il suit les Gloubs vraiment vaincus (pas ceux qui
// viennent d'apparaître). Au niveau du boss, les vagues comptent pour 40 % et la vie du boss pour 60 %.
export function avancement(s) {
  if (s.fin === 'victoire') return 1;
  const n = totalGloubs(s) || 1;
  const vagues = Math.min(1, s.stats.vaincus / n);
  if (!s.niveau.boss) return Math.min(0.99, vagues);
  const boss = s.boss ? 1 - Math.max(0, s.boss.pv) / s.boss.pvMax : 0;
  return Math.min(0.99, vagues * 0.4 + boss * 0.6);
}

// Position (0 à 1) des drapeaux de grosses vagues sur la barre.
export function drapeaux(s) {
  const n = totalGloubs(s) || 1;
  const part = s.niveau.boss ? 0.4 : 1;
  const res = [];
  let avant = 0;
  s.vagues.forEach((v, k) => {
    if (v.grosse) res.push({ pos: (part * avant) / n, passe: k < s.vague });
    avant += v.g.length;
  });
  if (s.niveau.boss) res.push({ pos: 0.4, passe: s.bossVenu, boss: true });
  return res;
}
