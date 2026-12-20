// Rempart lunaire : le moteur du jeu, sans affichage.
// Pas fixe, hasard à graine : la même graine et les mêmes actions donnent la même partie.
// L'affichage lit l'état et la file `evenements` (tirs, impacts, morts…) pour les effets et les sons.

import { ROBOTS, GLOUBS, BOSS, NIVEAUX } from './donnees.js';

export const PAS = 1 / 30;
export const COLONNES = 9;
export const LIGNES = 5;
const VITESSE_TIR = 6;
const BORD_DROIT = 9.6; // au-delà : hors du terrain (côté vaisseau)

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
  if (r.production) r.production.valeur += 5 * cran('capteur');
  if (r.tir && id !== 'cryo') r.tir.degats = Math.round(r.tir.degats * (1 + 0.2 * cran('tourelle')));
  if (id === 'mur') r.pv = Math.round(r.pv * (1 + 0.4 * cran('mur')));
  if (id === 'mine') r.armement = Math.max(5, r.armement - 3 * cran('mine'));
  if (id === 'cryo') r.tir.lent += 3 * cran('cryo');
  return r;
}

function normaliserVagues(v) {
  return v.map((g) => (Array.isArray(g) ? { g, grosse: false } : g));
}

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
    grille: new Map(), robots: [], gloubs: [], tirs: [], cristaux: [], effets: [], evenements: [],
    drones: Array.from({ length: LIGNES }, (_, l) => niveau.lignes.includes(l)),
    vagues: normaliserVagues(niveau.vagues), vague: 0,
    prochaineVague: niveau.debut ?? 22, derniereVagueT: -99, pvVague: 0, idsVague: [], alerte: null,
    ciel: !tapis && niveau.ciel !== false ? 3 : Infinity,
    tapis: tapis ? { prochain: 1.5, max: 8 } : null,
    boss: null, bossVenu: !niveau.boss,
    aimant: !!am.aimant || !!options.ramassageAuto,
    stats: { poses: 0, parType: {}, perdus: 0, depense: 0, drones: 0, minX: COLONNES, maxCapteurs: 0, vaincus: 0 },
  };
  return s;
}

const cle = (l, c) => l * 16 + c;
const emettre = (s, type, d = {}) => s.evenements.push({ type, t: s.t, ...d });
export const robotEn = (s, l, c) => s.grille.get(cle(l, c));

// ---------- Actions du joueur ----------

