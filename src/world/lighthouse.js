/* Phare : fût tourné, galerie (poste de tir), lanterne et son faisceau. */
import * as THREE from 'three';
import { GALLERY_Y, HOME } from '../data.js';
import { isleHeight } from './terrain.js';
import { MAT, lathe, merge } from './isles.js';
import { canvasTex, grainTex } from './tex.js';

export function buildLighthouse() {
  const G = new THREE.Group(), y0 = isleHeight(HOME, 0, 0), Y = GALLERY_Y;
  const band = canvasTex(64, 512, (g) => { g.fillStyle = '#f6ece0'; g.fillRect(0, 0, 64, 512); g.fillStyle = '#d9745c'; g.fillRect(0, 70, 64, 96); g.fillRect(0, 262, 64, 96); g.fillStyle = 'rgba(80,50,40,.10)'; for (let y = 0; y < 512; y += 11) g.fillRect(0, y, 64, 1); });
  const tower = new THREE.Mesh(lathe([[7.2, y0 - 1], [7.2, y0 + 1.4], [5.9, y0 + 1.6], [5.2, 20], [4.3, 40], [4.2, 43.4], [4.9, 44.6], [6.3, 46.1], [6.6, 46.3], [6.6, Y - 0.25]], 56), new THREE.MeshStandardMaterial({ map: band, roughness: 0.78 }));
  const floor = new THREE.Mesh(new THREE.RingGeometry(0.5, 6.6, 64, 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb9a692, roughness: 0.9, map: grainTex })); floor.position.y = Y;
  const rim = new THREE.Mesh(lathe([[6.6, Y - 0.25], [6.75, Y - 0.2], [6.75, Y + 0.08], [6.45, Y + 0.08], [6.45, Y]], 56), MAT.stone);
  const bars = [new THREE.TorusGeometry(6.55, 0.045, 8, 96).rotateX(Math.PI / 2).translate(0, Y + 1.0, 0), new THREE.TorusGeometry(6.55, 0.025, 6, 96).rotateX(Math.PI / 2).translate(0, Y + 0.5, 0)];
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28318; bars.push(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 6).translate(Math.cos(a) * 6.55, Y + 0.52, Math.sin(a) * 6.55)); }
  const base = new THREE.Mesh(lathe([[2.6, Y], [2.6, Y + 1.0], [2.75, Y + 1.1], [2.4, Y + 1.15]], 32), MAT.stone);
  const glass = new THREE.Mesh(lathe([[2.35, Y + 1.15], [2.35, Y + 3.9]], 32), new THREE.MeshStandardMaterial({ color: 0xffe6c4, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }));
  const cap = new THREE.Mesh(lathe([[2.8, Y + 3.9], [2.85, Y + 4.1], [2.2, Y + 5.1], [1.1, Y + 5.9], [0.35, Y + 6.15], [0.4, Y + 6.6], [0.08, Y + 6.9], [0.05, Y + 8.4], [0, Y + 8.4]], 32), new THREE.MeshStandardMaterial({ color: 0xc2604c, roughness: 0.42, metalness: 0.25 }));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28318; bars.push(new THREE.CylinderGeometry(0.06, 0.06, 2.75, 6).translate(Math.cos(a) * 2.35, Y + 2.5, Math.sin(a) * 2.35)); }
  const lens = new THREE.Mesh(lathe([[0.2, Y + 1.2], [0.9, Y + 1.7], [1.1, Y + 2.5], [0.9, Y + 3.3], [0.2, Y + 3.7]], 20), MAT.lamp);
  G.add(tower, floor, rim, base, glass, cap, lens);
  const bm = new THREE.MeshBasicMaterial({ map: canvasTex(8, 128, (g) => { const r = g.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.25, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 8, 128); }), color: 0xffdca8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Group(); beam.position.y = Y + 4.4; // au-dessus de la tête du tireur
  for (const s of [0, Math.PI]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 15, 260, 24, 1, true).translate(0, -130, 0).rotateX(Math.PI / 2 - 0.05).rotateY(s), bm); c.userData.noLod = true; beam.add(c); }
  G.add(beam);
  const iron = new THREE.Mesh(merge(bars), MAT.iron); G.add(iron);
  for (const m of [tower, cap, iron, rim]) m.castShadow = true; for (const m of [tower, floor]) m.receiveShadow = true;
  return { G, update(t, night) { beam.rotation.y = t * 0.22; bm.opacity = night * 0.14; } };
}
