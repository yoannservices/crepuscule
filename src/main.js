/* Crépuscule : bureau (titre, regard, tableau, établi, carnet), contrats de tir (archipel ou ville), retour au bureau.
   Un lieu = une scène, construite à la première visite ; une seule est rendue à la fois. */
import * as THREE from 'three';
import { Input } from './core/input.js';
import { Sound } from './core/audio.js';
import { save, persist, buy, isOpen, medalOf } from './core/save.js';
import { clamp, damp, lerp, smooth, rng } from './core/util.js';
import { posAt, solveShot, segBox, timeTo, zeroAngle } from './core/ballistics.js';
import { ISLES, HOME, PERCHES, CONTRACTS, FREE, PAY, NAMES, UPG, MEDALS, RANGE, stats, par, weather, rangeWindDir } from './data.js';
import { daily, dayKey } from './game/daily.js';
import { height, houses } from './world/terrain.js';
import { CITY_BOXES, cityHeight } from './world/cityplan.js';
import { runPath, sees, roomOf, slab } from './world/officeplan.js';
import { Atmosphere, U } from './world/atmosphere.js';
import { buildIsle, setNight } from './world/isles.js';
import { buildLighthouse } from './world/lighthouse.js';
import { buildCity } from './world/city.js';
import { Office, BOARD_W, SHEET_W, SHEET_H } from './world/office.js';
import { Ambient } from './world/ambient.js';
import { targetsFor } from './game/targets-logic.js';
import { makeRifle, makeDrone, makeSpot, makeLamp, makeDish, makeBalloon, makeBuoy, makeBoat, makeGong, makeBullet, makeRobot, makeCeilLight, visorOff } from './game/models.js';
import { glowTex } from './world/tex.js';
import { UI, fmt, fmtT } from './ui/ui.js';

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v1 = V3(), v2 = V3(), v3 = V3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), m1 = new THREE.Matrix4(), UP = V3(0, 1, 0);
let today = null; const todayC = () => { const k = dayKey(); if (today?.day !== k) today = daily(k); return today; }; // défi du jour, tiré une fois par date
const ALL = [...CONTRACTS, ...FREE], byId = (id) => ALL.find((c) => c.id === id) || (id === 'stand' ? standC() : id === todayC().id ? today : null), dec = (n) => n.toFixed(1).replace('.', ',');
// stand de tir : feuille construite à partir des réglages du carnet ; free = pas de prime, cible qui revient, F pour rentrer
const standC = () => { const r = save.range, k = RANGE.kinds[r.kind]; return { id: 'stand', free: true, range: true, perch: 'phare', az: RANGE.az, where: 'Le stand, en mer', title: 'Stand de tir', hour: 'Quand tu veux', tod: 0.12, wind: r.v, calm: !r.gust, h: r.h, kind: r.kind, d: r.d, t: {}, need: 0, todo: `${k[1]} à ${r.d} m, vent ${dec(r.v)} m/s ${RANGE.clock.find(([h]) => h === r.h)[1]}.` }; };
const span = (v) => (v < 1 ? `${Math.round(v * 100)} cm` : `${dec(v)} m`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* étincelles : une réserve fixe de points */
class Sparks {
  constructor() {
    this.n = 360; this.i = 0; this.p = new Float32Array(this.n * 3).fill(-999); this.v = new Float32Array(this.n * 3); this.c = new Float32Array(this.n * 3); this.l = new Float32Array(this.n);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3));
    this.o = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.55, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.o.frustumCulled = false;
  }
  burst(pos, color, n, speed, up = 0) { const c = new THREE.Color(color); for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.n, a = Math.random() * 6.28, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), s = speed * (0.3 + Math.random()); this.p.set([pos.x, pos.y, pos.z], i * 3); this.v.set([Math.cos(a) * r * s, z * s + up, Math.sin(a) * r * s], i * 3); this.c.set([c.r * 1.5, c.g * 1.5, c.b * 1.5], i * 3); this.l[i] = 0.8 + Math.random() * 0.9; } }
  update(dt) { for (let i = 0; i < this.n; i++) if (this.l[i] > 0) { this.l[i] -= dt; const k = i * 3; this.v[k + 1] -= 5 * dt; for (let j = 0; j < 3; j++) { this.v[k + j] *= 1 - 1.4 * dt; this.p[k + j] += this.v[k + j] * dt; this.c[k + j] *= 1 - 1.6 * dt; } if (this.l[i] <= 0) this.p[k + 1] = -999; } this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; }
}

/* les deux lieux de mission */
function archipel() {
  const scene = new THREE.Scene(), atmo = new Atmosphere(scene), light = buildLighthouse(); for (const I of [HOME, ...ISLES]) scene.add(buildIsle(I)); scene.add(light.G);
  const amb = new Ambient(scene);
  return { scene, atmo, amb, ground: height, boxes: [HOME, ...ISLES].flatMap(houses), focus: V3(0, 8, 0), update(dt, t, night, wind) { light.update(t, night); amb.update(dt, t, night, wind); } };
}
function ville() {
  const scene = new THREE.Scene(), atmo = new Atmosphere(scene, { extent: 150, normalBias: 0.35 }), city = buildCity(scene);
  return { scene, atmo, ground: cityHeight, boxes: CITY_BOXES, focus: V3(0, 20, -60), update(dt, t, night) { city.update(t, night); } };
}
const MAKE = { drone: makeDrone, armor: makeDrone, mini: makeDrone, ghost: makeDrone, spot: makeSpot, lamp: makeLamp, dish: makeDish, balloon: makeBalloon, buoy: makeBuoy, boat: makeBoat, gong: makeGong, robot: makeRobot, light: makeCeilLight }, FLY = new Set(['drone', 'armor', 'mini', 'ghost']), RELOAD = 2.6;
const WIND_FEEL = 2.2; // la traînée K = 0,15 dévie moitié moins que l'ancienne (0,3) : le vent compte double pour garder la même lecture

