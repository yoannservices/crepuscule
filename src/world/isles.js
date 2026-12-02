/* Îles : relief, écume, rochers, hameaux (building-kit), chemin, lampadaires, pavillon, observatoire. */
import * as THREE from 'three';
import '../../../../assets/building-kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { edgeF, isleHeight, sites, frame, houses, domeAt } from './terrain.js';
import { grainTex, woodTex, glow } from './tex.js';
import { U } from './atmosphere.js';
import { rng, noise, smooth } from '../core/util.js';

export const K = globalThis.BuildingKit(THREE);
export const kitMats = [];
export const MAT = {
  ground: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, map: grainTex }),
  rock: new THREE.MeshStandardMaterial({ color: 0x8d7f80, roughness: 0.95, flatShading: true }),
  stone: new THREE.MeshStandardMaterial({ color: 0xe6d8c8, roughness: 0.8, map: grainTex }),
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x2a2b3c, roughness: 0.55, metalness: 0.25 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xd9a566, roughness: 0.35, metalness: 0.4 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e, emissiveIntensity: 1.6 }),
};
// fusion : la bibliothèque refuse de mélanger géométries indexées et non indexées
export const merge = (parts) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
export const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const mv = (g, x, y, z) => g.translate(x, y, z);

const foam = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uHor: U.uHor, uDeep: U.uDeep },
  vertexShader: 'attribute float k; varying float vK; varying vec2 vP; void main(){ vK = k; vec4 w = modelMatrix * vec4(position,1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uTime; uniform vec3 uHor, uDeep; varying float vK; varying vec2 vP;
void main(){ float n = sin(vP.x*.35+sin(vP.y*.22)*2.)*.5+sin(vP.y*.41-vP.x*.17)*.5;
 float w = vK*5. - uTime*.28 + n*.35; float b = smoothstep(.72,1.,sin(w*6.2832)*.5+.5)*(1.-smoothstep(.15,1.,vK));
 float edge = 1.-smoothstep(.02,.2,vK+n*.03); float a = max(b*.42, edge*.75); float sh = (1.-smoothstep(0.,1.,vK))*.38;
 vec3 c = mix(uDeep*1.5+vec3(.02,.12,.12), uHor*.7+vec3(.3), clamp(a*1.6,0.,1.)); gl_FragColor = vec4(c, max(a, sh));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });

// rayon du rivage dans une direction (edgeF est linéaire en r)
const edgeR = (I, cx, cz) => 10 / (1 - edgeF(I, I.x + cx * 10, I.z + cz * 10));

