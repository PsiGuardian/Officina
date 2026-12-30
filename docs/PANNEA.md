# VESTIARIUM V · PANNEA — OFFICINA 0.33.0

Base du patch Officina `67794827e773c65052ca65ecf6bb882a0091b0b5`. Origines des ressources contrôlées dans le catalogue arkhe-origins `256aabb42549859a3446a8d3a3f961b8a610fc1398fa75955f74049d6e784ff9`. Aucun remplacement de GLB dans le jeu.

## Essayer et partager

Depuis le dépôt OFFICINA, lancer `node serve.mjs 8780`. Relier le dossier du jeu via le panneau de raccordement si nécessaire. Pour démarrer directement en mode allégé, utiliser `OFFICINA_AUTONOMIA=1 OFFICINA_ORIGINS=/chemin/vers/arkhe-origins node serve.mjs 8780`.

Ouvrir [Créer ma tenue](http://127.0.0.1:8780/vestiarium.html?joueur=1). Choisir Canopée ou Fjord, changer la silhouette, ajuster les volumes et sélectionner Haut, Bas ou Veste ouverte. Glisser les panneaux verticalement ou utiliser les curseurs. Comparer les contours en mm et regarder le mouvement en marche et pendant une roulade. Dans [l’atelier complet](http://127.0.0.1:8780/vestiarium.html), isoler les couches et examiner les intersections.

La collection enregistre 50 tenues au maximum par navigateur et origine, y compris les réglages corporels. Exporter le JSON avant de vider le stockage. Importer une recette vestiarium/1 pour reprendre les retouches. Le SVG est un dessin de contrôle. Le GLB embarque un seul mouvement. La vue joueur partage le même éditeur et ne constitue ni une barrière d’accès ni un nouveau menu dans le jeu.

## Registre

Chaque ligne indique la dépendance et le contrôle attendu. OFFICINA porte ces adaptations des deux modèles UAL. La géométrie de référence, les poids et la présentation animée proviennent d’Origins. Aucun moteur ni vendor modifié.

| ID | Réalisation et critère | État |
|---|---|---|
| PAN-01 | Mannequin DRAPERIA redimensionnable, retour aux sommets de référence sans cumul | Implémenté sur F et M |
| PAN-02 | Sections horizontales du buste, de la taille et du bassin, contours croissants au grossissement testé | Qualifié sur les deux bases |
| PAN-03 | Patrons SVG cotés, séparation des faces et des manches, glissement borné | Implémenté, projection orthographique |
| PAN-04 | Retouche en pose de référence avec conservation de la profondeur et des poids de peau | Qualifié sur les tenues testées |
| PAN-05 | Arêtes communes détectées avant déformation, déplacement partagé des doublons UV et raccord des longueurs | Implémenté sur la topologie fournie |
| PAN-06 | Doublure GLB de 1 à 4 mm avec retournement des faces et fermeture des bords libres, 0 conserve les revers | Aller-retour à 0 et 3 mm |
| PAN-07 | Encolure réglable sur le devant, styles du haut conservés | Implémenté |
| PAN-08 | Manches articulées par le squelette partagé et variation du poignet | Essayage Fjord |
| PAN-09 | Panneaux avant et arrière par jambe, genoux et bas réglables | Essayages pantalon et bermuda |
| PAN-10 | Largeur visuelle de ceinture, fermetures existantes de chemise et blouson | Visuel, sans mécanisme mobile |
| PAN-11 | Hauteur de semelle et réemploi des empeignes CALCEAMENTA | Essayage bottes Fjord |
| PAN-12 | Réutilisation des plis, de la flexion et du flottement pilotés par kit.tick | Partiel, pas de calcul de tension par couture |
| PAN-13 | Conservation du contrôle DRAPERIA et des corrections locales sur tenue assemblée | Partiel, diagnostic échantillonné |
| PAN-14 | Export de pièce ou ensemble, squelette et clip, relecture GLTFLoader | Qualifié sur la marche |
| PAN-15 | Matrice de poses, mesure de coût, persistance et non-régression | Qualifié sous Node, rendu WebGL et Android à vérifier |

## Contrats et limites

Les curseurs sont des paramètres locaux de coupe. Les contours mesurés sur le maillage de référence ne sont pas des mesures médicales. Les panneaux découlent du maillage existant. Leur échelle graphique varie par pièce. Ils ne constituent pas un patron de confection à imprimer et ne permettent pas de coudre des contours libres. La doublure à l’export ne garantit pas l’absence d’auto-intersections.

Le fichier GLB contient les pièces déformables visibles, sans corps, accessoires rigides, textures détaillées ni simulation des plis. Les couleurs sont approximées par sommet. Le squelette reste spécifique au modèle. Utiliser le JSON pour changer de mannequin. Aucune inscription automatique dans le catalogue du jeu.

## Reproduire les contrôles

Lancer `DRAPERIA_BENCH=1 OFFICINA_ORIGINS=/chemin/vers/arkhe-origins npm run vestiarium`. Sans la variable OFFICINA_ORIGINS, les deux tests d’intégration sont ignorés.

8 tests réussis, 2 silhouettes × 15 tenues × 43 animations × 3 phases, soit 3 870 poses et 395 772 observations échantillonnées. Le haut Fjord rechargé à 48 % de Walk_Loop respecte un écart inférieur à 0,1 mm pour un sommet extérieur sur 17, avec et sans doublure de 3 mm. Ce contrôle compare les positions animées du même vêtement. Il ne mesure pas la pénétration dans le corps.

Au 95e centile, kit.tick seul prend environ 0,015 ms sur F et 0,009 ms sur M lors de cet essai Node, hors changement de tenue, affichage, export et rendu. 73 tests supplémentaires réussis et 82 routes HTTP accessibles en mode allégé. Le test de la collection utilise un DOM simulé.
