/* Relief pur (sans Three.js) : le sol dessiné, les tirs et le décor lisent la même fonction. */
import { HOME, ISLES } from '../data.js';
import { fbm, noise, smooth } from '../core/util.js';

export const ALL = [HOME, ...ISLES];
// f : 1 au centre, 0 au rivage, négatif en mer
export function edgeF(I, x, z) {
  const dx = x - I.x, dz = z - I.z, r = Math.hypot(dx, dz); if (r < 0.001) return 1;
  const cx = dx / r, cz = dz / r, e = I.R * (0.8 + 0.28 * (noise(cx * 1.7 + I.seed, cz * 1.7 + I.seed * 2) - 0.2) + 0.06 * noise(cx * 6 + I.seed, cz * 6));
  return 1 - r / e;
}
export function isleHeight(I, x, z) {
  const f = edgeF(I, x, z);
  if (f < 0) return Math.max(-9, f * 22);
  const rough = fbm(x * 0.035 + I.seed, z * 0.035) - 0.45, flat = smooth(0.4, 0.5, f);
  const h = 1.5 * smooth(0, 0.08, f) + (I.H - 1.5) * smooth(0.07, 0.42, f);
  return h + rough * 5 * smooth(0.05, 0.2, f) * (1 - flat);
}
export function height(x, z) {
  let best = -9;
  for (const I of ALL) { const dx = x - I.x, dz = z - I.z; if (dx * dx + dz * dz < I.R * I.R * 1.6) best = Math.max(best, isleHeight(I, x, z)); }
  return best;
}
// repère local d'une île : u = direction du phare, v = perpendiculaire
export function frame(I) {
  const d = Math.hypot(I.x, I.z), ux = -I.x / d, uz = -I.z / d;
  return { at: (u, v) => ({ x: I.x + ux * u * I.R + uz * v * I.R, z: I.z + uz * u * I.R - ux * v * I.R }), ux, uz, yaw: Math.atan2(ux, uz) };
}
/* Décor du plateau : arrivée du chemin et pavillon. */
export function sites(I) {
  const F = frame(I), g = (p) => ({ ...p, y: isleHeight(I, p.x, p.z) });
  return { land: g(F.at(0.33, 0)), temple: g(F.at(-0.12, 0)), F };
}
/* Emprises des bâtiments  : murs pour les balles, hors du chemin. */
const B = {
  phare: [[0.3, -0.42, 9, 7, 5.6, 2.4], [-0.05, -0.5, 7, 6, 3.2, 0.6]],
  filets: [[0.02, 0.4, 11, 8, 5.8, 0.4], [-0.28, 0.32, 9, 8, 5.6, 0.9], [-0.4, 0.0, 12, 8, 5.8, 0], [-0.26, -0.36, 10, 8, 5.6, -0.7]],
  lucarne: [[-0.42, 0.05, 16, 9, 6.2, 0], [-0.2, 0.42, 10, 8, 5.8, 1.0], [-0.18, -0.4, 10, 8, 5.8, -0.9]],
  veille: [[-0.44, 0.0, 18, 10, 8.4, 0], [-0.3, 0.36, 12, 9, 5.8, 0.8], [-0.3, -0.36, 12, 9, 5.8, -0.8]],
  large: [[-0.42, -0.1, 14, 9, 7.2, 0.2], [-0.24, 0.4, 10, 8, 5.8, 0.9]], // sémaphore et maison du gardien
};
export function houses(I) {
  const F = I.id === 'phare' ? { at: (u, v) => ({ x: u * I.R, z: v * I.R }), yaw: 0 } : frame(I);
  return B[I.id].map(([u, v, w, d, h, yaw]) => { const p = F.at(u, v); return { x: p.x, z: p.z, y: isleHeight(I, p.x, p.z) - 0.15, hx: w / 2, hz: d / 2, hy: h + 2.5, h, yaw: F.yaw + yaw }; });
}
export const DOME = { u: -0.02, v: 0.36, r: 7.5 }; // observatoire de la Lucarne
export function domeAt(I) { const p = frame(I).at(DOME.u, DOME.v); return { x: p.x, z: p.z, y: isleHeight(I, p.x, p.z), r: DOME.r }; }
