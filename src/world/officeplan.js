/* Tour Altaïr (pure, sans Three.js) : plateaux vitrés, cloisons, robots de ronde, plafonniers.
   Les mêmes boîtes servent aux balles, au télémètre et au regard des robots. -z = nord ; la façade vitrée regarde le sud (+z). */
import { segBox } from '../core/ballistics.js';
import { smooth } from '../core/util.js';

const LAND = 3; // sol de la ville (cityplan.js)
export const ALTAIR = { x: 0, z: -336, hx: 15, hz: 11, floors: 13, fh: 3.6 };
export const FRONT = ALTAIR.z + ALTAIR.hz, BACK = ALTAIR.z - ALTAIR.hz; // façade sud, façade nord
export const slab = (f) => LAND + f * ALTAIR.fh; // dessus du plancher de l'étage f
// pièces côté façade (W, M, E), couloir devant le noyau ; [x0, x1, z0, z1]
export const ROOMS = { W: [-15, -5, -333, FRONT], M: [-5, 5, -333, FRONT], E: [5, 15, -333, FRONT], C: [-15, 15, -338, -333] };
export const CORE = { x: 0, z: -341.5, hx: 4, hz: 3.5 }; // ascenseurs et escaliers, alarme sur sa face sud
export const alarmAt = (f) => ({ x: 0, y: slab(f), z: CORE.z + CORE.hz + 0.4 });
export const WALK = 1.1, RUN = 3.4, SEE = 14, SEE_DARK = 4.5, CONE = Math.cos(65 * Math.PI / 180);

// boîtes : planchers (étages 1 à 13, le 13 = toit), poteaux d'angle, noyau, cloisons de chaque étage
export const ALTAIR_BOXES = (() => {
  const A = ALTAIR, out = [], B = (x, y, z, hx, hy, hz, more) => out.push({ x, y, z, hx, hy, hz, yaw: 0, ...more });
  for (let f = 1; f <= A.floors; f++) B(A.x, slab(f) - 0.3, A.z, A.hx, 0.3, A.hz);
  for (const sx of [-1, 1]) for (const z of [FRONT - 0.3, BACK + 0.3]) B(A.x + sx * (A.hx - 0.3), LAND, z, 0.3, A.floors * A.fh, 0.3);
  B(CORE.x, LAND, CORE.z, CORE.hx, A.floors * A.fh + 2.5, CORE.hz, { wall: true });
  for (let f = 0; f < A.floors; f++) for (const x of [-5, 5]) B(x, slab(f), (-333 + FRONT - 0.4) / 2, 0.08, 2.9, (FRONT - 0.4 + 333) / 2, { wall: true, floor: f });
  return out;
})();
const WALLS = ALTAIR_BOXES.filter((o) => o.wall);
const wallsOf = (f) => WALLS.filter((o) => o.floor === undefined || o.floor === f);

