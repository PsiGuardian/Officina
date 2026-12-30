# PUGILATUS MAGNA X · GEOMETRIA — laboratoire de validation
## Utilisation
Ouvrir `magna/biomechanica/index.html` (X par défaut). Le menu « Version du moteur » conserve IX, VIII, VII, V, IV et III. L'objet de ce lot est la démonstration **candidate** de 22 gestes × 2 côtés × 8 squelettes, non l'activation d'un nouveau moteur de mêlée dans la partie.
- « Démontrer les 44 variantes » enchaîne la série pour le combattant sélectionné. Variantes de garde et styles libres, indépendants du personnage.
- Pause, image ±1, quatre repères de phases, vitesse, trajectoire et cinq vues : observer chaque appui sans modifier l'animation.
- Solo : repère de portée calculé sur le point d'étude du rig, ajustable en profondeur (cm). Il est construit à partir de la pose candidate, pas d'une vérité vidéo indépendante.
- Duo : la sélection du geste recherche d’abord un écart de démonstration sans chevauchement supérieur au seuil. « Calibrer la cible théorique » permet de revenir séparément au contact brut. L'écart de départ est recherché à partir de la surface approximative et de la pose de pointe. Les distances sont propres aux deux corps et à la variante. Si la capsule ne peut pas être atteinte dans le plan, une alerte est explicite ; on ne déplace pas le partenaire latéralement pour simuler un succès.
- « Écarter les capsules » cherche à partir de la distance saisie une séparation sur 33 poses entières, jusqu'à 165 cm, avec un seuil numérique de 5 mm. Ce n'est pas une garantie entre poses ni une validation de contact : une garde peut bloquer le geste, une distance sûre peut être hors portée. Aucun raccourcissement artificiel de la jambe. Les contacts bruts restent visibles en rouge.
- « Valider / annoter » : avis global, six critères indépendants, remarque et repère de pose pour chaque critère. L'approbation globale exige six conformités visuelles. Les avis sont locaux au navigateur, à la version et au contexte morphologique/style/côté/partenaire/distance/LOD. Le CSV contient aussi les variantes non encore examinées (352 combinaisons minimales, plus les contextes multiples). Enregistrer avant de vider les données du navigateur.
- « Références vidéo » : liens et statut d'accès ; chargement facultatif d'une vidéo locale. Le nom du fichier et le temps lu à l'enregistrement de l'avis figurent dans le CSV ; la vidéo ne quitte pas le navigateur.
- Catalogue complet : 102 entrées du répertoire d'origine. Les 80 non étudiées dans X sont marquées « ébauche VII », y compris sol, sauts et rotations. Leur prévisualisation VII n'est pas une vraie animation à valider. Les projections et transitions au sol exigent un solveur de couples, un support multi-contact et une campagne distincte. Aucune compétence ni apprentissage n'est activé.

## Méthode et provenance
Les fichiers `references10.csv` et `observations10.csv` séparent les liens pédagogiques nouvellement indexés des observations qualitatives déjà effectuées sur extraits animés/photogrammes. Les valeurs d'angles et de distances du code restent des hypothèses artistiques, non des mesures obtenues sur les combattants. Le flux IWUF de Zhang Kaiyin est resté au chargement ; il n'a pas été analysé image par image pendant ce lot.
- [Gavagan & Sayers, PLOS ONE 2017, DOI 10.1371/journal.pone.0182645](https://doi.org/10.1371/journal.pone.0182645) : étude comparative des circulaires de trois groupes de huit pratiquants experts (muay-thaï, karaté, taekwondo), capture 3D à 500 Hz. Elle justifie de distinguer bassin, cuisse, extension du genou et transfert du corps ; les frappes de l'étude se font sur cible haute, donc pas de transposition quantitative aux low/middle kicks.
- [IWUF / Zhang Kaiyin, circulaires gauche et droite](https://www.youtube.com/watch?v=AzNTEVdfZPM) et [garde/déplacements](https://www.youtube.com/watch?v=b8iW2i6kDkQ) : références de comparaison à examiner.
- [Tony Mack](https://tmackelitetraining.com/tmack-videos) : garde et frappes anglaises ; [Howcast](https://howcast.com/videos/504060-how-to-do-roundhouse-kick-in-kickboxing-muay-thai/) : démonstration de circulaire sur cible.
- Bibliothèques pour la future revue de lutte/sol : [Kodokan / IJF](https://judo.ijf.org/), [UWW Academy](https://academy.uww.org/), [Jean Jacques Machado](https://www.youtube.com/watch?v=XfJvzjJLoGI). Ces références sont indexées, pas encore mesurées.

La courbe X différencie les plans des arcs, utilise les deux longueurs osseuses réelles pour le rayon de la jambe, vise le segment du tibia au lieu de sa cheville sur les circulaires et fournit un contact approximatif adapté au type de geste. Les chemins angulaires continus existants sont conservés comme transport ; les destinations sont remplacées. Les surfaces sont des approximations par points et capsules, pas une intersection exacte du maillage cutané ou du gant.
Aucun résultat numérique ne certifie une technique réelle. La validation requiert plusieurs démonstrations de référence étalonnées (caméra fixe, vue orthogonale, plan de sol, échelle, cadence connue, phases et points articulaires vérifiés), puis une comparaison visuelle indépendante.

## Campagne LOD 2 (candidats, aucune approbation automatique)

Chaque campagne : 352 variantes × 33 poses = 11 616 poses. IX duo utilisait 110 cm fixes et corrigeait la pénétration par retrait du membre ; X duo est la cible théorique, avant application de la séparation discrète. Ces protocoles ne sont donc pas équivalents. Les alertes X restent intentionnellement visibles.

| Mesure | IX solo | X solo | IX duo corrigé | X cible brute |
|---|---:|---:|---:|---:|
| Poses signalées | 0 | 0 | 0 | 3536 |
| Résidu IK maximal (mm) | 0.012 | 0.012 | 0.012 | 0.012 |
| Plus grand pas du genou (mm) | 109.6 | 120.4 | 202.2 | 120.5 |
| Chevauchement maximal (mm) | 0.0 | 0.0 | 0.5 | 190.0 |

Écarts initiaux théoriques X : 59–116 cm dans cette campagne (un partenaire complémentaire par acteur, pas les 64 paires). 304/352 points d'étude à moins de 5 mm de la surface approximative au repère de pointe. Les autres demandent une correction du plan ou de la pose. Même un point proche peut coexister avec un chevauchement ailleurs.

40 tests Node, navigation WebGL, export CSV 352 lignes de couverture (hors en-tête) avec notes par critère, persistance lors d’un changement de technique et lecture du catalogue VII vérifiés. Lecteur autonome LOD 2 testé sans requête réseau.
