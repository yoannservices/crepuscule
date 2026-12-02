// node test/logic.mjs
import assert from 'node:assert/strict';
import * as B from '../src/core/ballistics.js';
import { ISLES, HOME, GALLERY_Y, UPG, SKINS, CONTRACTS, FREE, PERCHES, PAY, NAMES, stats, level } from '../src/data.js';
import { height, houses } from '../src/world/terrain.js';
import { BUILDINGS, cityHeight } from '../src/world/cityplan.js';
import { clean, buy, isOpen } from '../src/core/save.js';
import { targetsFor } from '../src/game/targets-logic.js';

// balistique : la forme exacte colle à une intégration fine
{
  const p0 = { x: 0, y: 10, z: 0 }, v0 = { x: 0, y: 5, z: -600 }, w = { x: 4, y: 0, z: 0 }, p = { ...p0 }, v = { ...v0 }, dt = 1e-5;
  for (let t = 0; t < 1 - 1e-9; t += dt) { v.x -= B.K * (v.x - w.x) * dt; v.y -= (B.K * v.y + B.G) * dt; v.z -= B.K * v.z * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; }
  const q = B.posAt(p0, v0, w, 1);
  for (const k of 'xyz') assert.ok(Math.abs(p[k] - q[k]) < 0.02, `${k} ${p[k]} ${q[k]}`);
}
// la hausse fait mouche à toutes les distances des missions, avec les deux canons, sans vent
for (const v of [620, 820]) for (const R of [100, 340, 540, 780, 900]) {
  const a = B.zeroAngle(R, v), t = B.timeTo(R, v * Math.cos(a)), p = B.posAt({ x: 0, y: 0, z: 0 }, { x: 0, y: v * Math.sin(a), z: -v * Math.cos(a) }, { x: 0, y: 0, z: 0 }, t);
  assert.ok(Math.abs(p.y) < 0.15 && Math.abs(p.z + R) < 0.01, `hausse ${v} ${R} : ${p.y}`);
}
assert.equal(B.segSphere({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, { x: 5, y: 0, z: 0 }, 1), 0.4);
assert.equal(B.segSphere({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, { x: 5, y: 2, z: 0 }, 1), -1);
assert.ok(B.segBox({ x: 0, y: 1, z: 5 }, { x: 0, y: 1, z: -5 }, { x: 0, y: 0, z: 0, hx: 2, hy: 3, hz: 1, yaw: 0 }) === 0.4);
assert.equal(B.segBox({ x: 0, y: 4, z: 5 }, { x: 0, y: 4, z: -5 }, { x: 0, y: 0, z: 0, hx: 2, hy: 3, hz: 1, yaw: 0.4 }), -1);

// contrats : chaque cible peut être touchée depuis le poste de tir, murs et toits compris
for (const c of [...CONTRACTS, ...FREE]) {
  const P = PERCHES[c.perch], list = targetsFor(c), city = P.place === 'ville', ground = city ? cityHeight : height, boxes = city ? BUILDINGS : ISLES.concat(HOME).flatMap(houses);
  if (!c.free) { const need = list.filter((t) => t.need).length; assert.ok(need > 0, c.id); const shots = list.filter((t) => t.need).reduce((n, t) => n + (t.hp || 1), 0); if (c.ammo) assert.ok(c.ammo >= shots + 1, c.id + ' balles'); if (c.time) assert.ok(c.time >= shots * 9, c.id + ' temps'); assert.ok(c.hard >= 1 && c.hard <= 5); }
  const a = { ...P.eye(0) }; assert.ok(!boxes.some((o) => B.segBox(a, { ...a, y: a.y + 0.01 }, o) >= 0), c.id + ' œil dans un mur');
  const wind = { x: c.wind * 0.8, y: 0, z: -c.wind * 0.6 };
  const top = Object.fromEntries(Object.entries(UPG).map(([k, u]) => [k, u.levels.length]));
  for (const T of list) { assert.ok(PAY[T.kind] && NAMES[T.kind], T.kind + ' sans prix ou nom'); for (let t = 0; t < 30; t += 0.37) { const p = T.at(t); assert.ok(Number.isFinite(p.x + p.y + p.z)); } }
  for (const upg of [{}, top]) for (const T of list) {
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
console.log('ok');
