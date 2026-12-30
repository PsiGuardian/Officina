# VESTIARIUM VIII · ADHAESIO

OFFICINA 0.36.0, base `edda90c5509ce0e4bbd64ff7f4f3dc5d43abd45e`. Associer ARKHÉ Origins 0.1.63-dev.130.30 ou une version compatible. Les fichiers d’origine des deux frameworks sont référencés dans `lib/speculum-source.mjs` et dans le document ADHAESIO du jeu. Le montage SPECULUM permet d’essayer un modèle sans lancer le monde du jeu.

## Essayer et corriger une pièce

1. Ouvrir VESTIARIUM, choisir le mannequin UAL, puis créer ou importer un patron libre. Lancer la marche, puis une flexion. Activer **Carte du tissu**. Le bleu désigne les valeurs faibles et le rouge le seuil de l’échelle. Le texte indique la pièce la plus sollicitée et son maximum.
2. Observer l’étirement et la compression des arêtes après correction. Le rouge commence respectivement à 22 % et 35 %. **Contacts** cumule les profondeurs résiduelles échantillonnées sur les appuis, avec un seuil à 10 mm. **Plis** indique le relief proposé avant la dernière correction, plafonné à 4 mm. Ces cartes représentent des déformations et des distances. Elles ne donnent pas une pression en pascals.
3. Dans **04 Intersections**, choisir les deux surfaces, puis **Analyser la pose** ou **Balayer 5 poses**. Comparer les manches à la peau, le pantalon au bas, les couches libres entre elles ou tous les panneaux libres au haut ou à la veste. Les segments mesurent les lignes communes aux triangles des deux surfaces. Leur longueur cumulée diffère d’une profondeur.
4. Sur une pose précise, choisir **Retoucher le patron aux intersections**. L’atelier compare la coupe courante à trois variantes, puis conserve la meilleure qui passe les contrôles. Les repères orange indiquent les ajouts d’aisance sur le patron. **Annuler la retouche** restaure le résultat précédent. L’éditeur permet aussi d’effacer les retouches de la pièce et de les reporter par symétrie.
5. Contrôler plusieurs animations après retouche. Exporter le JSON pour continuer à éditer, le SVG pour revoir le patron et le GLB complet pour le personnage du même modèle dans **Garde-robe**. Le diagnostic coloré est exclu du GLB. Enregistrer la partie pour retrouver le vêtement.

## Registre et critères

Les quinze entrées sont implémentées à la portée décrite. Les résultats ci-dessous délimitent la qualification. Les contraintes de non-traversée globale et de temps réel sur appareils restent ouvertes.

