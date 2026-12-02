/* Ciel, mer et lumière : une seule palette (heure 0 = or, 1 = nuit étoilée) partagée par tous les shaders, donc horizon sans couture. */
import * as THREE from 'three';
import { lerp, smooth } from '../core/util.js';

const KEYS = [
  { t: 0, top: '#3d6fb4', mid: '#e9a27a', hor: '#ffcf8f', sun: '#fff0c4', light: '#ffb277', li: 3.2, sky: '#c9cfe6', gnd: '#9a7058', ai: 2.3, deep: '#12506a' },
  { t: 0.4, top: '#40478f', mid: '#cf6f86', hor: '#ff9c72', sun: '#ffd0a0', light: '#ff8f6a', li: 2.8, sky: '#a99bd0', gnd: '#7d5264', ai: 2.1, deep: '#234b75' },
  { t: 0.68, top: '#1b2862', mid: '#5c4f98', hor: '#c9718c', sun: '#ff9a86', light: '#b58ad8', li: 1.5, sky: '#7f86c8', gnd: '#4a4170', ai: 1.8, deep: '#17305f' },
  { t: 1, top: '#060c26', mid: '#12224e', hor: '#2f4a80', sun: '#8aa0d8', light: '#9db8ff', li: 1.5, sky: '#5c74b4', gnd: '#2c3660', ai: 1.6, deep: '#0a1c3e' },
].map((k) => { for (const c of ['top', 'mid', 'hor', 'sun', 'light', 'sky', 'gnd', 'deep']) k[c] = new THREE.Color(k[c]); return k; });

export const U = {
  uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Color() },
  uDeep: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 0.1, -1) }, uStars: { value: 0 }, uTime: { value: 0 }, uFog: { value: 0 }, uMoon: { value: new THREE.Vector3(-0.55, 0.42, 0.3).normalize() },
};
const SKY_GLSL = /* glsl */`
uniform vec3 uTop, uMid, uHor, uSun, uSunDir, uMoon; uniform float uStars, uTime, uFog;
vec3 skyBase(vec3 d){
  float h = max(d.y, 0.0);
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.16, h));
  c = mix(c, uTop, smoothstep(0.08, 0.62, h));
  float s = max(dot(d, uSunDir), 0.0);
  c += uSun * (pow(s, 6.0) * 0.16 + pow(s, 48.0) * 0.32) * (1.0 - uStars * 0.85);
  return c;
}`;

export function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); }',
    fragmentShader: SKY_GLSL + /* glsl */`
varying vec3 vD;
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 d = normalize(vD); vec3 c = skyBase(d);
  float s = dot(d, uSunDir), a = fwidth(s) + 1e-6;
  c += uSun * smoothstep(0.99955 - a, 0.99955 + a, s) * 3.2 * (1.0 - uStars);
  float mo = dot(d, uMoon); float am = fwidth(mo) + 1e-6;
  c += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99975 - am, 0.99975 + am, mo) * 1.6 + pow(max(mo, 0.0), 220.0) * 0.22) * uStars;
  if (d.y > 0.01) {
    vec2 p = d.xz / (d.y + 0.16);
    float cl = n2(p * vec2(0.9, 2.3) + uTime * 0.006) * 0.6 + n2(p * vec2(2.4, 6.1) - uTime * 0.008) * 0.3 + n2(p * vec2(6.0, 13.0)) * 0.1;
    cl = smoothstep(0.5, 0.86, cl) * smoothstep(0.02, 0.2, d.y);
    vec3 lit = mix(uHor * vec3(1.16, 1.0, 1.06), uSun, 0.35 * pow(max(s, 0.0), 2.0));
    c = mix(c, mix(lit, uMid, smoothstep(0.15, 0.75, d.y)), cl * 0.6 * (1.0 - uStars * 0.7));
    if (uStars > 0.02) {
      vec3 q = d * 190.0; vec3 id = floor(q); float r = fract(sin(dot(id, vec3(12.99, 78.23, 37.72))) * 43758.5);
      float st = smoothstep(0.986, 1.0, r) * smoothstep(0.48, 0.06, length(fract(q) - 0.5));
      st *= 0.65 + 0.35 * sin(uTime * (1.0 + r * 3.0) + r * 900.0);
      c += vec3(0.95, 0.96, 1.0) * st * uStars * smoothstep(0.02, 0.22, d.y) * (1.0 - cl);
    }
  }
  c = mix(c, mix(uHor, uMid, 0.25), uFog * (1.0 - 0.75 * smoothstep(0.06, 0.6, d.y)));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 24), m); o.renderOrder = -10; o.frustumCulled = false; return o;
}

export function makeSea() {
  // anneaux de plus en plus larges autour de la caméra : dense de près, horizon à 6 km
  const RN = 46, SN = 72, pos = [], idx = [];
  for (let i = 0; i <= RN; i++) { const r = i === 0 ? 0 : 3 * Math.pow(1.183, i); for (let j = 0; j < SN; j++) { const a = j / SN * 6.28318; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let i = 0; i < RN; i++) for (let j = 0; j < SN; j++) { const a = i * SN + j, b = i * SN + (j + 1) % SN, c = a + SN, d = b + SN; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`
