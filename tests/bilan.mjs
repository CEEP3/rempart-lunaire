// Bilan d'équilibre : node tests/bilan.mjs [premier-id]
import { NIVEAUX } from '../js/donnees.js';
import { jouer, choisirCartes } from './joueur-robot.mjs';

// Les cartes du joueur robot au niveau i : tout ce qu'il a gagné avant, choisi pour ce niveau.
// Emplacements : 6 au chapitre 1, puis un de plus par chapitre (achetés à l'atelier), 9 au plus.
export function cartesDispo(i) {
  const dispo = ['tourelle'];
  for (let k = 0; k < i; k++) if (NIVEAUX[k].gain) dispo.push(NIVEAUX[k].gain);
  const chapitre = Number(NIVEAUX[i].id[0]);
  if (chapitre === 1) return dispo.slice(0, 7);
  return choisirCartes(NIVEAUX[i], dispo, Math.min(9, 6 + chapitre - 1));
}

// Améliorations de l'atelier qu'un joueur a pu acheter en arrivant dans chaque chapitre
// (environ 125 pièces par niveau gagné avec ses étoiles, sans compter les parties rejouées).
const AMELIORATIONS = [
  {},
  { energie: 1, capteur: 1, tourelle: 1 },
  { energie: 2, capteur: 1, tourelle: 1, mur: 1, cryo: 1, aimant: 1 },
  { energie: 2, capteur: 2, tourelle: 2, mur: 1, mine: 1, cryo: 1, aimant: 1 },
  { energie: 3, capteur: 2, tourelle: 2, mur: 2, mine: 1, cryo: 2, aimant: 1 },
];
export const ameliorations = (i) => AMELIORATIONS[Number(NIVEAUX[i].id[0]) - 1];
export const options = (i, graine, style = 'malin') => ({ graine, style, cartes: cartesDispo(i), ameliorations: ameliorations(i) });

if (import.meta.url.endsWith(process.argv[1]?.split('/').pop())) {
  const depuis = Math.max(0, NIVEAUX.findIndex((n) => n.id === process.argv[2]));
  const jusqua = process.argv[3] ? NIVEAUX.findIndex((n) => n.id === process.argv[3]) : NIVEAUX.length - 1;
  NIVEAUX.forEach((n, i) => {
    if (i < depuis || i > jusqua) return;
    const r = [1, 2, 3].map((g) => jouer(n, options(i, g)));
    const p = [1, 2].map((g) => jouer(n, options(i, g, 'paresseux')));
    console.log(n.id.padEnd(5), 'malin', r.map((x) => `${x.fin[0]}${x.t}s d${x.drones} ${x.etoiles.map(Number).join('')} min${x.stats.minX.toFixed(1)} p${x.stats.poses}`).join(' | '),
      '  paresseux', p.map((x) => `${x.fin[0]} d${x.drones}`).join(' '));
  });
}
