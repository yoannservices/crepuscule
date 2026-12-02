# Crépuscule

Jeu de tir de précision relaxant, en 3D dans le navigateur. On part d'un bureau au-dessus de la mer : un tableau de contrats, un établi, un carnet. On choisit une feuille, on rejoint une île ou un toit, on tire, on rentre. Aucune cible humaine, aucune scène à pied. Jeu original.

Lancer : servir `web/` (`npx --yes http-server . -p 5180 -c-1 -o`) puis ouvrir `loisirs/crepuscule/index.html`.

État : jouable du début à la fin, pas publié.

## Contenu

- **Bureau** : on regarde autour de soi. Tableau (clic, souris libérée, clic sur une feuille, fiche du contrat, accepter), établi (11 pièces à 3 ou 4 niveaux, 4 finitions), carnet sur le bureau (réglages et touches), porte (titre).
- **16 contrats** de difficulté 1 à 5, ouverts au fil des affaires réglées, dans l'archipel (phare, trois îles à 340, 540 et 780 m, deux contrats au large) et à Port-Ambre (toit du Meridian, grue du port). Cibles : drones, blindés (deux balles, accélèrent après la première), petits drones par à-coups, furtifs (œil allumé 1,1 s toutes les 4 s), drone espion à reconnaître, projecteurs, lanternes, paraboles, ballons, bouées dans la houle, vedettes en route, cloches à sonner dans l'ordre. Règles possibles : balles comptées (`ammo`), temps (`time`, arrêté pendant la caméra balle), brume (`fog`), ordre (`order`). Rafales plus fortes avec la difficulté. Échec : contrat reporté sans pénalité. Rejouer une affaire réglée paie la moitié.
- **2 soirs libres** (mer, ville), ouverts dès le début : cibles qui reviennent, sans but ni prime.
- Tir : chute, vent, hausse, souffle, caméra balle au ralenti. Monnaie : éclats.
- Son synthétisé (vagues, vent, nappes, carillons, papier, tampon).

## Touches (AZERTY)

Souris regarder · clic choisir ou tirer · clic droit lunette ou reculer · molette grossissement · A / E hausse · Maj souffle · Q / D se décaler · Espace passer la caméra balle · F finir un soir libre · Échap pause ou reculer. Manette Xbox native (`src/core/input.js`).

## Fichiers

```
index.html  style.css (DA papier)
src/main.js            boucle, bureau, missions, tir
src/data.js            îles, postes de tir, contrats, prix, équipements
src/core/              ballistics (pur), save, input, audio, util
src/world/             office, papers (feuilles), terrain (pur), isles, lighthouse, ambient, cityplan (pur), city, atmosphere, tex
src/game/              targets-logic (pur), models
src/ui/ui.js           écrans, réglages, HUD
test/logic.mjs         node test/logic.mjs
```

## Fiche technique

- **Scènes** : bureau, archipel, ville ; une seule rendue. Archipel et ville sont construits à la première visite, derrière le fondu.
- **Distances** : `data-lod="6"` obligatoire. `quality.js` masque tout au-delà de 240 m x `data-lod` en Bas ; avec 6, 1440 m. Cibles et modèles tenus en main : `userData.noLod`.
- **Atelier** (`UPG`, `stats(upg)` dans `data.js` ; niveau 0 à 3 ou 4) : canon 620 à 950 m/s, lunette x8 à x20, pied (balancement 100 à 30 %), crosse (recul 100 à 20 %), culasse (1,35 à 0,6 s), chargeur (4 à 12, rechargement automatique 2,6 s), munitions (vent 100 à 55 %), silencieux (alerte 10 à 0 s), souffle (5 à 14 s), télémétrie (1 distance au mètre, 2 hausse automatique, 3 losange d'avance), vent (cercle : 60, 80, 100 % du vent). Chaque niveau se voit sur le fusil sauf le souffle.
- **Caméra** : champ 62° par défaut (réglable 50 à 85), `near` 0,06 (1 dans la lunette). Lunette : 2·atan(tan 31° / grossissement), x3 à x8 (x20 équipé). Réticule en milliradians.
- **Bureau** : pièce 9 x 7,2 x 3,2 m, œil à 1,66 m ; vues dans `office.views` (titre, regard, tableau à 2,75 m champ 46°, établi, carnet). Boutons DOM calés sur les feuilles (`#pins`), donc souris, clavier et manette. L'heure du bureau avance avec les affaires réglées.
- **Postes** (`PERCHES`) : phare (galerie, rayon 5,6, œil 48,66), toit (garde-corps, œil 58,86), grue (œil 51,66, regarde vers le sud).
- **Ville** : `cityplan.js` donne la liste unique des bâtiments (dessin, balles, télémètre, tests) ; pâtés de 56 m ; `K.cityOfTypes` zones de 120 m. Les cibles urbaines sont choisies parmi les places vues de tout le poste.
- **Balistique** : traînée linéaire K = 0,3 (forme exacte), 620 à 950 m/s. Tir résolu d'avance (`solveShot`), la caméra balle rejoue la solution.
- **Réglages** : le carnet écrit `Q` de `assets/quality.js` (mêmes options que le site) et `save.opt`.
- **Sauvegarde** : `crepuscule:v1` (éclats, niveaux d'équipement, finition, contrats réglés, réglages). Anciennes pièces uniques (`true`) converties au niveau `old` de `UPG`, `bipied` devenu `pied`.
- **Tableau** : 6 x 3 feuilles (`SHEET_W`, `SHEET_H` dans `office.js`), soit 16 contrats et 2 soirs libres ; plein.
- **Mesures (2026-12-01, Radeon R7 M460, 1536 x 900 à 125 %)** : 60 images/s en Bas, 59 à 60 en Moyen, 56 à 60 en Haut (bureau, îles, au large, ville, brume), lunette comprise, hors à-coups. Échelle de résolution 0,55 à 1. Ville : jusqu'à 639 appels et 616 000 triangles. Un blocage de 10,5 s vu une seule fois, au premier contrat après un démarrage de Chrome, cause non établie. `accept` dessine toute la scène hors champ compris derrière le fondu (shaders et tampons prêts avant le premier regard).
- Hook local : `globalThis.__crep` (bloc `[local]`).
