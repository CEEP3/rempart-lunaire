// Rempart lunaire : tous les dessins (robots, Gloubs, cristaux, décor), au canvas 2D, sans image.
// Chaque fonction dessine centrée sur (x, y) avec une taille de case `u` (en pixels).

const TAU = Math.PI * 2;

export function arrondi(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function ombre(ctx, x, y, u, l = 0.34) {
  ctx.fillStyle = 'rgba(10,14,30,.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + u * 0.32, u * l, u * 0.09, 0, 0, TAU);
  ctx.fill();
}

function oeil(ctx, x, y, r, regard = -1, couleur = '#5ff3ff') {
  ctx.fillStyle = '#132036';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = couleur;
  ctx.beginPath(); ctx.arc(x + regard * r * 0.15, y, r * 0.62, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.22, 0, TAU); ctx.fill();
}

function degrade(ctx, x, y, r, c1, c2) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.2);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  return g;
}

// ---------- Robots ----------

export function dessinerRobot(ctx, type, x, y, u, o = {}) {
  const t = o.t || 0;
  const bob = Math.sin(t * 2.4 + (o.phase || 0)) * u * 0.015;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (type !== 'mine') ombre(ctx, x, y, u);
  ctx.translate(x, y + bob);
  const recul = o.recul != null ? Math.max(0, 1 - (t - o.recul) / 0.18) : 0;
  switch (type) {
    case 'capteur': capteur(ctx, u, t, o); break;
    case 'tourelle': tourelle(ctx, u, recul, 1, '#ffb347', '#e07a1f'); break;
    case 'double': tourelle(ctx, u, recul, 2, '#c58bff', '#8a4fd8'); break;
    case 'cryo': tourelle(ctx, u, recul, 1, '#9be7ff', '#3aa7d8', true); break;
    case 'mur': mur(ctx, u, o.sante ?? 1); break;
    case 'mine': mine(ctx, u, t, o); break;
    case 'meteore': meteoreIcone(ctx, u, t); break;
  }
  if (o.mordu && t - o.mordu < 0.12) {
    ctx.fillStyle = 'rgba(255,80,80,.3)';
    ctx.beginPath(); ctx.ellipse(0, -u * 0.02, u * 0.3, u * 0.3, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function corpsRobot(ctx, u, c1, c2) {
  // Roues / chenille.
  ctx.fillStyle = '#3b4660';
  arrondi(ctx, -u * 0.3, u * 0.16, u * 0.6, u * 0.16, u * 0.08); ctx.fill();
  ctx.fillStyle = '#5b6886';
  for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(k * u * 0.19, u * 0.24, u * 0.055, 0, TAU); ctx.fill(); }
  // Corps rond.
  ctx.fillStyle = degrade(ctx, 0, -u * 0.02, u * 0.28, '#ffffff', '#c9d3e6');
  ctx.beginPath(); ctx.ellipse(0, -u * 0.02, u * 0.27, u * 0.24, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(40,52,80,.35)'; ctx.lineWidth = u * 0.02; ctx.stroke();
  // Bande de couleur.
  ctx.fillStyle = c1;
  ctx.beginPath(); ctx.ellipse(0, u * 0.08, u * 0.25, u * 0.09, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = c2;
  ctx.fillRect(-u * 0.25, u * 0.075, u * 0.5, u * 0.02);
}

function tourelle(ctx, u, recul, nb, c1, c2, glace) {
  const dx = -recul * u * 0.06;
  // Canon(s).
  for (let k = 0; k < nb; k++) {
    const oy = nb === 2 ? (k ? u * 0.07 : -u * 0.11) : -u * 0.04;
    ctx.fillStyle = '#4a5778';
    arrondi(ctx, u * 0.05 + dx, oy - u * 0.055, u * 0.36, u * 0.11, u * 0.04); ctx.fill();
    ctx.fillStyle = glace ? '#c9f4ff' : c1;
    arrondi(ctx, u * 0.33 + dx, oy - u * 0.07, u * 0.1, u * 0.14, u * 0.04); ctx.fill();
  }
  corpsRobot(ctx, u, c1, c2);
  // Visière.
  ctx.fillStyle = '#1d2a44';
  arrondi(ctx, -u * 0.17, -u * 0.13, u * 0.3, u * 0.13, u * 0.065); ctx.fill();
  oeil(ctx, -u * 0.07, -u * 0.065, u * 0.045, 1, glace ? '#b6f2ff' : '#5ff3ff');
  oeil(ctx, u * 0.05, -u * 0.065, u * 0.045, 1, glace ? '#b6f2ff' : '#5ff3ff');
  // Antenne.
  ctx.strokeStyle = '#7a86a3'; ctx.lineWidth = u * 0.018;
  ctx.beginPath(); ctx.moveTo(-u * 0.12, -u * 0.24); ctx.lineTo(-u * 0.17, -u * 0.36); ctx.stroke();
  ctx.fillStyle = c1;
  ctx.beginPath(); ctx.arc(-u * 0.17, -u * 0.37, u * 0.035, 0, TAU); ctx.fill();
  if (glace) {
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = u * 0.015;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(u * 0.13 + Math.cos(a) * u * 0.05, u * 0.12 + Math.sin(a) * u * 0.05);
      ctx.lineTo(u * 0.13 - Math.cos(a) * u * 0.05, u * 0.12 - Math.sin(a) * u * 0.05);
      ctx.stroke();
    }
  }
}

function capteur(ctx, u, t, o) {
  const pret = o.pret || 0; // 0..1 : la prochaine récolte approche
  // Mât.
  ctx.fillStyle = '#7a86a3';
  ctx.fillRect(-u * 0.025, -u * 0.18, u * 0.05, u * 0.3);
  corpsRobot(ctx, u * 0.75, '#ffd54a', '#e6a700');
  // Panneau incliné.
  ctx.save();
  ctx.translate(0, -u * 0.25);
  ctx.rotate(-0.18 + Math.sin(t * 0.8 + (o.phase || 0)) * 0.05);
  ctx.fillStyle = '#d9dfeb';
  arrondi(ctx, -u * 0.34, -u * 0.12, u * 0.68, u * 0.24, u * 0.04); ctx.fill();
  const g = ctx.createLinearGradient(-u * 0.3, -u * 0.1, u * 0.3, u * 0.1);
  g.addColorStop(0, '#2b5fd9'); g.addColorStop(0.5, '#4a8bff'); g.addColorStop(1, '#2048a8');
  ctx.fillStyle = g;
  ctx.fillRect(-u * 0.31, -u * 0.095, u * 0.62, u * 0.19);
  ctx.strokeStyle = 'rgba(200,225,255,.6)'; ctx.lineWidth = u * 0.012;
  for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-u * 0.31 + k * u * 0.155, -u * 0.095); ctx.lineTo(-u * 0.31 + k * u * 0.155, u * 0.095); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-u * 0.31, 0); ctx.lineTo(u * 0.31, 0); ctx.stroke();
  // Reflet qui passe.
  const p = (t * 0.35 + (o.phase || 0)) % 1.6 - 0.3;
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath();
  ctx.moveTo(-u * 0.31 + p * u * 0.62, -u * 0.095);
  ctx.lineTo(-u * 0.31 + (p + 0.12) * u * 0.62, -u * 0.095);
  ctx.lineTo(-u * 0.31 + (p + 0.02) * u * 0.62, u * 0.095);
  ctx.lineTo(-u * 0.31 + (p - 0.1) * u * 0.62, u * 0.095);
  ctx.fill();
  if (pret > 0.85) {
    ctx.fillStyle = `rgba(120,240,255,${(pret - 0.85) * 3})`;
    ctx.fillRect(-u * 0.31, -u * 0.095, u * 0.62, u * 0.19);
  }
  ctx.restore();
  oeil(ctx, -u * 0.06, -u * 0.04, u * 0.035, 1);
  oeil(ctx, u * 0.05, -u * 0.04, u * 0.035, 1);
}

function mur(ctx, u, sante) {
  const pierres = [
    [-0.2, 0.17, 0.2, 0.15], [0.03, 0.18, 0.22, 0.14], [0.24, 0.17, 0.15, 0.15],
    [-0.12, 0.0, 0.22, 0.17], [0.12, 0.0, 0.2, 0.17],
    [-0.02, -0.18, 0.24, 0.17], [-0.2, -0.17, 0.12, 0.13], [0.2, -0.16, 0.13, 0.13],
  ];
  pierres.forEach(([px, py, rx, ry], k) => {
    if (sante < 0.34 && k >= 5) return;
    ctx.fillStyle = degrade(ctx, px * u, py * u, rx * u, '#d6d2c8', k % 2 ? '#8d887f' : '#7e7a72');
    ctx.beginPath(); ctx.ellipse(px * u, py * u, rx * u, ry * u, (k % 3 - 1) * 0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(50,45,40,.35)'; ctx.lineWidth = u * 0.015; ctx.stroke();
  });
  // Visage (sympathique).
  const fy = sante < 0.34 ? 0.02 : -0.05;
  oeil(ctx, -u * 0.08, fy * u, u * 0.045, 1, '#ffd54a');
  oeil(ctx, u * 0.09, fy * u, u * 0.045, 1, '#ffd54a');
  if (sante < 0.67) {
    ctx.strokeStyle = 'rgba(40,30,25,.7)'; ctx.lineWidth = u * 0.02;
    ctx.beginPath(); ctx.moveTo(-u * 0.2, -u * 0.05); ctx.lineTo(-u * 0.1, u * 0.06); ctx.lineTo(-u * 0.16, u * 0.16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(u * 0.2, u * 0.02); ctx.lineTo(u * 0.12, u * 0.12); ctx.stroke();
  }
}

function mine(ctx, u, t, o) {
  const arme = o.arme == null ? 1 : o.arme; // 0..1
  if (arme < 1) {
    // En train de s'enterrer : petite foreuse qui tourne.
    ctx.fillStyle = 'rgba(60,55,50,.45)';
    ctx.beginPath(); ctx.ellipse(0, u * 0.25, u * 0.3, u * 0.08, 0, 0, TAU); ctx.fill();
    const h = (1 - arme) * u * 0.22;
    ctx.fillStyle = '#5b6886';
    arrondi(ctx, -u * 0.14, u * 0.2 - h - u * 0.12, u * 0.28, u * 0.14 + h * 0.4, u * 0.05); ctx.fill();
    ctx.fillStyle = '#ff6b5a';
    ctx.beginPath(); ctx.arc(0, u * 0.2 - h - u * 0.06, u * 0.04, 0, TAU); ctx.fill();
    for (let k = 0; k < 3; k++) {
      const a = t * 9 + k * 2.1;
      ctx.fillStyle = 'rgba(180,170,150,.8)';
      ctx.beginPath(); ctx.arc(Math.cos(a) * u * 0.22, u * 0.22 + Math.sin(a * 1.3) * u * 0.03, u * 0.025, 0, TAU); ctx.fill();
    }
    // Jauge.
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(-u * 0.2, u * 0.34, u * 0.4, u * 0.05);
    ctx.fillStyle = '#ffd54a'; ctx.fillRect(-u * 0.2, u * 0.34, u * 0.4 * arme, u * 0.05);
  } else {
    ctx.fillStyle = 'rgba(60,55,50,.5)';
    ctx.beginPath(); ctx.ellipse(0, u * 0.22, u * 0.3, u * 0.1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = degrade(ctx, 0, u * 0.17, u * 0.22, '#9aa6c4', '#3e4a68');
    ctx.beginPath(); ctx.ellipse(0, u * 0.18, u * 0.24, u * 0.1, 0, Math.PI, TAU); ctx.fill();
    const cl = Math.sin(t * 6) > 0;
    ctx.fillStyle = cl ? '#ff4d4d' : '#7a1d1d';
    ctx.beginPath(); ctx.arc(0, u * 0.1, u * 0.045, 0, TAU); ctx.fill();
    if (cl) {
      ctx.fillStyle = 'rgba(255,77,77,.25)';
      ctx.beginPath(); ctx.arc(0, u * 0.1, u * 0.12, 0, TAU); ctx.fill();
    }
  }
}

function meteoreIcone(ctx, u, t) {
  ctx.strokeStyle = 'rgba(255,170,60,.8)'; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    ctx.lineWidth = u * (0.07 - k * 0.018);
    ctx.beginPath(); ctx.moveTo(u * (0.05 + k * 0.05), -u * (0.05 + k * 0.03)); ctx.lineTo(u * (0.32 + k * 0.03), -u * (0.32 - k * 0.02)); ctx.stroke();
  }
  ctx.fillStyle = degrade(ctx, -u * 0.03, u * 0.04, u * 0.2, '#c4a07a', '#5d4330');
  ctx.beginPath(); ctx.arc(-u * 0.03, u * 0.05, u * 0.18, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(60,40,25,.6)';
  ctx.beginPath(); ctx.arc(-u * 0.08, u * 0.02, u * 0.04, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(u * 0.04, u * 0.1, u * 0.03, 0, TAU); ctx.fill();
}

// ---------- Gloubs ----------

const TEINTES = {
  base: ['#a6f07a', '#4fae3a'],
  casque: ['#a6f07a', '#4fae3a'],
  sauteur: ['#dcb6ff', '#8f56dd'],
  bouclier: ['#a8e2ff', '#3c8fd0'],
  trottinette: ['#ffc1e0', '#e0559a'],
  grand: ['#7fd06e', '#2f7a2c'],
};

export function dessinerGloub(ctx, g, x, y, u, t, o = {}) {
  const type = g.type;
  const echelle = type === 'grand' ? 1.5 : 1;
  const r = u * 0.27 * echelle;
  const [c1, c2] = TEINTES[type];
  const lent = o.lent;
  const mange = o.mange;
  const ph = g.phase || 0;
  const marche = o.immobile ? 0 : Math.sin(t * 7 + ph);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  // Ombre.
  ctx.fillStyle = 'rgba(10,14,30,.35)';
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.32, r * 1.05, u * 0.08 * echelle, 0, 0, TAU); ctx.fill();
  let by = y + u * 0.1 - r * 0.55;
  if (o.saut != null) by -= Math.sin(Math.PI * o.saut) * u * 0.9;
  if (type === 'trottinette' && o.armure) {
    // Trottinette.
    ctx.strokeStyle = '#3d4a66'; ctx.lineWidth = u * 0.04; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - u * 0.3, y + u * 0.24); ctx.lineTo(x + u * 0.25, y + u * 0.24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - u * 0.27, y + u * 0.24); ctx.lineTo(x - u * 0.33, y - u * 0.22); ctx.stroke();
    ctx.strokeStyle = '#ff8fc7'; ctx.lineWidth = u * 0.05;
    ctx.beginPath(); ctx.moveTo(x - u * 0.41, y - u * 0.22); ctx.lineTo(x - u * 0.25, y - u * 0.22); ctx.stroke();
    ctx.fillStyle = '#20283a';
    for (const wx of [-0.27, 0.22]) { ctx.beginPath(); ctx.arc(x + wx * u, y + u * 0.27, u * 0.06, 0, TAU); ctx.fill(); }
    by -= u * 0.06;
  }
  if (type === 'sauteur' && o.saut == null) {
    // Ressorts.
    ctx.strokeStyle = '#6a4aa8'; ctx.lineWidth = u * 0.025;
    for (const sx of [-0.1, 0.1]) {
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) ctx.lineTo(x + sx * u + (k % 2 ? 1 : -1) * u * 0.04, y + u * 0.08 + k * u * 0.035);
      ctx.stroke();
    }
    by -= u * 0.04;
  }
  // Corps gélatineux qui ondule.
  const squash = 1 + marche * 0.05 + (mange ? Math.sin(t * 14) * 0.06 : 0);
  ctx.fillStyle = degrade(ctx, x, by, r, c1, c2);
  const corps = new Path2D();
  const n = 14;
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * TAU;
    const w = 1 + Math.sin(a * 3 + t * 5 + ph) * 0.045;
    const px = x + Math.cos(a) * r * w / squash;
    const py = by + Math.sin(a) * r * w * squash * (Math.sin(a) > 0 ? 1.05 : 1);
    k ? corps.lineTo(px, py) : corps.moveTo(px, py);
  }
  corps.closePath(); ctx.fill(corps);
  ctx.strokeStyle = 'rgba(20,60,20,.25)'; ctx.lineWidth = u * 0.015; ctx.stroke(corps);
  // Petits pieds.
  if (!(type === 'trottinette' && o.armure)) {
    ctx.fillStyle = c2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(x + s * r * 0.45 + marche * s * u * 0.03, by + r * 1.0, r * 0.22, r * 0.13, 0, 0, TAU); ctx.fill();
    }
  }
  // Bulles dans la gelée.
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.arc(x + r * 0.35, by + r * 0.35, r * 0.09, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.15, by + r * 0.55, r * 0.05, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath(); ctx.ellipse(x - r * 0.35, by - r * 0.45, r * 0.22, r * 0.12, -0.5, 0, TAU); ctx.fill();
  // Yeux (regardent à gauche, vers la base).
  const ey = by - r * 0.15;
  for (const [ex, er] of [[-0.38, 0.27], [0.05, 0.22]]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + ex * r, ey, er * r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b1e2b';
    ctx.beginPath(); ctx.arc(x + ex * r - er * r * 0.35, ey + er * r * 0.1, er * r * 0.5, 0, TAU); ctx.fill();
  }
  if (type === 'grand') {
    ctx.strokeStyle = '#1d4a1c'; ctx.lineWidth = u * 0.04; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - r * 0.65, ey - r * 0.38); ctx.lineTo(x - r * 0.15, ey - r * 0.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - r * 0.08, ey - r * 0.32); ctx.lineTo(x + r * 0.28, ey - r * 0.4); ctx.stroke();
    // Antenne tordue.
    ctx.strokeStyle = c2; ctx.lineWidth = u * 0.03;
    ctx.beginPath(); ctx.moveTo(x + r * 0.1, by - r * 0.95); ctx.quadraticCurveTo(x + r * 0.4, by - r * 1.4, x + r * 0.05, by - r * 1.5); ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.arc(x + r * 0.05, by - r * 1.5, u * 0.05, 0, TAU); ctx.fill();
  } else if (type === 'base' || type === 'trottinette') {
    ctx.strokeStyle = c2; ctx.lineWidth = u * 0.022;
    ctx.beginPath(); ctx.moveTo(x - r * 0.1, by - r * 0.95); ctx.lineTo(x - r * 0.25, by - r * 1.35); ctx.stroke();
    ctx.fillStyle = c1;
    ctx.beginPath(); ctx.arc(x - r * 0.25, by - r * 1.38, u * 0.035, 0, TAU); ctx.fill();
  }
  // Bouche.
  ctx.fillStyle = '#3a1630';
  const ouv = mange ? (Math.sin(t * 14) * 0.5 + 0.5) * 0.22 + 0.05 : 0.06;
  ctx.beginPath(); ctx.ellipse(x - r * 0.3, by + r * 0.3, r * 0.2, r * ouv, 0, 0, TAU); ctx.fill();
  // Casque.
  if (o.armure && type === 'casque') {
    const s = o.armure;
    ctx.fillStyle = degrade(ctx, x, by - r * 0.6, r, '#ffc04d', '#e08a00');
    ctx.beginPath(); ctx.ellipse(x, by - r * 0.62, r * 0.82, r * 0.55, 0, Math.PI, TAU); ctx.fill();
    ctx.fillRect(x - r * 1.0, by - r * 0.66, r * 2.0, r * 0.14);
    ctx.fillStyle = '#fff3';
    ctx.fillRect(x - r * 0.12, by - r * 1.15, r * 0.24, r * 0.5);
    if (s < 0.6) {
      ctx.strokeStyle = '#6b3d00'; ctx.lineWidth = u * 0.018;
      ctx.beginPath(); ctx.moveTo(x - r * 0.4, by - r * 1.0); ctx.lineTo(x - r * 0.2, by - r * 0.8); ctx.lineTo(x - r * 0.35, by - r * 0.7); ctx.stroke();
    }
    if (s < 0.3) {
      ctx.beginPath(); ctx.moveTo(x + r * 0.3, by - r * 1.05); ctx.lineTo(x + r * 0.15, by - r * 0.75); ctx.stroke();
    }
  }
  // Bouclier (devant, à gauche).
  if (o.armure && type === 'bouclier') {
    const s = o.armure;
    const sx = x - r * 1.05, sy = by - r * 0.3;
    ctx.fillStyle = degrade(ctx, sx, sy, r, '#e3e9f5', '#7f8cab');
    arrondi(ctx, sx - r * 0.28, sy - r * 0.95, r * 0.5, r * 1.95, r * 0.12); ctx.fill();
    ctx.strokeStyle = '#4d5875'; ctx.lineWidth = u * 0.02; ctx.stroke();
    ctx.fillStyle = '#4d5875';
    for (const ry of [-0.7, 0, 0.7]) { ctx.beginPath(); ctx.arc(sx - r * 0.03, sy + ry * r, r * 0.05, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(sx - r * 0.25, sy - r * 0.35, r * 0.44, r * 0.12);
    if (s < 0.6) {
      ctx.strokeStyle = '#2b3247'; ctx.lineWidth = u * 0.02;
      ctx.beginPath(); ctx.moveTo(sx - r * 0.2, sy - r * 0.8); ctx.lineTo(sx, sy - r * 0.4); ctx.lineTo(sx - r * 0.15, sy); ctx.stroke();
    }
    if (s < 0.3) {
      ctx.beginPath(); ctx.moveTo(sx + r * 0.15, sy + r * 0.2); ctx.lineTo(sx - r * 0.1, sy + r * 0.6); ctx.lineTo(sx + r * 0.05, sy + r * 0.9); ctx.stroke();
    }
  }
  // Ralenti : givre bleu (sur le corps seulement).
  if (lent) {
    ctx.fillStyle = 'rgba(120,200,255,.42)';
    ctx.fill(corps);
    ctx.fillStyle = 'rgba(230,250,255,.9)';
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + ph;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.8, by + Math.sin(a) * r * 0.8, u * 0.022, 0, TAU); ctx.fill();
    }
  }
  // Touché : éclair blanc.
  if (o.touche) {
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fill(corps);
  }
  ctx.restore();
}