function terrainMesh(I) {
  const RN = 58, SN = 112, pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), sand = new THREE.Color(0xe8c9a0), grass = new THREE.Color(0x7f9a5e), dry = new THREE.Color(0xc2a868), rock = new THREE.Color(0x7d6f74), wet = new THREE.Color(0x8a7058);
  for (let i = 0; i <= RN; i++) for (let j = 0; j < SN; j++) {
    const a = j / SN * 6.28318, cx = Math.cos(a), cz = Math.sin(a), e = edgeR(I, cx, cz), r = e * 1.22 * (i / RN), x = I.x + cx * r, z = I.z + cz * r, y = isleHeight(I, x, z), f = 1 - r / e;
    pos.push(x - I.x, y, z - I.z); uv.push(x / 7, z / 7);
    const n = noise(x * 0.07, z * 0.07), slope = Math.abs(isleHeight(I, x + cx, z + cz) - isleHeight(I, x - cx, z - cz)) / 2;
    c.copy(grass).lerp(dry, smooth(0.3, 0.75, n)); c.lerp(rock, smooth(0.36, 0.62, slope)); c.lerp(sand, 1 - smooth(0.05, 0.13, f)); c.lerp(wet, 1 - smooth(-0.02, 0.015, f));
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < RN; i++) for (let j = 0; j < SN; j++) { const a = i * SN + j, b = i * SN + (j + 1) % SN, p = a + SN, q = b + SN; idx.push(a, b, p, b, q, p); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, MAT.ground); m.position.set(I.x, 0, I.z); m.receiveShadow = true; m.castShadow = true; return m;
}
function foamMesh(I) {
  const SN = 144, pos = [], k = [], idx = [];
  for (let j = 0; j < SN; j++) { const a = j / SN * 6.28318, cx = Math.cos(a), cz = Math.sin(a), e = edgeR(I, cx, cz); for (let i = 0; i < 4; i++) { const r = e * (0.985 + i / 3 * 0.26); pos.push(cx * r, 0.36, cz * r); k.push(i / 3); } }
  for (let j = 0; j < SN; j++) for (let i = 0; i < 3; i++) { const a = j * 4 + i, b = ((j + 1) % SN) * 4 + i; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, foam); m.position.set(I.x, 0, I.z); m.renderOrder = -4; return m;
}
function rocks(I) {
  const R = rng(I.seed * 13), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.72 + 0.5 * noise(v.x * 2.1 + 9, v.y * 2.1 + v.z * 1.7)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
  const N = 54, m = new THREE.InstancedMesh(g, MAT.rock, N), o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const a = R() * 6.28, cx = Math.cos(a), cz = Math.sin(a), e = edgeR(I, cx, cz), out = R(), r = e * (out < 0.6 ? 0.94 + R() * 0.14 : 0.64 + R() * 0.2), x = cx * r, z = cz * r, s = out < 0.6 ? 0.8 + R() * R() * 4.2 : 0.4 + R() * 1.4;
    o.position.set(x, isleHeight(I, I.x + x, I.z + z) + s * 0.05, z); o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.set(s, s * (0.6 + R() * 0.5), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  }
  m.position.set(I.x, 0, I.z); m.castShadow = m.receiveShadow = true; return m;
}
const STYLE = {
  phare: { style: 'stucco', wall: '#f2e6d6', roof: 'tile', roofColor: '#b4604a' }, filets: { style: 'stucco', wall: '#f0d9c0', roof: 'tile', roofColor: '#c46a4e' },
  lucarne: { style: 'stone', wall: '#d8cfd2', roof: 'slate', roofColor: '#55607a' }, veille: { style: 'stone', wall: '#c6c2c8', roof: 'slate', roofColor: '#4a4a66' },
  large: { style: 'stone', wall: '#d2c9bd', roof: 'slate', roofColor: '#3f4b5e' },
};
function hamlet(I) {
  const mats = K.materials(STYLE[I.id]), acc = K.acc(), R = rng(I.seed); kitMats.push(mats);
  for (const h of houses(I)) { acc.at(h.x - I.x, h.y, h.z - I.z, h.yaw); K.building(acc, { rand: R, w: h.hx * 2, d: h.hz * 2, h: h.h, roof: 'gable', door: '+z', shutters: I.id !== 'veille' }); }
  const g = K.group(acc.geometries(), mats); g.position.set(I.x, 0, I.z);
  g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } }); return g;
}
export function setNight(n) { for (const m of kitMats) K.setNight(m, n * 0.6); MAT.lamp.emissiveIntensity = 0.8 + n * 2.4; }

