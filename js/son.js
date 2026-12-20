// Rempart lunaire : petits sons fabriqués avec WebAudio (aucun fichier son).

let ctx = null;
let sortieSons = null; // volume des bruitages
let sortieMusique = null; // volume de la musique
let volSons = 0.8, volMusique = 0.5;
const derniers = {};

export function reglerVolumes(sons, musique) {
  volSons = sons; volMusique = musique;
  if (sortieSons) sortieSons.gain.setTargetAtTime(volSons, ctx.currentTime, 0.05);
  if (sortieMusique) sortieMusique.gain.setTargetAtTime(volMusique * 0.55, ctx.currentTime, 0.05);
}
export function volumes() { return { sons: volSons, musique: volMusique }; }

export function reveillerSon() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sortieSons = ctx.createGain(); sortieSons.gain.value = volSons; sortieSons.connect(ctx.destination);
      sortieMusique = ctx.createGain(); sortieMusique.gain.value = volMusique * 0.55; sortieMusique.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

function bip({ f = 440, f2, duree = 0.12, type = 'sine', vol = 0.12, attaque = 0.005, delai = 0, sortie = sortieSons, quand }) {
  const t = (quand ?? ctx.currentTime) + delai;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + duree);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(sortie);
  o.start(t);
  o.stop(t + duree + 0.02);
}

function bruit({ duree = 0.3, vol = 0.2, filtre = 800, delai = 0, sortie = sortieSons, quand, passeHaut }) {
  const t = (quand ?? ctx.currentTime) + delai;
  const n = Math.floor(ctx.sampleRate * duree);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = passeHaut ? 'highpass' : 'lowpass';
  f.frequency.value = passeHaut || filtre;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(sortie);
  src.start(t);
}

const SONS = {
  tir: () => { const f = 560 + Math.random() * 120; bip({ f, f2: f * 0.6, duree: 0.06, type: 'triangle', vol: 0.035 }); },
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
  souffle: () => { bruit({ duree: 0.9, vol: 0.2, filtre: 900 }); bip({ f: 200, f2: 500, duree: 0.7, type: 'sine', vol: 0.05 }); },
  surgit: () => { bruit({ duree: 0.3, vol: 0.12, filtre: 400 }); bip({ f: 120, f2: 240, duree: 0.2, type: 'triangle', vol: 0.06 }); },
  gel: () => { bip({ f: 2000, f2: 1200, duree: 0.3, type: 'sine', vol: 0.06 }); bip({ f: 2600, duree: 0.15, vol: 0.04, delai: 0.08 }); },
  pare: () => bip({ f: 600, f2: 900, duree: 0.18, type: 'triangle', vol: 0.08 }),
  saut: () => bip({ f: 400, f2: 800, duree: 0.12, type: 'sine', vol: 0.05 }),
};

// Joue un son (au plus une fois tous les `ecart` secondes pour les sons répétés).
export function jouer(nom, ecart = 0.04) {
  if (!ctx || volSons <= 0 || !SONS[nom]) return;
  const t = ctx.currentTime;
  if (derniers[nom] && t - derniers[nom] < ecart) return;
  derniers[nom] = t;
  try { SONS[nom](); } catch { /* son indisponible */ }
}

// ---------- Musique (fabriquée en direct) ----------
// Une boucle spatiale en ré mineur : nappe, arpège, basse ; batterie pendant les grosses vagues et le boss.
// intensité : 0 = menus, 1 = partie calme, 2 = grosse vague ou boss.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
const ACCORDS = [[50, 53, 57, 62], [46, 50, 53, 58], [53, 57, 60, 65], [48, 52, 55, 60]]; // Rém, Sib, Fa, Do
const ARPEGE = [0, 1, 2, 3, 2, 1, 3, 2];
let musique = null;

export function demarrerMusique(intensite = 0) {
  if (!ctx) return;
  if (musique) { musique.intensite = intensite; return; }
  musique = { intensite, pas: 0, prochain: ctx.currentTime + 0.1 };
  musique.minuteur = setInterval(planifier, 50);
}
export function intensiteMusique(n) { if (musique) musique.intensite = n; }
export function arreterMusique() {
  if (!musique) return;
  clearInterval(musique.minuteur);
  musique = null;
}

function planifier() {
  if (!musique || !ctx || ctx.state !== 'running') return;
  const m = musique;
  const tempo = m.intensite === 2 ? 118 : m.intensite === 1 ? 92 : 76;
  const croche = 60 / tempo / 2;
  while (m.prochain < ctx.currentTime + 0.25) {
    if (volMusique > 0) jouerPas(m, m.pas, m.prochain, croche);
    m.prochain += croche;
    m.pas = (m.pas + 1) % 64;
  }
}

function jouerPas(m, p, t, croche) {
  const sortie = sortieMusique;
  const accord = ACCORDS[Math.floor(p / 16) % 4];
  // Nappe : au début de chaque accord (16 croches).
  if (p % 16 === 0) {
    const d = croche * 16;
    for (const n of accord.slice(0, 3)) {
      bip({ f: NOTE(n), duree: d, type: 'sine', vol: 0.045, attaque: d * 0.3, quand: t, sortie });
      bip({ f: NOTE(n) * 1.004, duree: d, type: 'triangle', vol: 0.02, attaque: d * 0.35, quand: t, sortie });
    }
  }
  // Arpège.
  if (m.intensite >= 1 || p % 2 === 0) {
    const n = accord[ARPEGE[p % 8]] + 12;
    bip({ f: NOTE(n), duree: croche * 1.6, type: 'triangle', vol: m.intensite ? 0.04 : 0.028, quand: t, sortie });
  }
  // Basse.
  if (m.intensite >= 1 && p % 4 === 0) bip({ f: NOTE(accord[0] - 12), duree: croche * 3, type: 'sine', vol: 0.09, quand: t, sortie });
  // Batterie pendant les grosses vagues.
  if (m.intensite === 2) {
    if (p % 4 === 0) bip({ f: 120, f2: 40, duree: 0.18, type: 'sine', vol: 0.16, quand: t, sortie });
    if (p % 4 === 2) bruit({ duree: 0.05, vol: 0.05, passeHaut: 6000, quand: t, sortie });
    if (p % 8 === 4) bruit({ duree: 0.14, vol: 0.07, filtre: 2500, quand: t, sortie });
  }
}
