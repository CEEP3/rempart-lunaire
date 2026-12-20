// Un joueur robot pour vérifier l'équilibre : il joue chaque niveau sans écran.
// « malin » joue raisonnablement (sans amélioration de l'atelier) ; « paresseux » ne pose que des tourelles.

import { creerPartie, avancer, poser, robotEn, obstacleEn, etoiles, COLONNES } from '../js/moteur.js';
import { ROBOTS, GLOUBS, BOSS } from '../js/donnees.js';

const METAL = ['casque', 'bouclier', 'cuirasse'];
const TIREURS = ['laser', 'double', 'tri', 'cryo', 'tourelle', 'perforant', 'catapulte'];

// Les Gloubs d'un niveau (vagues et renforts du boss).
export function gloubsDuNiveau(n) {
  const t = new Set();
  for (const v of n.vagues) for (const g of (Array.isArray(v) ? v : v.g)) t.add(g);
  if (n.boss) [...n.boss.renforts, ...n.boss.renfortsGros].forEach((g) => t.add(g));
  return t;
}

// Les cartes qu'un joueur raisonnable choisirait parmi celles qu'il a, pour ce niveau.
export function choisirCartes(n, dispo, places) {
  const types = gloubsDuNiveau(n);
  const a = (f) => [...types].some((g) => f(GLOUBS[g]));
  const vol = a((G) => G.vol);
  const metal = a((G) => METAL.includes(G.armure?.type));
  const gros = a((G) => G.ecrase);
  const B = n.boss ? BOSS[n.boss.type] : null;
  const voulu = [
    n.nuit ? 'pile' : 'capteur', 'tourelle',
    vol ? 'tri' : null, vol ? 'souffleur' : null,
    n.bouches || B?.attaque === 'bouche' ? 'foreuse' : null,
    n.pluie || (B && B.attaque !== 'bouche') ? 'dome' : null,
    'laser', 'double', metal ? 'aimant' : null, gros ? 'mine' : null, 'perforant',
    'cryo', 'mur', 'meteore', 'mine', 'pile', 'catapulte', 'torche',
  ];
  const res = [];
  for (const id of voulu) if (id && dispo.includes(id) && !res.includes(id) && res.length < places) res.push(id);
  return res;
}

const dps = (R) => (R.tir.degats / R.tir.periode / 14.2) * (R.tir.nb || 1) * (R.tir.rayon ? 1.4 : 1) + (R.tir.lent ? 0.6 : 0);
const couvre = (r, l) => (r.R.tir.tri ? Math.abs(r.l - l) <= 1 : r.l === l);

function menace(s, l, x = 9.9, vol = false) {
  return s.gloubs.filter((g) => g.l === l && g.x < x && !g.sous && !!g.vol === vol).reduce((a, g) => a + g.pv + g.armure, 0);
}
function puissance(s, l) {
  return s.robots.filter((r) => r.R.tir && couvre(r, l)).reduce((a, r) => a + dps(r.R), 0);
}
function puissanceAir(s, l) {
  return s.robots.filter((r) => r.R.tir?.antiAerien && couvre(r, l)).length;
}
const idx = (s, id) => s.cartes.findIndex((c) => c.id === id);
function essayer(s, id, l, c) {
  const i = idx(s, id);
  if (i < 0) return false;
  return poser(s, i, l, c) === null;
}
const libre = (s, l, cols) => cols.find((c) => c >= 0 && c < COLONNES && !robotEn(s, l, c) && !obstacleEn(s, l, c));
const pret = (s, id) => {
  const c = s.cartes[idx(s, id)];
  return c && c.attente <= 0 && s.energie >= ROBOTS[id].cout;
};

