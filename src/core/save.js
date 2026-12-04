import { SKINS, UPG, CONTRACTS, RANGE } from '../data.js';
const KEY = 'crepuscule:v1';
const fresh = () => ({ money: 0, upg: {}, skins: ['noyer'], skin: 'noyer', done: {}, medal: {}, rec: { far: 0, shots: 0, hits: 0, windy: 0 }, daily: { day: '', paid: false, best: 0, medal: 0 }, range: { d: 400, kind: 'fixe', h: 3, v: 3, gust: false }, opt: { cam: 'cible', sens: 1, vol: 0.7, fov: 62 } });
// données relues du stockage : tout ce qui n'est pas attendu est ignoré
export function clean(raw) {
  const s = fresh(); if (!raw || typeof raw !== 'object') return s;
  if (Number.isFinite(raw.money) && raw.money >= 0) s.money = Math.floor(raw.money);
  const u = raw.upg && typeof raw.upg === 'object' ? { ...raw.upg, pied: raw.upg.pied ?? raw.upg.bipied } : {}; // ancienne sauvegarde : pièce unique (true), « bipied » devenu « pied »
  for (const k in UPG) { const n = u[k] === true ? UPG[k].old : u[k]; if (Number.isInteger(n) && n > 0) s.upg[k] = Math.min(n, UPG[k].levels.length); }
  if (Array.isArray(raw.skins)) s.skins = [...new Set(['noyer', ...raw.skins.filter((k) => Object.hasOwn(SKINS, k))])];
  if (s.skins.includes(raw.skin)) s.skin = raw.skin;
  for (const c of CONTRACTS) if (Number.isFinite(raw.done?.[c.id])) s.done[c.id] = raw.done[c.id];
  for (const c of CONTRACTS) { const m = raw.medal?.[c.id]; if (Number.isInteger(m) && m >= 1 && m <= 3) s.medal[c.id] = m; }
  const r = raw.rec || {}, num = (v, max) => (Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0);
  s.rec = { far: num(r.far, 1e5), shots: Math.floor(num(r.shots, 1e9)), hits: 0, windy: num(r.windy, 100) }; s.rec.hits = Math.min(Math.floor(num(r.hits, 1e9)), s.rec.shots);
  const d = raw.daily || {}; if (typeof d.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.day)) s.daily = { day: d.day, paid: d.paid === true, best: num(d.best, 1e5), medal: Number.isInteger(d.medal) && d.medal >= 0 && d.medal <= 3 ? d.medal : 0 };
  const g = raw.range || {}; // réglages du stand de tir
  if (Number.isFinite(g.d)) s.range.d = Math.round(Math.min(RANGE.max, Math.max(RANGE.min, g.d)));
  if (Object.hasOwn(RANGE.kinds, g.kind)) s.range.kind = g.kind;
  if (RANGE.clock.some(([h]) => h === g.h)) s.range.h = g.h;
  if (Number.isFinite(g.v)) s.range.v = Math.min(RANGE.wind, Math.max(0, g.v));
  s.range.gust = g.gust === true;
  const o = raw.opt || {};
  if (['toujours', 'cible', 'jamais'].includes(o.cam)) s.opt.cam = o.cam;
  if (o.sens >= 0.2 && o.sens <= 3) s.opt.sens = o.sens;
  if (o.fov >= 50 && o.fov <= 85) s.opt.fov = o.fov;
  if (o.vol >= 0 && o.vol <= 1) s.opt.vol = o.vol;
  return s;
}
let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { /* stockage absent ou illisible */ }
export const save = clean(raw);
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* stockage plein ou interdit */ } };
export const doneCount = (s) => Object.keys(s.done).length;
// médaille affichée : la meilleure gagnée, au moins bronze pour une affaire réglée avant les médailles
export const medalOf = (s, c) => (c.free || c.daily ? 0 : Math.max(s.medal[c.id] || 0, s.done[c.id] !== undefined ? 1 : 0));
export const isOpen = (s, c) => doneCount(s) >= c.need;
// prochain niveau d'une pièce, ou undefined si elle est au maximum
export const nextLevel = (s, id) => (Object.hasOwn(UPG, id) ? UPG[id].levels[s.upg[id] || 0] : undefined);
export function buy(s, kind, id) {
  const item = kind === 'upg' ? nextLevel(s, id) : Object.hasOwn(SKINS, id) && !s.skins.includes(id) ? SKINS[id] : undefined;
  if (!item || s.money < item.price) return false;
  s.money -= item.price; if (kind === 'upg') s.upg[id] = (s.upg[id] || 0) + 1; else { s.skins.push(id); s.skin = id; }
  return true;
}
