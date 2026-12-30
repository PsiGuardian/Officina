# PUGILATUS MAGNA VII · MOTUS

Accès par MAGNA → PUGILATUS · VII · MOTUS. Les deux modèles proviennent du catalogue MULTITUDO inchangé. Le mode VII ajoute une trajectoire debout au solveur de contacts V. Les prises et les essais de chute utilisent encore la trajectoire V. Les modes historiques restent disponibles.

## Lecture

1. Choisir les deux acteurs, une garde et un geste. La jambe gauche est en avant. Sélectionner la main gauche pour un jab et la droite pour un cross.
2. Choisir la distance ou demander une suggestion. L’approche, le retrait et l’esquive peuvent changer la portée effective. Le bouton de distance ne garantit aucune touche.
3. Choisir le ralenti pour inspecter les appuis. Le curseur parcourt 33 poses. Une combinaison change automatiquement de technique et de côté en passant par la garde commune. Revenir au geste sélectionné pour boucler une seule frappe.

## Couverture

| ID | Fonction |
| --- | --- |
| MOT-01 | Quatre profils de garde, boxe anglaise, kick-boxing, sanda et MMA. |
| MOT-02–03 | Flexion des doigts selon la phase et orientation du poignet sur l’axe de l’avant-bras. |
| MOT-04–05 | Décalage de la rotation du bassin et des épaules, torsion répartie sur la colonne et contre-rotation cervicale. |
| MOT-06–07 | Transfert latéral et longitudinal, appuis décalés, compensation de la cheville et pivot autour de l’avant-pied. |
| MOT-08 | Pas glissé en entrée ou en sortie et retrait de B. |
| MOT-09–10 | Mise en charge, accélération, extension à la pose 16 puis retour à la garde à 32. |
| MOT-11 | Jab–cross, ajout du crochet ou du middle kick. |
| MOT-12 | Déport de la tête par déplacement du tronc et flexion de la garde. |
| MOT-13 | Réaction amortie de B selon le chevauchement brut de l’effecteur avec les capsules adverses à la pose 16. Une parade peut déclencher une réaction. |
| MOT-14 | Longueurs de bras et de jambes, largeur, hauteur de la cible et garde issues des deux squelettes. |
| MOT-15 | Comparaison à caméra fixe, cache des poses du seul geste courant et lecture synchronisée sur requestAnimationFrame. |

Ces courbes sont des hypothèses d’animation. La mesure de marge est statique. Elle ne prouve pas l’équilibre dynamique. Les amplitudes peuvent produire des pénétrations ou des glissements. Les coups au sol, les sauts et les tours complets restent des approximations debout. Les réactions ne prédisent aucune blessure.

## Tests

Depuis la racine du dépôt, avec Node et Playwright Python installé avec Chromium

    node magna/biomechanica/contacts.test.mjs
    node magna/biomechanica/motus.test.mjs
    python3 magna/biomechanica/verify.py

Le test WebGL chronomètre la préparation puis la relecture des 33 poses du middle kick droit à 1,03 m, hors rendu et chargement. Les chiffres varient selon la machine. Le test vérifie les huit personnages au LOD 2 et les cinq niveaux pour le couple HUM-005 et HUM-002. L’option SNAPSHOT écrit une capture.

## Protocole vidéo VI et VII

Même studio, HUM-005 à droite et HUM-002 à gauche, LOD 2, caméra à 1,18 radian d’azimut et 0,07 d’élévation. Captures PNG du canevas WebGL. Jab gauche à 0,99 m, cross droit à 0,94 m avec esquive en VII, middle kick droit à 1,03 m. Chaque série comprend les poses 0 à 32 avec sept images de pause supplémentaires à l’extension. Le montage au ralenti n’est pas un test de cadence.
