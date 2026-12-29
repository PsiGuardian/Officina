# VESTIARIUM I · OFFICINA 0.29.0

Base Officina `951afa9f340193a87962182ed5c1404d09802d19`. Origines des modèles et adaptateurs vérifiés avec arkhe-origins `256aabb42549859a3446a8d3a3f961b8a610fc1398fa75955f74049d6e784ff9`. Aucun GLB modifié ou redistribué.

## Utilisation

Depuis Officina avec les dépendances Three.js et le catalogue local du jeu installés, lancer le serveur.

```sh
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780/vestiarium.html ou le lien VESTIARIUM dans ACTUS ou SPECULUM. Les deux silhouettes acceptent les mêmes recettes. Le changement de silhouette conserve la tenue de l’atelier afin de vérifier les différences de coupe. Le premier chargement reprend la préférence locale de la silhouette initiale si elle existe.

- Choisir une collection, modifier la coupe, les teintes et les accessoires. La teinte de la coiffe pilote aussi les motifs et le sac. Un pantalon long masque les chaussettes. Utiliser un short pour les observer.
- Mémoriser A, modifier la tenue puis échanger A et B pour comparer sur le même personnage. Les boutons de cadrage complètent la caméra orbitale.
- Choisir une animation, régler sa vitesse, suspendre, déplacer le curseur ou avancer par incréments de 1/30 s. Le vent est un paramètre de présentation. Les clips UAL sont lus sans leurs accessoires de gameplay.
- Dans Fiche d’essai, suspendre à la pose à examiner, écrire une note, marquer Conforme ou À revoir. Un avis par silhouette, recette et clip. Revoir la pose rétablit le temps du clip et le vent. L’état transitoire des plis peut différer. Exporter le bilan avant de quitter. Les avis et A/B sont en mémoire de session.
- Exporter une tenue JSON et la réimporter sur une autre silhouette. Équiper dans AUTONOMIA mémorise une préférence par silhouette dans ce navigateur. Revenir dans une scène vide et charger un nouveau personnage. Rétablir la tenue du jeu efface la préférence. Les avatars déjà montés et les données de sauvegarde du jeu ne sont pas modifiés.

## Contrat et qualification

Le port lib/vestiarium.mjs cible les deux modèles vérifiés par SPECULUM. La découpe se fait au repos sur les surfaces partitionnées du GLB. Les sommets de couture interpolent les quatre poids dominants. Le vestiaire réutilise fitGarmentShells, STRATA, les flexions et les modes textiles d’Origins. Les coupes sont préparées au chargement et partagent le squelette. Les vêtements de base, les chaussettes et le bout des chaussures suivent le skinning. Les accessoires rigides sont parentés aux os. Une seule horloge par vue avance le mélangeur et le comportement textile. La sélection est une recette visuelle sans masse ou collision additionnelle.

| ID | Objectif et dépendance | Résultat |
|---|---|---|
| VES-01 | Charger deux avatars et la banque UAL via AUTONOMIA | Empreintes contrôlées, 43 clips par silhouette |
| VES-02 | T-shirt, manches trois quarts et longues via les coques Origins | Coupes et poids testés |
| VES-03 | Short, pantacourt, pantalon | Trois longueurs et poids testés |
| VES-04 | Chaussettes courtes, montantes, de sport | Habillage visuel et combinaisons de superposition |
| VES-05 | Ville, baskets, bottines et retrait des chaussures | Avant-pied lié à la cheville et aux orteils, appui du jeu inchangé |
| VES-06 | Accessoires | Casquette, bonnet, lunettes, sac et montre |
| VES-07 | Couleurs, motifs et veste | Sept recettes, veste ouverte STRATA, uni, rayures et bicolore |
| VES-08 | Contrôle d’animation | Vitesse, pause, pas, cadrages, maillage et squelette |
| VES-09 | Recettes et transfert | Validation stricte des champs, JSON et sélection locale pour les prochaines incarnations |
| VES-10 | Fiche de contrôle | Avis par pose et export JSON, interface à valider sur appareil |
| VES-11 | Échantillonnage croisé | 602 couples tenue et clip sur les deux silhouettes, 1 806 poses et 218 010 témoins de sommets |
| VES-12 | Régression | 71 tests existants et 4 essais supplémentaires avec la pelle et le seau sur avatars habillés |

Pour relancer les contrôles avec les modules Node de Three.js 0.170.0 disponibles dans les deux dépôts, utiliser `OFFICINA_ORIGINS="$(realpath ../arkhe-origins)" npm run vestiarium`. Le test de géométrie Node utilise un substitut de décodage des images et contrôle la finitude de points échantillonnés, les poids, les attaches et la stabilité du nombre de maillages. Le rendu hors ligne emploie des matières de présentation. Les détails de contact, les textures dans WebGL, le rendu mobile et l’absence d’interpénétration pour toutes les poses restent à examiner. Aucun solveur de collision textile supplémentaire.
