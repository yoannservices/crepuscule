/* Défi du jour : une feuille tirée de la date, la même pour tout le monde ce jour-là.
   On part d'un contrat déjà testé (ni tour Altaïr, ni cloches, ni leurres), puis on change les nombres, le vent, l'heure et la règle. */
import { rng } from '../core/util.js';
import { CONTRACTS, seedOf } from '../data.js';
import { targetsFor } from './targets-logic.js';

const WORDS = { drone: ['drone', 'drones'], armor: ['blindé', 'blindés'], mini: ['petit drone', 'petits drones'], ghost: ['furtif', 'furtifs'], spot: ['projecteur', 'projecteurs'], lamp: ['lanterne', 'lanternes'], dish: ['parabole', 'paraboles'], balloon: ['ballon', 'ballons'], buoy: ['bouée', 'bouées'], boat: ['feu de vedette', 'feux de vedette'] };
const FEM = new Set(['lamp', 'dish', 'buoy']), NUM = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const BASES = CONTRACTS.filter((c) => !c.office && !c.order && !c.t.decoy && !c.t.gong);
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const list = (parts) => (parts.length > 1 ? parts.slice(0, -1).join(', ') + ' et ' + parts.at(-1) : parts[0]);

export function daily(day = dayKey()) {
  const seed = seedOf('jour' + day), R = rng(seed);
  for (let k = 0; k < 20; k++) { // un tirage dont une cible ne trouve pas de place est rejeté
    const b = BASES[(R() * BASES.length) | 0], t = {};
    for (const [kind, n] of Object.entries(b.t)) t[kind] = Math.max(1, Math.min(9, n + Math.round((R() - 0.5) * 3)));
    const hard = Math.min(5, b.hard + (R() < 0.3 ? 1 : 0)), wind = Math.round(b.wind * (0.8 + R() * 0.45) * 10) / 10, tod = Math.round((0.05 + R() * 0.9) * 100) / 100;
    const min = 19 * 60 + 30 + Math.round(tod * 270), [, mm, dd] = day.split('-').map(Number);
    const c = { id: 'jour-' + day, daily: true, day, seed, perch: b.perch, isle: b.isle, az: b.az, sea: b.sea, fog: b.fog, where: b.where, title: `Défi du ${dd === 1 ? '1er' : dd} ${MONTHS[mm - 1]}`, client: 'Feuille glissée sous la porte', hour: `${Math.floor(min / 60) % 24} h ${String(min % 60).padStart(2, '0')}`, tod, wind, hard, t, pay: 300 + hard * 150, need: 0 };
    let targets; try { targets = targetsFor(c); } catch { continue; }
    const need = targets.filter((T) => T.need), shots = need.reduce((n, T) => n + (T.hp || 1), 0), r = R();
    if (r < 0.35) c.ammo = shots + 2 + Math.round(R() * 3); else if (r < 0.65) c.time = Math.ceil(Math.max(shots * 14, 60 + shots * 8) / 10) * 10;
    const count = {}; for (const T of need) count[T.kind] = (count[T.kind] || 0) + 1;
    const parts = Object.entries(count).map(([kind, n]) => `${n === 1 && FEM.has(kind) ? 'une' : NUM[n] || n} ${WORDS[kind][n > 1 ? 1 : 0]}`);
    c.todo = list(parts).replace(/^./, (a) => a.toUpperCase()) + (c.ammo ? `, avec ${c.ammo} balles.` : c.time ? `, en ${Math.floor(c.time / 60)} min${c.time % 60 ? ' ' + (c.time % 60) : ''}.` : '.');
    c.brief = `La même feuille pour tout le monde aujourd’hui, demain une autre. ${b.where}, ${c.hour}. La prime n’est versée qu’une fois par jour ; on peut y retourner pour battre son temps.`;
    return c;
  }
  return { ...CONTRACTS[0], id: 'jour-' + day, daily: true, day, seed, title: 'Défi du jour', pay: 450 }; // secours : jamais vu en test sur un an
}