| ID | Responsable et dépendances | Critère contrôlé et limite |
|---|---|---|
| ADH-01 | MORPHOS et Origins, surfaces UAL | Correspondance des triangles orientés au repos et mise à jour des sommets utiles par le squelette. Les quatre exemples illustrés ont tous leurs sommets associés. Le corps est approché par le modèle habillé et les inserts visibles. |
| ADH-02 | HYDROS, 01 | Projeter les sommets contre des faces mobiles et observer les contacts. Respecter les points fixes et les budgets. |
| ADH-03 | HYDROS, 02 | Intercepter un changement de côté dans un triangle mobile. Raser une arête, croiser deux fois ou changer de voisinage peut échapper au test. |
| ADH-04 | HYDROS, 02–03 | Corriger progressivement et mesurer le résidu. Le cas isolé de 50 mm retrouve sa marge en cinq passages avec un plafond de 12 mm. L’adaptateur utilise 9 mm et peut garder une pénétration. |
| ADH-05 | OFFICINA, squelette UAL | Lisser le transfert du buste et répartir le contact de l’épaule entre clavicule, thorax et bras. Vérification des quatre poids et de leur somme. |
| ADH-06 | OFFICINA, 05 | Ajuster la tête de manche à la carrure sans bloquer la couture sur le sommet. Contrôler symétrie, orientation des triangles et continuité des deux flancs. |
| ADH-07 | OFFICINA, 05 | Maintenir la ceinture, partager les influences des cuisses près de la fourche et laisser ses points cousus mobiles. Vérifier la jonction sur les deux morphologies. |
| ADH-08 | OFFICINA, 06–07 | Réserver de l’aisance aux coudes et genoux. Vérifier que le genou opposé n’entraîne pas la jambe. |
| ADH-09 | HYDROS, 04–08 | Cinq balayages des arêtes au-delà de 22 %, groupes cousus solidaires. Pour la tenue témoin, vérifier un écart inférieur à 0,001 mm et un pic d’extension inférieur à 170 % sur les extraits. L’objectif local de 22 % reste dépassé. |
| ADH-10 | HYDROS, 02–03 | Détecter les contacts sommet–face dans une couche et écarter les voisins et les liaisons directes. Recherche tournante sur une fraction des sommets textiles. |
| ADH-11 | HYDROS, 10 | Distinguer et corriger les contacts entre couches. Le compteur dédié est actif sur les deux mannequins. |
| ADH-12 | HYDROS, 09 | Faire émerger du relief à partir du raccourcissement local, des normales et du voisinage. Contrôle du plafond et de l’absence de pli sous translation uniforme. Modèle géométrique de flambage sans calibration expérimentale. |
| ADH-13 | OFFICINA, 09–12 | Quatre cartes, légende et mesures par pas. Vérifier que les octets du GLB restent identiques avec la carte active. |
| ADH-14 | OFFICINA, 13 et scanner SPECULUM | Accepter une baisse stricte vérifiée sur la paire observée, pouvoir rejeter toutes les variantes et annuler. Une amélioration sur une pose ne prédit pas les suivantes. |
| ADH-15 | OFFICINA et Origins, 01–14 | Essais UAL, transfert, sauvegarde, temps de pas et deux planches. Contrôle WebGL et GPU sur ordinateur et Android à compléter. |

La correspondance de MORPHOS 1.2.0-alpha.59 est épinglée à `b827c1b6b2c75ed6b30f4e6c4a7a229d4c01d6d4`. Les deux modules de HYDROS 1.5.27 sont épinglés à `79ce7251fbf2011cbe9dcbe9ebe7f3ee9e067c1b`. Les anciens modules de mise à plat et de relaxation initiale conservent leurs révisions. Le jeu et l’atelier emploient le même adaptateur de simulation. Le temps est fourni par l’hôte.

### Contrat de retouche

La propriété facultative `relief` d’une pièce contient au plus huit triplets de coordonnées du patron et d’aisance en millimètres. La correction est répartie selon un noyau de rayon 105 unités du patron avec un cumul limité à 24 mm. Les intersections détaillées disponibles, au plus 500, sont regroupées par cellules de 100 unités. La variante ajoute 4, 9 ou 16 mm autour du barycentre pondéré par longueur de la cellule principale de chacune des deux pièces les plus touchées. La courbe de découpe 2D reste éditable et l’aisance est appliquée lors de la projection 3D.

Les variantes sont replacées sur la même pose avec réinitialisation et un pas de 1/30 s. La sélection exige les mêmes effectifs de faces, moins de longueur d’intersection, sans hausse du nombre de segments, du nombre de recouvrements coplanaires ou de leur aire. Si la dynamique de référence existe, la variante doit fournir des mesures sans dépassement de budget. Tolérances supplémentaires de 0,1 mm pour les coutures et de 0,5 point de pourcentage pour l’allongement maximal. Sur le gilet F de la tenue Quotidien à 48 % de marche, deux corrections de 16 mm ont ramené 83 segments et 353,9 mm à 77 segments et 329,4 mm. Sur Fjord M, les trois variantes augmentaient le nombre de segments. Les 159 segments de la coupe initiale ont été conservés. Essais de l’interface avec rendu et transport du worker simulés, géométrie UAL et calcul d’intersection réels.

## Qualification locale

