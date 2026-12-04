/* Le bureau : une seule pièce, vue depuis son centre. Tableau des contrats (mur gauche), établi (droite), bureau devant la fenêtre, porte au fond. */
import * as THREE from 'three';
import { MAT, lathe, merge } from './isles.js';
import { Atmosphere } from './atmosphere.js';
import { canvasTex, woodTex, grainTex, glow } from './tex.js';
import { sheetTex, clipTex } from './papers.js';
import { rng } from '../core/util.js';
import { CONTRACTS, FREE } from '../data.js';

const X = 4.5, Z = 3.6, H = 3.2, BX = -X + 0.07, BY = 1.72, BZ = -0.55;
export const BOARD_W = 3.5, BOARD_H = 2.1, SHEET_W = 0.36, SHEET_H = 0.48; // 6 x 4 feuilles
const std = (o) => new THREE.MeshStandardMaterial(o);
const M = {
  plaster: std({ color: 0x8c9c92, roughness: 0.95, map: grainTex }), panel: std({ color: 0xc09070, roughness: 0.7, map: woodTex }), floor: std({ color: 0xf0c8a0, roughness: 0.6 }), ceil: std({ color: 0xcdbfa8, roughness: 1 }),
  wood: std({ color: 0xe0a878, roughness: 0.55, map: woodTex }), dark: std({ color: 0x54392c, roughness: 0.6 }), cork: std({ roughness: 1 }), brass: MAT.brass, iron: MAT.iron,
  green: std({ color: 0x2f5a4c, roughness: 0.35 }), paper: std({ color: 0xefe4cc, roughness: 0.95 }), leather: std({ color: 0x6f3328, roughness: 0.55 }), cream: std({ color: 0xe8dcc6, roughness: 0.4 }), steel: std({ color: 0x8c929a, roughness: 0.4, metalness: 0.3 }), red: std({ color: 0xa23a36, roughness: 0.5 }),
  bulb: new THREE.MeshBasicMaterial({ color: 0xffe2a8 }),
};
export class Office {
  constructor() {
    const scene = this.scene = new THREE.Scene(); this.atmo = new Atmosphere(scene, { az: 1.02, seaY: -24, extent: 9 }); this.atmo.focus.set(0, 1.2, 0);
    const P = {}, add = (m, g) => { (P[m] || (P[m] = [])).push(g); return g; };
    const box = (m, w, h, d, x, y, z, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return add(m, g.translate(x, y, z)); };
    const cyl = (m, r0, r1, h, x, y, z, seg = 20) => add(m, new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y, z));
    const turn = (m, pts, x, y, z, seg = 28) => add(m, lathe(pts, seg).translate(x, y, z));
    const T = 0.16; // épaisseur des murs : elle porte l'ombre
    box('plaster', T, H, Z * 2 + 0.4, -X - T / 2, H / 2, 0); box('plaster', T, H, Z * 2 + 0.4, X + T / 2, H / 2, 0); box('plaster', X * 2, H, T, 0, H / 2, Z + T / 2);
    const wx = 1.95, w0 = 0.98, w1 = 2.72; // fenêtre du mur nord
    box('plaster', X - wx, H, T, -(X + wx) / 2, H / 2, -Z - T / 2); box('plaster', X - wx, H, T, (X + wx) / 2, H / 2, -Z - T / 2); box('plaster', wx * 2, w0, T, 0, w0 / 2, -Z - T / 2); box('plaster', wx * 2, H - w1, T, 0, (H + w1) / 2, -Z - T / 2);
    box('ceil', X * 2 + 0.4, 0.12, Z * 2 + 0.4, 0, H + 0.06, 0);
    const fw = woodTex.clone(); fw.repeat.set(5, 4); M.floor.map = fw; add('floor', new THREE.PlaneGeometry(X * 2, Z * 2).rotateX(-Math.PI / 2));
    // lambris, plinthes, poutres, encadrement de fenêtre
    for (const s of [-1, 1]) { box('panel', 0.05, 0.9, Z * 2, s * (X - 0.02), 0.45, 0); box('dark', 0.08, 0.05, Z * 2, s * (X - 0.03), 0.92, 0); box('dark', 0.07, 0.12, Z * 2, s * (X - 0.03), 0.06, 0); }
    box('panel', X * 2, 0.9, 0.05, 0, 0.45, Z - 0.02); box('dark', X * 2, 0.05, 0.08, 0, 0.92, Z - 0.03); box('panel', X * 2, 0.9, 0.05, 0, 0.45, -Z + 0.02); box('dark', X * 2, 0.05, 0.1, 0, 0.95, -Z + 0.03);
    for (const z of [-2.2, 0, 2.2]) box('dark', X * 2, 0.18, 0.2, 0, H - 0.09, z);
    for (const x of [-wx, -0.65, 0.65, wx]) box('dark', 0.07, w1 - w0 + 0.1, 0.12, x, (w0 + w1) / 2, -Z); for (const y of [w0, 2.1, w1]) box('dark', wx * 2 + 0.1, 0.07, 0.12, 0, y, -Z); box('wood', wx * 2 + 0.3, 0.05, 0.3, 0, w0 - 0.02, -Z + 0.12);
    // bureau
    box('wood', 2.3, 0.06, 0.95, 0, 0.75, -2.6); box('dark', 2.2, 0.05, 0.88, 0, 0.7, -2.6); for (const s of [-1, 1]) { box('wood', 0.5, 0.68, 0.82, s * 0.86, 0.35, -2.6); for (let i = 0; i < 3; i++) { box('dark', 0.44, 0.19, 0.02, s * 0.86, 0.14 + i * 0.215, -2.185); cyl('brass', 0.02, 0.02, 0.03, s * 0.86, 0.14 + i * 0.215, -2.16, 12); } }
    box('leather', 1.05, 0.006, 0.6, 0.1, 0.783, -2.52); this.book = box('red', 0.3, 0.022, 0.4, 0.42, 0.797, -2.46, -0.2); box('paper', 0.28, 0.014, 0.38, 0.42, 0.812, -2.46, -0.2); for (let i = 0; i < 9; i++) cyl('steel', 0.008, 0.008, 0.02, 0.28, 0.822, -2.62 + i * 0.038, 8);
    add('brass', new THREE.CylinderGeometry(0.006, 0.006, 0.17, 8).rotateZ(Math.PI / 2 - 0.1).rotateY(0.7).translate(0.72, 0.8, -2.4));
    turn('cream', [[0, 0], [0.04, 0], [0.045, 0.01], [0.045, 0.1], [0.038, 0.1], [0.037, 0.02], [0, 0.02]], 0.82, 0.785, -2.72); add('cream', new THREE.TorusGeometry(0.028, 0.007, 8, 18).translate(0.873, 0.838, -2.72));
    // lampe de bureau
    turn('brass', [[0, 0], [0.11, 0], [0.11, 0.015], [0.03, 0.03], [0.014, 0.06], [0.014, 0.36], [0, 0.36]], -0.82, 0.785, -2.7); add('green', new THREE.CylinderGeometry(0.075, 0.1, 0.36, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(-0.82, 1.13, -2.68)); add('green', new THREE.SphereGeometry(0.1, 20, 10, 0, 6.3, 0, 1.5).scale(1.9, 0.9, 1).translate(-0.82, 1.12, -2.68)); this.bulb(scene, -0.82, 1.1, -2.66, 0.04);
    // machine à écrire
    box('green', 0.42, 0.1, 0.36, -0.28, 0.835, -2.62, 0.18); box('dark', 0.36, 0.06, 0.2, -0.26, 0.86, -2.48, 0.18); for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) cyl('cream', 0.013, 0.013, 0.018, -0.43 + k * 0.037 + r * 0.006, 0.895 + r * 0.008, -2.41 - r * 0.04 - k * 0.006, 10);
    add('dark', new THREE.CylinderGeometry(0.032, 0.032, 0.46, 18).rotateZ(Math.PI / 2).rotateY(0.18).translate(-0.3, 0.93, -2.75)); add('paper', new THREE.PlaneGeometry(0.28, 0.26).rotateX(-0.25).rotateY(0.18).translate(-0.31, 1.05, -2.78));
    // poste radio
    box('wood', 0.42, 0.26, 0.18, 0.72, 0.915, -2.92, -0.15); add('cream', new THREE.CircleGeometry(0.085, 28).rotateY(-0.15).translate(0.61, 0.93, -2.815)); for (const i of [0, 1]) add('brass', new THREE.CylinderGeometry(0.022, 0.022, 0.03, 16).rotateX(Math.PI / 2).rotateY(-0.15).translate(0.8, 0.88 + i * 0.09, -2.815));
    // fauteuil
    turn('iron', [[0, 0], [0.3, 0.02], [0.3, 0.05], [0.04, 0.09], [0.04, 0.44], [0, 0.44]], 0.1, 0, -1.75); box('leather', 0.52, 0.09, 0.5, 0.1, 0.48, -1.75); add('leather', new THREE.CylinderGeometry(0.3, 0.3, 0.46, 24, 1, true, -0.85, 1.7).translate(0.1, 0.78, -1.72)); for (const s of [-1, 1]) box('wood', 0.06, 0.04, 0.36, 0.1 + s * 0.29, 0.66, -1.75);
    // établi et panneau d'outils (mur droit)
    box('wood', 0.85, 0.07, 3.3, X - 0.46, 0.9, 0.1); for (const z of [-1.4, 1.6]) for (const x of [X - 0.82, X - 0.12]) box('dark', 0.09, 0.87, 0.09, x, 0.435, z); box('dark', 0.7, 0.04, 3.1, X - 0.46, 0.3, 0.1); for (let i = 0; i < 4; i++) box(['green', 'steel', 'red', 'dark'][i], 0.42, 0.24, 0.5, X - 0.45, 0.45, -1.05 + i * 0.75);
    box('panel', 0.04, 1.15, 3.1, X - 0.03, 1.75, 0.1); box('green', 0.5, 0.012, 1.7, X - 0.5, 0.942, 0.15);
    const hang = (z, y, f) => f(X - 0.08, y, z);
    for (let i = 0; i < 6; i++) hang(-1.25 + i * 0.17, 1.85, (x, y, z) => { add('steel', new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8).translate(x, y - 0.08, z)); add(i % 2 ? 'red' : 'wood', new THREE.CylinderGeometry(0.02, 0.016, 0.12, 12).translate(x, y + 0.07, z)); });
    for (let i = 0; i < 3; i++) hang(0.05 + i * 0.2, 1.9, (x, y, z) => { add('steel', new THREE.BoxGeometry(0.02, 0.3 - i * 0.04, 0.03).translate(x, y, z)); add('steel', new THREE.TorusGeometry(0.035, 0.013, 8, 18, 4.6).rotateY(Math.PI / 2).translate(x, y + 0.17 - i * 0.02, z)); });
    hang(0.95, 1.9, (x, y, z) => { add('wood', new THREE.CylinderGeometry(0.017, 0.02, 0.36, 10).translate(x, y, z)); add('steel', new THREE.BoxGeometry(0.07, 0.07, 0.17).translate(x, y + 0.2, z)); }); hang(1.35, 1.95, (x, y, z) => add('brass', new THREE.TorusGeometry(0.13, 0.02, 10, 30).rotateY(Math.PI / 2).translate(x, y, z)));
    for (let i = 0; i < 5; i++) turn('brass', [[0, 0], [0.011, 0], [0.011, 0.05], [0.008, 0.06], [0.0085, 0.075], [0, 0.1]], X - 0.75 + (i % 2) * 0.05, 0.936, 1.2 + i * 0.05, 12); turn('steel', [[0, 0], [0.06, 0], [0.06, 0.13], [0.02, 0.17], [0.012, 0.26], [0, 0.26]], X - 0.2, 0.935, 1.45);
    box('iron', 0.14, 0.1, 0.18, X - 0.7, 0.98, -1.25); box('iron', 0.1, 0.07, 0.26, X - 0.7, 1.05, -1.25); // étau
    // berceaux du fusil
    for (const z of [-0.18, 0.5]) { box('wood', 0.1, 0.14, 0.04, X - 0.5, 1.0, z); }
    // suspension de l'établi
    cyl('dark', 0.008, 0.008, 0.9, X - 0.55, 2.8, 0.15, 6); turn('green', [[0.03, 0.2], [0.06, 0.16], [0.2, 0.02], [0.23, 0], [0.22, 0], [0.05, 0.14]], X - 0.55, 2.2, 0.15); this.bulb(scene, X - 0.55, 2.23, 0.15, 0.05);
    // tableau : liège, cadre, applique
    M.cork.map = canvasTex(512, 320, (g, w, h) => { const R = rng(21); g.fillStyle = '#b58a5c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = ['rgba(92,58,30,.35)', 'rgba(222,180,128,.4)', 'rgba(60,36,20,.3)'][R() * 3 | 0]; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); } });
    const B = this.board = new THREE.Group(); B.position.set(BX, BY, BZ); B.rotation.y = Math.PI / 2; scene.add(B);
    const cork = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), M.cork), fr = []; for (const s of [-1, 1]) fr.push(new THREE.BoxGeometry(BOARD_W + 0.2, 0.1, 0.07).translate(0, s * (BOARD_H / 2 + 0.04), 0.01), new THREE.BoxGeometry(0.1, BOARD_H + 0.1, 0.07).translate(s * (BOARD_W / 2 + 0.04), 0, 0.01)); B.add(cork, new THREE.Mesh(merge(fr), M.wood)); cork.receiveShadow = true;
    for (const x of [-0.9, 0.9]) { const g = merge([new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8).rotateX(Math.PI / 2 - 0.3).translate(x, BOARD_H / 2 + 0.24, 0.15), new THREE.CylinderGeometry(0.05, 0.05, 0.5, 18).rotateZ(Math.PI / 2).translate(x, BOARD_H / 2 + 0.28, 0.32)]); B.add(new THREE.Mesh(g, M.brass)); const b = glow(0xffd79a, 0.5, 0.45); b.position.set(x, BOARD_H / 2 + 0.22, 0.34); B.add(b); }
    // étagère, classeur, porte (mur du fond)
    const R = rng(12); for (let k = 0; k < 4; k++) { box('wood', 2.5, 0.04, 0.34, -2.8, 0.5 + k * 0.52, Z - 0.2); if (k < 3) for (let x = -4; x < -1.66;) { const w = 0.03 + R() * 0.05, h = 0.26 + R() * 0.16; box(['red', 'green', 'leather', 'cream', 'dark', 'wood'][R() * 6 | 0], w, h, 0.22, x + w / 2, 0.52 + k * 0.52 + h / 2, Z - 0.2); x += w + (R() < 0.12 ? 0.2 : 0.004); } } for (const x of [-4.05, -1.55]) box('wood', 0.05, 2.2, 0.34, x, 1.1, Z - 0.2);
    box('steel', 0.55, 1.35, 0.6, 2.6, 0.675, Z - 0.32); for (let i = 0; i < 4; i++) { box('dark', 0.48, 0.29, 0.02, 2.6, 0.2 + i * 0.32, Z - 0.63); box('brass', 0.12, 0.025, 0.03, 2.6, 0.23 + i * 0.32, Z - 0.65); } turn('green', [[0, 0], [0.1, 0], [0.16, 0.1], [0.14, 0.2], [0.06, 0.24], [0.07, 0.3], [0, 0.3]], 2.6, 1.35, Z - 0.32);
    box('dark', 1.12, 2.2, 0.08, 0.5, 1.1, Z - 0.02); box('wood', 0.95, 2.08, 0.07, 0.5, 1.04, Z - 0.06); for (const y of [0.55, 1.5]) for (const s of [-1, 1]) box('dark', 0.33, 0.7, 0.02, 0.5 + s * 0.21, y, Z - 0.1); add('brass', new THREE.SphereGeometry(0.04, 16, 12).translate(0.12, 1.02, Z - 0.15));
    // portemanteau, tapis, pendule, carte encadrée
    turn('dark', [[0, 0], [0.26, 0], [0.24, 0.03], [0.03, 0.08], [0.028, 1.75], [0.05, 1.8], [0, 1.85]], 1.5, 0, Z - 0.45); for (let i = 0; i < 4; i++) add('dark', new THREE.CylinderGeometry(0.014, 0.02, 0.2, 8).rotateZ(0.9).rotateY(i * 1.57).translate(1.5 + Math.cos(i * 1.57) * -0.08, 1.68, Z - 0.45 + Math.sin(i * 1.57) * 0.08));
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.3).rotateX(-Math.PI / 2), std({ roughness: 1, map: canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#6f2f33'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d7a86a'; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36); g.lineWidth = 3; g.strokeRect(34, 34, w - 68, h - 68); g.fillStyle = '#31455a'; g.beginPath(); g.ellipse(w / 2, h / 2, 130, 78, 0, 0, 7); g.fill(); g.strokeStyle = '#d7a86a'; g.stroke(); for (let i = 0; i < 12; i++) { g.save(); g.translate(w / 2, h / 2); g.rotate(i / 12 * 6.283); g.beginPath(); g.ellipse(86, 0, 26, 9, 0, 0, 7); g.stroke(); g.restore(); } }) })); rug.position.set(-0.4, 0.008, 0.5); rug.receiveShadow = true; scene.add(rug);
    add('wood', new THREE.CylinderGeometry(0.24, 0.24, 0.06, 36).rotateX(Math.PI / 2).translate(2.9, 2.15, -Z + 0.04)); add('cream', new THREE.CircleGeometry(0.21, 36).translate(2.9, 2.15, -Z + 0.075)); for (let i = 0; i < 12; i++) add('dark', new THREE.BoxGeometry(0.012, 0.035, 0.005).translate(0, 0.18, 0).rotateZ(i / 12 * 6.283).translate(2.9, 2.15, -Z + 0.08));
    this.hands = [0.1, 0.16].map((l, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.014 - i * 0.004, l, 0.004).translate(0, l / 2, 0), M.dark); m.position.set(2.9, 2.15, -Z + 0.086 + i * 0.004); scene.add(m); return m; });
    box('dark', 1.1, 0.86, 0.04, -3.1, 1.85, -Z + 0.03); const map = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.76), std({ map: clipTex('plan'), roughness: 0.9 })); map.position.set(-3.1, 1.85, -Z + 0.056); scene.add(map);
    for (const k in P) { const m = new THREE.Mesh(merge(P[k]), M[k]); m.castShadow = m.receiveShadow = true; scene.add(m); }
    // lumières chaudes
    const lamp = (x, y, z, i, d, c = 0xffc27e) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); scene.add(l); return l; };
    this.lights = [lamp(-0.82, 1.2, -2.5, 2.4, 5), lamp(X - 0.6, 2.05, 0.15, 5, 6), lamp(-X + 1.15, 2.75, BZ, 4.2, 6.5), lamp(0.4, 2.5, 1.6, 4.5, 8)]; scene.add(new THREE.AmbientLight(0xe8c4ac, 0.75));
    this.sheets = []; this.string = null; this.deco(); this.hover = null;
    this.spots = [ // zones cliquables depuis le centre de la pièce
      { id: 'board', label: 'Le tableau des contrats', box: new THREE.Box3(new THREE.Vector3(-X - 0.2, 0.6, BZ - 1.9), new THREE.Vector3(-X + 0.3, 2.95, BZ + 1.9)) },
      { id: 'bench', label: 'L’établi', box: new THREE.Box3(new THREE.Vector3(X - 1, 0.2, -1.6), new THREE.Vector3(X + 0.2, 2.4, 1.8)) },
      { id: 'book', label: 'Le carnet de réglages', box: new THREE.Box3(new THREE.Vector3(-1.2, 0.6, -3.1), new THREE.Vector3(1.2, 1.15, -2.1)) },
      { id: 'door', label: 'Rentrer chez soi', box: new THREE.Box3(new THREE.Vector3(-0.1, 0, Z - 0.3), new THREE.Vector3(1.1, 2.25, Z + 0.2)) },
    ];
    this.views = { title: { p: [0.9, 1.5, 0.35], t: [-0.35, 1.42, -3.6], f: 50 }, look: { p: [0, 1.66, 0.75] }, board: { p: [-1.72, BY + 0.02, BZ], t: [-X, BY + 0.02, BZ], f: 46, wide: 2.75 }, bench: { p: [1.95, 1.62, -0.28], t: [X - 0.2, 1.2, -0.36], f: 52 }, book: { p: [0.3, 1.5, -2.02], t: [0.34, 0.8, -2.56], f: 48 } };
  }
  bulb(scene, x, y, z, r) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), M.bulb), g = glow(0xffc77e, r * 14, 0.5); b.position.set(x, y, z); g.position.set(x, y, z); scene.add(b, g); }
  pin(x, y, z, c = 0xa23a36) { const p = new THREE.Mesh(this.pinG || (this.pinG = new THREE.SphereGeometry(0.017, 14, 10)), this['pm' + c] || (this['pm' + c] = std({ color: c, roughness: 0.3 }))); p.position.set(x, y, z); return p; }
  deco() {
    const add = (kind, x, y, w, h, r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: clipTex(kind), roughness: 0.95 })); m.position.set(x, y, 0.012); m.rotation.z = r; this.board.add(m, this.pin(x, y + h * 0.42, 0.03, 0xd9a566)); };
    add('journal', -1.52, 0.1, 0.34, 0.34, 0.06); add('note', 1.55, 0.62, 0.25, 0.25, -0.09); add('p1', 1.52, -0.02, 0.28, 0.28, 0.07); add('p2', -1.53, -0.72, 0.28, 0.28, -0.05); add('plan', 1.53, -0.7, 0.3, 0.3, 0.04);
  }
  // pose les feuilles selon l'avancement ; place = [x, y] sur le liège
  setSheets(stateOf, rewardOf, medalOf = () => 0) {
    for (const s of this.sheets) { this.board.remove(s.m, s.pin); s.m.material.map.dispose(); s.m.material.dispose(); s.m.geometry.dispose(); } if (this.string) { this.board.remove(this.string); this.string.geometry.dispose(); }
    const R = rng(33), list = [...CONTRACTS, ...FREE]; this.sheets = list.map((c, i) => {
      const x = -1.125 + (i % 6) * 0.45 + (R() - 0.5) * 0.03, y = 0.75 - Math.floor(i / 6) * 0.5 + (R() - 0.5) * 0.03, rz = (R() - 0.5) * 0.09, state = stateOf(c);
      const g = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 6, 8), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = (SHEET_H / 2 - p.getY(k)) / SHEET_H; p.setZ(k, v * v * 0.035 + Math.abs(p.getX(k)) * v * 0.03); } g.computeVertexNormals();
      const m = new THREE.Mesh(g, std({ map: sheetTex(c, state, rewardOf(c), medalOf(c)), roughness: 0.95, side: THREE.DoubleSide })); m.position.set(x, y, 0.02 + i * 0.0006); m.rotation.z = rz; m.castShadow = m.receiveShadow = true;
      const pin = this.pin(x - Math.sin(rz) * SHEET_H * 0.46, y + SHEET_H * 0.46, 0.045); this.board.add(m, pin); return { c, m, pin, state, z: m.position.z, rz, lift: 0 };
    });
    const pts = this.sheets.filter((s) => s.state === 'done').map((s) => s.pin.position.clone()); // ficelle rouge entre les affaires réglées
    this.string = null; if (pts.length > 1) { const parts = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], c = a.clone().lerp(b, 0.5); c.y -= 0.03; c.z += 0.01; parts.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, c, b), 10, 0.0045, 5)); } this.string = new THREE.Mesh(merge(parts), M.red); this.board.add(this.string); }
  }
  setRifle(r) { if (this.rifle) this.scene.remove(this.rifle); this.rifle = r; this.scene.add(r); r.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
  update(dt, t, focus) {
    for (const s of this.sheets) { const on = this.hover === s.c.id; s.lift += ((on ? 1 : 0) - s.lift) * (1 - Math.exp(-12 * dt)); s.m.position.z = s.z + s.lift * 0.09; s.m.rotation.z = s.rz * (1 - s.lift); s.m.scale.setScalar(1 + s.lift * 0.05); }
    const d = new Date(); this.hands[0].rotation.z = -((d.getHours() % 12) + d.getMinutes() / 60) / 12 * 6.2832; this.hands[1].rotation.z = -d.getMinutes() / 60 * 6.2832;
    if (this.rifle) { const k = this.bk = (this.bk || 0) + ((focus === 'bench' ? 1 : 0) - (this.bk || 0)) * (1 - Math.exp(-4 * dt)), r = this.rifle; r.position.set(X - 0.5 - k * 0.3, 1.1 + k * 0.2, 0.0 - k * 0.02); r.rotation.set(0, Math.PI + k * Math.sin(t * 0.35) * 0.35, 0); }
    this.lights[0].intensity = 2.4 + Math.sin(t * 9) * 0.03;
  }
}
