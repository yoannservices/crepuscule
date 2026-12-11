/* Menus et HUD propres au jeu : tout est papier (feuilles tapées, étiquettes, carnet). Aucune pièce du style commun.
   Les textes viennent de data.js, aucune saisie libre : innerHTML sans risque. */
import { Q, save as saveQ } from '../../../../assets/quality.js';
import { UPG, SKINS, CONTRACTS, MEDALS, RANGE } from '../data.js';
import { save, doneCount, nextLevel, medalOf } from '../core/save.js';
import { drawPlace } from '../world/papers.js';
const $ = (id) => document.getElementById(id), hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const fmt = (n) => n.toLocaleString('fr-FR') + ' éclats';
export const fmtT = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const KEYS = [['Souris', 'regarder, viser'], ['Clic', 'choisir, tirer'], ['Clic droit', 'lunette, reculer'], ['Molette', 'grossissement'], ['A / E', 'hausse moins, plus'], ['Maj', 'retenir son souffle'], ['Q / D', 'se décaler'], ['Espace', 'passer la caméra balle'], ['F', 'finir un soir libre'], ['Échap', 'pause, reculer']];
const dec1 = (v) => Number(v).toFixed(1).replace('.', ','), RLABEL = { d: (v) => `${v} m`, v: (v) => `${dec1(v)} m/s` };
const PAD = 'Manette : sticks regarder et se décaler, LT lunette, RT tirer ou choisir, LB souffle, croix hausse et grossissement, A choisir, X finir un soir libre, B reculer, Start pause.';

