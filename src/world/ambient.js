/* Vie du décor : goélands, voiliers, bancs de brume, lucioles, lanternes célestes. */
import * as THREE from 'three';
import { ISLES, HOME } from '../data.js';
import { rng } from '../core/util.js';
import { glow, glowTex } from './tex.js';
import { MAT } from './isles.js';
import { U } from './atmosphere.js';

export class Ambient {
  constructor(scene) {
    const R = rng(77); this.o = new THREE.Object3D(); this.scene = scene; this.sky = [];
    // goélands : deux ailes coudées, battement par l'échelle verticale
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.35, -0.5, 0.18, 0, 0, 0, 0.3, -0.5, 0.18, 0, -1.15, 0.1, 0.22, 0, 0, 0.3, 0, 0, -0.35, 0, 0, 0.3, 0.5, 0.18, 0, 0.5, 0.18, 0, 0, 0, 0.3, 1.15, 0.1, 0.22], 3)); g.computeVertexNormals();
    this.birds = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xfff4ea, side: THREE.DoubleSide, roughness: 1 }), 30); this.birds.frustumCulled = false; scene.add(this.birds);
    this.bd = Array.from({ length: 30 }, (_, i) => { const c = i < 12 ? HOME : ISLES[i % 3]; return { x: c.x, z: c.z, r: 25 + R() * 70, y: 24 + R() * 34, s: (R() < 0.5 ? -1 : 1) * (0.1 + R() * 0.12), a: R() * 6.28, f: 5 + R() * 3 }; });
    // voiliers : coque par demi-révolution, deux voiles
    this.boats = [];
    const hull = new THREE.LatheGeometry([[0, -3.4], [0.55, -2.4], [0.95, -0.8], [1.0, 0.8], [0.8, 2.4], [0.62, 3.1], [0, 3.15]].map(([x, y]) => new THREE.Vector2(x, y)), 20, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
    const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0.1, 0.35, 1.1, 2.7, 0, 7.4, 0.05, 0, 1, -0.2, 0, 6.6, -0.05, 0.3, 0.9, -3.1], 3)); sail.computeVertexNormals();
    const sm = new THREE.MeshStandardMaterial({ color: 0xfff1df, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x6b4630, emissiveIntensity: 0.25 }), hm = new THREE.MeshStandardMaterial({ color: 0x8a4f3a, roughness: 0.6, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group(), l = glow(0xffc98a, 2.2, 0.7), h = new THREE.Mesh(hull, hm), deck = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale(0.93, 1, 3), MAT.wood); l.position.y = 7.7; h.position.y = 0.6; deck.position.y = 0.55;
      b.add(h, deck, new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 7.8, 8).translate(0, 4.2, 0), MAT.wood), new THREE.Mesh(sail, sm), l); scene.add(b); this.boats.push({ b, r: 190 + i * 62, a: R() * 6.28, s: (i % 2 ? 1 : -1) * 0.004 });
    }
    // brume : grands voiles doux posés sur l'eau autour des îles
    this.mist = []; this.mm = new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.13, depthWrite: false, fog: false });
    for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(this.mm), I = ISLES[i % 3], a = R() * 6.28; s.scale.set(150 + R() * 120, 15 + R() * 10, 1); s.userData.b = { x: I.x + Math.cos(a) * I.R * 1.15, z: I.z + Math.sin(a) * I.R * 1.15, p: R() * 6 }; s.renderOrder = 2; scene.add(s); this.mist.push(s); }
    // lucioles
    const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const I = [HOME, ...ISLES][i % 4], a = R() * 6.28, r = Math.sqrt(R()) * I.R * 0.5; p[i * 3] = I.x + Math.cos(a) * r; p[i * 3 + 1] = I.H + 1 + R() * 4; p[i * 3 + 2] = I.z + Math.sin(a) * r; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.ff = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex, color: 0xffd88a, size: 0.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); this.ff.frustumCulled = false; scene.add(this.ff);
  }
  // une lanterne touchée s'envole
  release(pos) {
    const g = new THREE.Group(); g.position.copy(pos);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.85, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb15c, side: THREE.DoubleSide })); b.userData.noLod = true; g.add(b, glow(0xffa64d, 5, 0.85));
    this.scene.add(g); this.sky.push({ g, t: 0, w: Math.random() * 6 });
    if (this.sky.length > 40) this.scene.remove(this.sky.shift().g);
  }
  update(dt, t, night, wind) {
    this.bd.forEach((b, i) => { const a = b.a + t * b.s, o = this.o; o.position.set(b.x + Math.cos(a) * b.r, b.y + Math.sin(t * 0.3 + i) * 3, b.z + Math.sin(a) * b.r); o.rotation.set(0, -a + (b.s > 0 ? Math.PI : 0), b.s > 0 ? 0.25 : -0.25); o.scale.set(1, Math.sin(t * b.f + i) * (Math.sin(t * 0.4 + i * 2) > 0 ? 1.6 : 0.35) + 0.4, 1); o.updateMatrix(); this.birds.setMatrixAt(i, o.matrix); }); this.birds.instanceMatrix.needsUpdate = true;
    for (const k of this.boats) { const a = k.a + t * k.s; k.b.position.set(Math.cos(a) * k.r, Math.sin(t * 0.8 + k.r) * 0.15, Math.sin(a) * k.r); k.b.rotation.set(Math.sin(t * 0.7 + k.r) * 0.03, -a + (k.s > 0 ? 0 : Math.PI), Math.sin(t * 0.55 + k.r) * 0.06); }
    for (const s of this.mist) { const b = s.userData.b; s.position.set(b.x + Math.sin(t * 0.02 + b.p) * 40, 5.5, b.z + Math.cos(t * 0.017 + b.p) * 40); }
    this.mm.color.copy(U.uHor.value).lerp(U.uSun.value, 0.2);
    this.ff.material.opacity = night * (0.6 + 0.3 * Math.sin(t * 2));
    for (let i = this.sky.length - 1; i >= 0; i--) { const s = this.sky[i]; s.t += dt; s.g.position.y += dt * Math.min(2.2, 0.4 + s.t * 0.3); s.g.position.x += (wind.x * 0.35 + Math.sin(t * 0.5 + s.w) * 0.3) * dt; s.g.position.z += (wind.z * 0.35 + Math.cos(t * 0.4 + s.w) * 0.3) * dt; if (s.t > 150) { this.scene.remove(s.g); this.sky.splice(i, 1); } }
  }
}