function decider(s, style) {
  const L = s.niveau.lignes;
  const malin = style === 'malin';
  const producteurs = s.robots.filter((r) => r.R.production).length;
  const voulus = L.length === 1 ? 0 : L.length <= 3 ? 6 : s.niveau.nuit ? 13 : 10;
  const tireurs = malin ? TIREURS.filter((id) => idx(s, id) >= 0) : ['tourelle'];
  // Contre les mineurs (qui ressortent près de la base), un tireur en première colonne.
  const mineurs = malin && gloubsDuNiveau(s.niveau).has('mineur');
  const posTir = mineurs ? [0, 3, 4, 2, 5] : malin ? [1, 2, 3, 4, 0, 5] : [0, 1, 2, 3, 4, 5];
  const poserTireur = (l) => {
    const c = libre(s, l, posTir);
    if (c === undefined) return false;
    const deja = s.robots.filter((r) => r.l === l && r.R.tir).length;
    const ordre = deja >= 2 && tireurs.includes('perforant') ? ['perforant', ...tireurs] : tireurs;
    for (const id of ordre) {
      if (id === 'cryo' && s.robots.some((r) => r.l === l && r.type === 'cryo')) continue;
      if (id === 'tri' && s.robots.some((r) => r.type === 'tri' && Math.abs(r.l - l) <= 1)) continue;
      if (id === 'catapulte' && s.robots.some((r) => r.l === l && r.type === 'catapulte')) continue;
      if (essayer(s, id, l, c)) return true;
    }
    return false;
  };
  const danger = L.map((l) => ({ l, m: menace(s, l), p: puissance(s, l) }))
    .sort((a, b) => (b.m / (b.p + 0.5)) - (a.m / (a.p + 0.5)));
  const urgence = danger.find((d) => d.p * 300 < menace(s, d.l, malin ? 8 : 9.9) && d.m > 0);

  if (malin) {
    // Volants : souffleur s'ils approchent, tri-canon pour couvrir le couloir.
    const volants = s.gloubs.filter((g) => g.vol && g.pv > 0);
    if (volants.some((g) => g.x < 3) || volants.filter((g) => g.x < 7).length >= 3) {
      if (essayer(s, 'souffleur', L[0], 0)) return;
    }
    for (const l of L) {
      if (menace(s, l, 9.9, true) > 0 && puissanceAir(s, l) === 0) {
        const lt = l === 0 && L.includes(1) ? 1 : l === 4 && L.includes(3) ? 3 : l;
        const c = libre(s, lt, [2, 1, 3, 4]);
        if (c !== undefined && essayer(s, 'tri', lt, c)) return;
        if (volants.some((g) => g.l === l && g.x < 6.5) && idx(s, 'tri') >= 0) return; // on garde l'énergie
      }
    }
    // Bouches de gelée : la foreuse.
    for (const o of s.obstacles.values()) if (o.type === 'bouche' && essayer(s, 'foreuse', o.l, o.c)) return;
    // Météore sur un groupe ou un gros Gloub proche.
    for (const g of s.gloubs) {
      if (g.x > 8.5 || g.sous) continue;
      const voisins = s.gloubs.filter((h) => Math.abs(h.l - g.l) <= 1 && Math.abs(h.x - g.x) < 1.5).length;
      if ((GLOUBS[g.type].ecrase && g.x < 7) || voisins >= 4 || (g.x < 2.5 && urgence && g.l === urgence.l)) {
        if (essayer(s, 'meteore', g.l, Math.max(0, Math.min(COLONNES - 1, Math.floor(g.x - 0.6))))) return;
      }
    }
    // Mine bien en avance devant un gros Gloub.
    for (const g of s.gloubs.filter((g) => g.x < 9.5 && GLOUBS[g.type].ecrase).sort((a, b) => a.x - b.x)) {
      const lent = s.t < g.lentJusqua ? 0.5 : 1;
      const c = Math.floor(g.x - (ROBOTS.mine.armement + 1.5) * g.vitesse * lent - 0.6);
      if (c >= 2 && libre(s, g.l, [c]) !== undefined && essayer(s, 'mine', g.l, c)) return;
    }
    // Dômes contre la pluie et les boss, aimants contre le métal.
    if ((s.niveau.pluie || s.niveau.boss) && idx(s, 'dome') >= 0 && s.t > 30) {
      for (const l of [1, 3].filter((l) => L.includes(l))) {
        if (!s.robots.some((r) => r.type === 'dome' && Math.abs(r.l - l) <= 1)) {
          const c = libre(s, l, [2, 3, 1]);
          if (c !== undefined && essayer(s, 'dome', l, c)) return;
        }
      }
    }
    if (idx(s, 'aimant') >= 0 && s.gloubs.some((g) => g.armure > 0 && METAL.includes(GLOUBS[g.type].armure?.type))) {
      for (const l of [1, 3].filter((l) => L.includes(l))) {
        if (puissance(s, l) >= 2 && !s.robots.some((r) => r.type === 'aimant' && Math.abs(r.l - l) <= 1)) {
          const c = libre(s, l, [3, 4, 2]);
          if (c !== undefined && essayer(s, 'aimant', l, c)) return;
        }
      }
    }
    // Mur devant une ligne dangereuse déjà armée, ou contre les Gloubs rapides.
    for (const d of danger) {
      const rapide = s.gloubs.some((g) => g.l === d.l && !g.vol && (g.vitesse > 0.3 || GLOUBS[g.type].ecrase));
      if ((d.m > 1000 || rapide) && d.p >= 1 && !s.robots.some((r) => r.l === d.l && r.type === 'mur')) {
        const c = libre(s, d.l, [6, 5, 7]);
        if (c !== undefined && essayer(s, 'mur', d.l, c)) return;
      }
    }
    // Torche devant les tireurs d'une ligne dangereuse.
    for (const d of danger) {
      if (d.m > 600 && !s.robots.some((r) => r.l === d.l && r.type === 'torche')) {
        const c = libre(s, d.l, [5, 4, 6]);
        if (c !== undefined && essayer(s, 'torche', d.l, c)) return;
      }
    }
  }
  if (urgence) {
    if (poserTireur(urgence.l)) return;
    if (malin && urgence.p === 0) return; // on garde l'énergie pour cette ligne
  }
  // Producteurs.
  const prod = s.niveau.nuit ? ['pile', 'capteur'] : ['capteur', 'pile'];
  if (producteurs < voulus && prod.some((id) => idx(s, id) >= 0)) {
    const l = L.map((l) => ({ l, n: s.robots.filter((r) => r.l === l && r.R.production).length }))
      .sort((a, b) => a.n - b.n)[0].l;
    const c = libre(s, l, mineurs ? [1, 2] : [0, 1]);
    if (c !== undefined) for (const id of prod) if (essayer(s, id, l, c)) return;
    if (s.t < 90 && s.energie < 150) return;
  }
  // Renforcer la ligne la plus faible.
  const faible = L.slice().sort((a, b) => puissance(s, a) - puissance(s, b))[0];
  if (puissance(s, faible) < (malin ? 4 : 3)) poserTireur(faible);
}

