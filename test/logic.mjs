// node test/logic.mjs
import assert from 'node:assert/strict';
import * as B from '../src/core/ballistics.js';
import { ISLES, HOME, GALLERY_Y, UPG, SKINS, CONTRACTS, FREE, PERCHES, PAY, NAMES, stats, level, par, weather, RANGE, rangeWindDir } from '../src/data.js';
import { daily, dayKey } from '../src/game/daily.js';
import { height, houses } from '../src/world/terrain.js';
import { BUILDINGS, CITY_BOXES, cityHeight } from '../src/world/cityplan.js';
import { PLANS, safeOrder, patrol, runPath, sees, ALTAIR_BOXES } from '../src/world/officeplan.js';
import { clean, buy, isOpen, medalOf } from '../src/core/save.js';
import { targetsFor } from '../src/game/targets-logic.js';

// balistique : la forme exacte colle à une intégration fine
{
  const p0 = { x: 0, y: 10, z: 0 }, v0 = { x: 0, y: 5, z: -600 }, w = { x: 4, y: 0, z: 0 }, p = { ...p0 }, v = { ...v0 }, dt = 1e-5;
  for (let t = 0; t < 1 - 1e-9; t += dt) { v.x -= B.K * (v.x - w.x) * dt; v.y -= (B.K * v.y + B.G) * dt; v.z -= B.K * v.z * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; }
  const q = B.posAt(p0, v0, w, 1);
  for (const k of 'xyz') assert.ok(Math.abs(p[k] - q[k]) < 0.02, `${k} ${p[k]} ${q[k]}`);
}
// la hausse fait mouche à toutes les distances des missions, avec les deux canons, sans vent
for (const v of [620, 820]) for (const R of [100, 340, 540, 780, 900, 1500, 2100]) {
  const a = B.zeroAngle(R, v), t = B.timeTo(R, v * Math.cos(a)), p = B.posAt({ x: 0, y: 0, z: 0 }, { x: 0, y: v * Math.sin(a), z: -v * Math.cos(a) }, { x: 0, y: 0, z: 0 }, t);
  assert.ok(Math.abs(p.y) < 0.15 && Math.abs(p.z + R) < 0.01, `hausse ${v} ${R} : ${p.y}`);
}
assert.equal(B.segSphere({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }, 1), 0.4);
assert.equal(B.segSphere({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, { x: 5, y: 2, z: 0 }, 1), -1);
assert.ok(B.segBox({ x: 0, y: 1, z: 5 }, { x: 0, y: 1, z: -5 }, { x: 0, y: 0, z: 0, hx: 2, hy: 3, hz: 1, yaw: 0 }) === 0.4);
assert.equal(B.segBox({ x: 0, y: 4, z: 5 }, { x: 0, y: 4, z: -5 }, { x: 0, y: 0, z: 0, hx: 2, hy: 3, hz: 1, yaw: 0.4 }), -1);

// contrats : chaque cible peut être touchée depuis le poste de tir, murs et toits compris
// défi du jour : un an de feuilles, toutes jouables, aucune tombée sur le secours
const DAYS = Array.from({ length: 366 }, (_, i) => daily(dayKey(new Date(2026, 11, 4 + i))));
for (const c of DAYS) { assert.notEqual(c.title, 'Défi du jour', c.day + ' secours'); assert.ok(!c.id.includes(':') && c.todo && c.pay > 0, c.day); }
assert.equal(daily('2027-03-02').todo, daily('2027-03-02').todo); assert.ok(new Set(DAYS.slice(0, 30).map((c) => c.todo + c.where)).size > 15);
// stand de tir : toutes les cibles, de près comme au plus loin, au vent le plus fort
const STAND = Object.keys(RANGE.kinds).flatMap((kind) => [RANGE.min, 400, 1200, RANGE.max].map((d) => ({ id: `stand-${kind}-${d}`, free: true, range: true, perch: 'phare', az: RANGE.az, wind: RANGE.wind, kind, d, t: {} })));
for (const c of STAND) { const [T] = targetsFor(c), p = T.at(0), d = Math.hypot(p.x, p.z); assert.ok(Math.abs(d - c.d) < 20, c.id + ' distance ' + d); if (T.kind === 'buoy' || T.kind === 'boat') for (let t = 0; t < 40; t += 1) { const q = T.at(t); assert.ok(height(q.x, q.z) < 0, c.id + ' sur la terre'); } }
for (const c of [...CONTRACTS, ...FREE, ...DAYS, ...STAND]) {
  const P = PERCHES[c.perch], list = targetsFor(c), city = P.place === 'ville', ground = city ? cityHeight : height, boxes = city ? CITY_BOXES : ISLES.concat(HOME).flatMap(houses);
  if (!c.free) { const need = list.filter((t) => t.need).length; assert.ok(need > 0, c.id); const shots = list.filter((t) => t.need).reduce((n, t) => n + (t.hp || 1), 0); if (c.ammo) assert.ok(c.ammo >= shots + 1, c.id + ' balles'); if (c.time) assert.ok(c.time >= shots * 9, c.id + ' temps'); assert.ok(c.hard >= 1 && c.hard <= 5); }
  const a = { ...P.eye(0) }; assert.ok(!boxes.some((o) => B.segBox(a, { ...a, y: a.y + 0.01 }, o) >= 0), c.id + ' œil dans un mur');
  const wx = weather(c), wk = Math.max(1, ...wx.map((e) => e.k)), wind = { x: c.wind * wk * 0.8, y: 0, z: -c.wind * wk * 0.6 }; // portée vérifiée au vent le plus fort de la soirée
  for (const e of wx) assert.ok(e.k >= 0.85 && e.k <= 1.3 && Math.abs(e.turn) <= 1 && e.at > 30, c.id + ' météo');
  if (!c.free) { const p = par(c, list), shots = list.filter((t) => t.need).reduce((n, t) => n + (t.hp || 1), 0); assert.ok(p >= 20 + shots * 0.6 && p % 5 === 0, c.id + ' temps à battre ' + p); if (c.time) assert.ok(p < c.time, c.id + ' or plus long que le temps'); }
  const top = Object.fromEntries(Object.entries(UPG).map(([k, u]) => [k, u.levels.length]));
  for (const T of list) { assert.ok(PAY[T.kind] && NAMES[T.kind], T.kind + ' sans prix ou nom'); for (let t = 0; t < 30; t += 0.37) { const p = T.at(t); assert.ok(Number.isFinite(p.x + p.y + p.z)); } }
  for (const upg of [{}, top]) for (const T0 of list) {
    // robot : la ronde le cache parfois derrière une cloison ; il suffit qu'un moment de sa ronde soit atteignable
    let k0 = 0; if (T0.kind === 'robot') { const ok = (k) => [0, 0.5, 1, 1.5].every((u) => { const q = T0.at(k + u); return boxes.every((o) => B.segBox(P.eye(0), q, o) < 0); }); while (k0 < T0.period && !ok(k0)) k0 += 0.5; }
    const T = k0 ? { ...T0, at: (t) => T0.at(t + k0) } : T0;
    const V = stats(upg).v, c0 = T.at(0), d = Math.hypot(c0.x, c0.z), p0 = city ? P.eye(0) : { x: c0.x / d * 5.6, y: GALLERY_Y + 1.66, z: c0.z / d * 5.6 };
    let aim = { ...c0 }, r; // tireur parfait : corrige son point visé quatre fois
    for (let i = 0; i < 10; i++) {
      const dx = aim.x - p0.x, dy = aim.y - p0.y, dz = aim.z - p0.z, L = Math.hypot(dx, dy, dz), v0 = { x: dx / L * V, y: dy / L * V, z: dz / L * V };
      const t = B.timeTo(L, V), p = B.posAt(p0, v0, wind, t), q = T.at(t);
      aim = { x: aim.x + q.x - p.x, y: aim.y + q.y - p.y, z: aim.z + q.z - p.z };
      r = B.solveShot({ p0, v0, wind, targets: [{ posAt: T.at, r: T.r, ref: T }], ground, boxes });
    }
    assert.equal(r.ref, T, `${c.id} ${T.kind} hors d'atteinte : ${r.kind} ${JSON.stringify(r.point)}`);
  }
}
assert.equal(new Set(CONTRACTS.map((c) => c.id)).size, CONTRACTS.length);
// tour Altaïr : chaque plan a un ordre sans alarme, et aucun ne se fait sans éteindre une lumière
for (const c of CONTRACTS.filter((k) => k.office)) { const p = PLANS[c.id]; assert.ok(p, c.id + ' sans plan'); assert.ok(safeOrder(p), c.id + ' insoluble'); assert.equal(safeOrder(p.filter((k) => k.kind === 'robot')), null, c.id + ' trop facile'); }
assert.ok(Object.keys(PLANS).every((id) => CONTRACTS.some((c) => c.id === id && c.office)));
{ // ronde et course : continues, bornées au plateau ; un robot voit devant lui, pas à travers une cloison
  const r = patrol(8, [[-13, -327, 2], [-7, -327, 2]]); for (let t = 0; t < 40; t += 0.1) { const p = r.at(t); assert.ok(p.x >= -13.001 && p.x <= -6.999); }
  const run = runPath(8, { x: -10, y: 0, z: -327 }, 5); assert.deepEqual(run.at(4), { x: -10, y: run.at(4).y, z: -327 }); const e = run.at(run.end); assert.ok(Math.abs(e.x) < 0.01 && e.z > -338.5 && e.z < -337.5);
  assert.ok(sees({ x: 0, z: -330 }, Math.PI, { x: 0, z: -326 }, 8, true) === false && sees({ x: 0, z: -330 }, 0, { x: 0, z: -326 }, 8, true) && !sees({ x: 0, z: -330 }, 0, { x: 0, z: -324 }, 8, false));
  assert.equal(sees({ x: -2, z: -329 }, -Math.PI / 2, { x: -9, z: -329 }, 8, true), false); // cloison à x = -5
}
{ // on peut toujours ouvrir le contrat suivant
  const s = clean(null); let n = 0; while (n < CONTRACTS.length) { const c = CONTRACTS.find((k) => isOpen(s, k) && s.done[k.id] === undefined); assert.ok(c, 'bloqué après ' + n); s.done[c.id] = 1; n++; }
}
{ // un toit fait bien écran à la balle
  const b = BUILDINGS.find((k) => k.type === 'immeuble'), r = B.solveShot({ p0: { x: b.x, y: b.h + 60, z: b.z + 60 }, v0: { x: 0, y: -400, z: -400 }, wind: { x: 0, y: 0, z: 0 }, targets: [], ground: cityHeight, boxes: BUILDINGS });
  assert.equal(r.kind, 'wall');
}
// sauvegarde : tolère n'importe quoi, l'achat ne passe qu'une fois et jamais à crédit
for (const bad of [null, 4, 'x', [], { money: -5, upg: { vent: 'oui' }, skins: ['__proto__', 'toString'], skin: 'zz', opt: null }]) { const s = clean(bad); assert.equal(s.money, 0); assert.deepEqual(s.skins, ['noyer']); assert.equal(s.skin, 'noyer'); assert.deepEqual(s.upg, {}); }
{ const s = clean({ money: 100000 }); let n = 0; while (buy(s, 'upg', 'canon')) n++; assert.equal(n, UPG.canon.levels.length); assert.equal(level(s.upg, 'canon'), n); assert.ok(!buy(s, 'upg', 'nimp')); assert.ok(!buy(s, 'upg', 'toString')); assert.ok(!buy(s, 'skin', '__proto__')); assert.ok(buy(s, 'skin', 'nacre')); assert.ok(!buy(s, 'skin', 'nacre')); }
{ const s = clean({ money: UPG.canon.levels[0].price - 1 }); assert.ok(!buy(s, 'upg', 'canon')); assert.equal(s.money, UPG.canon.levels[0].price - 1); }
assert.deepEqual(clean({ upg: { canon: true, bipied: true, vent: 99, souffle: -2, balles: 1.5, culasse: 2 } }).upg, { canon: 3, pied: 2, vent: 3, culasse: 2 }); // anciennes pièces uniques et valeurs folles
// chaque niveau change vraiment quelque chose, et jamais en pire
for (const k in UPG) for (let i = 0; i < UPG[k].levels.length; i++) { const a = stats({ [k]: i }), b = stats({ [k]: i + 1 }); assert.notDeepEqual(a, b, k + i); assert.ok(Object.values(b).every(Number.isFinite), k); assert.ok(b.v >= a.v && b.zoom >= a.zoom && b.sway <= a.sway && b.recoil <= a.recoil && b.bolt <= a.bolt && b.mag >= a.mag && b.windK <= a.windK && b.alert <= a.alert && b.breath >= a.breath); if (i) assert.ok(UPG[k].levels[i].price > UPG[k].levels[i - 1].price); }
for (const c of FREE) { assert.ok(isOpen(clean(null), c)); assert.ok(targetsFor(c).length > 5, c.id); }
assert.deepEqual(clean({ money: 10, done: { filets: 900, inconnu: 3 } }).done, { filets: 900 }); // ancienne sauvegarde
assert.ok(CONTRACTS[0].pay + 3 * 60 + 80 > 400); // le premier contrat paie le premier équipement
// médailles, records, défi : la sauvegarde ignore les valeurs folles
{ const s = clean({ done: { filets: 400, lanternes: 300 }, medal: { filets: 3, lanternes: 9, inconnu: 2, cloches: 1.5 }, rec: { far: 'x', shots: 5, hits: 50, windy: -3 }, daily: { day: '2026-12-04', paid: 'oui', best: 61.2, medal: 2 } });
  assert.deepEqual(s.medal, { filets: 3 }); assert.deepEqual(s.rec, { far: 0, shots: 5, hits: 5, windy: 0 }); assert.deepEqual(s.daily, { day: '2026-12-04', paid: false, best: 61.2, medal: 2 });
  assert.equal(medalOf(s, CONTRACTS[0]), 3); assert.equal(medalOf(s, CONTRACTS[1]), 1); assert.equal(medalOf(s, CONTRACTS[2]), 0); assert.equal(medalOf(s, FREE[0]), 0); assert.equal(medalOf(s, DAYS[0]), 0);
  assert.equal(clean({ daily: { day: '../x' } }).daily.day, ''); assert.equal(clean(null).rec.far, 0); }
assert.ok(CONTRACTS.filter((c) => c.hard >= 3).every((c) => weather(c).length >= 1) && CONTRACTS.filter((c) => c.hard < 3).every((c) => !weather(c).length) && FREE.every((c) => !weather(c).length));
{ const w = (h) => { const a = rangeWindDir(0, h); return [Math.round(Math.cos(a)) + 0, Math.round(Math.sin(a)) + 0]; }; assert.deepEqual(w(3), [-1, 0]); assert.deepEqual(w(9), [1, 0]); assert.deepEqual(w(12), [0, 1]); assert.deepEqual(w(6), [0, -1]); } // tireur vers le nord (-z) : vent de droite = vers -x
{ const s = clean({ range: { d: 99999, kind: 'toString', h: 5, v: -3, gust: 'oui' } }); assert.deepEqual(s.range, { d: RANGE.max, kind: 'fixe', h: 3, v: 0, gust: false }); assert.deepEqual(clean({ range: { d: 812, kind: 'boat', h: 10.5, v: 7.5, gust: true } }).range, { d: 812, kind: 'boat', h: 10.5, v: 7.5, gust: true }); }
console.log('ok');
