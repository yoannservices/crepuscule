# Crépuscule

Jeu de tir de précision relaxant, en 3D dans le navigateur. On part d'un bureau au-dessus de la mer : un tableau de contrats, un établi, un carnet. On choisit une feuille, on rejoint une île ou un toit, on tire, on rentre. Cibles à plus de 2 km, chute de la balle bien réelle, robots de ronde dans une tour de bureaux. Aucune cible humaine, aucune scène à pied. Jeu original.

Lancer : servir `web/` (`npx --yes http-server . -p 5180 -c-1 -o`) puis ouvrir `loisirs/crepuscule/index.html`.

État : jouable du début à la fin, publié le 2026-12-02 sur https://yoannservices.github.io/crepuscule/ (dépôt `yoannservices/crepuscule`). Portée à 2 km, Île du Large et tour Altaïr publiées le 2026-12-02.

## Contenu

- **Bureau** : on regarde autour de soi. Tableau (clic, souris libérée, clic sur une feuille, fiche du contrat, accepter), établi (11 pièces à 3 ou 4 niveaux, 4 finitions), carnet sur le bureau (réglages et touches), porte (titre).
- **22 contrats** de difficulté 1 à 5, ouverts au fil des affaires réglées, dans l'archipel (phare, quatre îles à 340, 950, 1 500 et 2 100 m, trois contrats au large jusqu'à 2 km) et à Port-Ambre (toit du Meridian, grue du port, tour Altaïr). Cibles : drones, blindés (deux balles, accélèrent après la première), petits drones par à-coups, furtifs (œil allumé 1,1 s toutes les 4 s), drone espion à reconnaître, projecteurs, lanternes, paraboles, ballons, bouées dans la houle, vedettes en route, cloches à sonner dans l'ordre. Règles possibles : balles comptées (`ammo`), temps (`time`, arrêté pendant la caméra balle), brume (`fog`), ordre (`order`).
- **Tour Altaïr** (3 contrats : Heures sup, La ronde, Inventaire) : robots de ronde derrière un mur-rideau. Un robot qui voit un corps (cône de 65°, 14 m si la pièce est éclairée, 4,5 m dans le noir, cloisons opaques) s'arrête 0,8 s puis court à l'alarme : il faut l'abattre avant, sinon contrat reporté. Une balle qui frappe à moins de 6 m d'un robot le fait courir aussi. Les plafonniers s'éteignent d'une balle : l'ordre (lumières, isolés, puis le reste) se déduit du plan. Rafales plus fortes avec la difficulté. Échec : contrat reporté sans pénalité. Rejouer une affaire réglée paie la moitié.
- **2 soirs libres** (mer, ville), ouverts dès le début : cibles qui reviennent, sans but ni prime.
- Tir : chute, vent, hausse, souffle, caméra balle au ralenti. Monnaie : éclats.
- Son synthétisé (vagues, vent, nappes, carillons, papier, tampon).

## Touches (AZERTY)

Souris regarder · clic choisir ou tirer · clic droit lunette ou reculer · molette grossissement · A / E hausse · Maj souffle · Q / D se décaler · Espace passer la caméra balle · F finir un soir libre · Échap pause ou reculer. Manette Xbox native (`src/core/input.js`).

## Fichiers

```
index.html  style.css (DA papier)
src/main.js            boucle, bureau, missions, tir, robots (stepRobot, watch, alert)
src/data.js            îles, postes de tir, contrats, prix, équipements
src/core/              ballistics (pur), save, input, audio, util
src/world/             office, papers (feuilles), terrain (pur), isles, lighthouse, ambient, cityplan (pur), city, atmosphere, tex,
                       officeplan (pur : tour Altaïr, rondes, regard, plans, safeOrder), altair (dessin de la tour)
src/game/              targets-logic (pur), models
src/ui/ui.js           écrans, réglages, HUD
test/logic.mjs         node test/logic.mjs
```

## Fiche technique

