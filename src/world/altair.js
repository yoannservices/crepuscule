/* Tour Altaïr : plateaux de bureaux derrière un mur-rideau. Les pièces des contrats n'ont pas de lueur fixe :
   leur suspension (models.makeCeilLight) l'apporte et l'emporte quand on la touche. */
import * as THREE from 'three';
import { MAT, merge } from './isles.js';
import { ALTAIR, FRONT, BACK, ROOMS, CORE, PLANS, slab } from './officeplan.js';
import { rng } from '../core/util.js';

export function buildAltair(scene) {
  const A = ALTAIR, P = {}, add = (k, g) => (P[k] || (P[k] = [])).push(g), box = (k, w, h, d, x, y, z) => add(k, new THREE.BoxGeometry(w, h, d).translate(x, y, z)), top = slab(A.floors);
  const own = new Set(Object.values(PLANS).flat().filter((k) => k.kind === 'light').map((k) => k.floor + k.room)), R = rng(77);
  for (let f = 1; f <= A.floors; f++) { box('slab', A.hx * 2, 0.3, A.hz * 2, A.x, slab(f) - 0.15, A.z); box('band', A.hx * 2 + 0.3, 0.75, A.hz * 2 + 0.3, A.x, slab(f) - 0.25, A.z); } // planchers et allèges
  box('slab', A.hx * 2, 0.6, A.hz * 2, A.x, slab(0) + 0.3, A.z);
  box('core', CORE.hx * 2, top + 2.5 - slab(0), CORE.hz * 2, CORE.x, (top + 2.5 + slab(0)) / 2, CORE.z);
  for (const sx of [-1, 1]) for (const z of [FRONT - 0.3, BACK + 0.3]) box('band', 0.6, top - slab(0), 0.6, A.x + sx * (A.hx - 0.3), (top + slab(0)) / 2, z);
  for (let x = -A.hx + 1.5; x < A.hx; x += 1.5) for (const z of [FRONT + 0.05, BACK - 0.05]) box('mull', 0.06, top - slab(0), 0.1, A.x + x, (top + slab(0)) / 2, z); // meneaux
  for (let z = BACK + 1.5; z < FRONT; z += 1.5) for (const sx of [-1, 1]) box('mull', 0.1, top - slab(0), 0.06, A.x + sx * (A.hx + 0.05), (top + slab(0)) / 2, z);
  for (let f = 0; f < A.floors; f++) {
    const y = slab(f);
    for (const x of [-5, 5]) box('wall', 0.16, 2.9, FRONT - 0.4 + 333, x, y + 1.45, (FRONT - 0.4 - 333) / 2);
    for (const k of ['W', 'M', 'E']) { // bureaux : plans de travail et écrans
      const [x0, x1, z0, z1] = ROOMS[k];
      for (let x = x0 + 1.6; x < x1 - 1; x += 2.6) for (const z of [z0 + 1.6, (z0 + z1) / 2 + 0.6]) { box('desk', 1.6, 0.05, 0.8, x, y + 0.74, z); box('desk', 0.05, 0.72, 0.7, x - 0.75, y + 0.37, z); box('desk', 0.05, 0.72, 0.7, x + 0.75, y + 0.37, z); box('screen', 0.55, 0.34, 0.03, x, y + 0.98, z - 0.25); }
      if (!own.has(f + k) && R() < 0.55) { box('glowC', x1 - x0 - 0.4, 0.02, z1 - z0 - 0.4, (x0 + x1) / 2, y + 3.28, (z0 + z1) / 2); box('glowF', x1 - x0 - 0.4, 0.01, z1 - z0 - 0.4, (x0 + x1) / 2, y + 0.03, (z0 + z1) / 2); }
    }
    if (!own.has(f + 'C')) box('glowC', A.hx * 2 - 0.6, 0.02, 4.4, A.x, y + 3.28, -335.5); // couloir toujours éclairé
  }
  for (const [x, z, w, d, h] of [[-8, -330, 4, 3, 2.4], [7, -342, 6, 4, 3], [-9, -343, 3, 3, 1.6]]) box('core', w, h, d, x, top + h / 2, z); // toit : machines
  box('band', A.hx * 2 + 0.3, 1.1, 0.3, A.x, top + 0.55, FRONT + 0.15); box('band', A.hx * 2 + 0.3, 1.1, 0.3, A.x, top + 0.55, BACK - 0.15);
  const std = (o) => new THREE.MeshStandardMaterial(o), glowC = new THREE.MeshBasicMaterial({ color: 0xffe9c8, transparent: true, opacity: 0.5, depthWrite: false }), glowF = new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0.14, depthWrite: false });
  const mats = { slab: std({ color: 0x9a9590, roughness: 0.85 }), band: std({ color: 0x3a3f4a, roughness: 0.45, metalness: 0.4 }), core: MAT.stone, mull: std({ color: 0x2a2e36, roughness: 0.4, metalness: 0.5 }), wall: std({ color: 0xd8d2c8, roughness: 0.9 }), desk: std({ color: 0x8a7a68, roughness: 0.7 }), screen: std({ color: 0x14161c, roughness: 0.3, emissive: 0x1c3a52, emissiveIntensity: 0.6 }), glowC, glowF };
  const G = new THREE.Group();
  for (const k in P) { const m = new THREE.Mesh(merge(P[k]), mats[k]); if (k !== 'glowC' && k !== 'glowF') m.castShadow = m.receiveShadow = true; G.add(m); }
  // mur-rideau : un seul verre teinté, dessiné après l'intérieur
  const glass = new THREE.Mesh(new THREE.BoxGeometry(A.hx * 2 + 0.02, top - slab(0) - 0.6, A.hz * 2 + 0.02).translate(A.x, (top + slab(0)) / 2 - 0.3, A.z), new THREE.MeshStandardMaterial({ color: 0x3c5466, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.32, depthWrite: false }));
  glass.renderOrder = 2; G.add(glass); scene.add(G);
  return { update(night) { glowC.opacity = 0.18 + 0.4 * night; glowF.opacity = 0.05 + 0.1 * night; mats.screen.emissiveIntensity = 0.2 + 0.6 * night; } };
}
