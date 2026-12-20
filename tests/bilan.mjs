// Bilan d'équilibre : node tests/bilan.mjs
import { NIVEAUX } from '../js/donnees.js';
import { jouer } from './joueur-robot.mjs';
export function cartesDispo(i) {
  const c = ['tourelle'];
  for (let k = 0; k < i; k++) if (NIVEAUX[k].gain) c.push(NIVEAUX[k].gain);
  return c.slice(0, 7);
}
if (import.meta.url.endsWith(process.argv[1]?.split('/').pop())) {
  NIVEAUX.forEach((n, i) => {
    const r = [1, 2, 3].map((g) => jouer(n, { graine: g, cartes: cartesDispo(i) }));
    const p = [1, 2].map((g) => jouer(n, { graine: g, style: 'paresseux', cartes: cartesDispo(i) }));
    console.log(n.id.padEnd(5), 'malin', r.map((x) => `${x.fin[0]}${x.t}s d${x.drones} ${x.etoiles.map(Number).join('')} min${x.stats.minX.toFixed(1)} p${x.stats.poses}`).join(' | '),
      '  paresseux', p.map((x) => `${x.fin[0]} d${x.drones}`).join(' '));
  });
}
