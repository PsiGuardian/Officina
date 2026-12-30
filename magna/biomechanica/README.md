# Intégration dans OFFICINA

Ouvrir MAGNA puis PUGILATUS III–V. Choisir Charger HUM-005 du jeu pour ouvrir le LOD2 de la distribution. Le SHA-256 est vérifié avant association au squelette. La sélection manuelle du même GLB reste disponible. Le module utilise Three.js de MULTITUDO. Les instructions ZIP ci-dessous concernent la distribution historique.

# BIOMECHANICA III · HUM-005 IV.7
Dans OFFICINA, ouvrir MAGNA puis BIOMECHANICA. Pour le paquet autonome, lancer depuis la racine du ZIP extrait la commande suivante.

    python3 -m http.server 8080 --bind 127.0.0.1

Ouvrir http://127.0.0.1:8080/pack/magna/biomechanica/ puis choisir le GLB livré dans iv7 pour afficher la surface. Le lien Retour à MAGNA concerne uniquement OFFICINA. Le GLB reste local. La surface utilise un matériau neutre et conserve le skinning. Le squelette fonctionne sans chargement du maillage.

## Données et limites
Les 163 articulations proviennent du premier skin du LOD2 IV.7. Repère monde en mètres, Y haut et Z avant. r désigne la droite anatomique. Les positions initiales sont mondiales, les quaternions locaux xyzw. Correspondance par noms. Les fichiers de simulation ne remplacent aucun actif IV.8.

- BIO-01 et 02 donnent la hiérarchie et 162 distances parent-enfant. Ces distances incluent les articulations auxiliaires.
- BIO-03 contient quatre bornes choisies pour le prototype, appliquées aux deux côtés. Elles ne constituent pas une mesure de mobilité individuelle.
- BIO-04 et 05 décrivent les rotations des deux clavicules, des épaules et de cinq segments du rachis. Le mouvement scapulaire est approximé par shoulder01.
- BIO-06 et 07 estiment le centre de masse à partir de douze capsules de masses relatives totalisant 1. Les proportions sont des hypothèses de jeu.
- BIO-08 et 09 suivent les pieds et les quatre chaînes à deux segments. La dérive inclut le déplacement volontaire du pied actif. La cible d'un coude ou genou est indirecte via main ou pied. Les poignets et doigts restent dans leur orientation locale de repos.
- BIO-10 estime la marge par distance horizontale aux segments joignant les points bas du pied, avec rayon de 65 mm. Une marge négative invite à revoir la pose. La compensation est un déplacement latéral prédéfini du bassin. Aucun solveur dynamique des chutes.
- BIO-11 indique les intersections géométriques instantanées entre les deux personnages. Numéroter les lignes de données de BIO-07 à partir de zéro. Pas de résolution des pénétrations ni de détection continue.
- BIO-12 et 13 donnent les deux poses synchronisées et les rotations de A. B tient la garde. Les projections et transitions au sol de GEOMETRIA restent des données de conception.
- BIO-14 accepte 33 images numérotées 0 à 32 avec 163 noms uniques par image et coordonnées mondiales en mètres. Utiliser une capture préalablement recalée dans le même repère. Le CSV fourni est synthétique. Le GLB comporte un test de préhension, aucune capture réelle de frappe n'a été validée.
- BIO-15 indique la session. Le bouton d’export crée quinze liens locaux à chaque demande. Refaire l’export après modification.

## Reproduction du paquet
CSV contient une session F001 droite à 84 cm et le bilan de 204 séquences. Le fichier BIO-11 de cette session ne contient que son en-tête si aucune collision ne survient. Le dossier campagne contient les séries détaillées de huit tables variables. Exécuter node pack/campaign.mjs avec Node 20 ou plus depuis un dossier de travail pour les régénérer. Cette commande remplace ces huit CSV locaux. Pour relancer le test WebGL, adapter le chemin du navigateur dans testbio.py et installer Playwright. make.py régénère data.js depuis le GLB et le catalogue GEOMETRIA. Les profils de gestes ont été adaptés à des effecteurs simplifiés. Plusieurs variantes partagent une même courbe. Les 33 échantillons décrivent des phases normalisées sans durée expérimentale.
