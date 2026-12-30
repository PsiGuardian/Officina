# OFFICINA 0.31.0 · VESTIARIUM III · TEXTILIS

Base du patch OFFICINA `a8c2b87cbc53f72075ee7fc361fee58415722965`. Origines des modèles et des adaptateurs, ARKHÉ Origins `256aabb42549859a3446a8d3a3f961b8a610fc1398fa75955f74049d6e784ff9`. Aucun GLB modifié ou redistribué. Les références de licence et les empreintes des modèles restent dans le catalogue et GLB_MANIFEST d’Origins.

## Essayage

Lancer `node serve.mjs 8780` dans OFFICINA puis ouvrir [VESTIARIUM](http://127.0.0.1:8780/vestiarium.html). Relier le dossier du jeu si demandé.

1. Choisir une silhouette et une tenue. Régler la matière du haut, du bas et de la veste. Les vêtements fermés utilisent la matière de veste.
2. Modifier le grain, les plis et le flottement. Le contrôle d’écart agit sur les panneaux de la veste ouverte. Le zoom Taille facilite la lecture des superpositions.
3. Mémoriser A, changer de modèle ou de tenue puis activer Comparer côte à côte. La référence reste à gauche, le modèle actif à droite. Les deux clips sont synchronisés par fraction de durée. Une animation absente de la référence est signalée. Le second modèle est chargé sur demande et libéré à la fermeture de la comparaison.
4. Choisir une paire de surfaces sur le modèle actif. Analyser la pose, balayer cinq instants ou parcourir tous les clips. La lecture se suspend. Effacer, changer de tenue ou reprendre la lecture interrompt le calcul. Le balayage revient à la longueur de croisement cumulée la plus élevée.
5. Exporter le bilan JSON depuis la fiche d’essai. La liste scans conserve les 500 derniers relevés de la session indépendamment des avis manuels. Les anciennes recettes reçoivent les réglages par défaut. Équiper dans AUTONOMIA réutilise la même recette sur une nouvelle incarnation.

## Registre des travaux

OFFICINA est responsable des adaptations de présentation. Les quinze entrées réutilisent les ports déjà montés sans modification des frameworks.

| ID | Dépendance et critère observable | Qualification |
|---|---|---|
| TEX-01 | Lire les trames d’Origins et choisir coton, denim, laine ou cuir par pièce | Quatre cartes distinctes vérifiées |
| TEX-02 | Afficher le relief via les UV de la source et respecter l’anisotropie disponible | Cartes 128 × 128, WebGL à qualifier |
| TEX-03 | Varier la rugosité avec la pente de la trame | Canal vert et indépendance des textures vérifiés |
| TEX-04 | Renforcer les plis obliques aux coudes et aux genoux sur les modes de flexion existants | Vérifié sur squelette UAL |
| TEX-05 | Synchroniser les normales relatives et chaque cible de déformation | Dimensions et valeurs finies vérifiées |
| TEX-06 | Régler l’amplitude des plis et leur réponse visuelle par tissu | Flexion et désactivation vérifiées |
| TEX-07 | Moduler le flottement piloté par le vent et la marche | Vent et désactivation vérifiés |
| TEX-08 | Conserver une référence articulée du corps sous le haut et le bas | Deux surfaces sources, anatomie indépendante à poursuivre |
| TEX-09 | Adapter les emmanchures et les avant-bras | Croisements de marche réduits sur les deux silhouettes |
| TEX-10 | Régler le dégagement de la veste en fonction des épaules | Croisements en position assise réduits, encore présents |
| TEX-11 | Localiser les segments par zone du patron | Cartographie indicative sur les deux modèles |
| TEX-12 | Balayer cinq poses et revenir au maximum | Essai en environnement simulé |
| TEX-13 | Comparer les personnages et les tenues en phase | Essai A/B F et M en environnement simulé |
| TEX-14 | Conserver les recettes, les réglages et le bilan de mesures | Migration et validation vérifiées, téléchargement navigateur à qualifier |
| TEX-15 | Parcourir les animations et isoler la pose à examiner | 43 clips parcourus à 48 % sur une combinaison, essais de stabilité plus larges |

## Contrats et limites

L’horloge de VESTIARIUM ou d’AUTONOMIA appelle le tick de la tenue. Origins conserve les poids de flexion et les trois modes de flottement. TEXTILIS prépare les plis et leurs normales une fois sur le patron initial, puis applique aux poids des gains artistiques propres à la matière. Les normales de pli sont une approximation linéaire en cas de réglages de coupe extrêmes. Les coefficients visuels ne sont pas des mesures de rigidité physique. La simulation des forces textiles et les collisions continues restent hors de ce module.

Le worker SPECULUM utilise les intersections de triangles MORPHOS. Les sept contrôles couvrent haut et peau visible, bas et jambes, haut et bas, veste et haut, chaussettes et jambes, haut et torse source, bas et jambes source. Le corps source reprend les partitions originales de la combinaison avec leurs poids sur le même squelette. Il sert de gabarit et ne restitue pas une anatomie nue. Les deux contrôles du corps source et ceux de la peau visible ne sont donc pas interchangeables.

Les arêtes communes et les points sont comptés séparément. La localisation par partie du vêtement utilise les coordonnées au repos du premier triangle, sur les détails disponibles, au plus 500 contacts par pose. Une manche peut toucher le pantalon. Les mesures de longueur additionnent des segments entre paires de triangles et ne donnent pas la profondeur de pénétration. Les balayages à 5, 25, 48, 72 et 90 % ou à 48 % de chaque clip utilisent un temps de stabilisation de 0,9 s par pose, sans vitesse de déplacement et avec le vent choisi. Ils ne couvrent pas les images intermédiaires.

## Reproduction

```bash
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
SARTORIA_SCAN=1 npm run vestiarium
node --test tests/{operatio,dexteritas,naturalitas,contactus-motion,corpus,autonomia,incarnatio,registrum,utilitas,play,officina,raccord}.test.mjs
```

Stabilité de 13 tenues × 43 animations × 3 instants × 2 silhouettes, soit 3 354 poses et 342 108 points échantillonnés. Les contrôles géométriques détaillés portent sur une sélection de poses. Comparaison séparée des clips à 48 %, un tick de 1/30 s, avance 2 et vent 1, dans l’ordre marche, assise et accroupissement de SARTORIA.

| Contrôle | F avant → après | M avant → après |
|---|---:|---:|
| Athlétisme, marche, haut et peau visible | 107 → 87 | 50 → 49 |
| Athlétisme, marche, haut et bas | 0 → 0 | 0 → 0 |
| Ville, assise, veste et haut | 108 → 104 | 308 → 228 |
| Ville, assise, haut et bas | 145 → 145 | 70 → 70 |
| Bord de mer, accroupissement, haut et bas | 72 → 72 | 50 → 50 |

Les tests longs conservent l’historique des modes, avec de légères variations possibles, notamment 229 au lieu de 228 pour la veste masculine. Sur le gabarit complet du haut en marche, le test long trouve 427 segments F et 353 M. Le balayage de la tenue Athlétisme M entre haut et bas a isolé Roll avec 188 segments à 48 %. Ces cas restent à traiter. Les commandes de comparaison et de balayage ont été exercées avec les vrais modèles et calculs sous Node, avec interface et worker simulés. Le rendu studio utilise les données de maillage et les trames, avec un éclairage différent. Aucun résultat de performance WebGL ou Android n’est certifié.