export class UI {
  constructor(game) {
    this.g = game; this.scr = $('screen'); this.last = {}; this.rc = $('reticle');
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) { const [f, ...a] = b.dataset.do.split(':'); this.g[f](...a); } });
    this.scr.addEventListener('input', (e) => { const t = e.target, r = t.dataset.range; if (r) { this.g.setRange(r, t.type === 'checkbox' ? t.checked : t.value); const o = t.closest('label')?.querySelector('output'); if (o) o.textContent = RLABEL[r](t.value); return; } const k = t.dataset.opt; if (!k) return; if (k.startsWith('q.')) this.setQ(k.slice(2), t.value); else this.g.setOpt(k, t.value); });
    // survol ou focus d'une feuille du tableau
    for (const ev of ['pointerover', 'focusin']) $('pins').addEventListener(ev, (e) => { const b = e.target.closest('[data-c]'); if (b) this.g.hoverSheet(b.dataset.c); });
    for (const ev of ['pointerout', 'focusout']) $('pins').addEventListener(ev, () => this.g.hoverSheet(null));
  }
  setQ(k, v) { Q[k] = k === 'mode' || k === 'dist' ? v : v === '1'; saveQ(); dispatchEvent(new CustomEvent('gamesettings', { detail: { ...Q } })); }
  open(cls, html, hud = false) { this.scr.hidden = false; this.scr.className = cls; this.scr.innerHTML = html; this.scr.scrollTop = 0; $('hud').hidden = !hud; $('scope').hidden = true; (this.scr.querySelector('.stamp-btn') || this.scr.querySelector('button'))?.focus({ preventScroll: true }); }
  close() { this.scr.hidden = true; this.scr.innerHTML = ''; $('hud').hidden = false; }
  title() { this.open('title', `<div class="folder"><span class="tab">Dossiers du soir</span><h1><small class="genre" style="display:block;font-size:max(14px,.32em);letter-spacing:.04em;line-height:1.6">Sniper</small>Crépuscule</h1><p>Un bureau au-dessus de la mer, un tableau de contrats, un fusil. Prends ton temps.</p><button class="stamp-btn" data-do="enter">Jouer</button><span class="scrawl">${doneCount(save) ? `${doneCount(save)} affaire${doneCount(save) > 1 ? 's' : ''} réglée${doneCount(save) > 1 ? 's' : ''}` : 'première soirée'}</span></div>`); }
  // boutons posés sur les feuilles (souris, clavier et manette)
  board(sheets) { this.open('board', `<button class="label back" data-do="back">Se relever</button><span class="tagline">${fmt(save.money)}</span>`); $('pins').hidden = false; $('pins').innerHTML = sheets.map((s) => `<button data-c="${s.c.id}" data-do="sheet:${s.c.id}" ${s.state === 'locked' ? 'disabled' : ''} aria-label="${s.state === 'locked' ? 'Pli scellé' : s.c.title + ', ' + s.c.where}"></button>`).join(''); }
  pins(list) { const b = $('pins').children; list.forEach((r, i) => { if (b[i]) b[i].style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; }); }
  hidePins() { $('pins').hidden = true; $('pins').innerHTML = ''; }
  contract(c, state, reward) {
    this.open('desk', `<article class="sheet contract" aria-label="Contrat"><i class="clip" aria-hidden="true"></i><header><span class="num">${c.free ? 'Hors contrat' : 'Contrat'}</span><h2>${c.title}</h2></header>
      <figure><canvas width="520" height="300"></canvas><figcaption>${c.where}</figcaption></figure>
      <dl>${c.client ? `<dt>Client</dt><dd>${c.client}</dd>` : ''}${c.hard ? `<dt>Difficulté</dt><dd><span class="pips" role="img" aria-label="${c.hard} sur 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= c.hard ? 'on' : ''}"></i>`).join('')}</span></dd>` : ''}<dt>Heure</dt><dd>${c.hour}</dd><dt>Poste</dt><dd>${c.post}</dd><dt>Vent</dt><dd>${c.wind.toFixed(1).replace('.', ',')} m/s</dd>${c.ammo ? `<dt>Balles</dt><dd>${c.ammo}</dd>` : ''}${c.time ? `<dt>Temps</dt><dd>${Math.floor(c.time / 60)} min${c.time % 60 ? ' ' + c.time % 60 : ''}</dd>` : ''}${c.free ? '' : `<dt>Prime</dt><dd>${reward}</dd>`}</dl>
      <p>${c.brief}</p><p class="todo">${c.todo}</p>${state === 'done' ? `<span class="stamp">Réglé</span><p class="small">Meilleure prime : ${fmt(save.done[c.id])}${c.medal ? `, médaille ${MEDALS[c.medal]}` : ''}</p>` : ''}${c.par ? `<p class="small">Or : aucune balle perdue, dans le calme, en moins de ${fmtT(c.par)}.</p>` : ''}
      <footer><button class="stamp-btn" data-do="accept:${c.id}">${c.free ? 'Y aller' : state === 'done' ? 'Rejouer l’affaire' : 'Accepter le contrat'}</button><button class="label" data-do="toBoard">Reposer la feuille</button></footer></article>`);
    drawPlace(this.scr.querySelector('canvas').getContext('2d'), c, 0, 0, 520, 300);
  }
  workshop() {
    const keep = this.scr.className === 'bench' ? this.scr.scrollTop : 0, act = document.activeElement?.dataset?.do;
    const tag = (k, o) => { const n = save.upg[k] || 0, next = nextLevel(save, k); return `<button class="tag${next ? '' : ' own'}" data-do="buy:upg:${k}" ${!next || save.money < next.price ? 'disabled' : ''}><i aria-hidden="true"></i><b>${o.name}<span class="pips" role="img" aria-label="niveau ${n} sur ${o.levels.length}">${o.levels.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></b><span>${(next || o.levels[n - 1]).desc}</span><strong>${next ? fmt(next.price) : 'au maximum'}</strong></button>`; };
    const skin = (k, o) => { const own = save.skins.includes(k), on = save.skin === k; return `<button class="tag${own ? ' own' : ''}${on ? ' on' : ''}" data-do="${own ? 'skin:' + k : 'buy:skin:' + k}" ${on || (!own && save.money < o.price) ? 'disabled' : ''}><i aria-hidden="true"></i><b><em style="background:${hex(o.stock)}"></em>${o.name}</b><strong>${on ? 'posée' : own ? 'poser' : fmt(o.price)}</strong></button>`; };
    this.open('bench', `<div class="tags"><h2>L’établi</h2><p class="scrawl">${fmt(save.money)} en caisse</p><div class="grid">${Object.entries(UPG).map(([k, o]) => tag(k, o)).join('')}</div><div class="grid skins">${Object.entries(SKINS).map(([k, o]) => skin(k, o)).join('')}</div><button class="label" data-do="back">Reposer le fusil</button></div>`);
    this.scr.scrollTop = keep; if (act) this.scr.querySelector(`[data-do="${act}"]:not(:disabled)`)?.focus({ preventScroll: true });
  }
  settings(back) { // carnet : mêmes options que le site, présentées à la main
    const o = save.opt, pick = (k, cur, list) => `<fieldset class="pick"><legend>${k[1]}</legend>${list.map(([v, t]) => `<label><input type="radio" name="${k[0]}" data-opt="${k[0]}" value="${v}" ${String(cur) === String(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;
    const rule = (k, t, v, a, b, s) => `<label class="rule"><span>${t}</span><input type="range" data-opt="${k}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
    this.open('desk', `<article class="notebook"><section><h2>Réglages</h2>${rule('vol', 'Volume', o.vol, 0, 1, 0.05)}${rule('sens', 'Souris', o.sens, 0.2, 3, 0.05)}${rule('fov', 'Champ de vision', o.fov, 50, 85, 1)}${pick(['cam', 'Caméra balle'], o.cam, [['toujours', 'à chaque tir'], ['cible', 'si je touche'], ['jamais', 'jamais']])}
      ${pick(['q.mode', 'Image'], Q.mode, [['auto', 'auto'], ['haut', 'belle'], ['moyen', 'moyenne'], ['bas', 'légère']])}${pick(['q.shadows', 'Ombres'], +Q.shadows, [[1, 'oui'], [0, 'non']])}${pick(['q.dist', 'Portée de vue'], Q.dist, [['court', 'courte'], ['normal', 'normale'], ['long', 'longue']])}${pick(['q.small', 'Petits détails au loin'], +Q.small, [[1, 'oui'], [0, 'non']])}${pick(['q.fps30', 'Images par seconde'], +Q.fps30, [[0, '60'], [1, '30']])}<p class="small">Le détail des bâtiments change au prochain chargement.</p></section>
      <section><h2>Pense-bête</h2><ul class="keys">${KEYS.map(([k, t]) => `<li><kbd>${k}</kbd>${t}</li>`).join('')}</ul><p class="small">${PAD}</p><button class="label" data-do="${back}">Fermer le carnet</button></section>${this.journal(back === 'back')}</article>`);
  }
  // bas du carnet : défi du jour (bouton seulement depuis le bureau) et records
  journal(canGo) {
    const d = this.g.today(), sd = save.daily.day === d.day ? save.daily : null, r = save.rec, m = [0, 0, 0, 0]; for (const c of CONTRACTS) m[medalOf(save, c)]++;
    const li = (k, v) => `<li><kbd>${k}</kbd>${v}</li>`;
    return `<section class="wide"><div><h2>Défi du jour</h2><p><b>${d.title}</b>, ${d.where}, ${d.hour}</p><p class="todo">${d.todo}</p><p class="small">Vent ${d.wind.toFixed(1).replace('.', ',')} m/s, difficulté ${d.hard} sur 5, prime ${sd?.paid ? 'déjà versée aujourd’hui' : fmt(d.pay)}${sd?.best ? `, meilleur temps ${fmtT(sd.best)}${sd.medal ? `, médaille ${MEDALS[sd.medal]}` : ''}` : ''}.</p>${canGo ? `<button class="stamp-btn" data-do="accept:${d.id}">Y aller</button>` : ''}</div>
      <div><h2>Carnet de tir</h2><ul class="keys rec">${li('Plus long', r.far ? `${Math.round(r.far)} m` : '–')}${li('Précision', r.shots ? `${Math.round(100 * r.hits / r.shots)} % (${r.hits} sur ${r.shots})` : '–')}${li('Plus venteux', r.windy ? `touché par ${r.windy.toFixed(1).replace('.', ',')} m/s` : '–')}${li('Médailles', `${m[3]} or, ${m[2]} argent, ${m[1]} bronze`)}</ul><p class="small">Stand et soirs libres compris.</p></div></section>${this.stand(canGo)}`;
  }
  // stand de tir : distance, cible, vent vu du tireur ; réglages gardés dans save.range
  stand(canGo) {
    const r = save.range, sl = (k, t, a, b, st) => `<label class="rule"><span>${t} <output>${RLABEL[k](r[k])}</output></span><input type="range" data-range="${k}" min="${a}" max="${b}" step="${st}" value="${r[k]}"></label>`;
    const radio = (name, list, cur, key) => `<fieldset class="pick"><legend>${name}</legend>${list.map(([v, t]) => `<label><input type="radio" name="st-${key}" data-range="${key}" value="${v}" ${String(cur) === String(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;
    return `<section class="wide"><div><h2>Stand de tir</h2><p class="small">En mer, face au phare. Une cible qui revient trois secondes après chaque touche, sans prime ni limite. Chaque balle ratée dit de combien, et de quel côté.</p>${sl('d', 'Distance', RANGE.min, RANGE.max, 25)}${radio('Cible', Object.entries(RANGE.kinds).map(([k, v]) => [k, v[1]]), r.kind, 'kind')}</div>
      <div><h2>Le vent</h2>${radio('Il vient', RANGE.clock, r.h, 'h')}${sl('v', 'Force', 0, RANGE.wind, 0.5)}<label class="check"><input type="checkbox" data-range="gust" ${r.gust ? 'checked' : ''}><span>Rafales</span></label>${canGo ? '<button class="stamp-btn" data-do="accept:stand">Y aller</button>' : ''}</div></section>`;
  }
  pause(c) { this.open('desk', `<article class="sheet memo"><header><span class="num">Note à soi-même</span><h2>On souffle.</h2></header><p>${c ? c.todo : 'Le fusil est posé. La mer ne bouge pas.'}</p><footer><button class="stamp-btn" data-do="resume">Retour en poste</button><button class="label" data-do="settingsFromPause">Le carnet</button>${c ? '<button class="label" data-do="toRoom">Rentrer au bureau</button>' : ''}</footer></article>`); }
  debrief(c, ok, lines, total, why) {
    this.open('desk', `<article class="sheet memo"><header><span class="num">${c.where}</span><h2>${c.title}</h2></header>${ok ? `<table>${lines.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}<tr class="sum"><td>Versé</td><td>${fmt(total)}</td></tr></table><span class="stamp hit">Réglé</span>` : `<p>${why}. Le client attendra demain, rien n’est perdu.</p><span class="stamp hit">Reporté</span>`}<footer><button class="stamp-btn" data-do="toBoard">Voir le tableau</button>${ok ? '' : `<button class="label" data-do="accept:${c.id}">Y retourner</button>`}<button class="label" data-do="toBench">L’établi</button></footer></article>`);
  }
  set(id, html) { if (this.last[id] !== html) { this.last[id] = html; $(id).innerHTML = html; } }
  prompt(text) { $('h-prompt').classList.toggle('on', !!text); if (text) this.set('h-prompt', text); }
  toast(t, sub = '') { this.set('h-toast', `${t}${sub ? `<small>${sub}</small>` : ''}`); const e = $('h-toast'); e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 2100); }
  goal(text, pips, ammo, time) { this.set('h-goal', text ? `<b>${text}</b>${pips ? `<span class="pips">${pips.map((p) => `<i class="${p ? 'on' : ''}"></i>`).join('')}</span>` : ''}${ammo !== undefined ? `<span class="ammo" aria-label="${ammo} balles">${'<i></i>'.repeat(ammo)}</span>` : ''}${time !== undefined ? `<span class="time${time < 20 ? ' low' : ''}">${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}</span>` : ''}` : ''); }
  cine(on) { $('hud').classList.toggle('cine', on); $('bars').classList.toggle('on', on); }
  fade(on, text = '') { if (text) $('fade').firstElementChild.innerHTML = text; $('fade').classList.toggle('on', on); }
  dot(on) { $('h-dot').hidden = !on; }
  scope(on, s) {
    $('scope').hidden = !on; $('h-dot').hidden = on; $('h-breath').style.opacity = on && s.breath < 0.99 ? 1 : 0; $('h-breath').firstElementChild.style.transform = `scaleX(${s.breath})`;
    if (!on) return;
    // réticule : graduations d'un milliradian, au pas du grossissement
    const c = this.rc, n = Math.round(Math.min(innerWidth, innerHeight) * 0.88 * Math.min(2, devicePixelRatio || 1)), key = [n, s.fov.toFixed(2), s.ghost ? s.ghost.x.toFixed(1) + s.ghost.y.toFixed(1) : '', s.lead ? s.lead.x.toFixed(1) + '/' + s.lead.y.toFixed(1) : ''].join(); if (key === this.rk) return; this.rk = key;
    if (c.width !== n) c.width = c.height = n; const g = c.getContext('2d'), m = n / 2, px = (n / 0.88) / 2 / Math.tan(s.fov * Math.PI / 360) * (innerHeight / Math.min(innerWidth, innerHeight)) / 1000; // pixels par mrad
    g.clearRect(0, 0, n, n); g.strokeStyle = 'rgba(30,18,40,.85)'; g.fillStyle = g.strokeStyle; g.lineWidth = Math.max(1, n / 620); g.beginPath(); const gap = n * 0.012;
    g.moveTo(0, m); g.lineTo(m - gap, m); g.moveTo(m + gap, m); g.lineTo(n, m); g.moveTo(m, m + gap); g.lineTo(m, n); g.moveTo(m, m - gap); g.lineTo(m, m - n * 0.1);
    const step = px * 5 < n * 0.05 ? 5 : 1; for (let i = step; i * px < m; i += step) { const l = n * (i % (step * 5) ? 0.008 : 0.018); g.moveTo(m + i * px, m - l); g.lineTo(m + i * px, m + l); g.moveTo(m - i * px, m - l); g.lineTo(m - i * px, m + l); g.moveTo(m - l, m + i * px); g.lineTo(m + l, m + i * px); } g.stroke();
    g.fillStyle = '#ff7a5c'; g.beginPath(); g.arc(m, m, n / 260, 0, 7); g.fill();
    if (s.ghost) { g.strokeStyle = '#ffd59a'; g.lineWidth = n / 320; g.beginPath(); g.arc(m + s.ghost.x * px, m - s.ghost.y * px, n / 70, 0, 7); g.stroke(); }
    if (s.lead) { const x = m + s.lead.x * px, y = m - s.lead.y * px, k = n / 50; g.strokeStyle = '#8fe0c0'; g.lineWidth = n / 320; g.beginPath(); g.moveTo(x, y - k); g.lineTo(x + k, y); g.lineTo(x, y + k); g.lineTo(x - k, y); g.closePath(); g.stroke(); }
  }
  read(s) { this.set('h-read', s ? `<div><b>${s.range}</b>distance</div><div><b>${s.zero}</b>hausse</div><div><b>×${s.zoom}</b>lunette</div><div><b>${s.mag}</b>chargeur</div>` : ''); $('h-read').hidden = $('h-wind').hidden = !s; if (s) { $('h-wind').firstElementChild.style.transform = `rotate(${s.wdir}deg)`; $('h-wind').lastElementChild.textContent = s.wind; } }
  money(v) { this.set('h-money', v === null ? '' : fmt(v)); }
}