function deciderTapis(s) {
  if (!s.cartes.length) return;
  const L = s.niveau.lignes;
  const danger = L.map((l) => ({ l, m: menace(s, l) + 2 * menace(s, l, 9.9, true), p: puissance(s, l) }))
    .sort((a, b) => (b.m / (b.p + 0.5)) - (a.m / (a.p + 0.5)));
  for (let i = 0; i < s.cartes.length; i++) {
    const id = s.cartes[i].id;
    if (id === 'foreuse') {
      const o = [...s.obstacles.values()].find((o) => o.type === 'bouche');
      if (o && poser(s, i, o.l, o.c) === null) return;
      continue;
    }
    for (const d of danger) {
      let cols;
      if (id === 'mur') cols = [6, 5, 7];
      else if (id === 'torche') cols = [5, 4, 6];
      else if (id === 'dome') cols = [2, 3];
      else if (id === 'mine') {
        const g = s.gloubs.filter((g) => g.l === d.l && g.x < 9.5 && !g.vol).sort((a, b) => a.x - b.x)[0];
        if (!g) continue;
        cols = [Math.floor(g.x - 3.5)].filter((c) => c >= 2);
      } else cols = [0, 1, 2, 3, 4];
      const c = libre(s, d.l, cols);
      if (c !== undefined && poser(s, i, d.l, c) === null) return;
    }
  }
}

export function jouer(niveau, { style = 'malin', graine = 1, ameliorations = {}, cartes } = {}) {
  const s = creerPartie(niveau, { graine, ameliorations, cartes, ramassageAuto: true });
  let prochaine = 0;
  while (!s.fin && s.t < 900) {
    avancer(s, 1 / 30);
    s.evenements.length = 0;
    if (s.t >= prochaine) {
      prochaine = s.t + 0.5;
      if (s.tapis) deciderTapis(s); else decider(s, style);
    }
  }
  return { fin: s.fin, t: Math.round(s.t), etoiles: etoiles(s), stats: s.stats, drones: s.stats.drones };
}

export function tracer(niveau, cartes, graine = 1) {
  const s = creerPartie(niveau, { graine, cartes, ramassageAuto: true });
  let prochaine = 0, p = 0;
  while (!s.fin && s.t < 900) {
    avancer(s, 1 / 30);
    for (const e of s.evenements) if (['drone', 'robotDetruit', 'vague', 'defaite'].includes(e.type)) console.log(e.t.toFixed(0), e.type, JSON.stringify(e));
    s.evenements.length = 0;
    if (s.t >= prochaine) { prochaine = s.t + 0.5; s.tapis ? deciderTapis(s) : decider(s, 'malin'); }
    if (s.t >= p) {
      p += 15;
      const parL = s.niveau.lignes.map((l) => s.robots.filter((r) => r.l === l).map((r) => r.type.slice(0, 2) + r.c).join(',')).join(' / ');
      console.log(`t${s.t.toFixed(0)} E${s.energie} | ${parL} | gloubs ${s.gloubs.map((g) => g.type.slice(0, 2) + g.l + '@' + g.x.toFixed(1)).join(' ')}`);
    }
  }
}