uniform float uTime; varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); float r = length(position.xz);
  w.y += (sin(w.x * 0.11 + uTime * 0.8) + sin(w.z * 0.14 - uTime * 0.65)) * 0.13 * smoothstep(260.0, 20.0, r);
  vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: SKY_GLSL + /* glsl */`
uniform vec3 uDeep; varying vec3 vW;
vec2 wave(vec2 p, vec2 d, float f, float s, float a){ return d * (a * f * cos(dot(p, d) * f + uTime * s)); }
void main(){
  vec3 V = cameraPosition - vW; float D = length(V); V /= D;
  vec2 p = vW.xz, q = p + vec2(sin(p.y * 0.043), sin(p.x * 0.051)) * 5.0 + vec2(sin(p.y * 0.017 + 1.3), sin(p.x * 0.013)) * 14.0;
  float near = exp(-D * 0.016), mid = exp(-D * 0.0034);
  vec2 g = wave(q, vec2(0.8, 0.6), 0.16, 0.9, 0.2) * mid + wave(q, vec2(-0.5, 0.86), 0.27, -1.15, 0.12) * mid
    + wave(q, vec2(0.95, -0.3), 0.62, 1.6, 0.05) * exp(-D * 0.008) + wave(q, vec2(-0.2, -0.98), 1.25, 2.1, 0.028) * near + wave(q, vec2(0.6, 0.8), 2.3, 2.9, 0.014) * near;
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  float F = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  vec3 c = mix(uDeep * (0.75 + 0.25 * N.y), skyBase(normalize(R)) * 0.92, clamp(F + 0.06, 0.0, 1.0));
  // reflets : traînée du soleil (ou de la lune), étirée vers l'horizon
  vec3 L = normalize(mix(uSunDir, uMoon, step(0.6, uStars))); L.y = max(L.y, 0.06);
  vec3 H = normalize(normalize(L) + V); float sp = pow(max(dot(N, H), 0.0), mix(140.0, 420.0, near));
  c += mix(uSun, vec3(0.7, 0.8, 1.0), step(0.6, uStars)) * sp * mix(0.75, 1.7, near) * (1.0 - 0.5 * uStars);
  vec3 hz = skyBase(normalize(vec3(-V.x, 0.004, -V.z)));
  c = mix(c, hz, smoothstep(500.0, 3600.0, D) * 0.96);
  c = mix(c, mix(uHor, uMid, 0.25), uFog * smoothstep(20.0, 460.0, D));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -5; return o;
}

export class Atmosphere {
  constructor(scene, o = {}) {
    this.scene = scene; this.tod = 0.05; this.az = o.az ?? 0.5; this.seaY = o.seaY ?? 0; const e = o.extent ?? 95;
    this.sky = makeSky(); this.sea = makeSea(); scene.add(this.sky, this.sea);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: o.extent === 9 ? 300 : 1, far: o.extent === 9 ? 345 : 700 }); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = o.normalBias ?? (o.extent ? 0.02 : 0.35); this.sun.shadow.autoUpdate = false;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.2);
    scene.add(this.sun, this.sun.target, this.hemi);
    scene.fog = new THREE.Fog(0xffffff, 420, 2900);
    this.focus = new THREE.Vector3(); this.next = 0;
  }
  // décor éclairé par des ombres fixes : la carte d'ombre n'est refaite que quatre fois par seconde au plus
  update(time, cam) {
    let i = 0; while (i < KEYS.length - 2 && this.tod > KEYS[i + 1].t) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = smooth(a.t, b.t, this.tod), mix = (u, n) => u.copy(a[n]).lerp(b[n], k);
    mix(U.uTop.value, 'top'); mix(U.uMid.value, 'mid'); mix(U.uHor.value, 'hor'); mix(U.uSun.value, 'sun'); mix(U.uDeep.value, 'deep');
    mix(this.sun.color, 'light'); mix(this.hemi.color, 'sky'); mix(this.hemi.groundColor, 'gnd');
    this.sun.intensity = lerp(a.li, b.li, k); this.hemi.intensity = lerp(a.ai, b.ai, k);
    const el = lerp(0.145, -0.14, smooth(0, 0.8, this.tod)), az = this.az + this.tod * 0.25;
    U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    U.uStars.value = smooth(0.55, 0.92, this.tod); U.uTime.value = time;
    const d = this.tod > 0.64 ? U.uMoon.value : U.uSunDir.value;
    this.scene.fog.color.copy(U.uHor.value).lerp(U.uMid.value, 0.25);
    if (time > this.next || time < this.next - 1) {
      this.next = time + 0.25;
      this.sun.position.set(this.focus.x + d.x * 320, this.focus.y + Math.max(0.2, d.y) * 320, this.focus.z + d.z * 320);
      this.sun.target.position.copy(this.focus); this.sun.target.updateMatrixWorld(); this.sun.shadow.needsUpdate = true;
    }
    this.sky.position.copy(cam.position); this.sea.position.set(cam.position.x, this.seaY, cam.position.z);
  }
}
