/* Port-Ambre : rues, bâtiments du kit (zones à deux niveaux de détail), quais, grue, réverbères et phares en points. */
import * as THREE from 'three';
import { MAT, K, kitMats, lathe, merge } from './isles.js';
import { BUILDINGS, TYPES, EDGE, PITCH, NX, NZ0, NZ1, LAND } from './cityplan.js';
import { CRANE, ROOF_Y } from '../data.js';
import { glowTex, canvasTex } from './tex.js';
import { rng } from '../core/util.js';
import { buildAltair } from './altair.js';

const LOOK = {
  meridian: [{ fh: 3.5, gfh: 4.5, win: [1.4, 1.8], bay: 3.2, door: '+z', doorType: 'block' }, { wall: '#c9b195', style: 'stone', glass: '#2a3b4d' }],
  tour: [{ fh: 3.6, gfh: 5, facade: 'curtain', door: '+z', doorType: 'block', mast: 14 }, { wall: '#7d86a0', style: 'concrete', frame: '#3c4652', glass: '#5a7a96' }],
  bureaux: [{ fh: 3.5, facade: 'ribbon', shop: true, door: '-z', doorType: 'block' }, { wall: '#b3a692', style: 'stone', glass: '#26384a', awning: '#2b5d8a' }],
  pierre: [{ fh: 3.5, gfh: 4.5, win: [1.4, 1.8], bay: 3.2, door: '+z', doorType: 'block', tank: true }, { wall: '#bfa98e', style: 'stone', glass: '#2a3b4d' }],
  brique: [{ fh: 3.4, shop: true, door: '-z', doorType: 'block', balcony: true, tank: true, win: [1.4, 1.6], bay: 3.3 }, { wall: '#b9785e', style: 'brick', awning: '#8e3140' }],
  immeuble: [{ fh: 3.3, shop: true, door: '-z', doorType: 'block', balcony: 'alt', win: [1.3, 1.6], shutters: true }, { wall: '#d0b48c', style: 'stucco', shutter: '#6b8fa8', awning: '#2f6f6a' }],
  maison: [{ fh: 3, shutters: true, win: [1.1, 1.4], rise: 4, door: '+z' }, { wall: '#d9b79c', style: 'stucco', roof: 'tile', roofColor: '#b35c45' }],
};
const points = (list, color, size) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.frustumCulled = false; return p;
};
export function buildCity(scene) {
  // dalle de la ville : trottoirs clairs, chaussées sombres, marquage
  const road = canvasTex(256, 256, (g) => { // une maille = un pâté de maisons, îlot centré
    g.fillStyle = '#4a4650'; g.fillRect(0, 0, 256, 256); const a = 256 * 7 / PITCH, w = 256 - a * 2; g.fillStyle = '#a99b92'; g.fillRect(a, a, w, w); g.fillStyle = '#8f8680'; g.fillRect(a + 9, a + 9, w - 18, w - 18);
    g.strokeStyle = 'rgba(255,240,220,.6)'; g.lineWidth = 2; g.setLineDash([10, 12]); g.strokeRect(0, 0, 256, 256);
  }); road.wrapS = road.wrapT = THREE.RepeatWrapping; road.repeat.set(EDGE.x * 2 / PITCH, (EDGE.z1 - EDGE.z0) / PITCH); road.offset.set(0.5 - EDGE.x / PITCH, 0.5 - EDGE.z1 / PITCH);
  const W = EDGE.x * 2, D = EDGE.z1 - EDGE.z0, cz = (EDGE.z0 + EDGE.z1) / 2;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: road, roughness: 0.92 })); top.position.set(0, LAND, cz); top.receiveShadow = true;
  const quay = new THREE.Mesh(new THREE.BoxGeometry(W + 3, LAND + 5, D + 3), MAT.stone); quay.position.set(0, (LAND - 5) / 2 - 0.06, cz);
  scene.add(top, quay);
  // bâtiments
  const R = rng(4), types = Object.keys(TYPES).map((id) => { const t = TYPES[id], [o, m] = LOOK[id], mats = K.materials({ litColor: '#ffb45c', ...m }); kitMats.push(mats); return { opts: { rand: R, w: t.w, d: t.d, h: t.h, roof: t.roof, ...o, lit: 0.45 }, mats, places: BUILDINGS.filter((b) => b.type === id).map((b) => [b.x, b.y, b.z, b.yaw]) }; });
  const city = K.cityOfTypes(types, 120); city.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); scene.add(city);
  // réverbères le long des rues, instanciés ; lumières en points
  const lamps = [], heads = []; for (let i = -NX; i <= NX; i++) for (let j = NZ0; j <= NZ1; j++) for (const [dx, dz] of [[-20, -20], [20, 20]]) { lamps.push([i * PITCH + dx, j * PITCH + dz]); heads.push([i * PITCH + dx, LAND + 5.5, j * PITCH + dz]); }
  const pole = merge([lathe([[0.16, 0], [0.09, 0.4], [0.07, 5.2], [0.2, 5.3], [0.2, 5.6], [0, 5.75]], 8)]), im = new THREE.InstancedMesh(pole, MAT.iron, lamps.length), m4 = new THREE.Matrix4(); lamps.forEach(([x, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, LAND, z))); scene.add(im);
  const pl = points(heads, 0xffb765, 7), tops = points(BUILDINGS.filter((b) => b.type === 'tour').map((b) => [b.x, b.h + LAND + 15.5, b.z]), 0xff5040, 9); scene.add(pl, tops);
  // circulation : paires de phares blancs et de feux rouges
  const N = 150, cars = Array.from({ length: N }, () => ({ ax: R() < 0.5, lane: (R() * 10 | 0), dir: R() < 0.5 ? 1 : -1, p: R(), s: 7 + R() * 7 })), fr = points(cars.map(() => [0, 0, 0]), 0xfff0d0, 4.2), bk = points(cars.map(() => [0, 0, 0]), 0xff3b30, 3.2); scene.add(fr, bk);
  // terrasse de tir sur le toit du Meridian : plancher, garde-corps, château d'eau, linge
  const y = ROOF_Y, wood = [new THREE.BoxGeometry(14.4, 0.16, 4.4).translate(0, y - 0.08, -10.9), new THREE.BoxGeometry(3.2, 0.5, 0.9).translate(-4.6, y + 0.25, -9.6)], iron = [];
  for (let x = -7; x <= 7.01; x += 1.75) iron.push(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6).translate(x, y + 0.5, -13)); iron.push(new THREE.CylinderGeometry(0.035, 0.035, 14.1, 8).rotateZ(Math.PI / 2).translate(0, y + 1.0, -13), new THREE.CylinderGeometry(0.02, 0.02, 14.1, 6).rotateZ(Math.PI / 2).translate(0, y + 0.5, -13));
  for (const x of [-6.6, 0, 6.6]) for (const z of [-12.6, -9.2]) iron.push(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 8).translate(x, y - 0.9, z));
  wood.push(lathe([[0, 0], [2, 0], [2.05, 0.1], [1.95, 1.6], [2.05, 3.2], [2, 3.3], [0.1, 4.4], [0, 4.4]], 28).translate(7, y + 2.2, 5)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; iron.push(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8).translate(7 + Math.cos(a) * 1.5, y + 0.6, 5 + Math.sin(a) * 1.5)); }
  // grue portuaire : portique, flèche en treillis, plate-forme de tir
  const c = CRANE, bar = (a, b, r) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, d.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }, V = (x, yy, z) => new THREE.Vector3(c.x + x, yy, c.z + z), red = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { red.push(bar(V(sx * 8, LAND, sz * 7), V(sx * 5, c.y - 3, sz * 3.5), 0.55)); }
  for (const h of [14, 26, 38]) { const k = (h - LAND) / (c.y - 3 - LAND), x = 8 - 3 * k, z = 7 - 3.5 * k; for (const s of [-1, 1]) red.push(bar(V(-x, h, s * z), V(x, h, s * z), 0.25), bar(V(s * x, h, -z), V(s * x, h, z), 0.25), bar(V(-x, h, s * z), V(x * 0.9, h + 12, s * z * 0.85), 0.16)); }
  for (const x of [-1.4, 1.4]) red.push(bar(V(x, c.y + 6, 2), V(x * 0.5, c.y + 20, -46), 0.2), bar(V(x, c.y + 3.5, 2), V(x * 0.5, c.y + 19, -46), 0.2)); for (let i = 0; i < 12; i++) { const k = i / 12, q = (i + 1) / 12; red.push(bar(V(-1.4 + k * 0.7, c.y + 3.5 + k * 15.5, 2 - k * 48), V(1.4 - q * 0.7, c.y + 6 + q * 14, 2 - q * 48), 0.09)); }
  red.push(new THREE.BoxGeometry(6, 5, 5).translate(c.x, c.y + 2.6, c.z - 4.5));
  wood.push(new THREE.BoxGeometry(12.6, 0.2, 6.4).translate(c.x, c.y - 0.1, c.z + 1)); for (let x = -6; x <= 6.01; x += 2) iron.push(new THREE.CylinderGeometry(0.03, 0.03, 1, 6).translate(c.x + x, c.y + 0.5, c.z + 4)); iron.push(new THREE.CylinderGeometry(0.035, 0.035, 12.1, 8).rotateZ(Math.PI / 2).translate(c.x, c.y + 1, c.z + 4));
  const pier = new THREE.Mesh(new THREE.BoxGeometry(32, LAND + 5, 32), MAT.stone); pier.position.set(c.x, (LAND - 5) / 2, c.z); scene.add(pier);
  const crane = new THREE.Mesh(merge(red), new THREE.MeshStandardMaterial({ color: 0xc0583f, roughness: 0.6 })), wm = new THREE.Mesh(merge(wood), MAT.wood), ir = new THREE.Mesh(merge(iron), MAT.iron);
  for (const o of [crane, wm, ir]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
  const span = { x: EDGE.x - 8, z: (EDGE.z1 - EDGE.z0) / 2 - 8 }, altair = buildAltair(scene);
  return {
    update(t, night) {
      altair.update(night);
      pl.material.opacity = 0.1 + night * 0.85; tops.material.opacity = 0.35 + 0.5 * Math.max(0, Math.sin(t * 2.2)); fr.material.opacity = bk.material.opacity = 0.25 + night * 0.75;
      const a = fr.geometry.attributes.position, b = bk.geometry.attributes.position;
      cars.forEach((k, i) => { const L = k.ax ? span.x : span.z, u = ((k.p * L * 2 + t * k.s * k.dir) % (L * 2) + L * 2) % (L * 2) - L, off = (k.lane - 5) * PITCH + PITCH / 2 + k.dir * 2.4, x = k.ax ? u : off, z = k.ax ? Math.max(EDGE.z0 + 6, Math.min(EDGE.z1 - 6, off - PITCH)) : u + cz, dx = k.ax ? 2.1 * k.dir : 0, dz = k.ax ? 0 : 2.1 * k.dir; a.setXYZ(i, x + dx, LAND + 0.8, z + dz); b.setXYZ(i, x - dx, LAND + 0.9, z - dz); }); a.needsUpdate = b.needsUpdate = true;
    },
  };
}