Sous Node 24, depuis OFFICINA, exécuter `OFFICINA_ORIGINS=/chemin/vers/arkhe-origins DRAPERIA_BENCH=1 npm test`. Sans les modèles, certains tests sont omis. Les essais ciblés comprennent 100 tests d’OFFICINA sans omission, 102 d’Origins, 49 de HYDROS et 10 de MORPHOS. Contrôle HTTP de 97 routes. Les huit créations nouvelles et deux gilets TELA relus dans Three.js ont été rééquipés après sauvegarde et rechargement du monde.

- Non-régression des tenues existantes sur 16 tenues, 43 clips, trois poses et deux mannequins, soit 4 128 poses et 425 958 points échantillonnés.
- Sur la marche à 48 % du banc de régression, gilet contre haut, passage de 344 à 334 mm sur F et de 701 à 681 mm sur M depuis TELA. La retouche ci-dessus utilise son propre pas de stabilisation.
- Sur la marche M à 32 % après un cycle, tenue complète de la planche, le réglage de la coupe pendant ADHAESIO fait passer les intersections des panneaux libres contre le haut de 3,152 à 1,979 m et celles du pantalon contre le bas de 4,765 à 2,358 m. L’étirement maximal passe de 60,5 à 60,9 % après un essai à 87,3 %. Ces mesures intermédiaires comparent deux coupes d’ADHAESIO, pas deux versions publiées.
- La tenue dynamique de référence a dix panneaux et 3 823 sommets. Pour chacun des 43 clips, douze images à 60 Hz à partir de 40 % du clip donnent six pas actifs à 30 Hz. Total de 516 pas avec les deux modèles. Ces extraits ne couvrent pas les clips en entier.

| Mesure sur les extraits | F | M |
|---|---:|---:|
| Pic de déformation relative d’arête TELA | 390,0 % | 391,2 % |
| Pic d’allongement ADHAESIO | 160,5 % | 152,5 % |
| Écart maximal de couture TELA | 1,265 mm | 1,094 mm |
| Écart de couture ADHAESIO | < 0,001 mm | < 0,001 mm |
| Contacts avec les appuis triangulaires | 9 686 | 6 975 |
| Contacts dans une couche / entre couches | 2 099 / 3 406 | 2 195 / 4 413 |
| Franchissements détectés | 4 352 | 3 965 |
| Résidu triangulaire maximal échantillonné avant correction finale des arêtes | 93,25 mm | 77,61 mm |
| Pas ayant atteint un budget de recherche | 10 sur 258 | 8 sur 258 |

Les profondeurs des appuis triangulaires et les mesures de capsules seules de TELA ont des périmètres différents. Aucun des deux indicateurs ne prouve l’absence de traversées. La fourche, les épaules et les flexions profondes demandent encore du travail.

### Temps de calcul

Marche de 300 images à 60 Hz, les 60 premières écartées. Mesures murales par pas actif de l’adaptateur sur un hôte partagé, hors rendu et chargement. Les octets couvrent les indices, attributs et positions de référence des panneaux. Ils excluent le solveur, le squelette et le GPU.

| Création | Sommets | Pas par mannequin | Médiane F / M en ms | 95e centile F / M en ms | Tampons en octets |
|---|---:|---:|---:|---:|---:|
| Gilet | 1 103 | 240 | 6,03 / 4,14 | 13,89 / 9,65 | 95 700 |
| Manches | 1 268 | 240 | 6,95 / 5,56 | 19,09 / 11,75 | 104 928 |
| Pantalon | 1 452 | 240 | 9,44 / 7,13 | 24,85 / 15,18 | 120 000 |
| Ensemble | 3 823 | 120 | 15,41 / 14,48 | 29,59 / 24,33 | 320 628 |

La médiane de l’ensemble sous TELA était de 7,48 / 8,66 ms. Les requêtes triangulaires et les projections supplémentaires augmentent le coût. La préparation des voisinages se fait au changement de tenue. Le budget des requêtes, le sous-échantillonnage tournant et la cadence de 30 Hz au-delà de 2 400 points bornent le travail, sans garantir 60 images par seconde. Les planches externes montrent des sommets animés par Three.js puis rendus dans Blender. La fluidité de la scène WebGL, le stockage navigateur et la charge GPU sur matériel cible restent à qualifier.
