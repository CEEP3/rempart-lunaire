// Rempart lunaire : petits sons fabriqués avec WebAudio (aucun fichier son).

let ctx = null;
let actif = true;
const derniers = {};

export function activerSon(oui) { actif = oui; }
export function sonActif() { return actif; }

export function reveillerSon() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

function bip({ f = 440, f2, duree = 0.12, type = 'sine', vol = 0.12, attaque = 0.005, delai = 0 }) {
  const t = ctx.currentTime + delai;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + duree);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + duree + 0.02);
}

function bruit({ duree = 0.3, vol = 0.2, filtre = 800, delai = 0 }) {
  const t = ctx.currentTime + delai;
  const n = Math.floor(ctx.sampleRate * duree);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filtre;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

const SONS = {
  tir: () => bip({ f: 620, f2: 380, duree: 0.07, type: 'square', vol: 0.03 }),
  impact: () => bip({ f: 180, f2: 90, duree: 0.06, type: 'triangle', vol: 0.06 }),
  armure: () => { bip({ f: 900, f2: 500, duree: 0.12, type: 'square', vol: 0.05 }); bruit({ duree: 0.1, vol: 0.08, filtre: 3000 }); },
  mort: () => { bip({ f: 300, f2: 60, duree: 0.25, type: 'sine', vol: 0.12 }); bip({ f: 520, f2: 200, duree: 0.12, vol: 0.05, delai: 0.03 }); },
  ramasse: () => { bip({ f: 880, duree: 0.08, vol: 0.07 }); bip({ f: 1320, duree: 0.12, vol: 0.06, delai: 0.06 }); },
  pose: () => { bip({ f: 220, f2: 330, duree: 0.1, type: 'triangle', vol: 0.1 }); bruit({ duree: 0.12, vol: 0.06, filtre: 600 }); },
  refus: () => bip({ f: 160, duree: 0.12, type: 'square', vol: 0.05 }),
  explosion: () => { bruit({ duree: 0.6, vol: 0.35, filtre: 500 }); bip({ f: 90, f2: 30, duree: 0.5, vol: 0.2 }); },
  meteore: () => bip({ f: 1200, f2: 200, duree: 0.85, type: 'sawtooth', vol: 0.03 }),
  drone: () => { bip({ f: 300, f2: 900, duree: 0.4, type: 'sawtooth', vol: 0.06 }); bruit({ duree: 0.8, vol: 0.08, filtre: 1500 }); },
  alerte: () => { for (let k = 0; k < 3; k++) bip({ f: 520, f2: 700, duree: 0.25, type: 'square', vol: 0.05, delai: k * 0.32 }); },
  robotDetruit: () => bruit({ duree: 0.25, vol: 0.12, filtre: 1200 }),
  clic: () => bip({ f: 700, duree: 0.05, type: 'triangle', vol: 0.05 }),
  achat: () => [523, 659, 784].forEach((f, k) => bip({ f, duree: 0.15, vol: 0.07, delai: k * 0.07 })),
  victoire: () => [523, 659, 784, 1047, 784, 1047].forEach((f, k) => bip({ f, duree: 0.22, type: 'triangle', vol: 0.09, delai: k * 0.12 })),
  defaite: () => [392, 330, 262, 196].forEach((f, k) => bip({ f, duree: 0.35, type: 'triangle', vol: 0.08, delai: k * 0.22 })),
  boss: () => { bip({ f: 70, f2: 50, duree: 1.4, type: 'sawtooth', vol: 0.08 }); bip({ f: 140, f2: 100, duree: 1.4, type: 'square', vol: 0.03 }); },
  rayon: () => bip({ f: 1500, f2: 100, duree: 0.4, type: 'sawtooth', vol: 0.06 }),
  vise: () => bip({ f: 1000, duree: 0.08, type: 'square', vol: 0.04 }),
  etoile: () => bip({ f: 1200, f2: 1800, duree: 0.2, vol: 0.08 }),
};

// Joue un son (au plus une fois tous les `ecart` secondes pour les sons répétés).
export function jouer(nom, ecart = 0.04) {
  if (!actif || !ctx || !SONS[nom]) return;
  const t = ctx.currentTime;
  if (derniers[nom] && t - derniers[nom] < ecart) return;
  derniers[nom] = t;
  try { SONS[nom](); } catch { /* son indisponible */ }
}
