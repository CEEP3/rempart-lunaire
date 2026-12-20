// Un joueur robot pour vérifier l'équilibre : il joue chaque niveau sans écran.
// « malin » joue raisonnablement (sans amélioration de l'atelier) ; « paresseux » ne pose que des tourelles.

import { creerPartie, avancer, poser, robotEn, peutPoser, etoiles, COLONNES } from '../js/moteur.js';
import { ROBOTS, GLOUBS } from '../js/donnees.js';

function menace(s, l, x = 9.9) {
  return s.gloubs.filter((g) => g.l === l && g.x < x).reduce((a, g) => a + g.pv + g.armure, 0);
}
function puissance(s, l) {
  return s.robots.filter((r) => r.l === l && r.R.tir).reduce((a, r) => a + (r.R.tir.nb || 1) + (r.R.tir.lent ? 0.6 : 0), 0);
}
function idx(s, id) {
  return s.cartes.findIndex((c) => c.id === id);
}
function essayer(s, id, l, c) {
  const i = idx(s, id);
  if (i < 0) return false;
  return poser(s, i, l, c) === null;
}
function libre(s, l, cols) {
  return cols.find((c) => !robotEn(s, l, c));
}

function decider(s, style) {
  const L = s.niveau.lignes;
  const capteurs = s.robots.filter((r) => r.type === 'capteur').length;
  const voulus = L.length === 1 ? 0 : L.length <= 3 ? 6 : 10;
  const malin = style === 'malin';
  const tireurs = malin ? ['double', 'cryo', 'tourelle'] : ['tourelle'];
  const posTir = malin ? [1, 2, 3, 4, 0, 5] : [0, 1, 2, 3, 4, 5];
  const poserTireur = (l) => {
    const c = libre(s, l, posTir);
    if (c === undefined) return false;
    for (const id of tireurs) {
      if (id === 'cryo' && s.robots.some((r) => r.l === l && r.type === 'cryo')) continue;
      if (essayer(s, id, l, c)) return true;
    }
    return false;
  };
  const danger = L.map((l) => ({ l, m: menace(s, l), p: puissance(s, l) }))
    .sort((a, b) => (b.m / (b.p + 0.5)) - (a.m / (a.p + 0.5)));

  // 1. Urgence : une ligne attaquée sans assez de tireurs.
  const urgence = danger.find((d) => d.p * 300 < menace(s, d.l, malin ? 8 : 9.9) && d.m > 0);
  if (malin) {
    // Météore sur un groupe ou un Grand Gloub proche.
    for (const g of s.gloubs) {
      if (g.x > 8.5) continue;
      const voisins = s.gloubs.filter((h) => Math.abs(h.l - g.l) <= 1 && Math.abs(h.x - g.x) < 1.5).length;
      if ((g.type === 'grand' && g.x < 7) || voisins >= 4 || (g.x < 2.5 && urgence && g.l === urgence.l)) {
        if (essayer(s, 'meteore', g.l, Math.max(0, Math.min(COLONNES - 1, Math.floor(g.x - 0.6))))) return;
      }
    }
    // Mine bien en avance devant un Grand Gloub (ou un Gloub dans une ligne en urgence).
    const proies = s.gloubs.filter((g) => g.x < 9.5 && g.type === 'grand')
      .sort((a, b) => (b.type === 'grand') - (a.type === 'grand') || a.x - b.x);
    for (const g of proies) {
      const lent = s.t < g.lentJusqua ? 0.5 : 1;
      const c = Math.floor(g.x - (ROBOTS.mine.armement + 1.5) * g.vitesse * lent - 0.6);
      if (c >= 2 && c < COLONNES && !robotEn(s, g.l, c) && essayer(s, 'mine', g.l, c)) return;
    }
    // Mur devant une ligne dangereuse déjà armée, ou contre les sauteurs et trottinettes.
    for (const d of danger) {
      const rapide = s.gloubs.some((g) => g.l === d.l && (g.type === 'sauteur' || g.type === 'trottinette' || g.type === 'grand'));
      if ((d.m > 1000 || rapide) && d.p >= 1 && !s.robots.some((r) => r.l === d.l && r.type === 'mur')) {
        const c = libre(s, d.l, [6, 5, 7]);
        if (c !== undefined && essayer(s, 'mur', d.l, c)) return;
      }
    }
  }
  if (urgence) {
    if (poserTireur(urgence.l)) return;
    if (malin && urgence.p === 0) return; // on garde l'énergie pour cette ligne
  }
  // 2. Capteurs.
  if (capteurs < voulus && idx(s, 'capteur') >= 0) {
    const l = L.map((l) => ({ l, n: s.robots.filter((r) => r.l === l && r.type === 'capteur').length }))
      .sort((a, b) => a.n - b.n)[0].l;
    const c = libre(s, l, [0, 1]);
    if (c !== undefined && essayer(s, 'capteur', l, c)) return;
    if (s.t < 90 && s.energie < 150) return;
  }
  // 3. Renforcer la ligne la plus faible (jusqu'à 4 tireurs par ligne).
  const faible = L.slice().sort((a, b) => puissance(s, a) - puissance(s, b))[0];
  if (puissance(s, faible) < (malin ? 4 : 3)) poserTireur(faible);
}

function deciderTapis(s) {
  if (!s.cartes.length) return;
  const L = s.niveau.lignes;
  const danger = L.map((l) => ({ l, m: menace(s, l), p: puissance(s, l) }))
    .sort((a, b) => (b.m / (b.p + 0.5)) - (a.m / (a.p + 0.5)));
  for (let i = 0; i < s.cartes.length; i++) {
    const id = s.cartes[i].id;
    for (const d of danger) {
      let cols;
      if (id === 'mur') cols = [6, 5, 7];
      else if (id === 'mine') {
        const g = s.gloubs.filter((g) => g.l === d.l && g.x < 9.5).sort((a, b) => a.x - b.x)[0];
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
      const parL = s.niveau.lignes.map((l) => s.robots.filter((r) => r.l === l).map((r) => r.type[0] + r.c).join(',')).join(' / ');
      console.log(`t${s.t.toFixed(0)} E${s.energie} cartes ${s.cartes.map((c) => c.id + ':' + c.attente.toFixed(0)).join(' ')} | ${parL} | gloubs ${s.gloubs.map((g) => g.type[0] + g.l + '@' + g.x.toFixed(1)).join(' ')}`);
    }
  }
}
