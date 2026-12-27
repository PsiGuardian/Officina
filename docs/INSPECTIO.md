# INSPECTIO · Vêtements et marche

OFFICINA 0.2.0 avec Origins 0.1.63-dev.130.27. Distribution initiale ARKHE-OFFICINA-0.2.0.zip, SHA-256 `87c7682eee930c82f80c9cef940cb11ff01444e705be6170682c434495e2892c`.

![Comparaison géométrique des deux avatars et du cycle de marche](inspection.png)

[Rapport JSON et empreintes des trois ressources](audit.json)

## Reproduction

Depuis la racine d’Officina avec Node 24, Python 3, NumPy, Pillow avec Image.Resampling et DejaVu Sans. Le dossier voisin arkhe-origins doit contenir le code, le catalogue et les trois GLB indiqués dans le rapport.

```sh
npm test
node tools/inspect-origins.mjs ../arkhe-origins
python3 tools/plate.py
```

Ouvrir inspection-output/inspection.png. Conserver les fichiers *.local.json en local. Ils contiennent les positions et les triangles. Seuls le rapport synthétique et la planche sont destinés à la revue. Les scripts sont indépendants du serveur et de la boucle du jeu.

## Lecture des résultats

Les deux adultes de 30 ans exécutent la même action errer, étape move. Le sélecteur d’Origins choisit Walk_Loop dans les deux cas, avec 195 pistes sur environ 1,33 s. Les modèles ne contiennent aucun clip intégré. Les quatre vues de profil échantillonnent le temps du clip avec le mélangeur Three.js. Les corrections procédurales du jeu et les contacts physiques ne sont pas exécutés.

En pose initiale, les tableaux complets de positions de chaque partie vestimentaire sont identiques à celui de la peau pour le même avatar. Les triangles utilisés diffèrent. Le haut et la peau emploient 121 indices communs chez le modèle féminin et 100 chez le masculin. Le pantalon et les chaussures n’en partagent aucun avec la peau. Ce comptage ne mesure ni épaisseur ni pénétration. Les coques ajustées sont produites par fitGarmentShells. La colonne « Habits seuls » permet de voir leur silhouette.

## Critères de la prochaine comparaison

- Origins, vêtements. Comparer source et coques avec textures et caméra fixe. Examiner col, manches, ceinture et genoux pendant la flexion. Relever les traversées et les ouvertures indésirables avant de modifier la coupe.
- Origins, locomotion. Tracer le clip actif, ses poids et les corrections du bassin et des pieds au rendu. Comparer à vitesse égale avec le cycle brut avant d’attribuer la ressemblance au sélecteur.
- OFFICINA, contrôle. Conserver la version et les empreintes avec chaque planche. La projection orthographique est recadrée par vue et ne valide ni le glissement au sol ni le rendu WebGL final.
