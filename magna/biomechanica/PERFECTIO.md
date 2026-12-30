# PUGILATUS MAGNA IX · PERFECTIO

Dans OFFICINA ou Origins, ouvrir **PUGILATUS · Observer les gestes** depuis l’accueil, ou **IX · PERFECTIO · 22 gestes** depuis MAGNA. Accès direct sur le serveur du dépôt à `/magna/biomechanica/index.html?version=9`. Le sélecteur conserve les versions antérieures et l’accès historique sans paramètre reste en VII. VIII est intégré comme dépendance et reste utilisable séparément.

## Observer un geste

1. Choisir le combattant A, la technique et le côté actif. Le pied avant se règle selon le rôle du membre. Sur un cross du droit, le pied gauche est devant. Sur un jab du droit, le pied droit est devant.
2. Choisir **Lecture**. Le lecteur commence au ralenti × 0,35. **Défilement des 44** passe de gauche à droite, puis au geste suivant jusqu’à la fin du répertoire. Revenir au premier jab gauche pour parcourir les 44 variantes. La boucle simple rejoue uniquement l’étude choisie.
3. Utiliser **Départ**, **Extension**, **Retour**, les touches ← et → pour avancer d’une pose ou Maj avec ces touches pour changer d’étude. Espace commande la lecture en dehors des champs et boutons. Les 33 repères sont numérotés de 0 à 32. Le lecteur résout aussi les quarts de pose pendant la lecture selon la cadence disponible.
4. Activer **Trajet** pour suivre le troisième métacarpien à sa jonction avec le majeur ou la cheville. L’aller apparaît en vert et le rappel en or. Le point blanc suit la pose. Glisser sur la vue pour tourner ou sélectionner l’une des cinq caméras. L’angle conseillé varie selon la technique.
5. Pour regarder sans obstacle, rester en solo. Avec un partenaire, régler sa réaction et la distance. Une distance trop grande peut laisser le geste hors de portée. Les points rouges indiquent des intersections de volumes simplifiés. Le polygone représente l’appui statique estimé.
6. Renseigner **Mon avis sur ce geste** puis exporter les avis en CSV. Le stockage est local au navigateur et au contexte de l’étude. Il peut être temporaire, en particulier lors de l’ouverture d’un fichier local. Exporter avant de fermer ou déplacer le fichier. Les notes ne modifient aucune pose.

## Choix de réalisation

Les tables de réglage sont partagées entre les huit modèles. Les 18 styles sont libres. La sélection « Selon le geste » utilise S01-04 pour la boxe, S02-01 pour les coups de pied de kick-boxing et S03-04 pour le sanda. Les gabarits chargés déterminent les longueurs des deux segments du membre actif. Les temps et les amplitudes sont des réglages d’animation à examiner.

Les variantes de directs distinguent le pas, le recul, la hauteur du poignet et la rotation du tronc. La garde tient compte du dégagement par rapport à l’épaule. Les crochets règlent l’ouverture du coude et le rayon du trajet, avec un déplacement circulaire du pied arrière sur F011. L’uppercut associe flexion préparatoire et chemin ascendant. Pour les jambes, l’orientation du genou est définie dans le plan orthogonal à l’axe hanche-cheville. L’animation sépare la trajectoire de cuisse, la flexion et l’orientation de l’appui. Les jambes ne sont plus interpolées en ligne droite à travers la hanche.

## Reproduire les contrôles

Depuis la racine du dépôt avec Node, Python, Playwright et Chromium.

    node --test magna/biomechanica/*.test.mjs
    BASE=1 OUTPUT=avant.csv python3 magna/biomechanica/verify9.py
    OUTPUT=solo.csv python3 magna/biomechanica/verify9.py
    DUO=1 OUTPUT=duo.csv python3 magna/biomechanica/verify9.py

CHROMIUM permet d’indiquer un exécutable. QUICK=1 limite la campagne à HUM-005. La comparaison de référence VIII reprend les mêmes personnages, styles, côtés et gardes que IX. Le déplacement maximal d’une articulation entre deux repères n’est ni une vitesse ni une mesure clinique. Les 352 études par condition comprennent 8 acteurs × 22 gestes × 2 côtés, 33 poses par étude, au LOD 2. Le test duo associe chaque modèle au partenaire complémentaire (001 avec 008 et ainsi de suite), en protection à 1,10 m. Le contrôle automatique ne couvre pas toutes les paires, distances, vitesses, caméras, gardes ni tous les niveaux de détail.

L’export des mesures utilise les mètres pour les coordonnées, le centimètre pour la distance de réglage et les degrés pour les flexions. Les seuils de la version VIII restent inchangés. La dérive mesure l’orteil des appuis déclarés communs à deux poses. Les écarts de cinématique inverse concernent les cibles calculées de A. Le chevauchement est mesuré entre les capsules des deux personnages. Ces tests discrets ne garantissent pas la précision de la surface de contact, l’absence d’interpénétration des doigts et des vêtements, l’équilibre dynamique ou la validité sportive.

Le lot est limité au studio de combat debout. Aucun score de maîtrise, apprentissage, aléa, fatigue ni écriture de sauvegarde du jeu. La validation visuelle des références reste ouverte.