- **Scènes** : bureau, archipel, ville ; une seule rendue. Archipel et ville sont construits à la première visite, derrière le fondu.
- **Distances** : `data-lod="16"` obligatoire. `quality.js` masque tout au-delà de 240 m x `data-lod` x portée (courte 0,6) en Bas et y borne le brouillard ; avec 16, 3 840 m (2 304 m en portée courte ; Île du Large à 2 100 m, bord à 2 215 m). Plaques des cloches sans brouillard. Brouillard du jeu 700 à 4 200 m. Cibles et modèles tenus en main : `userData.noLod`.
- **Atelier** (`UPG`, `stats(upg)` dans `data.js` ; niveau 0 à 3 ou 4) : canon 620 à 950 m/s, lunette x8 à x20, pied (balancement 100 à 30 %), crosse (recul 100 à 20 %), culasse (1,35 à 0,6 s), chargeur (4 à 12, rechargement automatique 2,6 s), munitions (vent 100 à 55 %), silencieux (alerte 10 à 0 s), souffle (5 à 14 s), télémétrie (1 distance au mètre, 2 hausse automatique, 3 losange d'avance), vent (cercle : 60, 80, 100 % du vent). Chaque niveau se voit sur le fusil sauf le souffle.
- **Caméra** : champ 62° par défaut (réglable 50 à 85), `near` 0,06 (1 dans la lunette). Lunette : 2·atan(tan 31° / grossissement), x3 à x8 (x20 équipé). Réticule en milliradians.
- **Bureau** : pièce 9 x 7,2 x 3,2 m, œil à 1,66 m ; vues dans `office.views` (titre, regard, tableau à 2,75 m champ 46°, établi, carnet). Boutons DOM calés sur les feuilles (`#pins`), donc souris, clavier et manette. L'heure du bureau avance avec les affaires réglées.
- **Postes** (`PERCHES`) : phare (galerie, rayon 5,6, œil 48,66), toit (garde-corps, œil 58,86), grue (œil 51,66, regarde vers le sud).
- **Ville** : `cityplan.js` donne la liste unique des bâtiments (dessin, balles, télémètre, tests) ; pâtés de 56 m ; `K.cityOfTypes` zones de 120 m. Les cibles urbaines sont choisies parmi les places vues de tout le poste.
- **Balistique** : traînée linéaire K = 0,15 (forme exacte, portée limite v0/K : 4,1 km au canon de base), 620 à 950 m/s. À 2 100 m : 4,7 s de vol et 88 m de chute au canon de base, 2,7 s et 31 m au canon match. Hausse par point fixe (`zeroAngle`), réglable de 50 à 2 500 m ; télémètre jusqu'à 2 600 m ; `solveShot` suit la balle 9 s. Le vent agit sur la balle avec un facteur `WIND_FEEL` = 2,2 (`main.js`) pour garder la dérive de l'ancienne traînée. Tir résolu d'avance, la caméra balle rejoue la solution.
- **Tour Altaïr** (`officeplan.js`) : 30 x 22 m, 13 étages de 3,6 m, à (0, -336), façade vitrée au sud face au toit (314 m). Pièces W, M, E côté façade, couloir devant le noyau, cloisons à x = ±5. Étages 5 à 12 visibles du toit (pâtés devant forcés en immeubles bas, `cityplan.js`). Boîtes `ALTAIR_BOXES` ajoutées aux murs de la ville (`CITY_BOXES`) : balles, télémètre et regard des robots. Robot : sphère de 0,42 m à 1,25 m du sol, marche 1,1 m/s, course 3,4 m/s. Le regard n'est évalué que sans balle en vol ni caméra balle (les tirs sont résolus d'avance) ; une course remplace `at` à partir de l'horloge du robot. Plans dans `PLANS` ; `safeOrder` (test) prouve qu'un ordre sans alarme existe et qu'aucun plan ne se fait sans éteindre une lumière.
- **Réglages** : le carnet écrit `Q` de `assets/quality.js` (mêmes options que le site) et `save.opt`.
- **Sauvegarde** : `crepuscule:v1` (éclats, niveaux d'équipement, finition, contrats réglés, réglages). Anciennes pièces uniques (`true`) converties au niveau `old` de `UPG`, `bipied` devenu `pied`.
- **Tableau** : 6 x 4 feuilles de 0,36 x 0,48 m (`SHEET_W`, `SHEET_H` dans `office.js`), soit 22 contrats et 2 soirs libres ; plein.
- **Mesures (2026-12-01, Radeon R7 M460, 1536 x 900 à 125 %)** : 60 images/s en Bas, 59 à 60 en Moyen, 56 à 60 en Haut (bureau, îles, au large, ville, brume), lunette comprise, hors à-coups. Échelle de résolution 0,55 à 1. Ville : jusqu'à 639 appels et 616 000 triangles. Un blocage de 10,5 s vu une seule fois, au premier contrat après un démarrage de Chrome, cause non établie. `accept` dessine toute la scène hors champ compris derrière le fondu (shaders et tampons prêts avant le premier regard).
- **Mesures (2026-12-02, `data-lod` 16, Chrome de test, 1536 x 864 à 125 %)** : 58 à 60 images/s en Bas, Moyen et Haut sur la tour Altaïr (vue large et lunette x16), Inventaire x10, Île du Large (x1 et x20), Veille x12. Le premier contrat lancé après le chargement a bloqué une fois (plusieurs secondes, cause non établie, comme le blocage déjà noté ci-dessus).
- Hook local : `globalThis.__crep` (bloc `[local]`).