// ronde : [x, z, attente] répétés en boucle ; at(t) = poitrine, face(t) = cap de marche
export function patrol(floor, pts, ph = 0) {
  const y = slab(floor) + 1.25, seg = []; let T = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); seg.push({ p, q, t0: T, w: p[2] || 0, m: d / WALK }); T += (p[2] || 0) + d / WALK; });
  const where = (t) => { const u = ((t + ph * T) % T + T) % T; const s = seg.find((k) => u < k.t0 + k.w + k.m) || seg[seg.length - 1], v = u - s.t0; const k = v < s.w ? 0 : smooth(0, 1, (v - s.w) / s.m); return { s, k, x: s.p[0] + (s.q[0] - s.p[0]) * k, z: s.p[1] + (s.q[1] - s.p[1]) * k }; };
  return { floor, period: T, at: (t) => { const w = where(t); return { x: w.x, y, z: w.z }; }, face: (t) => { const { s } = where(t); return Math.atan2(s.q[0] - s.p[0], s.q[1] - s.p[1]); } };
}
// course vers l'alarme : couloir puis noyau ; part de p à l'instant t0
export function runPath(floor, p, t0) {
  const y = slab(floor) + 1.25, a = alarmAt(floor), mid = { x: p.x, z: -335.5 }, pts = [p, mid, a], L = [Math.hypot(mid.x - p.x, mid.z - p.z), Math.hypot(a.x - mid.x, a.z - mid.z)], T = (L[0] + L[1]) / RUN;
  const at = (t) => { let d = Math.max(0, t - t0) * RUN; for (let i = 0; i < 2; i++) { if (d <= L[i] || i === 1) { const k = L[i] ? Math.min(1, d / L[i]) : 1; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y, z: pts[i].z + (pts[i + 1].z - pts[i].z) * k }; } d -= L[i]; } };
  return { at, end: t0 + T, face: (t) => { const d = Math.max(0, t - t0) * RUN, i = d < L[0] ? 0 : 1; return Math.atan2(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z); } };
}
export const roomOf = (p) => { for (const k of ['W', 'M', 'E', 'C']) { const r = ROOMS[k]; if (p.x >= r[0] && p.x <= r[1] && p.z >= r[2] && p.z <= r[3]) return k; } return 'C'; };
// un robot (œil à 1,6 m, cap face) voit-il un corps au sol (b) ? lit = pièce du corps éclairée
export function sees(e, face, b, floor, lit) {
  const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz); if (d > (lit ? SEE : SEE_DARK) || d < 0.01) return d < 0.01;
  if ((dx * Math.sin(face) + dz * Math.cos(face)) / d < CONE) return false;
  const y = slab(floor) + 1, a = { x: e.x, y, z: e.z }, c = { x: b.x, y, z: b.z };
  return wallsOf(floor).every((o) => segBox(a, c, o) < 0);
}
/* Plans des contrats : robots (étage, ronde, déphasage) et plafonniers (étage, pièce). */
const R = (floor, pts, ph = 0) => ({ kind: 'robot', floor, pts, ph }), Lt = (floor, room) => ({ kind: 'light', floor, room });
export const PLANS = {
  altair: [Lt(8, 'W'), Lt(8, 'M'), Lt(8, 'E'),
    R(8, [[-13, -327, 2], [-7, -327, 2], [-7, -331, 1.5], [-13, -331, 1.5]]),
    R(8, [[-3.5, -326.5, 2.5], [3.5, -326.5, 2.5]]), R(8, [[3.5, -332, 2], [-3.5, -332, 2]], 0.3),
    R(8, [[7, -329, 3], [13, -329, 3]])],
  ronde: [Lt(10, 'W'), Lt(10, 'M'), Lt(10, 'E'),
    R(10, [[-12, -335.5, 3], [12, -335.5, 3]]),
    R(10, [[-13, -326.5, 2], [-7, -326.5, 2]]),
    R(10, [[-3, -331, 2.5], [3, -327, 2.5]]),
    R(10, [[6.5, -326.5, 2], [13.5, -326.5, 2]]), R(10, [[13.5, -331.5, 2], [6.5, -331.5, 2]], 0.5)],
  inventaire: [Lt(9, 'M'), Lt(9, 'E'), Lt(11, 'W'), Lt(11, 'E'),
    R(9, [[-12, -335.5, 2.5], [12, -335.5, 2.5]], 0.2), R(9, [[-3.5, -326.5, 2], [3.5, -326.5, 2]]), R(9, [[3.5, -331.5, 2], [-3.5, -331.5, 2]], 0.6), R(9, [[7, -327, 2], [13, -331, 2]]),
    R(11, [[12, -335.5, 3], [-12, -335.5, 3]], 0.7), R(11, [[-13, -326.5, 2], [-7, -326.5, 2]]), R(11, [[-7, -331.5, 2], [-13, -331.5, 2]], 0.4), R(11, [[7, -329, 2.5], [13, -329, 2.5], [10, -326.5, 1]])],
};
export function lightAt(L) { const r = ROOMS[L.room]; return { x: (r[0] + r[1]) / 2, y: slab(L.floor) + 2.7, z: (r[2] + r[3]) / 2 }; } // suspension sous le plafond
/* Existe-t-il un ordre sans alerte ? Un robot peut tomber si un point de sa ronde n'est vu par aucun robot vivant sur toute sa
   ronde à lui (phase ignorée, le jeu tire les phases au hasard). Plafonniers éteints à volonté. Renvoie l'ordre ou null. */
export function safeOrder(plan) {
  const bots = plan.filter((k) => k.kind === 'robot').map((k) => patrol(k.floor, k.pts, k.ph)), lights = plan.filter((k) => k.kind === 'light');
  const samples = (b, dt) => Array.from({ length: Math.ceil(b.period / dt) }, (_, i) => i * dt);
  const bodies = bots.map((b) => samples(b, 0.5).map((t) => ({ ...b.at(t), room: roomOf(b.at(t)) })));
  const view = bots.map((b) => samples(b, 0.25).map((t) => ({ e: b.at(t), f: b.face(t) })));
  // seen[v][i] = liste de [w, éclairé?] qui voient le corps i de v
  const seen = bodies.map((list, v) => list.map((p) => { const out = []; bots.forEach((w, j) => { if (j === v || w.floor !== bots[v].floor) return; for (const lit of [true, false]) if (view[j].some((o) => sees(o.e, o.f, p, w.floor, lit))) out.push([j, lit]); }); return out; }));
  const lightOf = (floor, room) => lights.findIndex((L) => L.floor === floor && L.room === room);
  const full = (1 << bots.length) - 1, start = { alive: full, dark: 0, path: [] }, done = new Set(), Q = [start];
  while (Q.length) {
    const s = Q.shift(), key = s.alive + ':' + s.dark; if (done.has(key)) continue; done.add(key); if (!s.alive) return s.path;
    lights.forEach((L, i) => { if (!(s.dark & (1 << i))) Q.push({ alive: s.alive, dark: s.dark | (1 << i), path: [...s.path, 'light ' + L.floor + L.room] }); });
    bots.forEach((b, v) => {
      if (!(s.alive & (1 << v))) return;
      const ok = bodies[v].some((p, i) => { const li = lightOf(b.floor, p.room), lit = li < 0 || !(s.dark & (1 << li)); return seen[v][i].every(([w, l]) => !(s.alive & (1 << w)) || l !== lit); });
      if (ok) Q.push({ alive: s.alive & ~(1 << v), dark: s.dark, path: [...s.path, 'robot ' + v] });
    });
  }
  return null;
}
