/* Cibles d'un contrat : leur position est une fonction du temps, le tir peut donc être résolu d'avance. */
import { rng, smooth } from '../core/util.js';
import { ISLES, PERCHES, RANGE } from '../data.js';
import { frame, isleHeight } from '../world/terrain.js';
import { BUILDINGS, TYPES, LAND, clearLine } from '../world/cityplan.js';
import { PLANS, ROOMS, patrol, lightAt } from '../world/officeplan.js';

const still = (kind, r, p, dy, need) => ({ kind, r, need, base: p, at: () => ({ x: p.x, y: p.y + dy, z: p.z }) });
const orbit = (kind, r, c, o) => ({ kind, r, need: true, at: (t) => ({ x: c.x + Math.cos(o.ph + t * o.sp) * o.rad, y: c.y + Math.sin(o.ph + t * 0.7) * o.bob, z: c.z + Math.sin(o.ph + t * o.sp) * o.rad }) });

// va d'un point à l'autre par à-coups : pause, puis départ brusque
function dart(kind, r, pts, step) { return { kind, r, need: true, at: (t) => { const u = t / step, n = pts.length, i = Math.floor(u), k = smooth(0.4, 1, u - i), a = pts[((i % n) + n) % n], b = pts[(((i + 1) % n) + n) % n]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; } }; }
// familles de drones : rayon, propriétés ajoutées, vol par à-coups
export const DRONES = { drone: [1.25, {}], armor: [1.35, { hp: 2 }], mini: [0.8, {}, true], ghost: [1.25, {}], decoy: [1.25, { decoy: true, need: false }] };
const around = (R, c, rad) => Array.from({ length: 6 }, () => ({ x: c.x + (R() - 0.5) * 2 * rad, y: c.y + (R() - 0.5) * rad * 0.5, z: c.z + (R() - 0.5) * 2 * rad }));

