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
  const tremble = o.mordu && t - o.mordu < 0.15 ? (Math.random() - 0.5) * u * 0.05 : 0;
  ctx.translate(x + tremble, y + bob - (o.saute || 0));
  const recul = o.recul != null ? Math.max(0, 1 - (t - o.recul) / 0.18) : 0;
  switch (type) {
    case 'capteur': capteur(ctx, u, t, o); break;
    case 'tourelle': tourelle(ctx, u, recul, 1, '#ffb347', '#e07a1f'); break;
    case 'double': tourelle(ctx, u, recul, 2, '#c58bff', '#8a4fd8'); break;
    case 'cryo': tourelle(ctx, u, recul, 1, '#9be7ff', '#3aa7d8', true); break;
    case 'mur': mur(ctx, u, o.sante ?? 1); break;
    case 'mine': mine(ctx, u, t, o); break;
    case 'meteore': meteoreIcone(ctx, u, t); break;
    case 'pile': pile(ctx, u, t, o); break;
    case 'perforant': tourelle(ctx, u, recul, 1, '#ff7eb6', '#c2427e', false, { long: 1.15, anneaux: true }); break;
    case 'laser': tourelle(ctx, u, recul, 1, '#ff5a5a', '#b81f2f', false, { long: 1.3, epais: 1.35, lueur: '#ff9a9a' }); break;
    case 'tri': tourelle(ctx, u, recul, 3, '#5ff0c8', '#1f9c80'); break;
    case 'torche': tourelle(ctx, u, recul, 1, '#ffa14d', '#d0571a', false, { long: 0.6, epais: 1.6, flamme: t }); break;
    case 'catapulte': catapulte(ctx, u, recul); break;
    case 'aimant': aimantRobot(ctx, u, t); break;
    case 'dome': domeRobot(ctx, u, t, o.sante ?? 1); break;
    case 'foreuse': foreuseIcone(ctx, u, t); break;
    case 'souffleur': souffleurIcone(ctx, u, t); break;
  }
  if (o.gele) {
    // Gelé par le boss : un bloc de glace.
    ctx.fillStyle = 'rgba(170,225,255,.55)';
    arrondi(ctx, -u * 0.36, -u * 0.42, u * 0.72, u * 0.74, u * 0.08); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = u * 0.02; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u * 0.25, -u * 0.32); ctx.lineTo(-u * 0.1, -u * 0.36); ctx.moveTo(u * 0.12, u * 0.1); ctx.lineTo(u * 0.26, -u * 0.05); ctx.stroke();
  }
  if (o.sante != null && o.sante < 0.55 && !['mur', 'mine', 'dome'].includes(type)) {
    ctx.strokeStyle = 'rgba(30,30,40,.75)'; ctx.lineWidth = u * 0.018;
    ctx.beginPath(); ctx.moveTo(-u * 0.18, -u * 0.18); ctx.lineTo(-u * 0.08, -u * 0.05); ctx.lineTo(-u * 0.15, u * 0.05); ctx.stroke();
    ctx.fillStyle = 'rgba(40,40,50,.35)';
    ctx.beginPath(); ctx.ellipse(u * 0.1, u * 0.02, u * 0.08, u * 0.05, 0.4, 0, TAU); ctx.fill();
    if (((t * 2.3 + (o.phase || 0) * 0.37) % 1) < 0.1) {
      ctx.fillStyle = '#ffe066';
      for (let k = 0; k < 4; k++) { const a = k * 1.6 + t * 9; ctx.fillRect(-u * 0.08 + Math.cos(a) * u * 0.06, -u * 0.05 + Math.sin(a) * u * 0.06, u * 0.025, u * 0.025); }
    }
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

function tourelle(ctx, u, recul, nb, c1, c2, glace, opt = {}) {
  const dx = -recul * u * 0.06;
  const lg = opt.long || 1, ep = opt.epais || 1;
  // Canon(s).
  for (let k = 0; k < nb; k++) {
    const oy = nb === 3 ? (k - 1) * u * 0.11 - u * 0.04 : nb === 2 ? (k ? u * 0.07 : -u * 0.11) : -u * 0.04;
    ctx.save();
    if (nb === 3) { ctx.translate(u * 0.05, oy); ctx.rotate((k - 1) * 0.28); ctx.translate(-u * 0.05, -oy); }
    ctx.fillStyle = '#4a5778';
    arrondi(ctx, u * 0.05 + dx, oy - u * 0.055 * ep, u * 0.36 * lg, u * 0.11 * ep, u * 0.04); ctx.fill();
    ctx.fillStyle = glace ? '#c9f4ff' : c1;
    arrondi(ctx, u * (0.05 + 0.28 * lg) + dx, oy - u * 0.07 * ep, u * 0.1, u * 0.14 * ep, u * 0.04); ctx.fill();
    if (opt.anneaux) {
      ctx.fillStyle = c2;
      for (const ax of [0.17, 0.27]) ctx.fillRect(u * ax * lg + dx, oy - u * 0.065, u * 0.035, u * 0.13);
    }
    if (opt.lueur) {
      const g = ctx.createRadialGradient(u * (0.15 + 0.28 * lg) + dx, oy, 0, u * (0.15 + 0.28 * lg) + dx, oy, u * 0.14);
      g.addColorStop(0, opt.lueur); g.addColorStop(1, 'rgba(255,120,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(u * (0.15 + 0.28 * lg) + dx, oy, u * 0.14, 0, TAU); ctx.fill();
    }
    if (opt.flamme != null) {
      const f = 0.8 + Math.sin(opt.flamme * 23) * 0.2;
      ctx.fillStyle = 'rgba(120,200,255,.8)';
      ctx.beginPath(); ctx.ellipse(u * (0.2 + 0.28 * lg) + dx, oy, u * 0.05 * f, u * 0.035, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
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

function pile(ctx, u, t, o) {
  corpsRobot(ctx, u * 0.78, '#9cff6a', '#4fae3a');
  // Le cœur de la pile : un cylindre de verre avec une boule d'énergie qui pulse.
  const p = 0.75 + Math.sin(t * 4 + (o.phase || 0)) * 0.25 + (o.pret > 0.85 ? 0.3 : 0);
  ctx.fillStyle = '#5b6886';
  arrondi(ctx, -u * 0.13, -u * 0.44, u * 0.26, u * 0.06, u * 0.03); ctx.fill();
  arrondi(ctx, -u * 0.13, -u * 0.16, u * 0.26, u * 0.06, u * 0.03); ctx.fill();
  ctx.fillStyle = 'rgba(190,255,200,.35)';
  ctx.fillRect(-u * 0.11, -u * 0.39, u * 0.22, u * 0.24);
  const g = ctx.createRadialGradient(0, -u * 0.27, 0, 0, -u * 0.27, u * 0.13 * p);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#b6ff7a'); g.addColorStop(1, 'rgba(120,255,90,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -u * 0.27, u * 0.13 * p, 0, TAU); ctx.fill();
  oeil(ctx, -u * 0.06, -u * 0.04, u * 0.035, 1);
  oeil(ctx, u * 0.05, -u * 0.04, u * 0.035, 1);
}

function catapulte(ctx, u, recul) {
  corpsRobot(ctx, u, '#d9a066', '#9a6a35');
  // Bras qui bascule en arrière au tir.
  ctx.save();
  ctx.translate(-u * 0.05, -u * 0.12);
  ctx.rotate(-0.5 - recul * 1.2);
  ctx.fillStyle = '#7a5a3a';
  arrondi(ctx, -u * 0.03, -u * 0.36, u * 0.06, u * 0.38, u * 0.03); ctx.fill();
  ctx.fillStyle = '#5b4026';
  ctx.beginPath(); ctx.ellipse(0, -u * 0.38, u * 0.1, u * 0.05, 0, 0, Math.PI); ctx.fill();
  if (recul < 0.5) {
    ctx.fillStyle = degrade(ctx, 0, -u * 0.43, u * 0.07, '#c4a07a', '#5d4330');
    ctx.beginPath(); ctx.arc(0, -u * 0.43, u * 0.065, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#1d2a44';
  arrondi(ctx, -u * 0.17, -u * 0.13, u * 0.3, u * 0.13, u * 0.065); ctx.fill();
  oeil(ctx, -u * 0.07, -u * 0.065, u * 0.045, 1);
  oeil(ctx, u * 0.05, -u * 0.065, u * 0.045, 1);
}

function aimantRobot(ctx, u, t) {
  corpsRobot(ctx, u, '#ff6b5a', '#c2362a');
  // Fer à cheval rouge et argent, des ondes devant.
  ctx.save();
  ctx.translate(u * 0.02, -u * 0.32);
  ctx.lineWidth = u * 0.1; ctx.lineCap = 'butt';
  ctx.strokeStyle = '#e8453a';
  ctx.beginPath(); ctx.arc(0, 0, u * 0.13, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -u * 0.13); ctx.lineTo(u * 0.08, -u * 0.13); ctx.moveTo(0, u * 0.13); ctx.lineTo(u * 0.08, u * 0.13); ctx.stroke();
  ctx.strokeStyle = '#dfe6f2';
  ctx.beginPath(); ctx.moveTo(u * 0.08, -u * 0.13); ctx.lineTo(u * 0.16, -u * 0.13); ctx.moveTo(u * 0.08, u * 0.13); ctx.lineTo(u * 0.16, u * 0.13); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,90,.6)'; ctx.lineWidth = u * 0.02;
  for (let k = 0; k < 2; k++) {
    const p = (t * 0.8 + k * 0.5) % 1;
    ctx.globalAlpha = 1 - p;
    ctx.beginPath(); ctx.arc(u * 0.18, 0, u * (0.08 + p * 0.22), -0.9, 0.9); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#1d2a44';
  arrondi(ctx, -u * 0.17, -u * 0.13, u * 0.3, u * 0.13, u * 0.065); ctx.fill();
  oeil(ctx, -u * 0.07, -u * 0.065, u * 0.045, 1);
  oeil(ctx, u * 0.05, -u * 0.065, u * 0.045, 1);
}

function domeRobot(ctx, u, t, sante) {
  // Petit générateur et sa bulle de protection, qui pâlit en s'usant.
  ctx.fillStyle = '#4a5778';
  arrondi(ctx, -u * 0.22, u * 0.12, u * 0.44, u * 0.16, u * 0.06); ctx.fill();
  ctx.fillStyle = '#7fe9ff';
  ctx.beginPath(); ctx.arc(0, u * 0.12, u * 0.07, Math.PI, TAU); ctx.fill();
  const a = 0.25 + 0.45 * sante;
  const g = ctx.createRadialGradient(-u * 0.12, -u * 0.2, u * 0.05, 0, u * 0.05, u * 0.42);
  g.addColorStop(0, `rgba(230,250,255,${a})`); g.addColorStop(0.7, `rgba(110,200,255,${a * 0.6})`); g.addColorStop(1, `rgba(60,140,230,${a})`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, u * 0.14, u * 0.4, u * 0.5, 0, Math.PI, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(200,240,255,${a + 0.2})`; ctx.lineWidth = u * 0.02; ctx.stroke();
  // Hexagones qui scintillent.
  ctx.strokeStyle = `rgba(255,255,255,${0.15 + 0.15 * Math.sin(t * 3)})`; ctx.lineWidth = u * 0.012;
  for (const [hx, hy] of [[-0.18, -0.05], [0.05, -0.22], [0.2, 0.0], [-0.02, 0.02]]) {
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) { const an = (k / 6) * TAU; ctx.lineTo(hx * u + Math.cos(an) * u * 0.06, hy * u + Math.sin(an) * u * 0.06); }
    ctx.stroke();
  }
  oeil(ctx, -u * 0.06, u * 0.2, u * 0.03, 1);
  oeil(ctx, u * 0.06, u * 0.2, u * 0.03, 1);
}

function foreuseIcone(ctx, u, t) {
  ctx.save();
  ctx.rotate(0.5);
  ctx.fillStyle = '#5b6886';
  arrondi(ctx, -u * 0.12, -u * 0.38, u * 0.24, u * 0.22, u * 0.05); ctx.fill();
  ctx.fillStyle = '#ffd54a';
  ctx.fillRect(-u * 0.12, -u * 0.26, u * 0.24, u * 0.04);
  const g = ctx.createLinearGradient(-u * 0.12, 0, u * 0.12, 0);
  g.addColorStop(0, '#9aa6c4'); g.addColorStop(0.5, '#eef2fa'); g.addColorStop(1, '#6b7896');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-u * 0.12, -u * 0.16); ctx.lineTo(u * 0.12, -u * 0.16); ctx.lineTo(0, u * 0.3); ctx.fill();
  ctx.strokeStyle = '#4d5875'; ctx.lineWidth = u * 0.02;
  const d = (t * 3) % 1;
  for (let k = 0; k < 4; k++) {
    const y = -u * 0.12 + ((k + d) / 4) * u * 0.36, w = u * 0.12 * (1 - (y + u * 0.16) / (u * 0.46));
    ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(w, y + u * 0.05); ctx.stroke();
  }
  ctx.restore();
}

function souffleurIcone(ctx, u, t) {
  // Une bonbonne de gaz et des tourbillons de vent.
  ctx.fillStyle = degrade(ctx, -u * 0.1, 0, u * 0.25, '#e9f7ff', '#5fa8d8');
  arrondi(ctx, -u * 0.28, -u * 0.2, u * 0.26, u * 0.46, u * 0.12); ctx.fill();
  ctx.fillStyle = '#4a5778';
  ctx.fillRect(-u * 0.19, -u * 0.28, u * 0.08, u * 0.09);
  ctx.fillRect(-u * 0.19, -u * 0.28, u * 0.2, u * 0.05);
  ctx.strokeStyle = 'rgba(220,245,255,.9)'; ctx.lineWidth = u * 0.035; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const y = -u * 0.15 + k * u * 0.14, d = ((t * 1.5 + k * 0.3) % 1) * u * 0.06;
    ctx.beginPath(); ctx.moveTo(u * 0.04 + d, y); ctx.lineTo(u * 0.3 + d, y);
    ctx.arc(u * 0.3 + d, y - u * 0.05, u * 0.05, Math.PI * 0.5, -Math.PI * 0.6, true); ctx.stroke();
  }
}

// ---------- Gloubs ----------

const TEINTES = {
  base: ['#a6f07a', '#4fae3a'],
  casque: ['#a6f07a', '#4fae3a'],
  sauteur: ['#dcb6ff', '#8f56dd'],
  bouclier: ['#a8e2ff', '#3c8fd0'],
  trottinette: ['#ffc1e0', '#e0559a'],
  grand: ['#7fd06e', '#2f7a2c'],
  rageur: ['#ffa596', '#d0453a'],
  divisible: ['#ffe58a', '#d1a21c'],
  mini: ['#fff0a8', '#e0b52c'],
  mineur: ['#e7c896', '#9a6a35'],
  patineur: ['#c9f3ff', '#4fb2d8'],
  ballon: ['#a6f07a', '#4fae3a'],
  cuirasse: ['#a6f07a', '#4fae3a'],
  jetpack: ['#ffc58a', '#e07a1f'],
  titan: ['#6fc25e', '#24611f'],
};
const ECHELLES = { grand: 1.5, titan: 1.8, mini: 0.62 };

export function dessinerGloub(ctx, g, x, y, u, t, o = {}) {
  const type = g.type;
  if (o.sous) { monticule(ctx, x, y, u, t + (g.phase || 0)); return; }
  const echelle = ECHELLES[type] || 1;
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
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.32, r * (o.vol ? 0.7 : 1.05), u * 0.08 * echelle, 0, 0, TAU); ctx.fill();
  let by = y + u * 0.1 - r * 0.55;
  if (o.vol) by -= u * 0.55 + Math.sin(t * 3 + (g.phase || 0)) * u * 0.05;
  if (type === 'ballon' && o.armure) {
    // Le ballon, au-dessus, retenu par une ficelle.
    const bx = x + r * 0.2, byb = by - r * 2.3;
    ctx.strokeStyle = 'rgba(230,230,240,.8)'; ctx.lineWidth = u * 0.012;
    ctx.beginPath(); ctx.moveTo(x, by - r * 0.9); ctx.quadraticCurveTo(x + r * 0.4, by - r * 1.5, bx, byb + r * 0.75); ctx.stroke();
    ctx.fillStyle = degrade(ctx, bx, byb, r * 0.75, '#ffb3b3', '#e03a4a');
    ctx.beginPath(); ctx.ellipse(bx, byb, r * 0.62, r * 0.75, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.ellipse(bx - r * 0.22, byb - r * 0.3, r * 0.12, r * 0.2, -0.4, 0, TAU); ctx.fill();
  }
  if (type === 'jetpack') {
    // Réacteur dorsal (à droite) et sa flamme.
    ctx.fillStyle = '#5b6886';
    arrondi(ctx, x + r * 0.55, by - r * 0.6, r * 0.45, r * 1.1, r * 0.15); ctx.fill();
    const f = 0.8 + Math.sin(t * 30) * 0.2;
    ctx.fillStyle = 'rgba(255,170,60,.9)';
    ctx.beginPath(); ctx.moveTo(x + r * 0.6, by + r * 0.5); ctx.lineTo(x + r * 0.95, by + r * 0.5); ctx.lineTo(x + r * 0.78, by + r * (0.5 + 0.9 * f)); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,180,.9)';
    ctx.beginPath(); ctx.moveTo(x + r * 0.68, by + r * 0.5); ctx.lineTo(x + r * 0.88, by + r * 0.5); ctx.lineTo(x + r * 0.78, by + r * (0.5 + 0.5 * f)); ctx.fill();
  }
  const sautille = o.immobile || o.saut != null ? 0 : Math.abs(Math.sin(t * 4.2 + ph));
  by -= sautille * u * 0.07;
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
  const squash = 1 + (o.immobile ? 0 : (1 - sautille) * 0.09 - 0.03) + (mange ? Math.sin(t * 14) * 0.06 : 0);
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
  if (!(type === 'trottinette' && o.armure) && !o.vol) {
    ctx.fillStyle = c2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(x + s * r * 0.45 + marche * s * u * 0.03, by + r * 1.0, r * 0.22, r * 0.13, 0, 0, TAU); ctx.fill();
    }
    if (type === 'patineur') {
      ctx.strokeStyle = '#e8f1ff'; ctx.lineWidth = u * 0.025; ctx.lineCap = 'round';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * r * 0.45 - r * 0.3, by + r * 1.18); ctx.lineTo(x + s * r * 0.45 + r * 0.25, by + r * 1.18); ctx.stroke(); }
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
  } else if (type === 'titan') {
    ctx.strokeStyle = '#123d10'; ctx.lineWidth = u * 0.05; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - r * 0.65, ey - r * 0.4); ctx.lineTo(x - r * 0.15, ey - r * 0.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - r * 0.05, ey - r * 0.3); ctx.lineTo(x + r * 0.3, ey - r * 0.42); ctx.stroke();
    // Crête de piquants et ceinture.
    ctx.fillStyle = '#ffd54a';
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * (1.2 + k * 0.15);
      const px = x + Math.cos(a) * r * 0.95, py = by + Math.sin(a) * r * 0.95;
      ctx.beginPath(); ctx.moveTo(px - r * 0.1, py + r * 0.05); ctx.lineTo(px + Math.cos(a) * r * 0.3, py + Math.sin(a) * r * 0.3); ctx.lineTo(px + r * 0.1, py + r * 0.05); ctx.fill();
    }
    ctx.fillStyle = '#5b4026';
    ctx.fillRect(x - r * 0.95, by + r * 0.55, r * 1.9, r * 0.16);
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(x - r * 0.12, by + r * 0.53, r * 0.24, r * 0.2);
  } else if (type === 'rageur') {
    if (o.armure) {
      ctx.strokeStyle = '#7a1d1d'; ctx.lineWidth = u * 0.028;
      ctx.beginPath(); ctx.moveTo(x, by - r * 0.95); ctx.lineTo(x + r * 0.1, by - r * 1.55); ctx.stroke();
      const cl = 0.6 + 0.4 * Math.sin(t * 8);
      ctx.fillStyle = `rgba(255,60,60,${cl})`;
      ctx.beginPath(); ctx.arc(x + r * 0.1, by - r * 1.6, u * 0.055, 0, TAU); ctx.fill();
    }
    if (o.rage) {
      ctx.strokeStyle = '#5a0f0f'; ctx.lineWidth = u * 0.035; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - r * 0.68, ey - r * 0.45); ctx.lineTo(x - r * 0.18, ey - r * 0.22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - r * 0.1, ey - r * 0.25); ctx.lineTo(x + r * 0.25, ey - r * 0.42); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let k = 0; k < 2; k++) {
        const p = (t * 1.5 + k * 0.5) % 1;
        ctx.beginPath(); ctx.arc(x + r * (0.4 + k * 0.3), by - r * (1.0 + p * 0.8), r * (0.1 + p * 0.12), 0, TAU); ctx.fill();
      }
    }
  } else if (type === 'divisible') {
    ctx.strokeStyle = 'rgba(140,100,10,.6)'; ctx.lineWidth = u * 0.02; ctx.setLineDash([u * 0.04, u * 0.03]);
    ctx.beginPath(); ctx.moveTo(x + r * 0.15, by - r * 0.95); ctx.lineTo(x + r * 0.15, by + r * 0.95); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = c2; ctx.lineWidth = u * 0.022;
    for (const ax of [-0.3, 0.5]) {
      ctx.beginPath(); ctx.moveTo(x + r * ax, by - r * 0.9); ctx.lineTo(x + r * (ax - 0.1), by - r * 1.3); ctx.stroke();
      ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(x + r * (ax - 0.1), by - r * 1.33, u * 0.03, 0, TAU); ctx.fill();
    }
  } else if (type === 'mineur') {
    // Casque de mineur avec sa lampe.
    ctx.fillStyle = '#d9a03a';
    ctx.beginPath(); ctx.ellipse(x, by - r * 0.62, r * 0.78, r * 0.5, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#fff6c0';
    ctx.beginPath(); ctx.arc(x - r * 0.55, by - r * 0.85, r * 0.16, 0, TAU); ctx.fill();
    const lg = ctx.createLinearGradient(x - r * 0.6, 0, x - r * 2, 0);
    lg.addColorStop(0, 'rgba(255,246,190,.45)'); lg.addColorStop(1, 'rgba(255,246,190,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.moveTo(x - r * 0.6, by - r * 0.95); ctx.lineTo(x - r * 2, by - r * 1.3); ctx.lineTo(x - r * 2, by - r * 0.3); ctx.lineTo(x - r * 0.6, by - r * 0.75); ctx.fill();
  } else if (type === 'patineur') {
    // Écharpe.
    ctx.fillStyle = '#ff6b9a';
    ctx.fillRect(x - r * 0.8, by + r * 0.05, r * 1.6, r * 0.2);
    ctx.beginPath(); ctx.moveTo(x + r * 0.6, by + r * 0.1); ctx.lineTo(x + r * 1.2, by + r * 0.0 + Math.sin(t * 9) * r * 0.1); ctx.lineTo(x + r * 1.15, by + r * 0.3); ctx.lineTo(x + r * 0.6, by + r * 0.25); ctx.fill();
  } else if (type === 'jetpack') {
    // Lunettes d'aviateur.
    ctx.strokeStyle = '#6b3d00'; ctx.lineWidth = u * 0.03;
    ctx.beginPath(); ctx.moveTo(x - r * 0.9, ey - r * 0.05); ctx.lineTo(x + r * 0.9, ey - r * 0.1); ctx.stroke();
  } else if (type === 'base' || type === 'trottinette' || type === 'mini' || type === 'ballon' || type === 'cuirasse') {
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
  // Cuirasse : plaques de métal sur tout le corps.
  if (o.armure && type === 'cuirasse') {
    const s = o.armure;
    ctx.save();
    ctx.clip(corps);
    ctx.fillStyle = 'rgba(170,180,200,.92)';
    ctx.fillRect(x - r * 1.2, by - r * 1.2, r * 2.4, r * 2.4);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fillRect(x - r * 1.2, by - r * 0.9, r * 2.4, r * 0.12);
    ctx.strokeStyle = '#5d6780'; ctx.lineWidth = u * 0.018;
    for (const ly of [-0.35, 0.25]) { ctx.beginPath(); ctx.moveTo(x - r * 1.2, by + ly * r); ctx.lineTo(x + r * 1.2, by + ly * r); ctx.stroke(); }
    ctx.fillStyle = '#5d6780';
    for (const [rx, ry] of [[-0.7, -0.05], [0.7, -0.05], [-0.7, 0.55], [0.7, 0.55], [0, -0.65]]) { ctx.beginPath(); ctx.arc(x + rx * r, by + ry * r, r * 0.06, 0, TAU); ctx.fill(); }
    if (s < 0.5) {
      ctx.strokeStyle = '#2b3247'; ctx.lineWidth = u * 0.02;
      ctx.beginPath(); ctx.moveTo(x - r * 0.3, by - r * 0.9); ctx.lineTo(x - r * 0.1, by - r * 0.3); ctx.lineTo(x - r * 0.3, by + r * 0.2); ctx.stroke();
    }
    ctx.restore();
    // Fente pour les yeux.
    ctx.fillStyle = '#1b1e2b';
    arrondi(ctx, x - r * 0.75, ey - r * 0.18, r * 1.0, r * 0.32, r * 0.12); ctx.fill();
    for (const ex of [-0.5, -0.12]) { ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(x + ex * r, ey - r * 0.02, r * 0.08, 0, TAU); ctx.fill(); }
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

// Un mineur sous terre : un monticule de poussière qui avance.
function monticule(ctx, x, y, u, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(60,50,40,.35)';
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.28, u * 0.34, u * 0.09, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = degrade(ctx, x, y + u * 0.15, u * 0.3, '#b8a58a', '#6d5f4c');
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.26, u * 0.3, u * 0.14, 0, Math.PI, TAU); ctx.fill();
  for (let k = 0; k < 4; k++) {
    const a = t * 6 + k * 1.7, p = (t * 2 + k * 0.25) % 1;
    ctx.fillStyle = `rgba(170,150,120,${1 - p})`;
    ctx.beginPath(); ctx.arc(x + u * 0.2 + p * u * 0.15, y + u * 0.18 - Math.sin(p * Math.PI) * u * 0.15 + Math.cos(a) * u * 0.02, u * 0.025, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Obstacles du terrain : bouche de gelée, cratère (ou brèche dans la station).
export function dessinerObstacle(ctx, type, x, y, u, t, theme) {
  ctx.save();
  if (type === 'bouche') {
    ctx.fillStyle = 'rgba(30,60,25,.55)';
    ctx.beginPath(); ctx.ellipse(x, y + u * 0.08, u * 0.42, u * 0.2, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(x, y + u * 0.08, 0, x, y + u * 0.08, u * 0.36);
    g.addColorStop(0, '#1d3a12'); g.addColorStop(0.6, '#4fae3a'); g.addColorStop(1, '#a6f07a');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y + u * 0.08, u * 0.36, u * 0.16, 0, 0, TAU); ctx.fill();
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.7 + k / 3) % 1;
      ctx.fillStyle = `rgba(200,255,170,${0.8 * (1 - p)})`;
      ctx.beginPath(); ctx.arc(x + Math.cos(k * 2.1) * u * 0.18, y + u * 0.08 - p * u * 0.25, u * (0.03 + p * 0.04), 0, TAU); ctx.fill();
    }
  } else if (theme === 'orbite') {
    // Brèche dans le plancher de la station : on voit les étoiles.
    ctx.fillStyle = '#03050f';
    ctx.beginPath();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; const rr = (k % 2 ? 0.3 : 0.4) * u; ctx.lineTo(x + Math.cos(a) * rr, y + u * 0.06 + Math.sin(a) * rr * 0.45); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a91a8'; ctx.lineWidth = u * 0.04; ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let k = 0; k < 4; k++) ctx.fillRect(x + Math.cos(k * 2.4) * u * 0.18, y + u * 0.06 + Math.sin(k * 1.9) * u * 0.07, 1.5, 1.5);
    if (Math.sin(t * 7 + x) > 0.9) { ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(x + u * 0.3, y, u * 0.03, 0, TAU); ctx.fill(); }
  } else {
    const glace = theme === 'glace';
    ctx.fillStyle = glace ? 'rgba(60,90,120,.55)' : 'rgba(30,32,46,.55)';
    ctx.beginPath(); ctx.ellipse(x, y + u * 0.08, u * 0.44, u * 0.22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = glace ? 'rgba(220,245,255,.5)' : 'rgba(255,255,255,.2)';
    ctx.beginPath(); ctx.ellipse(x + u * 0.03, y + u * 0.14, u * 0.38, u * 0.14, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = glace ? 'rgba(240,250,255,.7)' : 'rgba(200,200,215,.45)'; ctx.lineWidth = u * 0.05;
    ctx.beginPath(); ctx.ellipse(x, y + u * 0.08, u * 0.44, u * 0.22, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  ctx.restore();
}

// Les boss, au fond à droite. (x, y) = centre, u = taille.
export function dessinerBoss(ctx, type, x, y, u, t, sante) {
  if (type === 'vaisseau') return dessinerVaisseau(ctx, x, y, u, t, sante);
  if (type === 'amiral') return dessinerVaisseau(ctx, x, y, u * 1.2, t, sante, true);
  ctx.save();
  ctx.translate(x, y);
  if (type === 'ver') {
    // Un ver géant qui sort de terre, la gueule ouverte.
    const o = Math.sin(t * 1.4) * u * 0.08;
    for (let k = 5; k >= 0; k--) {
      const sx = k * u * 0.22 + Math.sin(t * 2 + k) * u * 0.05, sy = u * 0.9 - k * u * 0.05 - (5 - k) * u * 0.13 + o * (k / 5);
      ctx.fillStyle = degrade(ctx, sx, sy, u * 0.4, k % 2 ? '#e0a27a' : '#d08a64', '#7a4026');
      ctx.beginPath(); ctx.ellipse(sx, sy, u * (0.42 - k * 0.03), u * (0.36 - k * 0.02), 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = degrade(ctx, -u * 0.1, -u * 0.05 + o, u * 0.55, '#f0b890', '#8a4a2c');
    ctx.beginPath(); ctx.ellipse(-u * 0.1, o, u * 0.55, u * 0.48, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a1020';
    ctx.beginPath(); ctx.ellipse(-u * 0.38, u * 0.08 + o, u * 0.22, u * 0.26 + Math.sin(t * 3) * u * 0.05, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ctx.beginPath(); ctx.arc(-u * 0.38 + Math.cos(a) * u * 0.18, u * 0.08 + o + Math.sin(a) * u * 0.21, u * 0.03, 0, TAU); ctx.fill(); }
    oeilBoss(ctx, -u * 0.05, -u * 0.25 + o, u * 0.12, t);
    oeilBoss(ctx, u * 0.22, -u * 0.18 + o, u * 0.09, t);
  } else if (type === 'glacier') {
    // Un énorme Gloub de glace, couvert de stalactites.
    const o = Math.sin(t * 1.1) * u * 0.05;
    ctx.fillStyle = 'rgba(120,180,230,.3)';
    ctx.beginPath(); ctx.ellipse(0, u * 0.95, u * 0.95, u * 0.18, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = degrade(ctx, 0, u * 0.2 + o, u * 0.9, '#f0fbff', '#4f9fd8');
    ctx.beginPath(); ctx.ellipse(0, u * 0.25 + o, u * 0.9, u * 0.75, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let k = 0; k < 7; k++) {
      const a = Math.PI * (1.05 + k * 0.13), px = Math.cos(a) * u * 0.85, py = u * 0.25 + o + Math.sin(a) * u * 0.7;
      ctx.beginPath(); ctx.moveTo(px - u * 0.07, py + u * 0.05); ctx.lineTo(px + Math.cos(a) * u * 0.28, py + Math.sin(a) * u * 0.28); ctx.lineTo(px + u * 0.07, py + u * 0.05); ctx.fill();
    }
    oeilBoss(ctx, -u * 0.35, u * 0.05 + o, u * 0.15, t, '#6fe0ff');
    oeilBoss(ctx, u * 0.05, u * 0.0 + o, u * 0.12, t, '#6fe0ff');
    ctx.fillStyle = '#1d3a5a';
    ctx.beginPath(); ctx.ellipse(-u * 0.2, u * 0.45 + o, u * 0.25, u * 0.08, 0, 0, TAU); ctx.fill();
  } else if (type === 'asteroide') {
    // Un rocher vivant, des fissures de lave et des yeux.
    ctx.rotate(Math.sin(t * 0.6) * 0.1);
    ctx.fillStyle = degrade(ctx, 0, 0, u * 0.85, '#b09a88', '#4a3a30');
    ctx.beginPath();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; const rr = u * (0.75 + ((k * 37) % 5) * 0.04); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.85); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(255,${120 + Math.sin(t * 4) * 40},40,.9)`; ctx.lineWidth = u * 0.04;
    ctx.beginPath(); ctx.moveTo(-u * 0.5, u * 0.2); ctx.lineTo(-u * 0.2, u * 0.3); ctx.lineTo(0, u * 0.15); ctx.lineTo(u * 0.3, u * 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(u * 0.2, -u * 0.5); ctx.lineTo(u * 0.35, -u * 0.2); ctx.lineTo(u * 0.6, -u * 0.15); ctx.stroke();
    ctx.fillStyle = 'rgba(40,30,25,.5)';
    ctx.beginPath(); ctx.arc(u * 0.35, u * 0.15, u * 0.12, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-u * 0.45, -u * 0.3, u * 0.09, 0, TAU); ctx.fill();
    oeilBoss(ctx, -u * 0.25, -u * 0.12, u * 0.13, t, '#ffb347');
    oeilBoss(ctx, u * 0.08, -u * 0.18, u * 0.1, t, '#ffb347');
  }
  if (sante < 0.5) {
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.6 + k / 3) % 1;
      ctx.fillStyle = `rgba(60,55,70,${0.5 * (1 - p)})`;
      ctx.beginPath(); ctx.arc(u * (0.4 - k * 0.4) + p * u * 0.3, -u * 0.3 - p * u * 0.8, u * (0.1 + p * 0.2), 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

function oeilBoss(ctx, x, y, r, t, iris = '#ff4d6a') {
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = iris;
  ctx.beginPath(); ctx.arc(x - r * 0.3 + Math.sin(t) * r * 0.1, y + r * 0.05, r * 0.55, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1b1e2b';
  ctx.beginPath(); ctx.arc(x - r * 0.35 + Math.sin(t) * r * 0.1, y + r * 0.05, r * 0.28, 0, TAU); ctx.fill();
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
  const c = glace ? ['#ffffff', '#8fe3ff', 'rgba(120,210,255,0)'] : sorte === 'double' ? ['#fff', '#d6a6ff', 'rgba(170,100,255,0)']
    : sorte === 'tri' ? ['#fff', '#7ff5d2', 'rgba(60,230,190,0)'] : ['#fff', '#8dff9a', 'rgba(80,255,140,0)'];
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

// Le vaisseau-mère : une soucoupe qui plane au-dessus du cratère, à droite. (x, y) = centre, u = taille.
export function dessinerVaisseau(ctx, x, y, u, t, sante, amiral = false) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.3) * u * 0.06);
  // Faisceau vers le sol.
  const f = ctx.createLinearGradient(0, 0, 0, u * 1.6);
  f.addColorStop(0, 'rgba(160,255,170,.35)'); f.addColorStop(1, 'rgba(160,255,170,0)');
  ctx.fillStyle = f;
  ctx.beginPath(); ctx.moveTo(-u * 0.3, u * 0.15); ctx.lineTo(u * 0.3, u * 0.15); ctx.lineTo(u * 0.8, u * 1.6); ctx.lineTo(-u * 0.8, u * 1.6); ctx.fill();
  // Coque.
  const g = ctx.createLinearGradient(0, -u * 0.2, 0, u * 0.3);
  if (amiral) { g.addColorStop(0, '#e88a8a'); g.addColorStop(0.5, '#a83a4a'); g.addColorStop(1, '#4a1424'); }
  else { g.addColorStop(0, '#b08ae8'); g.addColorStop(0.5, '#6d47b8'); g.addColorStop(1, '#2f1c5c'); }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, u * 0.05, u * 1.25, u * 0.3, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#21123f'; ctx.lineWidth = u * 0.04; ctx.stroke();
  ctx.fillStyle = amiral ? '#6a1f2c' : '#4a2f86';
  ctx.beginPath(); ctx.ellipse(0, u * 0.18, u * 0.7, u * 0.16, 0, 0, Math.PI); ctx.fill();
  if (amiral) {
    // Deux canons sous la coque.
    ctx.fillStyle = '#3a2a3a';
    for (const cx of [-0.55, 0.45]) { arrondi(ctx, u * cx, u * 0.25, u * 0.12, u * 0.3, u * 0.04); ctx.fill(); }
    ctx.fillStyle = '#ff6b5a';
    for (const cx of [-0.55, 0.45]) { ctx.beginPath(); ctx.arc(u * (cx + 0.06), u * 0.56, u * 0.05, 0, TAU); ctx.fill(); }
  }
  // Dôme avec le grand œil.
  const d = ctx.createRadialGradient(-u * 0.15, -u * 0.35, u * 0.05, 0, -u * 0.15, u * 0.6);
  d.addColorStop(0, '#d8ffe0'); d.addColorStop(1, '#2fae6a');
  ctx.fillStyle = d;
  ctx.beginPath(); ctx.ellipse(0, -u * 0.12, u * 0.55, u * 0.42, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(0, -u * 0.3, u * 0.22, u * 0.18, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1b1e2b';
  ctx.beginPath(); ctx.arc(-u * 0.08 + Math.sin(t) * u * 0.04, -u * 0.28, u * 0.09, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.beginPath(); ctx.ellipse(-u * 0.25, -u * 0.38, u * 0.08, u * 0.04, -0.5, 0, TAU); ctx.fill();
  // Lumières qui tournent autour de la coque.
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU + t * 1.5;
    const lx = Math.cos(a) * u * 1.05, ly = u * 0.08 + Math.sin(a) * u * 0.2;
    if (Math.sin(a) < -0.2) continue;
    ctx.fillStyle = k % 2 ? '#ffe066' : '#ff6b9a';
    ctx.beginPath(); ctx.arc(lx, ly, u * 0.05, 0, TAU); ctx.fill();
  }
  // Dégâts : fumée.
  if (sante < 0.5) {
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.6 + k / 3) % 1;
      ctx.fillStyle = `rgba(60,55,70,${0.5 * (1 - p)})`;
      ctx.beginPath(); ctx.arc(u * (0.6 - k * 0.5) + p * u * 0.3, -u * 0.1 - p * u * 0.8, u * (0.1 + p * 0.2), 0, TAU); ctx.fill();
    }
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

// Le décor complet, dessiné une fois par taille d'écran : ciel, montagnes, sol lunaire en perspective,
// la base à gauche, le cratère d'arrivée des Gloubs à droite. L porte la vue (L.X, L.Y, L.K).
// Couleurs de chaque chapitre : sol (loin, milieu, près), montagnes, cases (claire, sombre).
const THEMES = {
  mer: { sol: ['#4a4f66', '#6e7488', '#9aa0b1'], mont: [['#454b68', '#2c3150'], ['#5d637d', '#3d425d']], cases: [168, 156], teinte: [0, 3, 14] },
  nuit: { sol: ['#151827', '#252a3e', '#3a4058'], mont: [['#1c2032', '#101322'], ['#252a40', '#171a2c']], cases: [96, 86], teinte: [-4, 4, 34] },
  glace: { sol: ['#7d90a8', '#b8c9da', '#e3edf5'], mont: [['#c9d6e6', '#7d8ea8'], ['#e6eef6', '#9aaac0']], cases: [196, 184], teinte: [0, 8, 20] },
  tycho: { sol: ['#4f4038', '#7a6658', '#a8917e'], mont: [['#5a4a40', '#33281f'], ['#7a6658', '#4a3b30']], cases: [170, 156], teinte: [10, 2, -6] },
  orbite: { sol: ['#2c3246', '#4a5270', '#6c7694'], mont: null, cases: [150, 138], teinte: [0, 6, 22] },
};

export function dessinerDecor(ctx, L, W, H, lignes, opts = {}) {
  const { cs } = L;
  const theme = THEMES[opts.theme] ? opts.theme : 'mer';
  const T = THEMES[theme];
  const X = L.X, Y = L.Y, K = L.K;
  const r = hasardFixe(7);
  const hy = Y(0) - cs * 0.55; // ligne d'horizon

  // Ciel noir lunaire, étoiles, la Terre.
  const ciel = ctx.createLinearGradient(0, 0, 0, hy);
  ciel.addColorStop(0, '#03050f'); ciel.addColorStop(0.7, '#0b1030'); ciel.addColorStop(1, '#1c2350');
  ctx.fillStyle = ciel; ctx.fillRect(0, 0, W, hy + 2);
  for (let k = 0; k < 220; k++) {
    const x = r() * W, y = r() * hy, e = r();
    ctx.fillStyle = `rgba(${e > 0.8 ? '255,236,210' : '220,230,255'},${0.25 + e * 0.7})`;
    ctx.fillRect(x, y, e > 0.93 ? 2 : 1, e > 0.93 ? 2 : 1);
  }
  if (theme === 'nuit') {
    // Face cachée : pas de Terre, mais la Voie lactée.
    for (let k = 0; k < 260; k++) {
      const p = r(), x = p * W, y = hy * (0.95 - p * 0.8) + (r() - 0.5) * cs * 1.1;
      ctx.fillStyle = `rgba(210,200,255,${0.08 + r() * 0.3})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }
  const er = theme === 'orbite' ? cs * 3.2 : cs * 0.38;
  const ex = theme === 'orbite' ? L.X(10.5, -1) : L.X(7.4, -1);
  const ey = theme === 'orbite' ? hy + cs * 2.6 : theme === 'glace' ? hy - cs * 0.1 : hy - cs * 0.5;
  if (theme !== 'nuit') {
  const halo = ctx.createRadialGradient(ex, ey, er * 0.8, ex, ey, er * 1.9);
  halo.addColorStop(0, 'rgba(110,170,255,.28)'); halo.addColorStop(1, 'rgba(110,170,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(ex, ey, er * 1.9, 0, TAU); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.clip();
  const terre = ctx.createRadialGradient(ex - er * 0.45, ey - er * 0.4, er * 0.1, ex, ey, er);
  terre.addColorStop(0, '#a7dcff'); terre.addColorStop(0.55, '#2f72d6'); terre.addColorStop(1, '#0f2d6b');
  ctx.fillStyle = terre; ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
  ctx.fillStyle = 'rgba(96,186,104,.9)';
  ctx.beginPath(); ctx.ellipse(ex - er * 0.25, ey - er * 0.05, er * 0.38, er * 0.24, 0.7, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ex + er * 0.38, ey + er * 0.35, er * 0.22, er * 0.14, -0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.ellipse(ex + er * 0.1, ey - er * 0.55, er * 0.5, er * 0.08, 0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,20,.55)'; // côté nuit
  ctx.beginPath(); ctx.arc(ex + er * 0.55, ey + er * 0.2, er * 1.05, 0, TAU); ctx.fill();
  ctx.restore();
  }

  // Montagnes au loin, deux plans.
  const montagnes = (graine, base, haut, c1, c2) => {
    const m = hasardFixe(graine);
    const pts = [];
    for (let x = -20; x <= W + 40; x += cs * (0.35 + m() * 0.5)) pts.push([x, base - cs * haut * (0.25 + m() * 0.75)]);
    const g = ctx.createLinearGradient(0, base - cs * haut, 0, base);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-20, base + 2);
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(W + 40, base + 2); ctx.closePath(); ctx.fill();
    // Arêtes éclairées (le soleil vient de la gauche).
    ctx.strokeStyle = 'rgba(220,225,245,.22)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 1; k < pts.length; k++) if (pts[k][1] < pts[k - 1][1]) { ctx.moveTo(pts[k - 1][0], pts[k - 1][1]); ctx.lineTo(pts[k][0], pts[k][1]); }
    ctx.stroke();
  };
  if (T.mont) {
    montagnes(3, hy + 2, 0.45, ...T.mont[0]);
    montagnes(11, hy + cs * 0.12, 0.3, ...T.mont[1]);
  }

  // Sol : sombre au loin, clair devant.
  const sol = ctx.createLinearGradient(0, hy, 0, H);
  sol.addColorStop(0, T.sol[0]); sol.addColorStop(0.35, T.sol[1]); sol.addColorStop(1, T.sol[2]);
  ctx.fillStyle = sol; ctx.fillRect(0, hy + cs * 0.1, W, H);
  if (theme === 'orbite') {
    // Le pont de la station : des plaques de métal et des rails.
    ctx.strokeStyle = 'rgba(160,175,210,.18)'; ctx.lineWidth = 1;
    for (let x = -8; x <= 18; x += 1) { ctx.beginPath(); ctx.moveTo(X(x, -1), Y(-1)); ctx.lineTo(X(x, 6.5), Y(6.5)); ctx.stroke(); }
    for (let y = -1; y <= 6.5; y += 0.5) { ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(W, Y(y)); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,200,80,.35)';
    for (let x = -8; x <= 18; x += 2) ctx.fillRect(X(x, -0.6) - 2, Y(-0.6) - 2, 4, 4);
  }

  // Cratères et cailloux partout (avant le terrain, pour qu'il paraisse posé dans le paysage).
  const cratere = (x, y, rx, fort = 1) => {
    const k = K(y) / cs;
    const px = X(x, y), py = Y(y), ra = rx * K(y), rb = ra * (0.28 + 0.22 * k);
    ctx.fillStyle = `rgba(40,42,58,${0.32 * fort})`;
    ctx.beginPath(); ctx.ellipse(px, py, ra, rb, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.14 * fort})`;
    ctx.beginPath(); ctx.ellipse(px + ra * 0.08, py + rb * 0.25, ra * 0.88, rb * 0.7, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = `rgba(30,32,46,${0.25 * fort})`; ctx.lineWidth = Math.max(1, ra * 0.06);
    ctx.beginPath(); ctx.ellipse(px, py, ra, rb, 0, Math.PI, TAU); ctx.stroke();
  };
  const caillou = (x, y, t) => {
    const px = X(x, y), py = Y(y), u = K(y) * t;
    ctx.fillStyle = 'rgba(20,22,34,.3)';
    ctx.beginPath(); ctx.ellipse(px + u * 0.2, py + u * 0.25, u * 0.7, u * 0.22, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(px - u, py - u, px + u, py + u);
    g.addColorStop(0, '#c9ccd6'); g.addColorStop(1, '#6b7085');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(px - u * 0.6, py + u * 0.2); ctx.lineTo(px - u * 0.35, py - u * 0.35); ctx.lineTo(px + u * 0.2, py - u * 0.45);
    ctx.lineTo(px + u * 0.6, py - u * 0.05); ctx.lineTo(px + u * 0.45, py + u * 0.25); ctx.closePath(); ctx.fill();
  };
  const c2 = hasardFixe(19);
  for (let k = 0; k < (theme === 'orbite' ? 0 : 70); k++) {
    const y = -0.9 + c2() * 6.8, x = -6 + c2() * 21;
    if (x > -1.2 && x < 9.3 && y > -0.2 && y < 5.15) continue; // pas sur le terrain
    cratere(x, y, 0.15 + c2() * 0.55);
  }
  for (let k = 0; k < (theme === 'orbite' ? 0 : 40); k++) {
    const y = -0.8 + c2() * 6.6, x = -6 + c2() * 21;
    if (x > -1.3 && x < 9.4 && y > -0.3 && y < 5.2) continue;
    caillou(x, y, 0.08 + c2() * 0.16);
  }

  // Le cratère d'arrivée des Gloubs, à droite : leur capsule écrasée, de la gelée qui déborde.
  cratere(11.4, 0.9, 1.5, 1.1);
  const capx = X(11.2, 0.6), capy = Y(0.6), cu = K(0.6);
  ctx.fillStyle = 'rgba(20,22,34,.35)';
  ctx.beginPath(); ctx.ellipse(capx, capy + cu * 0.25, cu * 1.2, cu * 0.3, 0, 0, TAU); ctx.fill();
  ctx.save();
  ctx.translate(capx, capy); ctx.rotate(-0.45);
  const cap = ctx.createLinearGradient(-cu, -cu, cu, cu);
  cap.addColorStop(0, '#b48af0'); cap.addColorStop(1, '#4b2a86');
  ctx.fillStyle = cap;
  ctx.beginPath(); ctx.ellipse(0, -cu * 0.35, cu * 0.62, cu * 0.95, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2a1850'; ctx.lineWidth = cu * 0.05; ctx.stroke();
  ctx.fillStyle = '#7ed957';
  ctx.beginPath(); ctx.ellipse(0, -cu * 0.55, cu * 0.3, cu * 0.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath(); ctx.ellipse(-cu * 0.1, -cu * 0.75, cu * 0.08, cu * 0.15, 0, 0, TAU); ctx.fill();
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = k % 2 ? '#ffe066' : '#ff6b9a';
    ctx.beginPath(); ctx.arc(Math.cos(k * 1.6) * cu * 0.5, -cu * 0.35 + Math.sin(k * 1.6) * cu * 0.75, cu * 0.06, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // Flaques de gelée laissées par les Gloubs à l'entrée de chaque couloir.
  for (const l of lignes) {
    const p = hasardFixe(l * 13 + 5);
    for (let k = 0; k < 3; k++) {
      const x = 9.35 + p() * 0.9, y = l + 0.35 + p() * 0.4, u = K(y);
      ctx.fillStyle = 'rgba(126,217,87,.35)';
      ctx.beginPath(); ctx.ellipse(X(x, y), Y(y), u * (0.1 + p() * 0.12), u * 0.05, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(220,255,200,.35)';
      ctx.beginPath(); ctx.ellipse(X(x, y) - u * 0.03, Y(y) - u * 0.01, u * 0.04, u * 0.015, 0, 0, TAU); ctx.fill();
    }
  }

  // Le terrain : un sol damé, légèrement plus clair, entouré de bornes lumineuses.
  const quad = (c0, l0, c1, l1) => {
    ctx.beginPath();
    ctx.moveTo(X(c0, l0), Y(l0)); ctx.lineTo(X(c1, l0), Y(l0)); ctx.lineTo(X(c1, l1), Y(l1)); ctx.lineTo(X(c0, l1), Y(l1)); ctx.closePath();
  };
  // Ombre douce autour.
  ctx.save();
  ctx.shadowColor = 'rgba(10,12,25,.55)'; ctx.shadowBlur = cs * 0.35; ctx.shadowOffsetY = cs * 0.06;
  ctx.fillStyle = '#7d8397';
  quad(-0.05, -0.05, 9.05, 5.05); ctx.fill();
  ctx.restore();
  for (let l = 0; l < 5; l++) {
    const ouvert = lignes.includes(l);
    for (let c = 0; c < 9; c++) {
      const clair = (l + c) % 2 === 0;
      const prof = l / 5; // plus clair devant
      const v = ouvert ? (clair ? T.cases[0] : T.cases[1]) + prof * 22 : (clair ? 98 : 92) + prof * 12;
      const [tr, tg, tb] = T.teinte;
      ctx.fillStyle = `rgb(${v + tr},${v + tg},${Math.min(255, v + tb)})`;
      quad(c, l, c + 1, l + 1); ctx.fill();
      if (theme === 'orbite') {
        ctx.strokeStyle = 'rgba(40,46,70,.35)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(40,46,70,.4)';
        for (const [a, b] of [[0.12, 0.15], [0.88, 0.15], [0.12, 0.85], [0.88, 0.85]]) { ctx.beginPath(); ctx.arc(X(c + a, l + b), Y(l + b), K(l) * 0.025, 0, TAU); ctx.fill(); }
        continue;
      }
      // Texture de régolithe : petits points et un cratère de temps en temps.
      const rr = hasardFixe(l * 31 + c * 7 + 3);
      for (let k = 0; k < 6; k++) {
        const px = X(c + 0.1 + rr() * 0.8, l + 0.1 + rr() * 0.8), py = Y(l + 0.1 + rr() * 0.8);
        ctx.fillStyle = rr() > 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(30,32,50,.12)';
        ctx.beginPath(); ctx.arc(px, py, K(l) * 0.025, 0, TAU); ctx.fill();
      }
      if (rr() > 0.72) cratere(c + 0.25 + rr() * 0.5, l + 0.3 + rr() * 0.4, 0.1 + rr() * 0.12, 0.7);
    }
    if (ouvert && (opts.glace || []).includes(l)) {
      // Couloir gelé : une patinoire bleue et brillante.
      ctx.save(); quad(0, l, 9, l + 1); ctx.clip();
      ctx.fillStyle = 'rgba(150,215,255,.45)'; quad(0, l, 9, l + 1); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = K(l) * 0.03;
      const p = hasardFixe(l * 7 + 2);
      for (let k = 0; k < 14; k++) { const x = p() * 9, y = l + 0.15 + p() * 0.7; ctx.beginPath(); ctx.moveTo(X(x, y), Y(y)); ctx.lineTo(X(x + 0.3 + p() * 0.5, y - 0.05), Y(y - 0.05)); ctx.stroke(); }
      ctx.restore();
    }
    if (!ouvert) {
      // Couloir fermé : éboulis et rubalise.
      const p = hasardFixe(l * 5 + 1);
      for (let k = 0; k < 12; k++) caillou(p() * 9, l + 0.2 + p() * 0.6, 0.08 + p() * 0.12);
      ctx.save(); quad(0, l, 9, l + 1); ctx.clip();
      ctx.strokeStyle = 'rgba(255,196,40,.16)'; ctx.lineWidth = K(l) * 0.1;
      for (let k = -2; k < 24; k++) { ctx.beginPath(); ctx.moveTo(X(k * 0.5, l + 1), Y(l + 1)); ctx.lineTo(X(k * 0.5 + 0.9, l), Y(l)); ctx.stroke(); }
      ctx.restore();
    }
  }
  // Lignes de la grille, très discrètes.
  ctx.strokeStyle = 'rgba(40,44,66,.16)'; ctx.lineWidth = 1;
  for (let c = 1; c < 9; c++) { ctx.beginPath(); ctx.moveTo(X(c, 0), Y(0)); ctx.lineTo(X(c, 5), Y(5)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(40,44,66,.3)';
  for (let l = 1; l < 5; l++) { ctx.beginPath(); ctx.moveTo(X(0, l), Y(l)); ctx.lineTo(X(9, l), Y(l)); ctx.stroke(); }
  // Bordure avant (épaisseur du sol damé).
  ctx.fillStyle = '#5a5f75';
  ctx.beginPath(); ctx.moveTo(X(-0.05, 5.05), Y(5.05)); ctx.lineTo(X(9.05, 5.05), Y(5.05));
  ctx.lineTo(X(9.05, 5.05), Y(5.05) + cs * 0.09); ctx.lineTo(X(-0.05, 5.05), Y(5.05) + cs * 0.09); ctx.fill();
  // Bornes lumineuses le long du bord droit (là où entrent les Gloubs).
  for (let l = 0; l <= 5; l++) {
    const px = X(9.08, l), py = Y(l), u = K(l);
    ctx.fillStyle = '#3d4258'; ctx.fillRect(px - u * 0.04, py - u * 0.22, u * 0.08, u * 0.24);
    ctx.fillStyle = '#ff6b5a';
    ctx.beginPath(); ctx.arc(px, py - u * 0.24, u * 0.05, 0, TAU); ctx.fill();
    const gl = ctx.createRadialGradient(px, py - u * 0.24, 0, px, py - u * 0.24, u * 0.25);
    gl.addColorStop(0, 'rgba(255,107,90,.45)'); gl.addColorStop(1, 'rgba(255,107,90,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py - u * 0.24, u * 0.25, 0, TAU); ctx.fill();
  }

  // La base, à gauche : aires des drones, rempart et dôme.
  for (let l = 0; l < 5; l++) {
    const px = X(-0.5, l + 0.55), py = Y(l + 0.55), u = K(l + 0.55);
    ctx.fillStyle = '#3e4359';
    ctx.beginPath(); ctx.ellipse(px, py, u * 0.36, u * 0.16, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = lignes.includes(l) ? '#ffc94a' : '#6b6f80'; ctx.lineWidth = u * 0.03;
    ctx.beginPath(); ctx.ellipse(px, py, u * 0.3, u * 0.12, 0, 0, TAU); ctx.stroke();
  }
  // Rempart : un long mur métallique qui suit le bord gauche, avec une porte par couloir.
  const mx = -1.05;
  const haut = (y) => K(y) * 0.95;
  ctx.beginPath();
  ctx.moveTo(X(mx, -0.4), Y(-0.4));
  ctx.lineTo(X(mx, 5.6), Y(5.6));
  ctx.lineTo(X(mx, 5.6), Y(5.6) - haut(5.6));
  ctx.lineTo(X(mx, -0.4), Y(-0.4) - haut(-0.4));
  ctx.closePath();
  const mg = ctx.createLinearGradient(0, Y(0) - haut(0), 0, Y(5));
  mg.addColorStop(0, '#c8cfe0'); mg.addColorStop(1, '#7c849c');
  ctx.fillStyle = mg; ctx.fill();
  // Dessus du mur (en retrait vers la gauche).
  ctx.beginPath();
  ctx.moveTo(X(mx, -0.4), Y(-0.4) - haut(-0.4)); ctx.lineTo(X(mx, 5.6), Y(5.6) - haut(5.6));
  ctx.lineTo(X(mx - 0.5, 5.6), Y(5.6) - haut(5.6)); ctx.lineTo(X(mx - 0.5, -0.4), Y(-0.4) - haut(-0.4)); ctx.closePath();
  ctx.fillStyle = '#e6eaf4'; ctx.fill();
  ctx.fillStyle = '#5d657e';
  ctx.beginPath();
  ctx.moveTo(X(mx - 0.5, -0.4), Y(-0.4) - haut(-0.4)); ctx.lineTo(X(mx - 0.5, 5.6), Y(5.6) - haut(5.6));
  ctx.lineTo(0, Y(5.6) - haut(5.6)); ctx.lineTo(0, Y(-0.4) - haut(-0.4)); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, Y(-0.4) - haut(-0.4), Math.max(0, X(mx - 0.5, 5.6)), H);
  // Portes des drones et hublots.
  for (let l = 0; l < 5; l++) {
    const y0 = l + 0.18, y1 = l + 0.92, h0 = haut(y0) * 0.62, h1 = haut(y1) * 0.62;
    ctx.beginPath();
    ctx.moveTo(X(mx, y0), Y(y0)); ctx.lineTo(X(mx, y1), Y(y1));
    ctx.lineTo(X(mx, y1), Y(y1) - h1); ctx.lineTo(X(mx, y0), Y(y0) - h0); ctx.closePath();
    ctx.fillStyle = '#1e2336'; ctx.fill();
    ctx.strokeStyle = lignes.includes(l) ? '#ffc94a' : '#555a6c'; ctx.lineWidth = K(l) * 0.035; ctx.stroke();
    const yh = l + 0.55;
    ctx.fillStyle = lignes.includes(l) ? '#7fe9ff' : '#4a5168';
    ctx.beginPath(); ctx.arc(X(mx, yh), Y(yh) - haut(yh) * 0.8, K(yh) * 0.045, 0, TAU); ctx.fill();
  }
  // Sur le rempart : deux petits dômes habités et une antenne, pour qu'on voie bien que c'est la base.
  for (const yd of [0.7, 3.7]) {
    const dx = X(mx - 0.25, yd), dy = Y(yd) - haut(yd), dr = K(yd) * 0.36;
    const dome = ctx.createRadialGradient(dx - dr * 0.3, dy - dr * 0.6, dr * 0.1, dx, dy, dr);
    dome.addColorStop(0, 'rgba(220,245,255,.95)'); dome.addColorStop(0.6, 'rgba(110,170,225,.8)'); dome.addColorStop(1, 'rgba(50,85,140,.9)');
    ctx.fillStyle = dome;
    ctx.beginPath(); ctx.ellipse(dx, dy, dr, dr * 0.9, 0, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(dx, dy, dr * 0.5, dr * 0.9, 0, Math.PI, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,214,120,.9)';
    for (let k = 0; k < 3; k++) ctx.fillRect(dx - dr * 0.5 + k * dr * 0.38, dy - dr * 0.28, dr * 0.16, dr * 0.14);
  }
  const ax = X(mx - 0.25, 2.3), ay = Y(2.3) - haut(2.3), ah = K(2.3) * 0.9;
  ctx.strokeStyle = '#c8cfe0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - ah); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(ax, ay - ah * 0.7, K(2.3) * 0.18, K(2.3) * 0.07, -0.3, 0, Math.PI); ctx.stroke();
  ctx.fillStyle = '#ff6b5a'; ctx.beginPath(); ctx.arc(ax, ay - ah, 3, 0, TAU); ctx.fill();

  if (opts.nuit && theme !== 'nuit') { ctx.fillStyle = 'rgba(5,8,30,.4)'; ctx.fillRect(0, 0, W, H); }

  // Vignette pour fondre les bords.
  const v = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.45, W / 2, H * 0.55, Math.max(W, H) * 0.8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.45)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