// ---------- Cristaux, tirs ----------

export function dessinerCristal(ctx, x, y, u, t, alpha = 1) {
  const p = 1 + Math.sin(t * 5) * 0.06;
  const r = u * 0.17 * p;
  ctx.save();
  ctx.globalAlpha = alpha;
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  halo.addColorStop(0, 'rgba(120,240,255,.55)');
  halo.addColorStop(1, 'rgba(120,240,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2) * 0.15);
  const face = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([a, b], k) => (k ? ctx.lineTo(a * r, b * r) : ctx.moveTo(a * r, b * r))); ctx.fill(); };
  face([[0, -1.25], [0.75, -0.35], [0, 0], [-0.75, -0.35]], '#d8fdff');
  face([[-0.75, -0.35], [0, 0], [0, 1.25], [-0.6, 0.45]], '#5fd8f0');
  face([[0.75, -0.35], [0.6, 0.45], [0, 1.25], [0, 0]], '#2ba6cf');
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = u * 0.012;
  ctx.beginPath(); ctx.moveTo(0, -1.25 * r); ctx.lineTo(0.75 * r, -0.35 * r); ctx.lineTo(0.6 * r, 0.45 * r); ctx.lineTo(0, 1.25 * r); ctx.lineTo(-0.6 * r, 0.45 * r); ctx.lineTo(-0.75 * r, -0.35 * r); ctx.closePath(); ctx.stroke();
  // Étincelle.
  const e = (t * 0.7) % 1;
  if (e < 0.25) {
    ctx.fillStyle = `rgba(255,255,255,${1 - e * 4})`;
    ctx.beginPath(); ctx.moveTo(r * 0.4, -r * 1.1); ctx.lineTo(r * 0.46, -r * 0.8); ctx.lineTo(r * 0.75, -r * 0.74); ctx.lineTo(r * 0.46, -r * 0.68); ctx.lineTo(r * 0.4, -r * 0.4); ctx.lineTo(r * 0.34, -r * 0.68); ctx.lineTo(r * 0.05, -r * 0.74); ctx.lineTo(r * 0.34, -r * 0.8); ctx.fill();
  }
  ctx.restore();
}

