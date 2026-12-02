/* Balistique pure, sans Three.js (testée par test/logic.mjs). Traînée linéaire : la trajectoire a une forme exacte,
   donc aucun pas d'intégration et la portée de la hausse tombe juste. Vecteurs = { x, y, z } en mètres. */
export const G = 9.81, K = 0.15; // portée limite v0/K : 4,1 km avec le canon de base

// position après t secondes : vent = vitesse de l'air
export function posAt(p0, v0, wind, t, out = {}) {
  const e = (1 - Math.exp(-K * t)) / K, uy = wind.y - G / K;
  out.x = p0.x + wind.x * t + (v0.x - wind.x) * e;
  out.y = p0.y + uy * t + (v0.y - uy) * e;
  out.z = p0.z + wind.z * t + (v0.z - wind.z) * e;
  return out;
}
export const timeTo = (range, v0) => { const k = 1 - K * range / v0; return k > 0.01 ? -Math.log(k) / K : Infinity; };
export function dropAt(range, v0) { const t = timeTo(range, v0); return G / K * t - G / (K * K) * (1 - Math.exp(-K * t)); }
// angle à ajouter pour toucher à `range` : la hausse
export function zeroAngle(range, v0) { // point fixe : au-delà de 1,5 km l'angle n'est plus petit, la vitesse horizontale baisse
  if (!(range > 0)) return 0;
  let a = Math.atan(dropAt(range, v0) / range);
  for (let i = 0; i < 5; i++) { const vx = v0 * Math.cos(a), t = timeTo(range, vx); if (!Number.isFinite(t)) break; a = Math.asin(Math.min(1, G / K * (t * vx / range - 1) / v0)); }
  return a;
}

// plus petit t dans [0,1] où le segment a-b entre dans la sphère, ou -1
export function segSphere(a, b, c, r) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, mx = a.x - c.x, my = a.y - c.y, mz = a.z - c.z;
  const A = dx * dx + dy * dy + dz * dz, B = mx * dx + my * dy + mz * dz, C = mx * mx + my * my + mz * mz - r * r;
  if (C <= 0) return 0; if (A === 0) return -1;
  const D = B * B - A * C; if (D < 0) return -1;
  const t = (-B - Math.sqrt(D)) / A; return t >= 0 && t <= 1 ? t : -1;
}
// boîte orientée { x, y, z, hx, hy, hz, yaw } : y = base, hy = hauteur totale
export function segBox(a, b, o) {
  const c = Math.cos(-o.yaw), s = Math.sin(-o.yaw), L = (p) => { const x = p.x - o.x, z = p.z - o.z; return [x * c + z * s, p.y - o.y, -x * s + z * c]; };
  const p = L(a), q = L(b), lo = [-o.hx, 0, -o.hz], hi = [o.hx, o.hy, o.hz]; let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    const d = q[i] - p[i];
    if (Math.abs(d) < 1e-9) { if (p[i] < lo[i] || p[i] > hi[i]) return -1; continue; }
    let u = (lo[i] - p[i]) / d, v = (hi[i] - p[i]) / d; if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return -1;
  }
  return t0;
}
/* Résout un tir entier à l'avance. targets : [{ posAt(t) -> {x,y,z}, r, ref }] où t = secondes depuis le tir.
   Renvoie { t, point, ref } ; ref = null pour l'eau, le sol, un mur, ou rien. */
export function solveShot({ p0, v0, wind, targets, ground, boxes = [], maxT = 9, dt = 1 / 240 }) {
  const vl = Math.hypot(v0.x, v0.z) || 1, near = boxes.filter((o) => Math.abs((o.x - p0.x) * v0.z - (o.z - p0.z) * v0.x) / vl < o.hx + o.hz + 12); // murs loin de la trajectoire écartés
  let a = { ...p0 }, b = {};
  for (let t = 0; t < maxT; t += dt) {
    posAt(p0, v0, wind, t + dt, b);
    let best = 2, ref = null, kind = 'air';
    for (const g of targets) {
      const c = g.posAt(t + dt / 2), reach = g.r + 20; // rejet rapide
      if (Math.abs(c.x - a.x) > reach || Math.abs(c.z - a.z) > reach) continue;
      const k = segSphere(a, b, c, g.r); if (k >= 0 && k < best) { best = k; ref = g.ref; kind = 'target'; }
    }
    for (const o of near) { const k = segBox(a, b, o); if (k >= 0 && k < best) { best = k; ref = null; kind = 'wall'; } }
    if (best > 1) {
      const h = Math.max(0, ground(b.x, b.z));
      if (b.y <= h) { best = 1; kind = h > 0.05 ? 'ground' : 'water'; }
    }
    if (best <= 1) return { t: t + dt * best, ref, kind, point: { x: a.x + (b.x - a.x) * best, y: a.y + (b.y - a.y) * best, z: a.z + (b.z - a.z) * best } };
    a = { ...b };
  }
  return { t: maxT, ref: null, kind: 'air', point: a };
}