class Game {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.06, 9000); this.cam.rotation.order = 'YXZ'; this.fill = new THREE.PointLight(0xffd8c0, 1.1, 4, 1.4); this.fill.position.set(-0.5, 0.7, 0.4); this.cam.add(this.fill);
    this.worlds = {}; this.office = new Office(); this.sparks = new Sparks(); this.bullet = makeBullet(); this.bullet.visible = false; this.tg = new THREE.Group();
    this.snd = new Sound(); this.snd.vol = save.opt.vol; this.input = new Input(canvas); this.input.onPause = () => this.pause(); this.ui = new UI(this);
    this.t = 0; this.targets = []; this.shots = []; this.wind = V3(); this.windBase = this.windGoal = 2; this.windDir = this.dirGoal = 0.8; this.wx = []; this.missionT = 0; this.pars = new Map(); this.ts = 1; this.yaw = this.pitch = 0; this.zoom = 6; this.zero = 350; this.breath = 1; this.earned = 0; this.nightSet = -1; this.gal = 0;
    this.cp = V3(); this.cq = new THREE.Quaternion(); this.cf = 50; this.settle = 4;
    this.refit(); this.resize(); addEventListener('resize', () => this.resize());
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => this.snd.init());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
    addEventListener('keydown', (e) => { if (e.code === 'Escape' && !this.input.active && this.mode === 'office' && !this.paused && !this.busy) this.escape(); });
    addEventListener('mousemove', (e) => { this.px = e.clientX / innerWidth - 0.5; this.py = e.clientY / innerHeight - 0.5; });
    addEventListener('contextmenu', (e) => { e.preventDefault(); if (this.mode === 'office' && ['board', 'sheet', 'bench', 'book'].includes(this.view) && !this.busy) this.escape(); });
    this.setWorld(this.office); this.title(); this.snapView(); this.last = performance.now(); requestAnimationFrame((n) => this.loop(n));
  }
  resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }
  refit() { this.S = stats(save.upg); if (this.rifle) this.cam.remove(this.rifle); this.rifle = makeRifle(save.upg, save.skin); this.rifle.visible = false; this.cam.add(this.rifle); this.zoom = Math.min(this.zoom, this.S.zoom); this.office.setRifle(makeRifle(save.upg, save.skin)); }
  setFov(f) { if (Math.abs(this.cam.fov - f) > 0.005) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }
  setNear(n) { if (this.cam.near !== n) { this.cam.near = n; this.cam.updateProjectionMatrix(); } }
  setWorld(w) { this.w = w; w.scene.add(this.cam); if (w !== this.office) w.scene.add(this.tg, this.bullet, this.sparks.o); this.nightSet = -1; this.fill.visible = w !== this.office; const fog = w !== this.office && this.c?.fog; U.uFog.value = fog ? 1 : 0; w.scene.fog.near = fog ? 20 : 700; w.scene.fog.far = fog ? 460 : 4200; }
  place(id) { return this.worlds[id] || (this.worlds[id] = id === 'ville' ? ville() : archipel()); }

  /* ---------- bureau ---------- */
  state(c) { return c.daily ? 'open' : c.free ? (isOpen(save, c) ? 'open' : 'locked') : save.done[c.id] !== undefined ? 'done' : isOpen(save, c) ? 'open' : 'locked'; }
  layout() { this.office.setSheets((c) => this.state(c), (c) => (c.free ? '' : fmt(c.pay)), (c) => medalOf(save, c)); const n = CONTRACTS.filter((c) => save.done[c.id] !== undefined).length; this.office.atmo.tod = 0.1 + 0.62 * n / CONTRACTS.length; }
  toOffice(view) { this.mode = 'office'; this.c = null; this.view = view; this.paused = false; this.ui.cine(false); this.ui.read(null); this.ui.goal(''); this.ui.money(null); this.ui.prompt(''); this.ui.dot(false); this.ui.hidePins(); document.body.classList.remove('mission'); document.body.classList.toggle('home', view === 'title'); this.hoverSheet(null); }
  title() { this.input.stop(); this.toOffice('title'); this.layout(); this.ui.title(); }
  enter() { this.snd.paper(); this.look(); this.yaw = 0.62; this.pitch = -0.02; }
  look() { this.toOffice('look'); this.ui.close(); this.input.start(); }
  toBoard() { this.input.stop(); this.snd.paper(); this.toOffice('board'); this.ui.board(this.office.sheets); }
  toBench() { this.input.stop(); this.snd.bolt(); this.toOffice('bench'); this.ui.workshop(); }
  toBook() { this.input.stop(); this.snd.paper(); this.toOffice('book'); this.ui.settings('back'); }
  back() { const v = this.view; this.look(); this.pitch = -0.04; this.yaw = v === 'bench' ? -Math.PI / 2 + 0.3 : v === 'book' ? 0 : Math.PI / 2 - 0.25; }
  escape() { if (this.view === 'sheet') this.toBoard(); else if (this.view !== 'title' && this.view !== 'look') this.back(); }
  hoverSheet(id) { if (this.office.hover !== id) { this.office.hover = id; if (id) this.snd.rustle(); } }
  sheet(id) { const c = byId(id), st = this.state(c); if (st === 'locked') return; this.snd.paper(); this.toOffice('sheet'); this.ui.contract({ ...c, post: PERCHES[c.perch].name, medal: medalOf(save, c), par: c.free ? 0 : this.parOf(c) }, st, c.free ? '' : fmt(c.pay)); }
  parOf(c) { if (!this.pars.has(c.id)) this.pars.set(c.id, par(c, targetsFor(c))); return this.pars.get(c.id); }
  today() { return todayC(); }
  buy(kind, id) { if (buy(save, kind, id)) { persist(); this.refit(); this.snd.chime(); this.ui.workshop(); } }
  skin(id) { if (save.skins.includes(id)) { save.skin = id; persist(); this.refit(); this.snd.bolt(); this.ui.workshop(); } }
  setRange(k, v) { save.range[k] = k === 'kind' ? v : k === 'gust' ? v === true : Number(v); persist(); }
  setOpt(k, v) { save.opt[k] = k === 'cam' ? v : Number(v); persist(); if (k === 'vol') this.snd.setVolume(save.opt.vol); }
  pause() { if (!this.input.active || this.paused || this.busy) return; this.paused = true; this.input.stop(); this.ui.pause(this.c); }
  settingsFromPause() { this.ui.settings('pauseAgain'); }
  pauseAgain() { this.ui.pause(this.c); }
  resume() { this.paused = false; this.ui.close(); this.input.start(); }
  async goHome(after) { this.busy = true; this.input.stop(); this.ui.fade(true, ' '); await sleep(650); this.endMission(); persist(); this.setWorld(this.office); this.layout(); this.toOffice('board'); this.ui.close(); this.snapView(); this.busy = false; after(); await sleep(150); this.ui.fade(false); }
  async toRoom() { if (!this.busy) await this.goHome(() => this.toBoard()); }

  /* ---------- mission ---------- */
  endMission() { this.paused = false; this.tg.clear(); this.targets = []; this.shots = []; this.cine = null; this.scoped = false; this.ads = 0; this.ts = 1; this.bullet.visible = false; this.rifle.visible = false; this.over = null; this.ui.cine(false); this.ui.scope(false, { breath: 1 }); this.setNear(0.06); }
  async accept(id) {
    const c = byId(id); if (this.busy || !c || this.state(c) === 'locked') return;
    this.busy = true; this.snd.stamp(); this.input.lock(); this.ui.hidePins(); this.ui.fade(true, `${c.where}\n${c.hour}`); await sleep(750); // capture de la souris demandée pendant le clic, seul moment accepté par Chrome
    const P = PERCHES[c.perch], w = this.place(P.place); this.endMission(); this.c = c; this.P = P; this.mode = 'snipe'; this.setWorld(w); document.body.classList.remove('home'); document.body.classList.add('mission');
    w.atmo.tod = this.todGoal = c.tod; w.atmo.focus.copy(w.focus); this.windBase = this.windGoal = c.wind; this.windDir = this.dirGoal = c.range ? rangeWindDir(c.az, c.h) : rng(c.daily ? c.seed : c.id.length * 7 + c.id.charCodeAt(0))() * 6.28; this.rHits = this.rShots = 0; this.wx = weather(c); this.missionT = 0; this.bestShot = null; this.earned = 0; this.missed = this.alerted = this.wrong = 0; this.alertT = 0; this.boltT = 0; this.breath = 1; this.ammo = c.ammo; this.mag = this.S.mag; this.timeLeft = c.time; this.lock = this.lead = this.seen = null; this.range = 0; this.heard = []; this.lookT = 0;
    for (const T of targetsFor(c)) { T.m = MAKE[T.kind](T); if (T.base) T.m.position.set(T.base.x, T.base.y, T.base.z); T.clock = Math.random() * 20; T.deadT = 0; T.hp0 = T.hp = T.hp || 1; this.tg.add(T.m); this.targets.push(T); }
    this.par = c.free ? 0 : par(c, this.targets);
    const I = ISLES.find((k) => k.id === c.isle) || (c.id === 'zen-mer' ? ISLES[0] : null); const az = (c.az || 0) * Math.PI / 180; this.gal = I ? Math.atan2(I.x, -I.z) : az; this.yaw = I ? Math.atan2(-I.x, -I.z) : c.az ? -az : P.yaw; this.pitch = I || c.az ? -0.08 : -0.12; this.zero = I ? Math.round(I.dist / 25) * 25 : c.az ? Math.round(375 * (c.sea || 1) / 25) * 25 : 250;
    const hid = []; w.scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; hid.push(o); } }); // tout est dessiné derrière le fondu, même hors champ : shaders et tampons prêts avant le premier regard
    this.ui.close(); this.step(0); renderer.render(w.scene, this.cam);
    await sleep(450); for (const o of hid) o.frustumCulled = true; this.busy = false; this.input.start(); this.ui.fade(false); this.ui.toast(c.title, c.todo);
  }
  rate(T) { return T.kind === 'robot' ? 1 : (this.alertT > 0 ? 1.8 : 1) * (T.angry || 1); }
  left() { return this.targets.filter((T) => T.need && !T.dead).length; }
  finish(ok) {
    const c = this.c; if (this.busy || !c) return; if (c.free) return this.toRoom();
    const why = this.over?.why; if (!ok) return this.goHome(() => { this.view = 'sheet'; this.ui.debrief(c, false, [], 0, why); });
    const lines = [['Prime du contrat', fmt(c.pay)], ['Cibles', fmt(this.earned)]]; let total = c.pay + this.earned;
    if (!this.missed) { total += PAY.clean; lines.push(['Aucune balle perdue', fmt(PAY.clean)]); } if (!this.alerted && !this.wrong) { total += PAY.quiet; lines.push(['Dans le calme', fmt(PAY.quiet)]); }
    const bonus = (this.missed ? 0 : 1) + (this.alerted || this.wrong ? 0 : 1), medal = bonus === 2 && Math.floor(this.missionT) <= this.par ? 3 : bonus ? 2 : 1;
    lines.push(['Temps', `${fmtT(this.missionT)} (or en ${fmtT(this.par)})`], ['Médaille', MEDALS[medal]]);
    if (c.daily) { // prime versée une fois par jour, meilleur temps gardé ; jamais dans save.done (il ouvre les contrats)
      const d = save.daily, same = d.day === c.day; if (same && d.paid) { total = 0; lines.push(['Prime du jour déjà versée', '–']); }
      save.daily = { day: c.day, paid: true, best: same && d.best ? Math.min(d.best, this.missionT) : this.missionT, medal: Math.max(same ? d.medal : 0, medal) };
    } else {
      if (save.done[c.id] !== undefined) { total = Math.round(total / 2); lines.push(['Affaire déjà réglée', 'moitié']); }
      save.done[c.id] = Math.max(save.done[c.id] || 0, Math.max(0, total)); save.medal[c.id] = Math.max(save.medal[c.id] || 0, medal);
    }
    total = Math.max(0, total); save.money += total; persist();
    return this.goHome(() => { this.view = 'sheet'; this.ui.debrief(c, true, lines, total); setTimeout(() => this.snd.stamp(), 750); });
  }

  /* ---------- tir ---------- */
  shotVel(zero) { const v = this.S.v, a = this.cam.rotation.x + zeroAngle(zero, v), y = this.cam.rotation.y; return { x: -Math.sin(y) * Math.cos(a) * v, y: Math.sin(a) * v, z: -Math.cos(y) * Math.cos(a) * v }; }
  rangeFind() { // télémètre : cible sous le réticule, sinon mur, sol ou eau
    const p = this.cam.position, d = this.cam.getWorldDirection(v2); let best = Infinity; this.seen = null;
    for (const T of this.targets) { if (T.dead) continue; const c = T.at(T.clock), k = (c.x - p.x) * d.x + (c.y - p.y) * d.y + (c.z - p.z) * d.z; if (k > 0 && k < best) { const m = Math.hypot(p.x + d.x * k - c.x, p.y + d.y * k - c.y, p.z + d.z * k - c.z); if (m < T.r * 2 + k * 0.0015) { best = k; this.seen = T; } } }
    if (best < Infinity) return best;
    const L = 2600, end = { x: p.x + d.x * L, y: p.y + d.y * L, z: p.z + d.z * L }; for (const o of this.w.boxes) { const k = segBox(p, end, o); if (k > 0 && k * L < best) best = k * L; }
    for (let k = 20; k < Math.min(best, L); k += 4) if (p.y + d.y * k < Math.max(0, this.w.ground(p.x + d.x * k, p.z + d.z * k))) return k;
    return best < Infinity ? best : 0;
  }
  windAt(k) { k *= WIND_FEEL; return { x: this.wind.x * k, y: 0, z: this.wind.z * k }; } // part du vent subie par la balle
  fire() {
    if (this.boltT > 0 || this.cine || this.over || this.ammo === 0) return; this.boltT = this.S.bolt; this.recoil = this.S.recoil; if (this.ammo) this.ammo--; save.rec.shots++; const empty = --this.mag <= 0; if (empty) { this.boltT = RELOAD; this.mag = this.S.mag; }
    const p0 = { x: this.cam.position.x, y: this.cam.position.y, z: this.cam.position.z }, v0 = this.shotVel(this.zero), wind = this.windAt(this.S.windK);
    const res = solveShot({ p0, v0, wind, ground: this.w.ground, boxes: this.w.boxes, targets: this.targets.filter((T) => !T.dead).map((T) => ({ posAt: (t) => T.at(T.clock + t * this.rate(T)), r: T.r * 1.05, ref: T })) });
    this.snd.shot(!!save.upg.silencieux); setTimeout(() => (empty ? this.snd.reload() : this.snd.bolt()), 420);
    const s = { p0, v0, wind, res, t: 0, gust: Math.hypot(this.wind.x, this.wind.z) }, o = save.opt.cam;
    if (this.c.range) { this.rShots++; const T = this.targets[0]; if (!res.ref && !T.dead) s.miss = this.missBy(p0, v0, wind, res.t, T); } // gust : vent réel au départ (wind est déjà multiplié par WIND_FEEL)
    if (o === 'toujours' || (o === 'cible' && res.ref)) this.startCine(s); else this.shots.push(s);
  }
  // stand : écart au plus près entre la balle et la cible, à droite (+) ou à gauche, en haut (+) ou en bas, vu du tireur
  missBy(p0, v0, wind, tEnd, T) {
    let best = Infinity, out = null; const c0 = T.clock, k = this.rate(T);
    for (let t = 0; t <= Math.min(tEnd, 9); t += 0.004) {
      const b = posAt(p0, v0, wind, t, v1), q = T.at(c0 + t * k), dx = b.x - q.x, dy = b.y - q.y, dz = b.z - q.z, dd = dx * dx + dy * dy + dz * dz;
      if (dd < best) { best = dd; const L = Math.hypot(q.x - p0.x, q.z - p0.z) || 1, lx = (q.x - p0.x) / L, lz = (q.z - p0.z) / L; out = { side: -dx * lz + dz * lx, up: dy }; }
    }
    return out;
  }
  // replay : rejeu du plus beau tir en fin de contrat, sans effet sur les cibles
  startCine(s, replay = false) { const res = s.res; this.cine = { s, replay, hold: 0, T: res.t, D: clamp(1.5 + res.t * 1.1, 1.9, 3.4), side: Math.random() < 0.5 ? -1 : 1 }; this.ui.cine(true); this.ui.scope(false, { breath: 1 }); this.ui.dot(false); this.setNear(0.06); this.rifle.visible = false; this.snd.whoosh(); this.w.atmo.focus.set(res.point.x, this.w.focus.y, res.point.z); }
  impact(s) {
    const { ref: T, kind, point } = s.res;
    if (T && !T.dead) { if (!T.decoy) save.rec.hits++; if (this.c.range) this.rHits++; if (this.hurt(T, point)) this.kill(T, point, s); } else {
      if (s.miss) this.ui.toast('Raté', `${span(Math.abs(s.miss.side))} ${s.miss.side < 0 ? 'à gauche' : 'à droite'}, ${span(Math.abs(s.miss.up))} ${s.miss.up < 0 ? 'trop bas' : 'trop haut'}`);
      this.missed++; if (kind === 'water') { this.sparks.burst(point, 0xcfe6ff, 16, 3, 6); this.snd.splash(); } else if (kind !== 'air') this.sparks.burst(point, 0xd9b48a, 12, 3, 2);
      if (!this.c.free && !this.over) for (const R of this.targets) if (R.kind === 'robot' && !R.dead && !R.run) { const p = R.at(R.clock); if (Math.abs(point.y - p.y) < 2.5 && Math.hypot(point.x - p.x, point.z - p.z) < 6) this.heard.push(R); }
      if (!this.c.free && !this.over && this.S.alert && this.targets.some((k) => FLY.has(k.kind) && !k.dead)) { this.alertT = this.S.alert; this.alerted++; this.snd.alarm(); this.ui.toast('Drones en alerte', 'Ils accélèrent quelques secondes'); }
    }
    if (!this.over && !this.c.free) { if (!this.left()) { this.over = { ok: true, t: 0 }; this.alertT = 0; } else if (this.ammo === 0 && !this.shots.length) this.over = { ok: false, t: 0, why: 'Plus de balles' }; }
  }
  // vrai si la cible tombe : blindage à fendre d'abord, cloches à sonner dans l'ordre
  hurt(T, point) {
    if (--T.hp > 0) { T.angry = 1.5; T.m.userData.plates.visible = false; this.snd.clank(); this.sparks.burst(point, 0xffe0a0, 40, 7); this.ui.toast('Blindage fendu', 'Encore une balle'); return false; }
    if (!T.order || !this.targets.some((k) => k.order < T.order && !k.dead)) return true;
    for (const k of this.targets) if (k.order && k.dead) { k.dead = false; k.hp = 1; k.m.userData.on.visible = false; this.earned -= PAY.gong; }
    T.hp = 1; T.swing = 1; this.wrong++; this.snd.wrong(); this.ui.toast('Fausse note', 'On reprend depuis la cloche 1'); return false;
  }
  kill(T, point, s) {
    T.dead = true; T.deadT = 0; this.snd.pop(); if (T.order) this.snd.ring(T.order); else this.snd.chime(); const m = T.m.userData;
    if (FLY.has(T.kind)) { T.fall = { vx: this.wind.x, vy: 1, vz: this.wind.z }; this.sparks.burst(point, 0xffa36b, 46, 8); }
    else if (T.kind === 'spot') { m.head.visible = false; this.sparks.burst(point, 0xff8a70, 46, 7); }
    else if (T.kind === 'gong') { m.on.visible = true; T.swing = 1; this.sparks.burst(point, 0xffd27a, 24, 4); }
    else if (T.kind === 'buoy' || T.kind === 'boat') { for (const o of m.off) o.visible = false; this.sparks.burst(point, 0xffc890, 40, 6); }
    else if (T.kind === 'dish') { for (const o of m.off) o.visible = false; T.droop = 0; this.sparks.burst(point, 0xffc890, 46, 7); }
    else if (T.kind === 'robot') { const p = T.at(T.clock); T.body = { x: p.x, z: p.z }; T.fallT = 0; visorOff(T.m); this.snd.clank(); this.sparks.burst(point, 0xcfe8ff, 30, 4); }
    else if (T.kind === 'light') { for (const o of m.off) o.visible = false; this.sparks.burst(point, 0xfff1d6, 36, 5); }
    else if (T.kind === 'balloon') { m.env.visible = false; T.fall = { vx: this.wind.x, vy: 0, vz: this.wind.z, soft: true }; this.sparks.burst(point, 0xff8a6a, 60, 9); }
    else { for (const o of m.paper) o.visible = false; this.sparks.burst(point, 0xffc07a, 20, 2, 1); this.w.amb?.release(v1.set(point.x, T.m.position.y + 3.1, point.z)); }
    const far = Math.round(Math.hypot(point.x - this.eyeP.x, point.z - this.eyeP.z)), pay = T.decoy ? PAY.decoy : PAY[T.kind];
    if (T.decoy) this.wrong++; else { save.rec.far = Math.max(save.rec.far, far); save.rec.windy = Math.max(save.rec.windy, s.gust); if (!this.c.free && far > (this.bestShot?.far || 0)) this.bestShot = { s, far }; }
    if (this.c.free) return this.ui.toast(NAMES[T.kind], `${far} m`);
    this.earned += pay; this.ui.toast(T.decoy ? 'Ce n’était pas lui' : NAMES[T.kind], `${far} m, ${pay > 0 ? '+ ' : '− '}${fmt(Math.abs(pay))}`);
  }
  stepCine(dt) {
    const C = this.cine, s = C.s; this.boltT = Math.max(0, this.boltT - dt); if (this.input.hit.jump || this.input.hit.fire) C.skip = true;
    if (!C.hit) {
      const k = s.t / C.T, slow = k < 0.06 ? 0.35 : k > 0.9 ? 0.3 : 1.18; let step = C.T / C.D * slow * dt; if (C.skip) step = C.T; step = Math.min(step, C.T - s.t);
      s.t += step; this.ts = dt > 0 ? Math.min(1, step / dt) : 0; posAt(s.p0, s.v0, s.wind, s.t, v1); posAt(s.p0, s.v0, s.wind, s.t + 0.01, v2);
      const dir = v3.subVectors(v2, v1).normalize(); this.bullet.visible = true; this.bullet.position.copy(v1); this.bullet.lookAt(v1.x - dir.x, v1.y - dir.y, v1.z - dir.z); this.bullet.rotateZ(this.t * 26);
      this.bullet.children.forEach((r) => { if (r.userData.ring === undefined) return; const f = (this.t * 1.3 + r.userData.ring / 3) % 1; r.position.z = 0.3 + f * 4; r.scale.setScalar(0.1 + f * 0.9); r.material.opacity = 0.28 * (1 - f); });
      const u = smooth(0, 1, k), a = C.side * lerp(0.9, 0.22, u), back = lerp(1.3, 3.0, u), right = v2.set(-dir.z, 0, dir.x).normalize();
      this.cam.position.copy(v1).addScaledVector(dir, -back * Math.cos(a)).addScaledVector(right, back * Math.sin(a)); this.cam.position.y += lerp(0.12, 0.5, u); this.cam.lookAt(v1.x + dir.x * 3, v1.y + dir.y * 3, v1.z + dir.z * 3); this.setFov(52);
      if (s.t >= C.T - 1e-6) { C.hit = true; this.bullet.visible = false; if (C.replay) this.sparks.burst(s.res.point, 0xffc07a, 30, 5); else this.impact(s); C.ref = this.cam.position.clone().addScaledVector(dir, -7); C.ref.y += 2; }
    } else {
      C.hold += dt; this.ts = 0.35; this.cam.position.lerp(C.ref, 1 - Math.exp(-2.4 * dt)); this.cam.position.y = Math.max(this.cam.position.y, Math.max(0, this.w.ground(this.cam.position.x, this.cam.position.z)) + 0.8); this.cam.lookAt(s.res.point.x, s.res.point.y, s.res.point.z);
      if (C.hold > 1.3 || C.skip) { this.cine = null; this.ts = 1; this.ui.cine(false); this.w.atmo.focus.copy(this.w.focus); this.input.hit = {}; if (C.replay) this.finish(true); }
    }
  }
  stepSnipe(dt) {
    const I = this.input, h = I.hit, S = this.S, zMax = S.zoom, FOV = save.opt.fov, P = this.P;
    if (h.scope) this.scoped = !this.scoped;
    if (I.wheel) this.zoom = clamp(this.zoom * (I.wheel < 0 ? 1.25 : 0.8), 3, zMax); if (h.padRight) this.zoom = clamp(this.zoom * 1.4, 3, zMax); if (h.padLeft) this.zoom = clamp(this.zoom / 1.4, 3, zMax);
    if (S.range < 2) { if (h.a || h.padDown) this.zero = clamp(this.zero - 25, 50, 2500); if (h.e || h.padUp) this.zero = clamp(this.zero + 25, 50, 2500); }
    const s = save.opt.sens * 0.0021 * (this.scoped ? 1 / this.zoom : 1); this.yaw -= I.dx * s; this.pitch = clamp(this.pitch - I.dy * s, -1.1, 0.9);
    // déplacement voulu projeté sur la galerie ou le garde-corps
    const wx = Math.cos(this.yaw) * I.mx - Math.sin(this.yaw) * I.my, wz = -Math.sin(this.yaw) * I.mx - Math.cos(this.yaw) * I.my, T = P.tan(this.gal); if (!this.scoped) this.gal = clamp(this.gal + (wx * T.x + wz * T.z) * P.speed * dt, P.min, P.max);
    this.boltT = Math.max(0, this.boltT - dt); this.recoil = damp(this.recoil || 0, 0, 7, dt);
    const hold = this.scoped && I.down.shift && this.breath > 0.02 && !this.winded; this.breath = clamp(this.breath + (hold ? -dt / S.breath : dt / S.back), 0, 1); if (this.breath <= 0.02) this.winded = true; if (this.breath > 0.4) this.winded = false;
    this.steady = damp(this.steady || 0, hold ? 1 : 0, 5, dt); const sw = 0.0014 * S.sway * (1 - 0.94 * this.steady) * (this.scoped ? 1 : 0), t = this.t;
    this.eyeP = P.eye(this.gal); this.cam.position.set(this.eyeP.x, this.eyeP.y, this.eyeP.z); this.cam.rotation.set(this.pitch + sw * (Math.sin(t * 1.1) + 0.5 * Math.sin(t * 2.7 + 1)) + this.recoil * 0.02 * (this.scoped ? 1 / this.zoom * 3 : 1), this.yaw + sw * (Math.sin(t * 0.8 + 2) + 0.5 * Math.sin(t * 1.9)), 0); this.cam.updateMatrixWorld();
    this.ads = damp(this.ads || 0, this.scoped ? 1 : 0, 14, dt); const inS = this.ads > 0.85; this.setNear(inS ? 1 : 0.06); this.setFov(inS ? 2 * Math.atan(Math.tan(31 * Math.PI / 180) / this.zoom) * 180 / Math.PI : lerp(FOV, 48, this.ads));
    this.rifle.visible = !inS; this.rifle.position.set(lerp(0.2, 0, this.ads), lerp(-0.22, -0.079, this.ads) + Math.sin(t * 1.3) * 0.002, lerp(-0.52, -0.24, this.ads) + this.recoil * 0.05); this.rifle.rotation.set(this.recoil * 0.06, lerp(0.06, 0, this.ads), 0); const bk = this.boltT > 0.1 && this.boltT < 0.75 ? Math.sin((0.75 - this.boltT) / 0.65 * Math.PI) : 0; this.rifle.userData.bolt.position.z = bk * 0.09; this.rifle.userData.bolt.rotation.z = bk * 0.5;
    if ((this.rfT = (this.rfT || 0) - dt) < 0) { this.rfT = 0.1; this.range = this.rangeFind(); }
    if (S.range > 2) { // télémétrie 3 : cible suivie, avance calculée
      if (this.seen && !this.seen.dead) this.lock = this.seen; const L = inS && this.lock && !this.lock.dead ? this.lock : null; this.lead = null;
      if (L) {
        const p = this.cam.position; let b = L.at(L.clock), d = 0; for (let i = 0; i < 3; i++) { d = Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z); b = L.at(L.clock + Math.min(9, timeTo(d, S.v)) * this.rate(L)); }
        v1.set(b.x, b.y, b.z).project(this.cam); if (v1.z < 1 && Math.hypot(v1.x * this.cam.aspect, v1.y) < 0.9) { const k = Math.tan(this.cam.fov * Math.PI / 360) * 1000; this.range = d; this.lead = { x: v1.x * this.cam.aspect * k, y: v1.y * k }; } else this.lock = null;
      }
    }
    if (S.range > 1 && this.range) this.zero = this.range;
    let ghost = null;
    if (inS && S.wind && this.range) { const p = this.cam.position, tt = timeTo(this.range, S.v); if (tt < 10) { posAt(p, this.shotVel(this.zero), this.windAt(S.windK * S.wind), tt, v1).sub(p); this.cam.getWorldDirection(v2); v3.set(1, 0, 0).applyQuaternion(this.cam.quaternion); const f = v1.dot(v2), up = v2.set(0, 1, 0).applyQuaternion(this.cam.quaternion); ghost = { x: v1.dot(v3) / f * 1000, y: v1.dot(up) / f * 1000 }; } }
    this.ui.scope(inS, { breath: this.breath, fov: this.cam.fov, ghost, lead: inS ? this.lead : null });
    const cross = this.wind.x * Math.cos(this.yaw) - this.wind.z * Math.sin(this.yaw), along = -this.wind.x * Math.sin(this.yaw) - this.wind.z * Math.cos(this.yaw);
    this.ui.read({ range: this.range ? (S.range ? Math.round(this.range) : '≈ ' + Math.round(this.range / 50) * 50) + ' m' : '–', mag: this.boltT > S.bolt ? 'recharge' : `${this.mag} / ${S.mag}`, zero: Math.round(this.zero) + ' m', zoom: dec(this.scoped ? this.zoom : 1), wdir: Math.round(-Math.atan2(along, cross) * 180 / Math.PI), wind: dec(Math.hypot(this.wind.x, this.wind.z)) + ' m/s' });
    if (h.fire) this.fire();
    if (!this.over && !this.c.free) { // sautes de vent, à l'horloge du contrat
      const e = this.wx[0];
      if (e && this.missionT >= e.at) { this.wx.shift(); this.windGoal = this.c.wind * e.k; this.dirGoal += e.turn; this.ui.toast(e.k > 1.12 ? 'Le vent forcit' : e.k < 0.95 ? 'Le vent tombe' : 'Le vent tourne', `bientôt ${dec(this.windGoal)} m/s`); }
    }
    const c = this.c; this.ui.goal(c.range ? `${c.title} : ${this.rHits} sur ${this.rShots}` : c.title, c.free ? null : this.targets.filter((k) => k.need).map((k) => !!k.dead).sort((a, b) => b - a), c.ammo ? this.ammo : undefined, c.time && Math.ceil(this.timeLeft));
    this.ui.prompt(c.free ? (this.scoped ? '' : '<kbd>F</kbd>Rentrer au bureau') : this.scoped ? '' : '<kbd>Clic droit</kbd>Lunette');
    if (c.free && h.use) return this.finish(true);
    if (c.time && !this.over && !this.shots.length) { this.timeLeft = Math.max(0, this.timeLeft - dt); if (!this.timeLeft) this.over = { ok: false, t: 0, why: 'Temps écoulé' }; } // arrêté pendant la caméra balle
    if (this.over) { if (!this.over.said) { this.over.said = true; if (this.over.ok) { this.snd.fanfare(); this.ui.toast('Contrat rempli', 'Retour au bureau'); } else this.ui.toast(this.over.why, 'On remettra ça'); } this.over.t += dt;
      if (this.over.t > 2.6) { if (this.over.ok && this.bestShot && !this.over.replay && save.opt.cam !== 'jamais') { this.over.replay = true; this.ui.toast('Le coup du soir', `${this.bestShot.far} m`); this.startCine({ ...this.bestShot.s, t: 0 }, true); } else this.finish(this.over.ok); } }
  }
  stepTargets(dt) {
    this.alertT = Math.max(0, (this.alertT || 0) - dt);
    for (const T of this.targets) {
      const m = T.m, fly = FLY.has(T.kind); if (!T.dead || T.kind === 'buoy') T.clock += dt * this.rate(T);
      if (T.kind === 'ghost') for (const o of m.userData.eye) o.visible = !T.dead && T.clock % 4 < 1.1;
      if (fly || T.kind === 'balloon') {
        if (!T.dead) { const c = T.at(T.clock), n = T.at(T.clock + 0.1); m.position.set(c.x, c.y, c.z); m.rotation.set(fly ? 0.1 : 0, Math.atan2(c.x - n.x, c.z - n.z), 0); for (const r of m.userData.rot || []) r.rotation.y += dt * 38; }
        else if (T.fall) { const F = T.fall; F.vy = F.soft ? Math.max(-9, F.vy - 6 * dt) : F.vy - 9.8 * dt; m.position.x += F.vx * dt; m.position.y += F.vy * dt; m.position.z += F.vz * dt; m.rotation.x += dt * (F.soft ? 1 : 4); m.rotation.z += dt * (F.soft ? 1 : 5); if (m.position.y < Math.max(0, this.w.ground(m.position.x, m.position.z))) { this.sparks.burst(m.position, 0xcfe6ff, 14, 3, 4); m.visible = false; T.fall = null; } }
      } else if (T.kind === 'robot') this.stepRobot(T, m, dt);
      else if (T.kind === 'spot') m.userData.head.rotation.y = Math.sin(T.clock * 0.4 + T.base.x) * 1.2 + T.face;
      else if (T.kind === 'dish') { if (T.dead) T.droop = damp(T.droop, 0.75, 3, dt); m.userData.head.rotation.set(T.dead ? -T.droop : 0.12, T.face + Math.sin(T.clock * 0.25 + T.base.z) * 0.5, 0); }
      else if (T.kind === 'buoy' || T.kind === 'boat') {
        const c = T.at(T.clock), n = T.at(T.clock + 0.2), d = m.userData, z = d.dz || 0; let ry = m.rotation.y; if (z && !T.dead && Math.hypot(n.x - c.x, n.z - c.z) > 0.01) { const g = Math.atan2(c.x - n.x, c.z - n.z) - ry; ry = damp(ry, ry + Math.atan2(Math.sin(g), Math.cos(g)), T.turned ? 2 : 1e3, dt); T.turned = true; }
        m.rotation.set(0, ry, Math.sin(this.t * 0.9 + c.z) * 0.025); m.position.set(c.x - Math.sin(ry) * z, c.y - d.dy, c.z - Math.cos(ry) * z);
      } else if (T.kind === 'gong') { T.swing = damp(T.swing || 0, 0, 0.8, dt); m.userData.bell.rotation.x = Math.sin(this.t * 6) * 0.35 * T.swing; }
      else if (T.kind === 'lamp' && !T.dead) for (const o of m.userData.paper) if (o.isMesh) o.rotation.z = Math.sin(this.t * 1.2 + T.base.x) * 0.08;
      if (this.c?.free && T.dead && (T.deadT += dt) > (this.c.range ? 3 : 9)) { T.dead = false; T.hp = T.hp0; T.fall = null; m.visible = true; m.rotation.set(0, 0, 0); const d = m.userData; for (const o of [d.head, d.env, ...(d.paper || []), ...(d.off || [])]) if (o) o.visible = true; }
    }
    if (this.targets.some((T) => T.kind === 'robot')) this.watch(dt);
    for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i]; s.t += dt; if (s.t >= s.res.t) { this.shots.splice(i, 1); this.impact(s); } }
  }

  /* ---------- robots de la tour Altaïr ---------- */
  stepRobot(T, m, dt) {
    const d = m.userData;
    if (T.dead) { T.fallT += dt; const k = smooth(0, 0.55, T.fallT); d.body.rotation.x = -k * Math.PI / 2 * 0.96; d.body.position.y = k * 0.12; return; } // tombe en avant, à plat
    const c = T.at(T.clock), moved = T.last ? Math.hypot(c.x - T.last.x, c.z - T.last.z) / Math.max(dt, 1e-4) : 0; T.last = c;
    m.position.set(c.x, c.y - 1.25, c.z); m.rotation.y = T.face(T.clock) + Math.PI; T.stride = (T.stride || 0) + moved * dt * 2.6; const sw = Math.sin(T.stride) * Math.min(1, moved / 1.1) * (T.run ? 0.75 : 0.42);
    d.legs[0].rotation.x = sw; d.legs[1].rotation.x = -sw; d.arms[0].rotation.x = -sw * 0.8; d.arms[1].rotation.x = sw * 0.8;
    if (T.run && !this.over && T.clock >= T.run.end) this.over = { ok: false, t: 0, why: 'Alarme donnée à la tour Altaïr' };
  }
  alert(R, title) { if (R.run || R.dead) return; const p = R.at(R.clock); R.run = runPath(R.floor, p, R.clock + 0.8); R.at = R.run.at; R.face = R.run.face; this.alerted++; this.snd.alarm(); this.ui.toast(title, 'Il court vers l’alarme : arrête-le'); }
  // un robot vivant voit un corps : sa pièce éclairée, son cône de vue, les cloisons. Jamais pendant le vol d'une balle (tir résolu d'avance).
  watch(dt) {
    if (this.over || this.c.free || this.shots.length || this.cine || (this.lookT -= dt) > 0) return; this.lookT = 0.2;
    for (const R of this.heard.splice(0)) this.alert(R, 'Impact entendu');
    const bots = this.targets.filter((T) => T.kind === 'robot'), lit = (f, room) => !this.targets.some((L) => L.kind === 'light' && L.dead && L.floor === f && L.room === room);
    for (const B of bots) if (B.dead && !B.found && B.fallT > 0.5) for (const W of bots) if (!W.dead && !W.run && W.floor === B.floor && sees(W.at(W.clock), W.face(W.clock), B.body, B.floor, lit(B.floor, roomOf(B.body)))) { B.found = true; this.alert(W, 'Un robot a vu un corps'); break; }
  }
  /* ---------- caméra du bureau ---------- */
  viewTarget() { // place attendue dans v1 et q1 ; renvoie le champ
    const v = this.office.views[this.view === 'sheet' ? 'board' : this.view]; v1.fromArray(v.p);
    if (this.view === 'look') { v1.y += Math.sin(this.t * 0.9) * 0.006; q1.setFromEuler(e1.set(this.pitch, this.yaw, 0, 'YXZ')); return save.opt.fov; }
    const mx = this.view === 'title' ? Math.sin(this.t * 0.21) * 0.06 : (this.px || 0) * 0.16, my = this.view === 'title' ? Math.sin(this.t * 0.17) * 0.03 : -(this.py || 0) * 0.1;
    m1.lookAt(v1, v2.fromArray(v.t), UP); q1.setFromRotationMatrix(m1); v1.add(v3.set(mx, my, 0).applyQuaternion(q1));
    return v.wide ? Math.max(v.f, 2 * Math.atan((BOARD_W / 2 + 0.2) / v.wide / this.cam.aspect) * 180 / Math.PI) : v.f; // tableau entier même en écran étroit
  }
  snapView() { const f = this.viewTarget(); this.cp.copy(v1); this.cq.copy(q1); this.cf = f; }
  stepOffice(dt) {
    const I = this.input, O = this.office;
    if (this.view === 'look' && I.active && !this.paused) {
      const s = save.opt.sens * 0.0021; this.yaw -= I.dx * s; this.pitch = clamp(this.pitch - I.dy * s, -1.1, 1.0);
      const ray = new THREE.Ray(this.cp.clone(), v3.set(0, 0, -1).applyQuaternion(this.cq).clone()); let best = null, bd = 9; for (const k of O.spots) if (ray.intersectBox(k.box, v2)) { const d = v2.distanceTo(this.cp); if (d < bd) { bd = d; best = k; } }
      this.ui.dot(true); this.ui.prompt(best ? `<kbd>Clic</kbd>${best.label}` : '');
      if (best && (I.hit.fire || I.hit.jump || I.hit.use)) { if (best.id === 'board') this.toBoard(); else if (best.id === 'bench') this.toBench(); else if (best.id === 'book') this.toBook(); else this.title(); }
    }
    const f = this.viewTarget(); let k = 4.2; if (this.view === 'look') k = this.settle = damp(this.settle, 60, 1.2, dt); else this.settle = 4;
    this.cp.lerp(v1, 1 - Math.exp(-5 * dt)); this.cq.slerp(q1, 1 - Math.exp(-k * dt)); this.cf = damp(this.cf, f, 4.5, dt);
    this.cam.position.copy(this.cp); this.cam.quaternion.copy(this.cq); this.setFov(this.cf); this.setNear(0.06); this.cam.updateMatrixWorld(); this.rifle.visible = false;
    if (this.view === 'board') { // boutons DOM calés sur les feuilles
      const W = innerWidth, H = innerHeight; this.ui.pins(O.sheets.map((s) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, b] of [[-SHEET_W, -SHEET_H], [SHEET_W, SHEET_H], [-SHEET_W, SHEET_H], [SHEET_W, -SHEET_H]]) { O.board.localToWorld(v1.set(a / 2, b / 2, 0).applyEuler(s.m.rotation).add(s.m.position)).project(this.cam); const x = (v1.x * 0.5 + 0.5) * W, y = (0.5 - v1.y * 0.5) * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x: x0 | 0, y: y0 | 0, w: x1 - x0 | 0, h: y1 - y0 | 0 }; }));
    }
    O.update(dt, this.t, this.view);
  }
  loop(now) { requestAnimationFrame((n) => this.loop(n)); const real = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.step(real); renderer.render(this.w.scene, this.cam); }
  step(real) {
    const I = this.input; I.poll(real); const dt = this.paused ? 0 : real; this.t += dt;
    this.windBase = damp(this.windBase, this.windGoal, 0.35, dt); this.windDir = damp(this.windDir, this.dirGoal, 0.35, dt); // sautes de vent : quelques secondes de transition
    const calm = this.c?.calm, ga = 0.6 + 0.4 * (this.c?.hard || 1), gust = calm ? 1 : 0.82 + 0.16 * ga * Math.sin(this.t * 0.21) + 0.08 * Math.sin(this.t * 0.67), wa = this.windDir + (calm ? 0 : 0.18 * Math.sin(this.t * 0.11)); /* calm : stand sans rafales */ this.wind.set(Math.cos(wa) * this.windBase * gust, 0, Math.sin(wa) * this.windBase * gust);
    const w = dt * (this.cine ? this.ts : 1), A = this.w.atmo;
    if (this.mode === 'office') { this.stepOffice(dt); this.snd.wind(0); }
    else {
      if (!this.paused) { if (this.c && !this.c.free && !this.over) this.missionT += dt; /* horloge des médailles : arrêtée en pause, comptée pendant la caméra balle */ if (this.cine) this.stepCine(dt); else this.stepSnipe(dt); this.snd.wind(this.windBase); this.ui.money(save.money + this.earned); }
      this.stepTargets(w); this.sparks.update(w);
      if (this.c) { this.todGoal = this.c.range ? this.c.tod : this.c.free ? 0.5 - 0.5 * Math.cos(this.t / 110 + this.c.tod * 3) : Math.min(1, this.todGoal + dt * 0.0005); A.tod = damp(A.tod, this.todGoal, 0.25, dt); }
    }
    const night = smooth(0.35, 0.8, A.tod); if (Math.abs(night - this.nightSet) > 0.02) { this.nightSet = night; setNight(night); }
    if (this.w !== this.office) this.w.update(w, this.t, night, this.wind); A.update(this.t, this.cam); this.snd.update(); I.end();
  }
}

window.GameLoader?.stage('Les dossiers arrivent…');
await Promise.race([Promise.all(['700 34px "Courier Prime"', '400 22px "Courier Prime"', '500 26px Caveat'].map((f) => document.fonts.load(f))).catch(() => {}), sleep(2500)]); // les feuilles sont dessinées avec ces polices
const game = new Game();
window.GameLoader?.ready();