function temple(S) {
  const G = new THREE.Group(); G.position.set(S.temple.x, S.temple.y, S.temple.z);
  const parts = [mv(new THREE.CylinderGeometry(6.6, 6.9, 0.18, 48), 0, 0.09, 0), mv(new THREE.CylinderGeometry(6.1, 6.2, 0.18, 48), 0, 0.27, 0)];
  const col = [[0.5, 0], [0.5, 0.2], [0.36, 0.32], [0.33, 1.2], [0.29, 3.7], [0.32, 3.85], [0.48, 4.0], [0.48, 4.2]];
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * 6.28318; parts.push(mv(lathe(col, 18), Math.cos(a) * 5.3, 0.36, Math.sin(a) * 5.3)); }
  parts.push(lathe([[4.75, 4.56], [5.85, 4.56], [5.9, 4.8], [5.72, 4.95], [5.95, 5.2], [4.7, 5.2], [4.75, 4.56]], 56));
  parts.push(lathe([[0.9, 0.36], [0.7, 0.5], [0.46, 0.7], [0.42, 1.3], [0.6, 1.42], [0.6, 1.5], [0, 1.5]], 24));
  const st = new THREE.Mesh(merge(parts), MAT.stone); st.castShadow = st.receiveShadow = true; G.add(st);
  const g = glow(0xffb866, 3.2, 0.6); g.position.y = 1.9; G.add(g); return G;
}
function dome(I) {
  const D = domeAt(I), G = new THREE.Group(); G.position.set(D.x, D.y - 0.1, D.z);
  const drum = new THREE.Mesh(lathe([[D.r + 0.5, 0], [D.r + 0.5, 0.7], [D.r, 0.8], [D.r, 5.4], [D.r + 0.45, 5.6], [D.r + 0.45, 6.1], [D.r - 0.2, 6.15]], 48), MAT.stone);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(D.r - 0.15, 48, 20, 0.16, 6.28318 - 0.32, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb9c6d8, roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide })); cap.position.y = 6.1;
  const ribs = []; for (let i = 0; i < 12; i++) { const t = new THREE.TorusGeometry(D.r - 0.1, 0.07, 6, 24, Math.PI / 2); t.rotateY(0.4 + i / 12 * 5.9); ribs.push(t); }
  const rib = new THREE.Mesh(merge(ribs), MAT.iron); rib.position.y = 6.1;
  const tube = new THREE.Mesh(lathe([[0, -3], [0.85, -3], [0.85, 0], [1.05, 0.1], [1.05, 4.4], [1.2, 4.5], [1.2, 5], [1.0, 5]], 24), MAT.brass); tube.position.y = 6.6; tube.rotation.z = -0.75;
  const door = new THREE.Mesh(new THREE.BoxGeometry(2, 2.9, 0.5), MAT.wood), F = frame(I); door.position.set(F.ux * D.r, 1.55, F.uz * D.r); door.rotation.y = F.yaw;
  G.add(drum, cap, rib, tube, door); G.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return G;
}
function path(I, S) {
  const R = rng(I.seed * 7), pts = [], add = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(d / 1.35); for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (Math.hypot(x - S.temple.x, z - S.temple.z) > 7.4) pts.push([x + (R() - 0.5) * 0.5, z + (R() - 0.5) * 0.5, -(b.z - a.z) / d, (b.x - a.x) / d]); } };
  add(S.land, S.temple);
  const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.7, 0.2, 9), MAT.stone, pts.length), o = new THREE.Object3D();
  pts.forEach(([x, z], i) => { o.position.set(x - I.x, isleHeight(I, x, z) - 0.04, z - I.z); o.rotation.y = R() * 6; o.scale.set(0.8 + R() * 0.5, 1, 0.7 + R() * 0.4); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.receiveShadow = true;
  const G = new THREE.Group(), poles = [], heads = []; G.position.set(I.x, 0, I.z);
  pts.filter((_, i) => i % 9 === 4).forEach(([wx, wz, nx, nz], i) => { const s = i % 2 ? 1.8 : -1.8, px = wx + nx * s - I.x, z = wz + nz * s - I.z, y = isleHeight(I, px + I.x, z + I.z); poles.push(mv(lathe([[0.12, 0], [0.06, 0.3], [0.05, 2.1], [0.16, 2.15]], 10), px, y, z), mv(new THREE.ConeGeometry(0.26, 0.22, 10), px, y + 2.62, z)); heads.push(mv(new THREE.CylinderGeometry(0.16, 0.13, 0.36, 10), px, y + 2.33, z)); const gl = glow(0xffb866, 2.4, 0.5); gl.position.set(px, y + 2.35, z); G.add(gl); });
  const a = new THREE.Mesh(merge(poles), MAT.iron); a.castShadow = true; G.add(m, a, new THREE.Mesh(merge(heads), MAT.lamp)); return G;
}
export function buildIsle(I) {
  const G = new THREE.Group(); G.add(terrainMesh(I), foamMesh(I), rocks(I), hamlet(I));
  if (I.id === 'phare') return G;
  const S = sites(I); G.add(temple(S), path(I, S)); if (I.id === 'lucarne') G.add(dome(I));
  return G;
}
