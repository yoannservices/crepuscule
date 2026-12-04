/* Données du jeu : îles, postes de tir, contrats, atelier. -z = nord. */
import { rng } from './core/util.js';
const A = (deg) => { const a = deg * Math.PI / 180; return { x: Math.sin(a), z: -Math.cos(a) }; };
const isle = (o) => { const d = A(o.az); return { ...o, x: d.x * o.dist, z: d.z * o.dist }; };
export const HOME = { id: 'phare', x: 0, z: 0, R: 72, H: 7, seed: 5 };
export const GALLERY_Y = 47, GALLERY_R = 5.6;
export const ISLES = [
  isle({ id: 'filets', name: 'Île aux Filets', az: 0, dist: 340, R: 105, H: 11, seed: 11 }),
  isle({ id: 'lucarne', name: 'Île de la Lucarne', az: 105, dist: 950, R: 120, H: 18, seed: 23 }),
  isle({ id: 'veille', name: 'Île de la Veille', az: 222, dist: 1500, R: 135, H: 24, seed: 41 }),
  isle({ id: 'large', name: 'Île du Large', az: 160, dist: 2100, R: 115, H: 20, seed: 67 }),
];
/* Postes de tir : eye(g) donne l'œil, g = position le long de la galerie (radians) ou du garde-corps (mètres). */
export const ROOF_Y = 57.2, CRANE = { x: -60, z: -414, y: 50 };
export const PERCHES = {
  phare: { place: 'archipel', name: 'Le phare', min: -Infinity, max: Infinity, speed: 2.6 / GALLERY_R, yaw: 0, eye: (g) => ({ x: Math.sin(g) * GALLERY_R, y: GALLERY_Y + 1.66, z: -Math.cos(g) * GALLERY_R }), tan: (g) => ({ x: Math.cos(g), z: Math.sin(g) }) },
  toit: { place: 'ville', name: 'Le toit du Meridian', min: -6, max: 6, speed: 2.6, yaw: 0, eye: (g) => ({ x: g, y: ROOF_Y + 1.66, z: -12.3 }), tan: () => ({ x: 1, z: 0 }) },
  grue: { place: 'ville', name: 'La grue du port', min: -5, max: 5, speed: 2.6, yaw: Math.PI, eye: (g) => ({ x: CRANE.x + g, y: CRANE.y + 1.66, z: CRANE.z + 3.2 }), tan: () => ({ x: 1, z: 0 }) },
};
/* Contrats : t = cibles, need = contrats réglés avant l'ouverture, hard = difficulté (1 à 5), ammo = balles (absent = illimité),
   time = secondes, fog = brume épaisse, order = cloches à toucher dans l'ordre, az = cap de départ en degrés (contrats en mer),
   sea = facteur de distance des cibles en mer, office = robots et plafonniers de la tour Altaïr (officeplan.PLANS[id]). */
