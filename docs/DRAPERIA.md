# DRAPERIA — qualification géométrique des vêtements animés

Comparaison avant/après sur les deux avatars UAL actifs et la banque UAL1, SHA-256 vérifiés. Base Origins `ad3a7eef90c18a2f5ddd430a58e0a24395788cdd4abfc1a837b2ee0176fbb480`. Le SHA-256 exact de l'adaptateur candidat figure dans [le rapport](DRAPERIA.json).

## Exécution

Depuis OFFICINA, avec Node 24, Three.js et les assets locaux d'Origins :

```sh
node tools/draperia-audit.mjs /chemin/arkhe-origins inspection-output/draperia.json A_TPose Walk_Loop Sitting_Idle_Loop
```

Sans noms de clips, ajouter aussi Sitting_Enter et Crouch_Idle_Loop. `DRAPERIA_SEX=male` ou `female` permet d'isoler un avatar. La scène est minimale : elle n'instancie pas le monde. Les textures ne sont pas décodées. Le prédicat exact de MORPHOS déjà épinglé est réutilisé après présélection spatiale et rejet par signes d'orientation exacts. L'outil ne tourne jamais en jeu.

## Résultat

18 poses échantillonnées par version (pose neutre et 4 phases de marche et de repos assis sur chaque avatar). Comptage des faces extérieures distinctes touchant une partition corporelle originale par segment ou surface, cumulé sur chaque série. Les ourlets qui rejoignent intentionnellement la surface source sont exclus.

| Avatar, vêtement | Pose neutre | Marche (4 phases) | Assise (4 phases) |
|---|---:|---:|---:|
| Féminin, pantalon | 120 → 120 | 554 → 542 | 1078 → 1021 |
| Masculin, pantalon | 94 → 94 | 448 → 448 | 862 → 854 |
| Féminin, haut | 0 → 0 | 226 → 226 | 605 → 605 |
| Masculin, haut | 12 → 12 | 703 → 703 | 882 → 882 |

Chaussures : zéro dans ces poses, aucun changement. Aucun nombre de faces affectées n'augmente entre deux poses homologues. Le nombre de paires de triangles intersectées augmente toutefois de 2 pour le pantalon masculin à 25 % de la marche ; les faces affectées restent identiques. La coupe de manche masculine essayée a été rejetée car elle aggravait les résultats.

Le nombre de faces n'est ni une profondeur, ni un volume de pénétration. Les partitions originales sont un substitut de surface corporelle (aucun corps intégral caché sous les vêtements) ; les intersections entre coques, l'intérieur des solides, les phases intermédiaires, le rendu WebGL, le vent et les déformations physiques ne sont pas certifiés. Jusqu'à 12 exemples de paires sont conservés par vêtement et pose ; le rapport n'est pas une carte exhaustive des contacts. Les tâches VES-006/007/012/017 restent partielles.