export function dessinerTir(ctx, x, y, u, sorte) {
  const glace = sorte === 'cryo';
  const c = glace ? ['#ffffff', '#8fe3ff', 'rgba(120,210,255,0)'] : sorte === 'double' ? ['#fff', '#d6a6ff', 'rgba(170,100,255,0)'] : ['#fff', '#8dff9a', 'rgba(80,255,140,0)'];
  const r = u * 0.1;
  const trainee = ctx.createLinearGradient(x - u * 0.45, y, x, y);
  trainee.addColorStop(0, c[2]);
  trainee.addColorStop(1, c[1]);
  ctx.fillStyle = trainee;
  ctx.beginPath(); ctx.moveTo(x - u * 0.45, y); ctx.lineTo(x, y - r * 0.7); ctx.lineTo(x, y + r * 0.7); ctx.fill();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
  g.addColorStop(0, c[0]); g.addColorStop(0.4, c[1]); g.addColorStop(1, c[2]);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, TAU); ctx.fill();
}

// ---------- Drone balai, vaisseau-mère ----------

export function dessinerDrone(ctx, x, y, u, t, actif) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3 + y) * u * 0.03);
  // Balai devant (à droite).
  ctx.fillStyle = '#d9b26a';
  ctx.fillRect(u * 0.12, -u * 0.02, u * 0.18, u * 0.04);
  ctx.fillStyle = '#b8873a';
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath(); ctx.moveTo(u * 0.28, k * u * 0.018); ctx.lineTo(u * 0.4, k * u * 0.04); ctx.lineTo(u * 0.4, k * u * 0.04 + u * 0.02); ctx.fill();
  }
  ctx.fillStyle = actif ? degrade(ctx, 0, 0, u * 0.16, '#fff', '#ffb347') : degrade(ctx, 0, 0, u * 0.16, '#e5ecf8', '#9aa8c5');
  ctx.beginPath(); ctx.ellipse(0, 0, u * 0.17, u * 0.12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1d2a44';
  arrondi(ctx, -u * 0.08, -u * 0.06, u * 0.16, u * 0.06, u * 0.03); ctx.fill();
  ctx.fillStyle = actif ? '#ff5f5f' : '#5ff3ff';
  ctx.beginPath(); ctx.arc(u * 0.03, -u * 0.03, u * 0.018, 0, TAU); ctx.fill();
  // Hélices.
  ctx.strokeStyle = 'rgba(200,215,240,.8)'; ctx.lineWidth = u * 0.015;
  const a = t * 40;
  for (const hx of [-0.1, 0.1]) {
    ctx.beginPath(); ctx.ellipse(hx * u, -u * 0.13, u * 0.08 * Math.abs(Math.cos(a)), u * 0.015, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

export function dessinerVaisseau(ctx, x, y, u, h, t, sante) {
  // Grand vaisseau posé sur le bord droit, sur toute la hauteur du terrain (h).
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.2) * u * 0.06);
  const w = u * 1.15;
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(u * 0.1, h * 0.04, w * 0.9, h * 0.5, 0, 0, TAU); ctx.fill();
  const g = ctx.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, '#5c3d8f'); g.addColorStop(0.5, '#8d63d6'); g.addColorStop(1, '#3b2466');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.75, h * 0.48, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2a1850'; ctx.lineWidth = u * 0.04; ctx.stroke();
  // Hublot géant avec un œil.
  ctx.fillStyle = degrade(ctx, -w * 0.15, 0, w * 0.4, '#b9ffd0', '#2fae6a');
  ctx.beginPath(); ctx.ellipse(-w * 0.18, 0, w * 0.32, h * 0.16, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-w * 0.25, 0, u * 0.28, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1b1e2b';
  ctx.beginPath(); ctx.arc(-w * 0.32 + Math.sin(t) * u * 0.04, Math.cos(t * 0.7) * u * 0.08, u * 0.14, 0, TAU); ctx.fill();
  // Lumières qui clignotent.
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI / 2 + (k / 8) * Math.PI;
    const on = Math.floor(t * 4 + k) % 3 === 0;
    ctx.fillStyle = on ? '#ffe066' : '#6f5a1e';
    ctx.beginPath(); ctx.arc(Math.cos(a + Math.PI) * w * 0.62, Math.sin(a) * h * 0.4, u * 0.06, 0, TAU); ctx.fill();
  }
  if (sante < 0.5) {
    ctx.fillStyle = 'rgba(40,30,30,.5)';
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(w * 0.15 * ((k % 2) * 2 - 1), (k - 1.5) * h * 0.18, u * 0.12, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

// ---------- Décor ----------

export function hasardFixe(n) {
  let a = n * 9301 + 49297;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
}

export function dessinerDecor(ctx, L, W, H, lignes, t0 = 0) {
  const { cs, fx, fy } = L;
  const r = hasardFixe(7);
  // Espace.
  const ciel = ctx.createLinearGradient(0, 0, 0, H);
  ciel.addColorStop(0, '#070b1f'); ciel.addColorStop(1, '#141a3a');
  ctx.fillStyle = ciel; ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 160; k++) {
    const x = r() * W, y = r() * H, s = r();
    ctx.fillStyle = `rgba(255,255,255,${0.3 + s * 0.6})`;
    ctx.fillRect(x, y, s > 0.9 ? 2 : 1, s > 0.9 ? 2 : 1);
  }
  // La Terre, au loin.
  const ex = W - cs * 0.9, ey = fy + cs * 5.55, er = cs * 0.55;
  if (ey + er < H + er) {
    const g = ctx.createRadialGradient(ex - er * 0.4, ey - er * 0.4, er * 0.1, ex, ey, er);
    g.addColorStop(0, '#9ed2ff'); g.addColorStop(0.6, '#2f6fd1'); g.addColorStop(1, '#173e86');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(90,190,110,.85)';
    ctx.beginPath(); ctx.ellipse(ex - er * 0.2, ey - er * 0.1, er * 0.35, er * 0.22, 0.6, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + er * 0.35, ey + er * 0.3, er * 0.2, er * 0.14, -0.3, 0, TAU); ctx.fill();
  }
  // Sol lunaire : bande qui dépasse un peu du terrain.
  const sol = ctx.createLinearGradient(0, fy - cs * 0.3, 0, fy + cs * 5.3);
  sol.addColorStop(0, '#5d6274'); sol.addColorStop(1, '#4a4f60');
  ctx.fillStyle = sol;
  arrondi(ctx, fx - cs * 1.05, fy - cs * 0.22, cs * 10.9, cs * 5.44, cs * 0.3); ctx.fill();
  // Cases.
  for (let l = 0; l < 5; l++) {
    const ouvert = lignes.includes(l);
    for (let c = 0; c < 9; c++) {
      const x = fx + c * cs, y = fy + l * cs;
      const clair = (l + c) % 2 === 0;
      ctx.fillStyle = ouvert ? (clair ? '#a3a8b8' : '#959aab') : (clair ? '#585d6e' : '#525768');
      ctx.fillRect(x, y, cs + 0.5, cs + 0.5);
      // Petits cratères et cailloux.
      const rr = hasardFixe(l * 31 + c * 7 + 3);
      const nb = Math.floor(rr() * 3);
      for (let k = 0; k < nb; k++) {
        const cx = x + cs * (0.15 + rr() * 0.7), cy = y + cs * (0.15 + rr() * 0.7), cr = cs * (0.04 + rr() * 0.08);
        ctx.fillStyle = 'rgba(40,44,60,.22)';
        ctx.beginPath(); ctx.ellipse(cx, cy, cr, cr * 0.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.12)';
        ctx.beginPath(); ctx.ellipse(cx, cy + cr * 0.25, cr * 0.8, cr * 0.4, 0, 0, Math.PI); ctx.fill();
      }
    }
    if (!ouvert) {
      ctx.strokeStyle = 'rgba(255,200,60,.18)'; ctx.lineWidth = cs * 0.06;
      ctx.save();
      ctx.beginPath(); ctx.rect(fx, fy + l * cs, cs * 9, cs); ctx.clip();
      for (let k = -2; k < 20; k++) { ctx.beginPath(); ctx.moveTo(fx + k * cs * 0.6, fy + l * cs + cs); ctx.lineTo(fx + k * cs * 0.6 + cs, fy + l * cs); ctx.stroke(); }
      ctx.restore();
    }
  }
  // Ombre douce sur les bords.
  ctx.strokeStyle = 'rgba(20,24,40,.35)'; ctx.lineWidth = cs * 0.04;
  ctx.strokeRect(fx, fy, cs * 9, cs * 5);
  // La base, à gauche : dôme et piste des drones.
  const bx = fx - cs * 0.95;
  ctx.fillStyle = '#39405a';
  arrondi(ctx, bx, fy - cs * 0.1, cs * 0.85, cs * 5.2, cs * 0.2); ctx.fill();
  ctx.fillStyle = '#2b3148';
  for (let l = 0; l < 5; l++) {
    arrondi(ctx, bx + cs * 0.12, fy + l * cs + cs * 0.18, cs * 0.6, cs * 0.64, cs * 0.12); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,90,.35)';
    ctx.fillRect(bx + cs * 0.12, fy + l * cs + cs * 0.78, cs * 0.6, cs * 0.04);
    ctx.fillStyle = '#2b3148';
  }
  // Zone d'arrivée des Gloubs (droite) : sol un peu plus sombre.
  const arr = ctx.createLinearGradient(fx + cs * 9, 0, fx + cs * 9.8, 0);
  arr.addColorStop(0, 'rgba(60,40,90,0)'); arr.addColorStop(1, 'rgba(60,40,90,.35)');
  ctx.fillStyle = arr; ctx.fillRect(fx + cs * 9, fy - cs * 0.22, cs * 0.85, cs * 5.44);
}
