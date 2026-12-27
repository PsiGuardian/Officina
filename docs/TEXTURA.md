# TEXTURA — cartographie des intersections et diagnostic du corps source

Base Origins : `6c77dc12d4fc9b380d8cec7e5e1e9f8187209f6a32ad23a6a929286e38e519ef`. Les empreintes des trois GLB, de l'adaptateur avant/après et du prédicat MORPHOS figurent dans [TEXTURA.json](TEXTURA.json). Aucun moteur supplémentaire n'est chargé.

![Cartographie des faces de l'entrejambe](TEXTURA-map.png)

Les points sont les centroïdes des triangles en coordonnées locales de référence et ne représentent ni la profondeur ni la position animée de l'intersection.

## Utilisation

Depuis OFFICINA :

```sh
DRAPERIA_MAP=1 node tools/draperia-audit.mjs /chemin/arkhe-origins inspection-output/textura.json BIND A_TPose Crouch_Idle_Loop Sitting_Enter Sprint_Loop Punch_Cross
```

Ouvrir `tools/textura-view.html` dans le navigateur et importer `inspection-output/textura.json`. Choisir l'avatar, l'animation, la phase et la partition. Cliquer sur une face affectée ou sélectionner son identifiant pour afficher les paires de triangles correspondantes. Le mode corps source isole les croisements des surfaces médiales opposées de l'entrejambe. Le rapport cartographique ne contient pas les textures ni les fichiers GLB ; il reste local. Le JSON publié est un extrait agrégé par pose, non un fichier d'import du visualiseur.

```sh
TEXTURA_REPORT=inspection-output/textura.json node --test tests/textura-view.test.mjs
python tools/textura-plate.py inspection-output/textura.json inspection-output/textura-map.png A_TPose 0
```

Le test du visualiseur utilise un double DOM/canvas ; il vérifie import, filtre, inspection et rapports sans intersection. Deux tests réussis, dont le rapport réel. Le navigateur Chromium local était incomplet ; aucune recette visuelle HTML native ou WebGL n'est revendiquée.

## Diagnostic

36 poses par version (2 avatars, pose GLB sans animation BIND, A_TPose animée, 4 phases de chacun des clips accroupi, entrée assise, sprint, frappe du bras). Les couples de faces détectés sont conservés sans échantillonnage supplémentaire dans le rapport local. Le prédicat exact de MORPHOS est réutilisé après présélection spatiale ; les faces presque dégénérées sont explicitement comptées. Les régions sont des bandes anatomiques approximatives sur la pose de référence.

| Avatar | Pantalon / corps source BIND | Pantalon / corps source A_TPose | Corps source / corps source A_TPose |
|---|---:|---:|---:|
| Féminin | 0 paire | 252 paires | 107 paires |
| Masculin | 0 paire | 182 paires | 82 paires |

Le diagnostic corps source compare uniquement des faces de la zone médiale classées de part et d'autre du plan x=0 en pose de référence, en excluant les triangles ayant un sommet coïncident et les paires répétées. Il ne prouve ni une collision de volumes ni une absence globale de traversées du corps. Les intersections apparaissent après application des clips natifs, pas en position de référence non animée. Une limitation de l'épaisseur dans la pose non animée par rayon n'a déplacé aucun sommet : l'essai est rejeté.

## Correction retenue

Bordure de col géométrique de 5 mm maximum par rapport à la base, conservant le contour intérieur, les indices et les poids. 150 sommets extérieurs changent côté féminin, 138 côté masculin. Sur les 36 poses homologues aucune variation des comptes de faces affectées, paires segmentaires, surfaciques ou ponctuelles. Cette preuve ne qualifie pas le rendu texturé ou les ourlets eux-mêmes (exclus du prédicat). Une seconde coupe de manche masculine distale est rejetée après hausse des faces affectées au sprint : 163→166 à 25 %, 128→131 à 50 %, 184→185 à 75 %.

Le travail VES-012 est partiel : la cartographie échantillonnée est exploitable, mais il n'existe pas de certification continue ou volumique. VES-006, VES-007, VES-017, VES-019 demeurent partiels. Priorité scientifique : corriger les croisements de la surface anatomique animée avant de calibrer un modèle textile générique dans HYDROS. Aucun nouveau solveur n'a été ajouté à Origins.