export const CONTRACTS = [
  { id: 'filets', perch: 'phare', isle: 'filets', where: 'Île aux Filets', title: 'Les curieux', client: 'Syndicat des pêcheurs', hour: '19 h 40', tod: 0.06, wind: 2.4, hard: 1, t: { drone: 3, spot: 1, lamp: 4 }, pay: 400, need: 0,
    brief: 'Des drones filment nos bateaux depuis trois semaines et un projecteur éblouit les barques qui rentrent. On voudrait pêcher tranquilles.', todo: 'Abats les trois drones et éteins le projecteur.' },
  { id: 'lanternes', perch: 'phare', isle: 'filets', where: 'Île aux Filets', title: 'La fête des lanternes', client: 'Le comité des fêtes', hour: '21 h 05', tod: 0.5, wind: 2, hard: 1, t: { lamp: 7 }, ammo: 9, pay: 300, need: 1,
    brief: 'Les lanternes sont accrochées trop haut pour nos échelles. Une balle dans l’attache et elles s’envolent. C’est pour les enfants, alors fais ça joliment.', todo: 'Libère les sept lanternes.' },
  { id: 'paraboles', perch: 'toit', where: 'Port-Ambre, centre', title: 'Grandes oreilles', client: 'Anonyme', hour: '20 h 10', tod: 0.24, wind: 2.6, hard: 1, t: { dish: 4 }, ammo: 8, pay: 500, need: 1,
    brief: 'Quatre paraboles pirates écoutent les téléphones du quartier. Elles sont sur les toits, face au Meridian. La clé du toit est sous le paillasson.', todo: 'Mets les quatre paraboles hors service.' },
  { id: 'bouees', perch: 'phare', az: 57, where: 'Le chenal', title: 'Le faux chenal', client: 'Les pilotes du port', hour: '20 h 25', tod: 0.2, wind: 3, hard: 2, t: { buoy: 6 }, pay: 550, need: 2,
    brief: 'Quelqu’un a posé de fausses bouées lumineuses dans le chenal. Elles dansent avec la houle et attirent les bateaux vers les rochers.', todo: 'Éteins les six fausses bouées.' },
  { id: 'lucarne', perch: 'phare', isle: 'lucarne', where: 'Île de la Lucarne', title: 'Ciel dégagé', client: 'Société d’astronomie', hour: '21 h 20', tod: 0.42, wind: 4.4, hard: 2, t: { drone: 4, mini: 1, spot: 2, lamp: 3 }, pay: 700, need: 2,
    brief: 'Impossible d’observer quoi que ce soit avec ces projecteurs et ces engins qui tournent autour de la coupole. Rendez-nous la nuit.', todo: 'Abats les cinq drones et éteins les deux projecteurs.' },
  { id: 'cloches', perch: 'phare', isle: 'lucarne', where: 'Île de la Lucarne', title: 'Le carillon', client: 'L’ancien sonneur', hour: '19 h 58', tod: 0.12, wind: 3.4, hard: 2, t: { gong: 4 }, order: true, pay: 650, need: 3,
    brief: 'Quatre cloches, quatre numéros. Je suis trop vieux pour la traversée. Sonne-les dans l’ordre, une seule fausse note et il faut tout reprendre.', todo: 'Sonne les cloches 1, 2, 3 puis 4.' },
  { id: 'intrus', perch: 'toit', where: 'Port-Ambre, centre', title: 'L’intrus', client: 'Service des livraisons', hour: '21 h 30', tod: 0.52, wind: 3.2, hard: 2, t: { drone: 1, decoy: 7 }, ammo: 3, pay: 650, need: 3,
    brief: 'Un drone espion s’est glissé parmi nos livreurs. Les nôtres ont l’œil bleu. Le sien est rouge. Trois balles suffiront, ne touche pas aux autres.', todo: 'Abats le seul drone à l’œil rouge.' },
  { id: 'ballons', perch: 'grue', where: 'Port-Ambre, le port', title: 'Ballons perdus', client: 'La capitainerie', hour: '19 h 55', tod: 0.16, wind: 5, hard: 3, t: { balloon: 6 }, ammo: 10, pay: 800, need: 4,
    brief: 'Six ballons de surveillance ont rompu leurs amarres et dérivent au-dessus de la ville. Ils gênent les hydravions. Monte sur la grue, le gardien est prévenu.', todo: 'Perce les six ballons.' },
  { id: 'blindes', perch: 'toit', where: 'Port-Ambre, centre', title: 'Cuir épais', client: 'Le quartier', hour: '20 h 45', tod: 0.36, wind: 3.4, hard: 3, t: { armor: 4, drone: 2 }, pay: 900, need: 5,
    brief: 'Quatre drones blindés escortent deux éclaireurs. Il faut deux balles pour chaque blindé, et la première les met en colère.', todo: 'Abats les quatre blindés (deux balles chacun) et les deux éclaireurs.' },
  { id: 'altair', perch: 'toit', where: 'Port-Ambre, tour Altaïr', title: 'Heures sup', client: 'Anonyme', hour: '22 h 15', tod: 0.8, wind: 2.2, hard: 3, t: {}, office: true, pay: 1000, need: 5,
    brief: 'Quatre robots de ronde gardent le huitième étage de la tour Altaïr. S’ils trouvent un des leurs à terre, ils courent à l’alarme. Dans une pièce éteinte, ils ne voient qu’à quatre pas.', todo: 'Quatre robots, sans alarme. Éteins d’abord le plafonnier de la pièce du milieu.' },
  { id: 'convoi', perch: 'phare', az: 57, where: 'Au large', title: 'Feux de route', client: 'Les douanes', hour: '21 h 45', tod: 0.58, wind: 4, hard: 3, t: { boat: 4 }, sea: 2, time: 150, pay: 950, need: 6,
    brief: 'Un convoi sans papiers traverse la rade, loin, entre six cents mètres et un kilomètre. Sans feux, ils devront s’arrêter et nous ferons le reste.', todo: 'Éteins les quatre feux en deux minutes et demie.' },
  { id: 'veille', perch: 'phare', isle: 'veille', where: 'Île de la Veille', title: 'Sous les étoiles', client: 'Les gardiens de la Veille', hour: '22 h 50', tod: 0.9, wind: 6, hard: 4, t: { drone: 7, spot: 3, lamp: 4 }, pay: 1100, need: 6,
    brief: 'Un kilomètre et demi de mer. Sept drones, trois projecteurs, et un vent qui se lève. La balle met deux secondes à arriver : vise devant.', todo: 'Abats les sept drones et éteins les trois projecteurs.' },
  { id: 'large', perch: 'phare', isle: 'large', where: 'Île du Large', title: 'Le bout du monde', client: 'Les gardiens du sémaphore', hour: '21 h 35', tod: 0.55, wind: 3.2, hard: 4, t: { drone: 4, lamp: 4 }, pay: 1300, need: 8,
    brief: 'Deux kilomètres de mer entre le phare et l’Île du Large. La balle vole près de cinq secondes et tombe de plusieurs dizaines de mètres : règle la hausse, puis vise loin devant.', todo: 'Abats les quatre drones de l’Île du Large.' },
  { id: 'eclipse', perch: 'grue', where: 'Port-Ambre, le port', title: 'Feux éteints', client: 'Anonyme', hour: '23 h 10', tod: 0.93, wind: 3.6, hard: 4, t: { ghost: 5 }, pay: 1150, need: 8,
    brief: 'Ils volent tous feux éteints et n’allument leur œil qu’un instant, pour se repérer. Attends la lueur, retiens la place.', todo: 'Abats les cinq drones furtifs.' },
  { id: 'brouillard', perch: 'toit', where: 'Port-Ambre, centre', title: 'Purée de pois', client: 'La capitainerie', hour: '19 h 30', tod: 0.3, wind: 2.8, hard: 4, t: { dish: 3, drone: 4 }, fog: true, ammo: 11, pay: 1200, need: 9,
    brief: 'La brume est entrée dans la ville et ils en profitent pour brouiller la radio du port. Tu ne verras pas loin, eux non plus.', todo: 'Trois paraboles et quatre drones, dans la brume.' },
  { id: 'course', perch: 'toit', where: 'Port-Ambre, centre', title: 'L’essaim', client: 'Service des livraisons', hour: '20 h 20', tod: 0.28, wind: 3, hard: 4, t: { mini: 8 }, time: 120, pay: 1300, need: 10,
    brief: 'Un essaim de petits drones nerveux, qui filent d’un point à l’autre sans prévenir. Dans deux minutes ils auront tout cartographié.', todo: 'Abats les huit petits drones en deux minutes.' },
  { id: 'ronde', perch: 'toit', where: 'Port-Ambre, tour Altaïr', title: 'La ronde', client: 'Anonyme', hour: '23 h 05', tod: 0.88, wind: 2.6, hard: 4, t: {}, office: true, ammo: 9, pay: 1400, need: 10,
    brief: 'Dixième étage. Un robot fait les cent pas dans le couloir, deux autres travaillent côte à côte. Le couloir reste éclairé toute la nuit. Une balle qui frappe un mur près d’eux, et ils donnent l’alerte.', todo: 'Cinq robots, sans alarme : choisis l’ordre. Plafonniers d’abord, les isolés ensuite, la paire à la fin.' },
  { id: 'signaux', perch: 'phare', isle: 'large', where: 'Île du Large', title: 'Les signaux', client: 'Les gardiens du sémaphore', hour: '20 h 50', tod: 0.34, wind: 3.8, hard: 4, t: { gong: 4 }, order: true, ammo: 10, pay: 1450, need: 11,
    brief: 'Les cloches du sémaphore ont été remontées à l’envers. Il faut les sonner dans l’ordre, à deux kilomètres, avec la balle qui retombe et le vent qui la pousse.', todo: 'Sonne les cloches 1, 2, 3 puis 4 de l’Île du Large.' },
  { id: 'tempete', perch: 'phare', isle: 'veille', where: 'Île de la Veille', title: 'Gros temps', client: 'Les gardiens de la Veille', hour: '22 h 05', tod: 0.7, wind: 9.5, hard: 5, t: { mini: 3, armor: 2, spot: 2 }, ammo: 16, pay: 1600, need: 12,
    brief: 'La tempête les a fait remonter bas sur l’île. Les rafales sont violentes : attends que le vent tombe avant de tirer.', todo: 'Trois petits drones, deux blindés, deux projecteurs.' },
  { id: 'cargo', perch: 'phare', az: 57, where: 'Au large', title: 'Cargo de nuit', client: 'Les douanes', hour: '22 h 40', tod: 0.8, wind: 4.2, hard: 5, t: { boat: 3 }, sea: 4, time: 180, pay: 1700, need: 13,
    brief: 'Les mêmes, mais cette fois ils restent au large, entre un et deux kilomètres. Leurs feux bougent, la balle vole longtemps : vise où ils seront.', todo: 'Éteins les trois feux en trois minutes.' },
  { id: 'minuit', perch: 'grue', where: 'Port-Ambre, le port', title: 'Minuit', client: 'Le même anonyme', hour: '23 h 58', tod: 0.97, wind: 4.6, hard: 5, t: { dish: 3, armor: 2, ghost: 2, spot: 3 }, time: 300, pay: 2200, need: 14,
    brief: 'Ils ont tout réinstallé, et mieux. Cette fois on éteint l’ensemble d’un coup, depuis la grue, avant la relève. Après ça, tu pourras fermer le bureau pour l’été.', todo: 'Trois paraboles, deux blindés, deux furtifs et trois projecteurs, en cinq minutes.' },
  { id: 'inventaire', perch: 'toit', where: 'Port-Ambre, tour Altaïr', title: 'Inventaire', client: 'Le même anonyme', hour: '23 h 40', tod: 0.95, wind: 2.4, hard: 5, t: {}, office: true, time: 300, pay: 2400, need: 15,
    brief: 'Deux étages, le neuvième et le onzième, huit robots, deux rondes dans les couloirs. Ce qui se passe au neuvième ne se voit pas du onzième. Cinq minutes avant le passage du gardien humain.', todo: 'Huit robots sur deux étages, sans alarme, en cinq minutes.' },
];
export const FREE = [
  { id: 'zen-mer', free: true, perch: 'phare', where: 'L’archipel', title: 'Soir libre, en mer', hour: 'Quand tu veux', tod: 0.1, wind: 1.5, t: { drone: 3, spot: 1, lamp: 5, buoy: 4, boat: 2 }, need: 0, brief: 'Pas de client, pas de prime. Les cibles reviennent, l’heure tourne toute seule.', todo: 'Rien du tout.' },
  { id: 'zen-ville', free: true, perch: 'toit', where: 'Port-Ambre', title: 'Soir libre, en ville', hour: 'Quand tu veux', tod: 0.3, wind: 1.5, t: { dish: 4, drone: 4, mini: 1, balloon: 3 }, need: 0, brief: 'Le toit du Meridian, les lumières qui s’allument, personne pour te presser.', todo: 'Rien du tout.' },
];
export const PAY = { drone: 60, armor: 110, mini: 100, ghost: 100, spot: 80, lamp: 25, dish: 70, balloon: 50, buoy: 60, boat: 90, gong: 60, robot: 120, light: 10, clean: 150, quiet: 100, decoy: -100 };
export const NAMES = { drone: 'Drone abattu', armor: 'Blindé abattu', mini: 'Petit drone abattu', ghost: 'Furtif abattu', spot: 'Projecteur éteint', lamp: 'Une lanterne s’envole', dish: 'Parabole muette', balloon: 'Ballon percé', buoy: 'Bouée éteinte', boat: 'Feu éteint', gong: 'Belle note', robot: 'Robot à terre', light: 'Lumière éteinte' };
/* Atelier : chaque pièce s'améliore en plusieurs fois. old = niveau donné aux anciennes sauvegardes qui avaient la pièce unique. */
const part = (name, base, old, steps) => ({ name, old, levels: steps.map((desc, i) => ({ desc, price: Math.round(base * [1, 1.9, 3.2, 5][i] / 10) * 10 })) });
export const UPG = {
  canon: part('Canon', 220, 3, ['Canon rodé : 690 m/s', 'Canon long : 760 m/s', 'Canon lourd : 840 m/s', 'Canon match à frein de bouche : 950 m/s']),
  lunette: part('Lunette', 240, 3, ['Grossissement ×10', 'Grossissement ×12', 'Grossissement ×16', 'Grossissement ×20']),
  pied: part('Pied', 160, 2, ['Bipied court : balancement − 25 %', 'Bipied long : − 50 %', 'Pied lesté : − 70 %']),
  crosse: part('Crosse', 140, 0, ['Plaque souple : recul − 35 %', 'Appui-joue réglable : − 60 %', 'Crosse équilibrée : − 80 %']),
  culasse: part('Culasse', 180, 0, ['Culasse polie : réarmement 1,1 s', 'Levier court : 0,85 s', 'Culasse droite : 0,6 s']),
  chargeur: part('Chargeur', 130, 0, ['6 balles', '8 balles', '12 balles']),
  balles: part('Munitions', 200, 0, ['Balle effilée : vent − 15 %', 'Balle cuivre : vent − 30 %', 'Balle monobloc : vent − 45 %']),
  silencieux: part('Silencieux', 150, 3, ['Alerte deux fois plus courte', 'Alerte brève', 'Plus aucune alerte']),
  souffle: part('Souffle', 120, 0, ['Retenu 7 s', 'Retenu 10 s', 'Retenu 14 s, retour rapide']),
  telemetre: part('Télémétrie', 220, 2, ['Distance au mètre près (sinon à 50 m près)', 'La hausse se règle seule', 'Un losange donne l’avance sur une cible mobile']),
  vent: part('Lecture du vent', 260, 3, ['Cercle grossier : 60 % du vent compté', 'Cercle correct : 80 % du vent', 'Cercle exact']),
};
export const level = (upg, k) => upg[k] || 0;
export function stats(upg) {
  const L = (k, list) => list[level(upg, k)];
  return { v: L('canon', [620, 690, 760, 840, 950]), zoom: L('lunette', [8, 10, 12, 16, 20]), sway: L('pied', [1, 0.75, 0.5, 0.3]), recoil: L('crosse', [1, 0.65, 0.4, 0.2]), bolt: L('culasse', [1.35, 1.1, 0.85, 0.6]), mag: L('chargeur', [4, 6, 8, 12]), windK: L('balles', [1, 0.85, 0.7, 0.55]), alert: L('silencieux', [10, 5, 2.5, 0]), breath: L('souffle', [5, 7, 10, 14]), back: L('souffle', [4.5, 4, 3.5, 2.5]), range: level(upg, 'telemetre'), wind: L('vent', [0, 0.6, 0.8, 1]) };
}
export const SKINS = {
  noyer: { name: 'Noyer', price: 0, stock: 0x5a3622, metal: 0x2b2f36 },
  nacre: { name: 'Nacre', price: 250, stock: 0xe9e1d8, metal: 0x8f99a6 },
  lagon: { name: 'Lagon', price: 400, stock: 0x1f6f78, metal: 0x24323a },
  aurore: { name: 'Aurore', price: 700, stock: 0x7a4a8f, metal: 0xd99a6c },
};
/* Médailles : bronze = réglé, argent = un des deux bonus, or = les deux bonus et le temps à battre.
   shortcut: temps calculé par formule (balles utiles, distance, difficulté), pas réglé en jouant ; à corriger contrat par contrat si un or est trop facile ou impossible. */