export function peutPoser(s, i, l, c) {
  const carte = s.cartes[i];
  if (!carte || s.fin) return 'fini';
  const R = ROBOTS[carte.id];
  if (!s.niveau.lignes.includes(l) || c < 0 || c >= COLONNES) return 'case';
  if (carte.attente > 0) return 'recharge';
  if (!s.tapis && s.energie < R.cout) return 'energie';
  if (!R.instant && robotEn(s, l, c)) return 'occupe';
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
    s.effets.push({ type: 'meteore', l, c, fin: s.t + 0.9, degats: R.degats, zone: R.zone });
    emettre(s, 'meteore', { l, c });
    return null;
  }
  const r = {
    id: s.prochainId++, type: id, l, c, pv: R.pv, pvMax: R.pv, R, ne: s.t,
    cd: R.tir ? 0.4 + s.rng() * 0.6 : 0,
    prod: R.production ? R.production.premier : 0,
    arme: id === 'mine' ? s.t + R.armement : 0,
    second: -1,
  };
  s.grille.set(cle(l, c), r);
  s.robots.push(r);
  if (id === 'capteur') {
    const n = s.robots.filter((x) => x.type === 'capteur').length;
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
  if (k < 0 || s.cristaux[k].pris) return false;
  const x = s.cristaux[k];
  s.cristaux.splice(k, 1);
  s.energie += x.valeur;
  emettre(s, 'ramasse', { x: x.x, y: x.y, valeur: x.valeur });
  return true;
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

function nouveauGloub(s, type, l, x) {
  const G = GLOUBS[type];
  const g = {
    id: s.prochainId++, type, l, x, pv: G.pv, pvMax: G.pv,
    armure: G.armure ? G.armure.pv : 0, armureMax: G.armure ? G.armure.pv : 0,
    vitesse: G.vitesse, lentJusqua: 0, etourdi: 0, saut: null, aSaute: !G.saut,
    mange: null, ecrase: 0, phase: s.rng() * 6.28, ne: s.t,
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

function lancerGroupe(s, types, grosse) {
  let derniere = -1;
  const ids = [];
  types.forEach((type, k) => {
    const l = choisirLigne(s, derniere);
    derniere = l;
    const g = nouveauGloub(s, type, l, BORD_DROIT + 0.2 + (grosse ? k * 0.35 : s.rng() * 0.6));
    ids.push(g.id);
  });
  return ids;
}

export function blesser(s, g, degats, source) {
  if (g.pv <= 0) return;
  if (g.armure > 0) {
    const pris = Math.min(g.armure, degats);
    g.armure -= pris;
    degats -= pris;
    if (g.armure <= 0) {
      emettre(s, 'armure', { l: g.l, x: g.x, gloub: g.type, armure: GLOUBS[g.type].armure.type });
      if (GLOUBS[g.type].armure.type === 'trottinette') g.vitesse = 0.21;
    }
  }
  g.pv -= degats;
  g.touche = s.t;
  if (g.pv <= 0) {
    s.stats.vaincus++;
    emettre(s, 'mort', { l: g.l, x: g.x, gloub: g.type, source });
  }
}

function enAir(g) {
  return !!g.saut;
}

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
    s.ciel = s.t + 7 + s.rng() * 2.5;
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
    s.boss = { type: s.niveau.boss.type, pv: B.pv, pvMax: B.pv, renfort: s.t + 6, rayon: s.t + 12, seuils: [0.66, 0.33], vise: null, arrive: s.t };
    s.bossVenu = true;
    emettre(s, 'boss');
  }
  if (s.boss && s.boss.pv > 0) majBoss(s, dt);

  // Robots : capteurs, tourelles, mines.
  for (const r of [...s.robots]) {
    const R = r.R;
    if (R.production) {
      r.prod -= dt;
      if (r.prod <= 0) {
        r.prod = R.production.periode;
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
        const cible = s.gloubs.some((g) => g.l === r.l && g.pv > 0 && g.x >= r.c + 0.3 && g.x <= BORD_DROIT + 0.1)
          || (s.boss && s.boss.pv > 0 && s.t - s.boss.arrive > 2);
        if (cible) {
          r.cd = R.tir.periode;
          tirer(s, r);
          if (R.tir.nb === 2) r.second = 0.16;
        } else r.cd = 0.1;
      }
    }
    if (r.type === 'mine' && s.t >= r.arme) {
      const proies = s.gloubs.filter((g) => g.l === r.l && g.pv > 0 && !enAir(g) && g.x >= r.c + 0.2 && g.x <= r.c + 1.3);
      if (proies.length) {
        for (const g of s.gloubs) if (g.l === r.l && g.pv > 0 && g.x >= r.c - 0.3 && g.x <= r.c + 1.7) blesser(s, g, R.degats, 'mine');
        retirerRobot(s, r);
        emettre(s, 'explosion', { l: r.l, c: r.c, sorte: 'mine' });
      }
    }
  }

  // Tirs.
  for (let k = s.tirs.length - 1; k >= 0; k--) {
    const b = s.tirs[k];
    const avant = b.x;
    b.x += VITESSE_TIR * dt;
    let cible = null;
    for (const g of s.gloubs) {
      if (g.l !== b.l || g.pv <= 0 || enAir(g)) continue;
      if (g.x - 0.3 <= b.x && g.x + 0.3 >= avant && (!cible || g.x < cible.x)) cible = g;
    }
    if (cible) {
      blesser(s, cible, b.degats, 'tir');
      if (b.lent) cible.lentJusqua = s.t + b.lent;
      emettre(s, 'impact', { l: b.l, x: cible.x - 0.25, lent: !!b.lent, armure: cible.armure > 0 });
      s.tirs.splice(k, 1);
    } else if (b.x >= BORD_DROIT + 0.15 && s.boss && s.boss.pv > 0) {
      s.boss.pv -= b.degats;
      emettre(s, 'impactBoss', { l: b.l, x: b.x });
      s.tirs.splice(k, 1);
      if (s.boss.pv <= 0) bossVaincu(s);
    } else if (b.x > BORD_DROIT + 1) s.tirs.splice(k, 1);
  }

  // Effets à retardement (météores) et drones.
  for (let k = s.effets.length - 1; k >= 0; k--) {
    const e = s.effets[k];
    if (e.type === 'meteore' && s.t >= e.fin) {
      for (const g of s.gloubs) {
        if (g.pv > 0 && Math.abs(g.l - e.l) <= e.zone && g.x >= e.c - e.zone && g.x <= e.c + 1 + e.zone + 0.3) blesser(s, g, e.degats, 'meteore');
      }
      emettre(s, 'explosion', { l: e.l, c: e.c, sorte: 'meteore' });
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
    const lent = s.t < g.lentJusqua ? 0.5 : 1;
    if (g.saut) {
      const p = (s.t - g.saut.debut) / 0.8;
      g.x = g.saut.de + (g.saut.a - g.saut.de) * Math.min(1, p);
      if (p >= 1) { g.saut = null; g.vitesse = 0.21; }
      continue;
    }
    if (s.t < g.etourdi) continue;
    const r = robotDevant(s, g);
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
      if (g.armure > 0 && G.armure.type === 'trottinette') {
        g.armure = 0;
        g.vitesse = 0.21;
        g.etourdi = s.t + 1;
        emettre(s, 'armure', { l: g.l, x: g.x, gloub: g.type, armure: 'trottinette' });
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
        r.pv -= G.morsure * dt * lent;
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

function tirer(s, r) {
  const T = r.R.tir;
  s.tirs.push({ id: s.prochainId++, l: r.l, x: r.c + 0.8, degats: T.degats, lent: T.lent || 0, sorte: r.type });
  r.recul = s.t;
  emettre(s, 'tir', { l: r.l, c: r.c, robot: r.type });
}

function majBoss(s, dt) {
  const b = s.boss;
  const B = BOSS[b.type];
  const conf = s.niveau.boss;
  if (s.t >= b.renfort) {
    b.renfort = s.t + B.renfort;
    const n = 1 + Math.floor(s.rng() * 2);
    const types = Array.from({ length: n }, () => conf.renforts[Math.floor(s.rng() * conf.renforts.length)]);
    lancerGroupe(s, types, false);
    emettre(s, 'renfort');
  }
  while (b.seuils.length && b.pv / b.pvMax <= b.seuils[0]) {
    b.seuils.shift();
    const types = Array.from({ length: 6 }, () => conf.renfortsGros[Math.floor(s.rng() * conf.renfortsGros.length)]);
    lancerGroupe(s, types, true);
    emettre(s, 'alerte', { derniere: false, boss: true });
  }
  if (!b.vise && s.t >= b.rayon) {
    const cibles = s.robots.filter((r) => r.c >= 3).sort((a, c) => c.c - a.c);
    if (cibles.length) {
      const r = cibles[Math.floor(s.rng() * Math.min(4, cibles.length))];
      b.vise = { l: r.l, c: r.c, fin: s.t + B.alerteRayon };
      emettre(s, 'vise', { l: r.l, c: r.c });
    } else b.rayon = s.t + 3;
  }
  if (b.vise && s.t >= b.vise.fin) {
    const r = robotEn(s, b.vise.l, b.vise.c);
    if (r) detruireRobot(s, r, 'rayon');
    emettre(s, 'rayon', { l: b.vise.l, c: b.vise.c });
    b.vise = null;
    b.rayon = s.t + B.rayon;
  }
}

function bossVaincu(s) {
  s.boss.pv = 0;
  emettre(s, 'bossVaincu');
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
// viennent d'apparaître). Au niveau du boss, les vagues comptent pour 40 % et la vie du vaisseau pour 60 %.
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
