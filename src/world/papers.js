/* Feuilles dessinées du tableau : contrats, coupures, plan, photos. */
import { canvasTex } from './tex.js';
import { rng } from '../core/util.js';
const SKY = (t) => (t < 0.35 ? ['#5b7fb8', '#f0b483'] : t < 0.7 ? ['#4a3f86', '#e07f86'] : ['#0f1838', '#4a5c98']);
// vignette du lieu : même dessin sur la feuille 3D et sur la fiche ouverte
export function drawPlace(g, c, x, y, w, h) {
  const R = rng(c.id.length * 31 + c.id.charCodeAt(0)), [a, b] = SKY(c.tod), s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, a); s.addColorStop(0.75, b); s.addColorStop(1, b);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = s; g.fillRect(x, y, w, h);
  if (c.tod > 0.7) { g.fillStyle = '#e9edff'; for (let i = 0; i < 40; i++) g.fillRect(x + R() * w, y + R() * h * 0.6, 1.4, 1.4); }
  g.fillStyle = c.tod > 0.7 ? '#dfe6ff' : '#fff0cf'; g.beginPath(); g.arc(x + w * 0.74, y + h * (0.4 + c.tod * 0.2), h * 0.08, 0, 7); g.fill();
  const ink = c.tod > 0.7 ? '#0a1026' : '#3a2440', base = y + h * 0.72;
  if (c.az) { // contrat en mer : trois feux sur l'eau
    g.fillStyle = c.tod > 0.7 ? '#1b2a5a' : '#8a6a92'; g.fillRect(x, base, w, h); for (let i = 0; i < 3; i++) { const u = x + w * (0.2 + i * 0.27), v = base + h * (0.06 + i * 0.05); g.fillStyle = ink; g.beginPath(); g.moveTo(u - w * 0.07, v); g.lineTo(u + w * 0.08, v); g.lineTo(u + w * 0.05, v + h * 0.05); g.lineTo(u - w * 0.05, v + h * 0.05); g.fill(); g.fillRect(u - 2, v - h * 0.16, 4, h * 0.16); g.fillStyle = '#ffd28a'; g.beginPath(); g.arc(u, v - h * 0.17, h * 0.022, 0, 7); g.fill(); }
  } else if (c.perch === 'phare') {
    g.fillStyle = c.tod > 0.7 ? '#1b2a5a' : '#8a6a92'; g.fillRect(x, base, w, h); g.fillStyle = ink; g.beginPath(); g.moveTo(x + w * 0.2, base + h * 0.05);
    g.bezierCurveTo(x + w * 0.3, base - h * 0.16, x + w * 0.42, base - h * 0.2, x + w * 0.55, base - h * 0.16); g.bezierCurveTo(x + w * 0.7, base - h * 0.12, x + w * 0.76, base, x + w * 0.84, base + h * 0.05); g.fill();
    for (let i = 0; i < 3; i++) { const u = x + w * (0.36 + i * 0.11), v = base - h * 0.2; g.fillRect(u, v, w * 0.05, h * 0.08); g.beginPath(); g.moveTo(u - 2, v); g.lineTo(u + w * 0.025, v - h * 0.06); g.lineTo(u + w * 0.05 + 2, v); g.fill(); }
  } else {
    g.fillStyle = ink; for (let i = 0, u = x - 4; u < x + w; i++) { const bw = w * (0.07 + R() * 0.07), bh = h * (0.18 + R() * 0.42); g.fillRect(u, y + h - bh, bw, bh); g.fillStyle = '#ffd28a'; for (let k = 0; k < 7; k++) if (R() < 0.6) g.fillRect(u + 3 + R() * (bw - 7), y + h - bh + 5 + R() * (bh - 9), 2.4, 3.4); g.fillStyle = ink; u += bw + 1; }
    if (c.perch === 'grue') { g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.moveTo(x + w * 0.16, y + h); g.lineTo(x + w * 0.2, y + h * 0.25); g.lineTo(x + w * 0.24, y + h); g.moveTo(x + w * 0.1, y + h * 0.34); g.lineTo(x + w * 0.62, y + h * 0.12); g.stroke(); }
  }
  if (c.fog) { const f = g.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, 'rgba(235,214,196,.25)'); f.addColorStop(1, 'rgba(235,214,196,.85)'); g.fillStyle = f; g.fillRect(x, y, w, h); }
  g.restore();
}
function paper(g, w, h, tone, seed) {
  const R = rng(seed); g.fillStyle = tone; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,60,30,${R() * 0.07})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); }
  const e = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.75); e.addColorStop(0, 'rgba(120,80,40,0)'); e.addColorStop(1, 'rgba(120,80,40,.22)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
}
export function wrap(g, text, x, y, width, lh, max = 99) { let line = '', n = 0; for (const word of text.split(' ')) { if (g.measureText(line + word).width > width && line) { g.fillText(line, x, y + n++ * lh); line = ''; if (n >= max) return n; } line += word + ' '; } g.fillText(line, x, y + n * lh); return n + 1; }
const MEDAL_INK = ['', '#a8693a', '#9aa3ad', '#d4a537'];
// sceau rond étoilé : bronze, argent ou or
export function drawMedal(g, x, y, r, m) {
  g.save(); g.fillStyle = MEDAL_INK[m]; g.strokeStyle = 'rgba(40,24,16,.7)'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,248,230,.9)'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.3 : r * 0.68; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); g.restore();
}
export function sheetTex(c, state, reward, medal = 0) {
  return canvasTex(384, 512, (g, w, h) => {
    paper(g, w, h, c.free ? '#dfe8ea' : '#f1e6cf', c.id.length * 7 + c.title.length);
    if (state === 'locked') { g.fillStyle = '#b99563'; g.fillRect(0, 0, w, h); paper(g, w, h, '#c6a26d', 5); g.strokeStyle = 'rgba(80,50,20,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 20); g.lineTo(w / 2, 220); g.lineTo(w, 20); g.stroke(); g.fillStyle = '#7d2a26'; g.beginPath(); g.arc(w / 2, 222, 34, 0, 7); g.fill(); g.fillStyle = 'rgba(40,22,10,.75)'; g.font = '30px "Courier Prime", monospace'; g.textAlign = 'center'; g.fillText('pli scellé', w / 2, 330); g.font = '42px Caveat, cursive'; g.fillText(`après ${c.need} affaire${c.need > 1 ? 's' : ''}`, w / 2, 390); return; }
    g.fillStyle = '#2c2430'; g.font = '700 34px "Courier Prime", monospace'; const n = wrap(g, c.title, 28, 58, w - 50, 36, 2);
    g.font = '22px "Courier Prime", monospace'; g.fillStyle = '#6a5548'; g.fillText(c.where, 28, 58 + n * 36);
    drawPlace(g, c, 28, 150, w - 56, 190); g.strokeStyle = '#fffaf0'; g.lineWidth = 8; g.strokeRect(28, 150, w - 56, 190);
    g.fillStyle = '#2c2430'; g.font = '23px "Courier Prime", monospace'; wrap(g, c.todo, 28, 382, w - 56, 27, 3);
    g.font = '40px Caveat, cursive'; g.fillStyle = '#8e3140'; g.fillText(c.free ? 'sans prime' : reward, 28, 490); for (let i = 0; c.hard && i < 5; i++) { g.beginPath(); g.arc(w - 122 + i * 22, 480, 7, 0, 7); g.lineWidth = 2.5; g.strokeStyle = '#8e3140'; g.stroke(); if (i < c.hard) g.fill(); }
    if (state === 'done') { g.save(); g.translate(w * 0.62, h * 0.52); g.rotate(-0.28); g.strokeStyle = g.fillStyle = 'rgba(170,36,40,.82)'; g.lineWidth = 7; g.strokeRect(-110, -38, 220, 74); g.font = '700 54px "Courier Prime", monospace'; g.textAlign = 'center'; g.fillText('RÉGLÉ', 0, 18); g.restore(); }
    if (medal) drawMedal(g, w - 58, 168, 30, medal);
  });
}
export const clipTex = (kind) => canvasTex(256, 256, (g, w, h) => {
  const R = rng(kind.length * 17);
  if (kind === 'journal') { paper(g, w, h, '#e4dcc8', 3); g.fillStyle = '#2c2430'; g.font = '700 30px "Courier Prime", serif'; g.fillText('L’ÉCHO DU PORT', 12, 36); g.fillRect(10, 46, w - 20, 2); g.font = '700 22px "Courier Prime", serif'; wrap(g, 'Qui envoie ces drones ?', 12, 74, w - 24, 24); g.fillStyle = 'rgba(44,36,48,.55)'; for (let y = 132; y < 246; y += 9) { g.fillRect(12, y, 104 - R() * 30, 3); g.fillRect(134, y, 108 - R() * 30, 3); } return; }
  if (kind === 'plan') { paper(g, w, h, '#cfdcd8', 8); g.strokeStyle = '#4d6f74'; g.lineWidth = 2; for (const [x, y, r] of [[128, 150, 16], [128, 66, 24], [214, 168, 26], [70, 224, 22]]) { g.beginPath(); for (let a = 0; a <= 6.4; a += 0.3) g.lineTo(x + Math.cos(a) * r * (0.85 + R() * 0.3), y + Math.sin(a) * r * (0.85 + R() * 0.3)); g.closePath(); g.stroke(); } g.font = '24px Caveat, cursive'; g.fillStyle = '#7d2a26'; g.fillText('phare', 146, 148); g.fillText('340 m', 138, 112); g.fillText('1 500 m ?', 84, 206); return; }
  if (kind === 'note') { paper(g, w, h, '#f2d977', 9); g.fillStyle = '#3a2a30'; g.font = '38px Caveat, cursive'; wrap(g, 'Respirer. Viser. Attendre que le vent tombe.', 20, 60, w - 36, 44); return; }
  paper(g, w, h, '#f7f1e6', 4); drawPlace(g, { id: kind, tod: kind === 'p1' ? 0.1 : 0.9, perch: kind === 'p1' ? 'grue' : 'phare' }, 14, 14, w - 28, w - 70);
});
