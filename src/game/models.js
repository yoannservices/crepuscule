/* Modèles : fusil, drone, projecteur, lanterne, parabole, ballon, balle. Avant = -z. */
import * as THREE from 'three';
import { MAT, lathe, merge } from '../world/isles.js';
import { glow, canvasTex } from '../world/tex.js';
import { SKINS } from '../data.js';

const along = (pts, seg = 24) => lathe(pts, seg).rotateX(-Math.PI / 2); // profil [rayon, distance vers l'avant]
const M = (g, m) => { const o = new THREE.Mesh(g, m); return o; };
function extrude(pts, w, bevel = 0.008) { // profil latéral [z, y] extrudé en x ; le biseau agrandit la forme, d'où l'épaisseur réduite
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  return g.translate(0, 0, -(w - bevel * 2) / 2).rotateY(Math.PI / 2); // x du profil -> -z
}
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r, h, x, y, z, seg = 16) => new THREE.CylinderGeometry(r, r, h, seg).rotateZ(Math.PI / 2).translate(x, y, z);

export function makeRifle(upg, skinId) {
  const sk = SKINS[skinId], G = new THREE.Group();
  const stockM = new THREE.MeshPhysicalMaterial({ color: sk.stock, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const metal = new THREE.MeshStandardMaterial({ color: sk.metal, roughness: 0.34, metalness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x23262e, roughness: 0.45, metalness: 0.2 }), brass = new THREE.MeshStandardMaterial({ color: 0xc8934a, roughness: 0.32, metalness: 0.5 }), rubber = new THREE.MeshStandardMaterial({ color: 0x1b1a1d, roughness: 0.95 });
  // fût et crosse d'une seule pièce, poignée à trou de pouce
  const stock = extrude([[-0.42, 0.015], [-0.42, -0.115], [-0.2, -0.1], [-0.14, -0.075], [-0.115, -0.14], [-0.07, -0.142], [-0.035, -0.06], [0.1, -0.062], [0.36, -0.05], [0.4, -0.03], [0.4, -0.006], [0.02, 0.0], [-0.05, -0.012], [-0.12, -0.016], [-0.17, 0.012]], 0.052, 0.011);
  G.add(M(stock, stockM), M(box(0.05, 0.135, 0.022, 0, -0.05, 0.428), rubber), M(box(0.044, 0.02, 0.16, 0, 0.026, 0.29), stockM));
  const u = (k) => upg[k] || 0, L = 0.56 + u('canon') * 0.06;
  const parts = [along([[0, -0.14], [0.021, -0.14], [0.022, 0], [0.022, 0.1], [0.018, 0.13], [0.0145, 0.18], [0.0125, 0.2 + L], [0.016, 0.205 + L], [0.016, 0.235 + L], [0.006, 0.236 + L], [0.005, 0.2 + L]]), box(0.034, 0.016, 0.28, 0, 0.026, 0.0)];
  for (const g of parts) g.translate(0, 0.016, 0);
  for (let i = 0; i < u('canon') * 2; i++) parts.push(new THREE.TorusGeometry(0.0155, 0.0022, 6, 18).translate(0, 0.016, -0.28 - i * 0.055));
  if (u('canon') > 3) for (const z of [0.14, 0.17, 0.2]) parts.push(new THREE.TorusGeometry(0.02, 0.006, 8, 22).translate(0, 0.016, -z - L));
  const mh = 0.06 + u('chargeur') * 0.028; G.add(M(merge(parts), metal), M(box(0.03, mh, 0.085, 0, -0.05 - mh / 2, -0.05), dark), M(new THREE.TorusGeometry(0.03, 0.004, 8, 20).scale(0.8, 1, 1).rotateY(Math.PI / 2).translate(0, -0.075, 0.035), metal), M(new THREE.BoxGeometry(0.006, 0.03, 0.006).rotateX(0.25).translate(0, -0.066, 0.035), metal));
  // culasse mobile
  const bolt = new THREE.Group(); bolt.add(M(cyl(0.006, 0.055, 0.04, 0.012, 0.08), metal), M(new THREE.SphereGeometry(0.0105 + u('culasse') * 0.002, 16, 12).translate(0.07, 0.01, 0.08), u('culasse') ? brass : dark), M(along([[0.011, -0.15], [0.011, -0.03], [0, -0.03]]).translate(0, 0.016, 0), metal)); G.add(bolt);
  // lunette
  const big = 1 + u('lunette') * 0.09, sy = 0.078, sc = [along([[0.012, -0.15], [0.021, -0.15], [0.0215, -0.085], [0.015, -0.06], [0.015, 0.06], [0.0165, 0.075], [0.0275 * big, 0.13], [0.0275 * big, 0.19], [0.024 * big, 0.192]], 32).translate(0, sy, -0.01)];
  sc.push(new THREE.CylinderGeometry(0.011, 0.011, 0.024, 20).translate(0, sy + 0.024, -0.01), cyl(0.011, 0.024, 0.024, sy, -0.01, 20));
  for (const z of [0.045, -0.06]) sc.push(new THREE.TorusGeometry(0.017, 0.005, 8, 22).translate(0, sy, z), box(0.014, 0.034, 0.018, 0, 0.05, z));
  const lens = M(new THREE.CircleGeometry(0.0245 * big, 28).rotateY(Math.PI).translate(0, sy, -0.195), new THREE.MeshPhysicalMaterial({ color: 0x2a3a7a, roughness: 0.05, metalness: 0.2, emissive: 0x4a2a5a, emissiveIntensity: 0.4 }));
  G.add(M(merge(sc), dark), lens, M(new THREE.CircleGeometry(0.018, 24).translate(0, sy, 0.139), new THREE.MeshStandardMaterial({ color: 0x0b0c14, roughness: 0.1, metalness: 0.4 })));
  if (u('telemetre')) G.add(M(box(0.03, 0.032, 0.05 + u('telemetre') * 0.016, -0.038, sy, 0.0), dark), M(new THREE.CircleGeometry(0.009, 18).rotateY(Math.PI).translate(-0.038, sy, -0.027 - u('telemetre') * 0.008), new THREE.MeshBasicMaterial({ color: 0xff8f6a })));
  if (u('vent')) G.add(M(merge([new THREE.CylinderGeometry(0.002, 0.003, 0.05, 8).translate(0, sy + 0.055, -0.01), cyl(0.0018, 0.05, 0, sy + 0.08, -0.01, 8)]), metal), M(new THREE.ConeGeometry(0.005 + u('vent') * 0.002, 0.018 + u('vent') * 0.005, 12).rotateZ(-Math.PI / 2).translate(0.034, sy + 0.08, -0.01), new THREE.MeshStandardMaterial({ color: 0xffd59a, roughness: 0.5 })));
  const sl = 0.06 + u('silencieux') * 0.07; if (u('silencieux')) G.add(M(along([[0.008, 0.17 + L], [0.024, 0.175 + L], [0.026, 0.2 + L], [0.026, 0.2 + sl + L], [0.022, 0.215 + sl + L], [0.007, 0.216 + sl + L]], 28).translate(0, 0.016, 0), dark));
  if (u('pied')) { const b = [], k = 0.6 + u('pied') * 0.2; for (const s of [-1, 1]) b.push(new THREE.CylinderGeometry(0.007, 0.006, 0.24 * k, 12).translate(0, -0.12 * k, 0).rotateZ(s * 0.42).translate(s * 0.012, -0.05, -0.34), new THREE.SphereGeometry(u('pied') > 2 ? 0.02 : 0.012, 12, 8).translate(s * (0.012 + 0.0978 * k), -0.05 - 0.219 * k, -0.34)); b.push(box(0.04, 0.022, 0.04, 0, -0.05, -0.34)); G.add(M(merge(b), metal)); }
  if (u('crosse')) G.add(M(box(0.052, 0.14, 0.012 + u('crosse') * 0.008, 0, -0.05, 0.442 + u('crosse') * 0.004), rubber)); if (u('crosse') > 1) G.add(M(box(0.05, 0.024, 0.15, 0, 0.044, 0.29), rubber));
  for (let i = 0; i < u('balles') * 3; i++) G.add(M(along([[0, -0.03], [0.006, -0.03], [0.006, 0.012], [0.003, 0.028], [0, 0.034]], 12).rotateX(Math.PI / 2).translate(0.034, -0.03, 0.15 + i * 0.017), brass)); // cartouchière
  G.userData = { bolt };
  G.traverse((o) => { if (o.isMesh) o.userData.noLod = true; }); return G;
}

const shellM = new THREE.MeshPhysicalMaterial({ color: 0xf2eef2, roughness: 0.35, clearcoat: 0.5 }), trimM = new THREE.MeshStandardMaterial({ color: 0x39354f, roughness: 0.5, metalness: 0.4 }), eyeM = new THREE.MeshBasicMaterial({ color: 0xff5f52 }), blueM = new THREE.MeshBasicMaterial({ color: 0x1f6cff });
for (const m of [shellM, trimM, eyeM, blueM]) m.userData.noLod = true;
const noLod = (g) => { g.traverse((o) => { o.userData.noLod = true; }); return g; };
const droneShell = lathe([[0, -0.42], [0.3, -0.38], [0.56, -0.18], [0.62, 0], [0.5, 0.16], [0.2, 0.26], [0, 0.28]], 28);
const droneTrim = (() => { const p = [new THREE.TorusGeometry(0.62, 0.035, 8, 36).rotateX(Math.PI / 2), new THREE.TorusGeometry(0.2, 0.05, 10, 24).translate(0, -0.06, -0.58)]; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a), z = Math.sin(a); p.push(new THREE.CylinderGeometry(0.03, 0.04, 0.62, 8).rotateZ(Math.PI / 2).rotateY(-a).translate(x * 0.82, 0.1, z * 0.82), new THREE.TorusGeometry(0.36, 0.028, 8, 28).rotateX(Math.PI / 2).translate(x * 1.1, 0.12, z * 1.1), new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10).translate(x * 1.1, 0.12, z * 1.1)); } return merge(p); })();
const bladeG = merge([box(0.66, 0.012, 0.06, 0, 0, 0), box(0.06, 0.012, 0.66, 0, 0, 0)]);
const armorG = lathe([[0.3, 0.2], [0.72, 0.08], [0.78, -0.06], [0.62, -0.3], [0.52, -0.3], [0.64, -0.06], [0.6, 0.04], [0.3, 0.14]], 12), armorM = new THREE.MeshStandardMaterial({ color: 0x6f7a52, roughness: 0.5, metalness: 0.35, flatShading: true }), nightM = new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.6 });
for (const m of [armorM, nightM]) m.userData.noLod = true;
export function makeDrone(T) { // drone, armor (plaques), mini (petit, rouge orangé), ghost (noir, œil qui s'allume par instants)
  const decoy = T.decoy, dark = T.kind === 'ghost', G = new THREE.Group(), rot = [], eye = M(new THREE.SphereGeometry(0.16, 18, 14).translate(0, -0.06, -0.56), decoy ? blueM : eyeM); G.add(M(droneShell, dark ? nightM : T.kind === 'mini' ? balM : shellM), M(droneTrim, dark ? nightM : trimM), eye);
  if (T.kind === 'armor') { const p = M(armorG, armorM); p.scale.setScalar(1.12); G.add(p); G.userData.plates = p; }
  if (T.kind === 'mini') G.scale.setScalar(0.64);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, b = M(bladeG, trimM); b.position.set(Math.cos(a) * 1.1, 0.2, Math.sin(a) * 1.1); G.add(b); rot.push(b); }
  const e = glow(decoy ? 0x1f6cff : 0xff1f14, 3.6, 1); e.position.set(0, -0.06, -0.8); e.material.blending = THREE.NormalBlending; e.material.toneMapped = false; G.add(e); G.userData.rot = rot; G.userData.eye = [eye, e]; return noLod(G);
}
const coneM = new THREE.MeshBasicMaterial({ map: canvasTex(8, 64, (g) => { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 8, 64); }), color: 0xffb0a0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
export function makeSpot() {
  const G = new THREE.Group(), legs = [], head = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28318; legs.push(new THREE.CylinderGeometry(0.05, 0.07, 5.9, 8).rotateZ(Math.cos(a) * 0.2).rotateX(-Math.sin(a) * 0.2).translate(Math.cos(a) * 0.6, 2.85, Math.sin(a) * 0.6)); }
  legs.push(new THREE.CylinderGeometry(0.28, 0.32, 0.3, 16).translate(0, 5.6, 0));
  head.position.y = 6.2; head.add(M(along([[0, -0.6], [0.3, -0.58], [0.48, -0.2], [0.62, 0.35], [0.66, 0.42], [0.58, 0.42], [0.5, 0.1]], 28), shellM), M(new THREE.CircleGeometry(0.55, 28).rotateY(Math.PI).translate(0, 0, -0.32), eyeM), M(new THREE.CylinderGeometry(0.55, 4.6, 26, 28, 1, true).translate(0, -13, 0).rotateX(Math.PI / 2 - 0.28).translate(0, 0, -0.3), coneM));
  const e = glow(0xff7a66, 4.4, 0.8); e.position.z = -0.6; head.add(e); G.add(M(merge(legs), trimM), head); G.userData.head = head; return noLod(G);
}
const paper = new THREE.MeshStandardMaterial({ color: 0xffe2c0, emissive: 0xff9c4a, emissiveIntensity: 0.55, roughness: 0.9 }); paper.userData.noLod = true;
export function makeLamp() {
  const G = new THREE.Group(); const l = M(lathe([[0.14, -0.5], [0.36, -0.4], [0.5, 0], [0.36, 0.4], [0.14, 0.5]], 22), paper), e = glow(0xffa65a, 3, 0.55); l.position.y = e.position.y = 3.1;
  G.add(M(merge([new THREE.CylinderGeometry(0.05, 0.07, 3.9, 8).translate(0.75, 1.95, 0), new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6).rotateZ(Math.PI / 2).translate(0.37, 3.8, 0), new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5).translate(0, 3.7, 0)]), trimM), l, e); G.userData.paper = [l, e]; return noLod(G);
}
export function makeBullet() {
  const G = new THREE.Group();
  G.add(M(along([[0, -0.16], [0.044, -0.155], [0.05, -0.12], [0.05, 0.03], [0.042, 0.1], [0.026, 0.17], [0.004, 0.22], [0, 0.22]], 28), new THREE.MeshStandardMaterial({ color: 0xffb877, roughness: 0.22, metalness: 0.45, emissive: 0x8a4320, emissiveIntensity: 0.5 })));
  const tr = M(new THREE.ConeGeometry(0.045, 5, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 2.6), new THREE.MeshBasicMaterial({ color: 0xffd9a8, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); G.add(tr);
  for (let i = 0; i < 3; i++) { const r = M(new THREE.TorusGeometry(1, 0.012, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, fog: false })); r.userData.ring = i; G.add(r); }
  return noLod(G);
}
export function makeDish() { // parabole : bol, tête de réception, pied ; avant = -z
  const G = new THREE.Group(), head = new THREE.Group(); head.position.y = 3;
  const bowl = lathe([[0, 0], [0.5, 0.06], [1.0, 0.26], [1.45, 0.62], [1.5, 0.66], [1.44, 0.68], [0.98, 0.33], [0.5, 0.14], [0, 0.08]], 36).rotateX(-Math.PI / 2).translate(0, 0, 0.3);
  const feed = new THREE.CylinderGeometry(0.16, 0.2, 0.34, 14).rotateX(Math.PI / 2).translate(0, 0, -0.85);
  const led = M(new THREE.SphereGeometry(0.12, 12, 10).translate(0, 0, -1.05), eyeM), g = glow(0xff5f52, 3, 0.75); g.position.z = -1.1;
  head.add(M(bowl, shellM), M(feed, trimM), led, g);
  G.add(M(merge([new THREE.CylinderGeometry(0.12, 0.2, 3, 12).translate(0, 1.5, 0), new THREE.CylinderGeometry(0.7, 0.8, 0.16, 18).translate(0, 0.08, 0), new THREE.SphereGeometry(0.26, 14, 10).translate(0, 3, 0.1), new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6).rotateX(Math.PI / 2).translate(0, 3, -0.2)]), trimM), head);
  G.userData.head = head; G.userData.off = [led, g]; return noLod(G);
}
const balG = lathe([[0, -2.1], [0.25, -1.95], [0.9, -1.35], [1.5, -0.4], [1.62, 0.35], [1.3, 1.2], [0.7, 1.75], [0, 1.92]], 32), balM = new THREE.MeshPhysicalMaterial({ color: 0xd9684f, roughness: 0.4, clearcoat: 0.6 });
export function makeBalloon() {
  const G = new THREE.Group(), p = [new THREE.BoxGeometry(0.5, 0.4, 0.5).translate(0, -3.4, 0), new THREE.CylinderGeometry(0.12, 0.12, 0.3, 14).rotateX(Math.PI / 2).translate(0, -3.4, -0.35)];
  for (const s of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p.push(new THREE.CylinderGeometry(0.012, 0.012, 1.25, 4).translate(s[0] * 0.2, -2.6, s[1] * 0.2));
  const env = M(balG, balM);
  const g = glow(0xff8a6a, 2.2, 0.8); g.position.y = -3.4; G.add(env, M(merge(p), trimM), g); G.userData.env = env; return noLod(G);
}
const hullM = new THREE.MeshPhysicalMaterial({ color: 0x27405a, roughness: 0.4, clearcoat: 0.5 }), cabinM = new THREE.MeshStandardMaterial({ color: 0xe9e0d2, roughness: 0.5 }), buoyM = new THREE.MeshStandardMaterial({ color: 0xb5502f, roughness: 0.55 }), brassM = new THREE.MeshStandardMaterial({ color: 0xd09a4c, roughness: 0.3, metalness: 0.55 }), warmM = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
for (const m of [hullM, cabinM, buoyM, brassM, warmM, balM]) m.userData.noLod = true;
const lampTop = (y, red) => { const l = M(new THREE.SphereGeometry(0.34, 18, 14).translate(0, y, 0), red ? eyeM : warmM), g = glow(red ? 0xff5f52 : 0xffd27a, 3.4, 0.9); g.position.y = y; return [l, g]; };
export function makeBuoy() { // origine à la flottaison, feu à 2,3 m
  const G = new THREE.Group(), p = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; p.push(new THREE.CylinderGeometry(0.04, 0.05, 1.7, 6).rotateZ(Math.cos(a) * 0.22).rotateX(-Math.sin(a) * 0.22).translate(Math.cos(a) * 0.42, 1.2, Math.sin(a) * 0.42)); }
  p.push(new THREE.TorusGeometry(0.32, 0.035, 6, 20).rotateX(Math.PI / 2).translate(0, 1.35, 0), new THREE.CylinderGeometry(0.3, 0.34, 0.12, 18).translate(0, 2.0, 0));
  const off = lampTop(2.3, true); G.add(M(lathe([[0, -0.8], [0.7, -0.6], [1.0, -0.05], [1.0, 0.25], [0.8, 0.4], [0, 0.42]], 28), buoyM), M(merge(p), trimM), ...off); Object.assign(G.userData, { off, dy: 2.3 }); return noLod(G);
}
export function makeBoat() { // vedette : avant = -z, feu de mât à 4,6 m
  const G = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-1.15, 3.4); s.lineTo(1.15, 3.4); s.quadraticCurveTo(1.5, -0.6, 0, -4.4); s.quadraticCurveTo(-1.5, -0.6, -1.15, 3.4);
  const hull = new THREE.ExtrudeGeometry(s, { depth: 1.05, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 3, curveSegments: 18 }).rotateX(Math.PI / 2).translate(0, 0.95, 0);
  const cabin = merge([box(1.6, 0.95, 2.1, 0, 1.55, 0.7), box(1.75, 0.1, 2.5, 0, 2.06, 0.75), box(2.0, 0.07, 1.1, 0, 1.14, 2.6)]), glass = merge([box(1.4, 0.42, 0.04, 0, 1.68, -0.36), box(1.63, 0.4, 1.5, 0, 1.68, 0.6)]);
  const mast = [new THREE.CylinderGeometry(0.04, 0.06, 2.5, 8).translate(0, 3.2, 0.9), new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6).rotateZ(Math.PI / 2).translate(0, 3.5, 0.9)]; for (const x of [-1, 1]) for (let i = 0; i < 4; i++) mast.push(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6).translate(x * (1.1 - i * 0.17), 1.3, 1 - i * 1.25));
  const off = lampTop(4.6); for (const o of off) o.position.z += 0.9; G.add(M(hull, hullM), M(cabin, cabinM), M(glass, nightM), M(merge(mast), trimM), ...off); Object.assign(G.userData, { off, dy: 4.6, dz: 0.9 }); return noLod(G);
}
const bellG = lathe([[0, 0.75], [0.16, 0.74], [0.3, 0.62], [0.4, 0.2], [0.55, -0.25], [0.8, -0.6], [0.78, -0.68], [0.7, -0.62], [0.45, -0.25], [0, 0.4]], 32).translate(0, -1, 0);
export function makeGong(T) { // cloche dans son portique, numéro lisible à la lunette ; halo quand elle a sonné
  const G = new THREE.Group(), p = []; for (const x of [-1.5, 1.5]) p.push(box(0.22, 4.3, 0.22, x, 2.15, 0), box(0.5, 0.2, 0.9, x, 0.1, 0)); p.push(box(3.6, 0.24, 0.3, 0, 4.3, 0), new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8).translate(0, 3.95, 0));
  const bell = new THREE.Group(); bell.position.y = 4; bell.add(M(bellG, brassM), M(new THREE.SphereGeometry(0.14, 14, 10).translate(0, -1.7, 0), trimM));
  const plate = M(new THREE.PlaneGeometry(2.3, 2.3).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f3e7cd'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7d2a26'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#2c2430'; g.font = '700 108px "Courier Prime", monospace'; g.textAlign = 'center'; g.fillText(T.order, w / 2, 101); }), fog: false })); plate.position.y = 5.7; // lisible à 2 km même dans la brume du soir
  const on = glow(0xffd27a, 4, 0.8); on.position.set(0, 3, -0.6); on.visible = false; G.add(M(merge(p), trimM), bell, plate, on); G.rotation.y = T.face; Object.assign(G.userData, { bell, on }); return noLod(G);
}
// robot de ronde : coque claire, articulations graphite, visière qui reste allumée dans le noir (sinon invisible à la lunette)
const robShellM = new THREE.MeshPhysicalMaterial({ color: 0xd6d7dc, roughness: 0.38, clearcoat: 0.5 }), robJointM = new THREE.MeshStandardMaterial({ color: 0x2b2e36, roughness: 0.5, metalness: 0.4 }), visorM = new THREE.MeshBasicMaterial({ color: 0x9fe8ff }), visorOffM = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.3 });
for (const m of [robShellM, robJointM, visorM, visorOffM]) m.userData.noLod = true;
const cap = (r, l, x, y, z, sx = 1, sz = 1) => new THREE.CapsuleGeometry(r, l, 4, 12).scale(sx, 1, sz).translate(x, y, z);
export function makeRobot() { // origine aux pieds, avant = -z
  const G = new THREE.Group(), body = new THREE.Group(); G.add(body);
  body.add(M(merge([cap(0.2, 0.32, 0, 1.38, 0, 1.2, 0.72), box(0.34, 0.14, 0.2, 0, 1.0, 0), cap(0.12, 0.08, 0, 1.84, 0, 1, 0.95)]), robShellM), M(merge([new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10).translate(0, 1.7, 0), box(0.4, 0.05, 0.24, 0, 1.12, 0)]), robJointM));
  const visor = M(new THREE.BoxGeometry(0.2, 0.05, 0.06).translate(0, 1.86, -0.1), visorM), g = glow(0x9fe8ff, 0.7, 0.85); g.position.set(0, 1.86, -0.16); body.add(visor, g);
  const limb = (x, y, upper, lower, r) => { const P = new THREE.Group(); P.position.set(x, y, 0); P.add(M(cap(r, upper, 0, -upper / 2 - r, 0), robShellM), M(cap(r * 0.85, lower, 0, -upper - lower / 2 - r * 2.4, 0), robJointM)); return P; };
  const legs = [-0.1, 0.1].map((x) => { const l = limb(x, 0.95, 0.34, 0.36, 0.075); l.add(M(box(0.11, 0.06, 0.24, 0, -0.92, -0.04), robJointM)); return l; }), arms = [-0.29, 0.29].map((x) => limb(x, 1.6, 0.26, 0.24, 0.055));
  body.add(...legs, ...arms); G.userData = { body, legs, arms, visor: [visor, g] }; return noLod(G);
}
export const visorOff = (m) => { const [v, g] = m.userData.visor; v.material = visorOffM; g.visible = false; };
// suspension de bureau : tube lumineux, et la lueur de la pièce (plafond, sol) qui s'éteint avec elle
const tubeM = new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), roomCeilM = new THREE.MeshBasicMaterial({ color: 0xffe9c8, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }), roomFloorM = new THREE.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: 0.16, depthWrite: false });
for (const m of [tubeM, roomCeilM, roomFloorM]) m.userData.noLod = true;
export function makeCeilLight(T) { // origine au tube ; la pièce mesure w x d (officeplan.ROOMS)
  const G = new THREE.Group(), tube = M(new THREE.BoxGeometry(1.4, 0.07, 0.22), tubeM), g = glow(0xfff1d6, 2.6, 0.7);
  const ceil = M(new THREE.PlaneGeometry(T.w - 0.3, T.d - 0.3).rotateX(Math.PI / 2), roomCeilM), floor = M(new THREE.PlaneGeometry(T.w - 0.3, T.d - 0.3).rotateX(-Math.PI / 2), roomFloorM); ceil.position.y = 0.55; floor.position.y = -2.66;
  G.add(M(merge([new THREE.CylinderGeometry(0.008, 0.008, 0.55, 5).translate(-0.6, 0.27, 0), new THREE.CylinderGeometry(0.008, 0.008, 0.55, 5).translate(0.6, 0.27, 0), box(1.46, 0.05, 0.26, 0, 0.05, 0)]), trimM), tube, g, ceil, floor);
  G.userData.off = [tube, g, ceil, floor]; return noLod(G);
}
