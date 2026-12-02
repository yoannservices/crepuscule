import { SKINS, UPG, CONTRACTS } from '../data.js';
const KEY = 'crepuscule:v1';
const fresh = () => ({ money: 0, upg: {}, skins: ['noyer'], skin: 'noyer', done: {}, opt: { cam: 'cible', sens: 1, vol: 0.7, fov: 62 } });
// données relues du stockage : tout ce qui n'est pas attendu est ignoré
export function clean(raw) {
  const s = fresh(); if (!raw || typeof raw !== 'object') return s;
  if (Number.isFinite(raw.money) && raw.money >= 0) s.money = Math.floor(raw.money);
  const u = raw.upg && typeof raw.upg === 'object' ? { ...raw.upg, pied: raw.upg.pied ?? raw.upg.bipied } : {}; // ancienne sauvegarde : pièce unique (true), « bipied » devenu « pied »
  for (const k in UPG) { const n = u[k] === true ? UPG[k].old : u[k]; if (Number.isInteger(n) && n > 0) s.upg[k] = Math.min(n, UPG[k].levels.length); }
  if (Array.isArray(raw.skins)) s.skins = [...new Set(['noyer', ...raw.skins.filter((k) => Object.hasOwn(SKINS, k))])];
  if (s.skins.includes(raw.skin)) s.skin = raw.skin;
  for (const c of CONTRACTS) if (Number.isFinite(raw.done?.[c.id])) s.done[c.id] = raw.done[c.id];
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
export const isOpen = (s, c) => doneCount(s) >= c.need;
// prochain niveau d'une pièce, ou undefined si elle est au maximum
export const nextLevel = (s, id) => (Object.hasOwn(UPG, id) ? UPG[id].levels[s.upg[id] || 0] : undefined);
export function buy(s, kind, id) {
  const item = kind === 'upg' ? nextLevel(s, id) : Object.hasOwn(SKINS, id) && !s.skins.includes(id) ? SKINS[id] : undefined;
  if (!item || s.money < item.price) return false;
  s.money -= item.price; if (kind === 'upg') s.upg[id] = (s.upg[id] || 0) + 1; else { s.skins.push(id); s.skin = id; }
  return true;
}