export const MEDALS = ['', 'bronze', 'argent', 'or'];
export function par(c, list) {
  const need = list.filter((T) => T.need), shots = need.reduce((n, T) => n + (T.hp || 1), 0), eye = PERCHES[c.perch].eye(0);
  const d = need.reduce((n, T) => { const p = T.at(0); return n + Math.hypot(p.x - eye.x, p.z - eye.z); }, 0) / Math.max(1, need.length);
  let t = 15 + shots * (6 + 1.5 * (c.hard || 1) + 2 * d / 600) + (c.office ? 25 * need.length : 0);
  if (c.time) t = Math.min(t, c.time * 0.75);
  return Math.ceil(t / 5) * 5;
}
/* Météo changeante (difficulté 3 et plus) : à l'heure at (secondes de mission), le vent vise c.wind x k et tourne de turn radians. */
export const seedOf = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
export function weather(c, seed = seedOf(c.id)) {
  if (c.free || (c.hard || 0) < 3) return [];
  const R = rng(seed);
  const list = []; let at = 0;
  for (let i = 0; i < (c.hard >= 4 ? 2 : 1); i++) { at += 35 + R() * 40; list.push({ at: Math.round(at), k: 0.85 + R() * 0.45, turn: (R() < 0.5 ? -1 : 1) * (0.4 + R() * 0.6) }); }
  return list;
}
/* Stand de tir (carnet) : une cible au choix en mer, face au phare au cap az, de min à max mètres ; vent réglé par rapport au tireur. */
export const RANGE = {
  az: 57, min: 100, max: 2500, wind: 12,
  kinds: { fixe: ['drone', 'Drone immobile'], drone: ['drone', 'Drone en ronde'], mini: ['mini', 'Petit drone, à-coups'], ghost: ['ghost', 'Furtif'], armor: ['armor', 'Blindé, deux balles'], balloon: ['balloon', 'Ballon'], buoy: ['buoy', 'Bouée dans la houle'], boat: ['boat', 'Vedette qui passe'] },
  // h = heure d'où vient le vent pour le tireur : 12 de face, 3 de droite, 6 de dos, 9 de gauche
  clock: [[12, 'de face'], [1.5, 'avant droite'], [3, 'de droite'], [4.5, 'arrière droite'], [6, 'de dos'], [7.5, 'arrière gauche'], [9, 'de gauche'], [10.5, 'avant gauche']],
};
// angle du vecteur vent (wind = cos, sin) pour un tireur tourné vers az degrés
export function rangeWindDir(az, h) {
  const a = az * Math.PI / 180, th = h * Math.PI / 6, f = { x: Math.sin(a), z: -Math.cos(a) }, r = { x: Math.cos(a), z: Math.sin(a) };
  const sx = f.x * Math.cos(th) + r.x * Math.sin(th), sz = f.z * Math.cos(th) + r.z * Math.sin(th); // côté d'où vient l'air
  return Math.atan2(-sz, -sx);
}