export function isleTargets(I, n, wind) {
  const R = rng(I.seed * 97), F = frame(I), list = [], ground = (p) => ({ ...p, y: Math.max(0, isleHeight(I, p.x, p.z)) }), fl = Object.keys(DRONES).flatMap((k) => Array(n[k] || 0).fill(k));
  fl.forEach((k, i) => { const [r, extra, jumpy] = DRONES[k], c = { ...F.at(-0.1 + R() * 0.55, (i / Math.max(1, fl.length - 1) - 0.5) * 1.15), y: I.H + 9 + R() * 11 }, o = { ph: R() * 6.28, rad: 4 + R() * 10, sp: (0.2 + R() * 0.2) * (1 + wind / 8), bob: 0.8 }; list.push({ ...(jumpy ? dart(k, r, around(R, c, 14), 2.6) : orbit(k, r, c, o)), kind: k === 'decoy' ? 'drone' : k, ...extra }); });
  for (let i = 0; i < (n.spot || 0); i++) list.push({ ...still('spot', 1.15, ground(F.at(0.4, (i - (n.spot - 1) / 2) * 0.36 + 0.22)), 6.2, true), face: Math.atan2(I.x, I.z) });
  for (let i = 0; i < (n.lamp || 0); i++) list.push(still('lamp', 0.8, ground(F.at(0.46 + R() * 0.12, (i / Math.max(1, n.lamp - 1) - 0.5) * 0.95)), 3.1, !fl.length && !n.spot));
  const seq = [2, 4, 1, 3]; for (let i = 0; i < (n.gong || 0); i++) list.push({ ...still('gong', 1.0, ground(F.at(0.4 + (i % 2) * 0.08, (i - (n.gong - 1) / 2) * 0.26)), 3, true), order: seq[i % 4] + Math.floor(i / 4) * 4, face: Math.atan2(I.x, I.z) });
  return list;
}
// en mer, entre l'Île aux Filets et la Lucarne : bouées dans la houle, vedettes qui vont et viennent
export function seaTargets(n, far = 1) {
  const R = rng(57), list = [], at = (deg, d) => { const a = deg * Math.PI / 180; return { x: Math.sin(a) * d, z: -Math.cos(a) * d }; };
  for (let i = 0; i < (n.buoy || 0); i++) { const p = at(34 + (i + 0.2 + R() * 0.6) * 46 / n.buoy, (230 + R() * 290) * far), ph = R() * 6.28; list.push({ kind: 'buoy', r: 0.75, need: true, at: (t) => ({ x: p.x + Math.sin(t * 0.5 + ph) * 1.2, y: 2.3 + Math.sin(t * 1.1 + ph) * 0.7, z: p.z + Math.cos(t * 0.43 + ph) * 1.2 }) }); }
  for (let i = 0; i < (n.boat || 0); i++) { const a = at(36, (270 + i * 55) * far), b = at(78, (290 + i * 55) * far), L = Math.hypot(b.x - a.x, b.z - a.z), sp = (7 + i * 1.4) / L, ph = R() * 2; list.push({ kind: 'boat', r: 0.95, need: true, at: (t) => { const u = ((t * sp + ph) % 2 + 2) % 2, k = smooth(0, 1, u < 1 ? u : 2 - u); return { x: a.x + (b.x - a.x) * k, y: 4.6 + Math.sin(t * 0.9 + ph * 3) * 0.3, z: a.z + (b.z - a.z) * k }; } }); }
  return list;
}
// ville : on ne garde que des places vues depuis toute la longueur du poste de tir
export function cityTargets(perch, n, seed) {
  const P = PERCHES[perch], R = rng(seed), list = [], eyes = [P.min * 0.8, 0, P.max * 0.8].map((g) => P.eye(g)), seen = (p) => eyes.every((e) => clearLine(e, p)), mid = P.eye(0), far = (p, d) => list.every((T) => { const q = T.at(0); return Math.hypot(q.x - p.x, q.z - p.z) > d; });
  const pick = (dMin, dMax, spread) => { const a = P.yaw + (R() - 0.5) * spread, d = dMin + R() * (dMax - dMin); return { x: mid.x - Math.sin(a) * d, z: mid.z - Math.cos(a) * d }; };
  const roofs = BUILDINGS.filter((b) => b.roof !== 'gable' && TYPES[b.type].roof === 'flat' && b.type !== 'meridian');
  const onRoof = (kind, r, dy, need) => {
    for (let k = 0; k < 4000; k++) {
      const b = roofs[R() * roofs.length | 0], dx = b.x - mid.x, dz = b.z - mid.z, d = Math.hypot(dx, dz), ahead = -(dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / d; if (d < 110 || d > 400 || ahead < 0.75) continue;
      const p = { x: b.x - dx / d * 7, y: LAND + b.h + 0.4, z: b.z - dz / d * 7 }, c = { x: p.x, y: p.y + dy, z: p.z };
      if (far(p, 30) && seen(c) && seen({ ...c, y: c.y - 1.3 })) return list.push({ ...still(kind, r, p, dy, need), face: Math.atan2(dx, dz) });
    }
    throw new Error('aucun toit visible pour ' + kind);
  };
  for (let i = 0; i < (n.dish || 0); i++) onRoof('dish', 1.5, 3, true);
  for (let i = 0; i < (n.spot || 0); i++) onRoof('spot', 1.15, 6.2, true);
  const fly = (kind, r, o, extra, jumpy) => {
    for (let k = 0; k < 6000; k++) {
      const c = { ...pick(o.d0, o.d1, 1.3), y: o.y0 + R() * (o.y1 - o.y0) }, T = { ...(jumpy ? dart(kind, r, around(R, c, 15), 2.3) : orbit(kind, r, c, { ph: R() * 6.28, rad: o.rad * (0.5 + R() * 0.7), sp: o.sp * (0.7 + R() * 0.6), bob: o.bob })), ...extra };
      if (!far(c, 22)) continue; let ok = true; const end = jumpy ? 14 : 7 / o.sp, dt = jumpy ? 0.35 : 0.8 / o.sp; for (let t = 0; t < end && ok; t += dt) ok = seen(T.at(t)); if (ok) return list.push(T);
    }
    throw new Error('aucune place pour ' + kind);
  };
  const D = { d0: 120, d1: 380, y0: 34, y1: 62, rad: 11, sp: 0.25, bob: 0.8 };
  for (const k in DRONES) for (let i = 0; i < (n[k] || 0); i++) fly(k === 'decoy' ? 'drone' : k, DRONES[k][0], D, DRONES[k][1], DRONES[k][2]);
  for (let i = 0; i < (n.balloon || 0); i++) fly('balloon', 1.9, { d0: 160, d1: 420, y0: 55, y1: 88, rad: 30, sp: 0.085, bob: 3 }, {});
  return list;
}
// tour Altaïr : robots de ronde et plafonniers d'un plan
export function officeTargets(id) {
  return PLANS[id].map((k) => (k.kind === 'robot' ? { kind: 'robot', r: 0.42, need: true, ...patrol(k.floor, k.pts, k.ph) } : { ...still('light', 0.4, lightAt(k), 0, false), floor: k.floor, room: k.room, w: ROOMS[k.room][1] - ROOMS[k.room][0], d: ROOMS[k.room][3] - ROOMS[k.room][2] }));
}
// stand de tir : une seule cible à d mètres, au cap RANGE.az
export function rangeTarget(kind, d) {
  const a = RANGE.az * Math.PI / 180, p = { x: Math.sin(a) * d, z: -Math.cos(a) * d }, side = { x: Math.cos(a), z: Math.sin(a) }, c = { ...p, y: 16 }, R = rng(d | 0);
  if (kind === 'fixe') return orbit('drone', DRONES.drone[0], c, { ph: 0, rad: 0, sp: 0, bob: 0.3 });
  if (kind === 'mini') return dart('mini', DRONES.mini[0], around(R, c, 10), 2.6);
  if (kind === 'drone' || kind === 'ghost' || kind === 'armor') return { ...orbit(kind, DRONES[kind][0], c, { ph: 0, rad: 6, sp: 0.25, bob: 0.8 }), ...DRONES[kind][1] };
  if (kind === 'balloon') return orbit('balloon', 1.9, { ...p, y: 34 }, { ph: 0, rad: 9, sp: 0.08, bob: 2 });
  if (kind === 'buoy') return { kind: 'buoy', r: 0.75, need: true, at: (t) => ({ x: p.x + Math.sin(t * 0.5) * 1.2, y: 2.3 + Math.sin(t * 1.1) * 0.7, z: p.z + Math.cos(t * 0.43) * 1.2 }) };
  const L = Math.max(60, d * 0.12), sp = 8 / L; // vedette : va et vient en travers, à vitesse de croisière
  return { kind: 'boat', r: 0.95, need: true, at: (t) => { const u = ((t * sp) % 2 + 2) % 2, k = smooth(0, 1, u < 1 ? u : 2 - u) - 0.5; return { x: p.x + side.x * L * k, y: 4.6 + Math.sin(t * 0.9) * 0.3, z: p.z + side.z * L * k }; } };
}
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
export function targetsFor(c) {
  if (c.range) return [rangeTarget(c.kind, c.d)];
  if (PERCHES[c.perch].place === 'ville') return [...(PLANS[c.id] ? officeTargets(c.id) : []), ...cityTargets(c.perch, c.t, hash(c.id))];
  const isles = c.free ? ISLES : ISLES.filter((I) => I.id === c.isle);
  return [...isles.flatMap((I) => isleTargets(I, c.t, c.wind)), ...seaTargets(c.t, c.sea)];
}
