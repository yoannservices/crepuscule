import * as THREE from 'three';
import { rng } from '../core/util.js';
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const glowTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.55)'); r.addColorStop(0.5, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export const grainTex = canvasTex(256, 256, (g) => { const R = rng(3); g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = 190 + R() * 65 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; const s = 1 + R() * 3.4; g.fillRect(R() * 256, R() * 256, s, s * 0.6); } });
grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
export const woodTex = canvasTex(256, 256, (g) => { const R = rng(8); for (let i = 0; i < 8; i++) { const v = 118 + R() * 34 | 0; g.fillStyle = `rgb(${v},${v * 0.78 | 0},${v * 0.58 | 0})`; g.fillRect(0, i * 32, 256, 32); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(50,28,14,${0.05 + R() * 0.12})`; g.fillRect(0, i * 32 + R() * 32, 256, 1); } g.fillStyle = 'rgba(20,10,5,.75)'; g.fillRect(0, i * 32, 256, 2); g.fillRect(R() * 256, i * 32, 2, 32); } });
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
export function glow(color, size, opacity = 0.9) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); return s;
}
