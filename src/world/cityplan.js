/* Plan pur de Port-Ambre : une seule liste de bâtiments pour le dessin, les balles et les tests. */
import { rng } from '../core/util.js';
import { segBox } from '../core/ballistics.js';
import { CRANE } from '../data.js';
import { ALTAIR_BOXES } from './officeplan.js';
export const PITCH = 56, NX = 5, NZ0 = -6, NZ1 = 3, LAND = 3;
export const EDGE = { x: NX * PITCH + 36, z0: NZ0 * PITCH - 36, z1: NZ1 * PITCH + 36 };
export const TYPES = {
  meridian: { w: 24, d: 24, h: 53, roof: 'flat', top: 1.4 }, tour: { w: 22, d: 22, h: 72, roof: 'flat', top: 1.4 }, bureaux: { w: 32, d: 26, h: 44, roof: 'flat', top: 1.4 },
  pierre: { w: 24, d: 24, h: 40, roof: 'flat', top: 1.4 }, brique: { w: 34, d: 30, h: 30, roof: 'flat', top: 1.4 }, immeuble: { w: 28, d: 24, h: 21, roof: 'flat', top: 1.4 }, maison: { w: 17, d: 30, h: 15, roof: 'gable', top: 4 },
};
export const BUILDINGS = (() => {
  const R = rng(9), out = [], add = (type, x, z, yaw) => { const t = TYPES[type]; out.push({ type, x, y: LAND, z, yaw, hx: t.w / 2, hz: t.d / 2, hy: t.h + t.top, h: t.h }); };
  for (let i = -NX; i <= NX; i++) for (let j = NZ0; j <= NZ1; j++) {
    const x = i * PITCH, z = j * PITCH, r = R(), d = Math.hypot(i, j), yaw = [0, Math.PI / 2, Math.PI, -Math.PI / 2][R() * 4 | 0];
    if (!i && !j) { add('meridian', x, z, 0); continue; }
    if (!i && j === NZ0) continue; // tour Altaïr (officeplan.js)
    if (r < 0.07) continue; // placette
    if (j < 0 && j > NZ0 && Math.abs(i) <= 1) add(j < -3 || r < 0.5 ? 'immeuble' : 'brique', x, z, yaw); // vue dégagée devant le toit, jusqu'à la tour Altaïr
    else if (d < 3.6) add(r < 0.2 ? 'tour' : r < 0.45 ? 'bureaux' : r < 0.7 ? 'pierre' : 'brique', x, z, yaw);
    else if (r < 0.14 && j > NZ0 + 1) add('tour', x, z, yaw); else if (r < 0.28) add('bureaux', x, z, yaw); else if (r < 0.48) add('brique', x, z, yaw); else if (r < 0.72) add('immeuble', x, z, yaw);
    else { add('maison', x - 10.5, z, 0); add('maison', x + 10.5, z, Math.PI); }
  }
  return out;
})();
export function cityHeight(x, z) {
  if (Math.abs(x) < EDGE.x && z > EDGE.z0 && z < EDGE.z1) return LAND;
  return Math.abs(x - CRANE.x) < 16 && Math.abs(z - CRANE.z) < 16 ? LAND : -9;
}
export const CITY_BOXES = [...BUILDINGS, ...ALTAIR_BOXES]; // murs pour les balles : bâtiments pleins et plateaux de la tour
export const clearLine = (a, b, boxes = CITY_BOXES) => boxes.every((o) => segBox(a, b, o) < 0);
