# PUGILATUS MAGNA XI · CINEMATICA

Atelier candidat indépendant de GEOMETRIA X, qui reste intact. Il n'active ni apprentissage ni runtime de combat du jeu. Tous les HUM utilisent les mêmes captures et le même adaptateur, sans nouvelle géométrie GLB.

## Provenance
- Carnegie Mellon University Graphics Lab Motion Capture Database, NSF Grant 0196217. https://mocap.cs.cmu.edu/ — corpus déclaré libre pour tous usages.
- https://mocap.cs.cmu.edu/search.php?subjectnumber=135 : 135_04 Front Kick ; 135_07 Mawashigeri ; 135_11 Yokogeri.
- https://mocap.cs.cmu.edu/search.php?subjectnumber=76 : 76_01 recul/reprise, 76_02 recul/feintes, 76_04 garde.
- Conversion MotionBuilder BVH Bruce Hahne (2010), miroir https://github.com/Shriinivas/cmubvh ; fichier READMEFIRST.txt. Attribution conservée. Frame de calibration 0 exclue.
- Les fichiers JSON contiennent des extraits de captures, pas des animations EA Sports ni des poses générées de toutes pièces. Les SHA-256 des fichiers BVH sources se trouvent dans clips.json et les métadonnées individuelles. Extraction à 60 images/s depuis 120 Hz, horodatage réel.
- Pour régénérer, placer les BVH décompressés de la source dans ce dossier puis exécuter `python export.py` (NumPy, SciPy). L'extracteur ne modifie pas les fichiers BVH.

## Méthode
Conversions FK source (quaternions globaux), normalisation par longueur de jambe et orientation du départ, retarget parent-first sur le rig HUM 163 articulations. Les os auxiliaires conservent leurs rotations de liaison. Les rotations sont interpolées par SLERP. La translation mesurée du bassin est conservée à l'échelle, puis corrigée horizontalement avec les deux chevilles selon la probabilité d'appui, verticalement avec des repères sous les pieds. Il ne s'agit pas d'une mesure de forces ou d'un contrôle dynamique du centre de masse.
Le témoin est statique, en garde issue de 76_04, disposé horizontalement selon la trajectoire mesurée près du sommet. Pas de correction du pied pour toucher le témoin. Sphère de 10 cm autour d'un centre de tête estimé : écart indicatif, pas une détection colisive, ni une vérité anatomique. Le bouton Repère haut affiche l'image choisie près du sommet pour cette comparaison ; Apogée brute revient à la hauteur maximale originale du pied. La flexion des doigts est synthétique et désactivable.
La série de déplacements n'est pas un moteur de locomotion interactif, et les coups de karaté ne suffisent pas à couvrir le kickboxing ou le MMA. Les répétitions ne rebouclent pas brutalement : chaque démonstration s'arrête sur sa dernière image. Les enchaînements enregistrés sont conservés sans raccord artificiel ; la galerie passe simplement à la capture suivante.

## Qualification
Six variantes × huit combattants, tous en LOD 2, partenaire HUM-002 : 48 essais WebGL sans erreur JS, mesures exportées. Écarts non nuls conservés, aucune validation humaine présumée. Les modèles présentent encore des limites de skinning et la garde du témoin n'est pas une réaction au contact. Valider artistiquement les coupes, appuis, vitesse, posture et transitions avant intégration au jeu.

## Méthodologies à approfondir
- Daniel Holden, Motion Matching, MIT : https://github.com/orangeduck/Motion-Matching (choix des poses selon trajectoire, appuis/vitesse; aucun code importé).
- Godot AnimationTree : https://docs.godotengine.org/en/stable/classes/class_animationtree.html (blends, root motion et machines à états).
- Sakuga Engine : https://github.com/NoisyChain/Sakuga-Engine (architecture de jeu de combat, non une banque mocap MMA).
- EA UFC 5 : https://www.ea.com/games/ufc/ufc-5/features/authentic-gameplay (référence publique de qualité, diversité de frappes et réactions; aucun actif récupéré).
- Vidéo fournie : https://www.youtube.com/watch?v=NI0_3Xdft9U (page identifiée, lecture non disponible pendant l'examen).
