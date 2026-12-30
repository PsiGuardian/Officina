# AEQUILIBRIUM IV • laboratoire OFFICINA

Ouvrir MAGNA puis le laboratoire BIOMECHANICA. Choisir la référence III ou la correction IV. Le contour au sol indique la zone d'appui, les points rouges les intersections. Pour comparer une technique, conserver distance, phase et côté. Exemple F033 droite à 84 cm, image 16. Les tests de déséquilibre remplacent le geste par une garde et une perturbation longitudinale. Utiliser le mode IV pour les lancer.

## Registre
|ID|Portée effective|
|---|---|
|01|Enveloppe convexe XZ des empreintes. Quatre coins par pied et seuils verticaux estimés sur IV.7. Distance signée au bord, valeur absente si aucun polygone.|
|02|Transfert latéral progressif avant levée du pied. Masse segmentaire estimée comme en III.|
|03|Décalages X, Y, Z programmés du bassin.|
|04|Contre-rotation répartie sur les cinq segments du rachis.|
|05|Cible de cheville ancrée et correction de l'orientation.|
|06|Pivot autour de la cheville avec amplitude liée à la phase.|
|07|Retrait des éléments levés de l'empreinte et adaptation du timing.|
|08|Scénario de pas automatique selon déplacement prédit, course plafonnée.|
|09|Vitesse et amortissement intégrés à 120 Hz dans les tests de perturbation. Dynamique sagittale réduite.|
|10|Jusqu'à cinq passes de séparation axiale des capsules. Limite de 12 cm.|
|11|Recul positionnel des deux corps. Pas de calcul d'impulsion physique.|
|12|Correction partagée 35/65, partenaire en garde. Le suivi du déplacement n'est pas une simulation de lutte à deux.|
|13|États de chute et relevé avec bascule procédurale. Absence de ragdoll et d'appuis manuels résolus.|
|14|Alignement par translation des 163 repères initiaux et calcul de deux RMS. Le fichier BIO-14 est synthétique. Aucune capture sportive réelle fournie.|
|15|Élimination des paires disjointes en Y ou Z, compteurs WebGL, comparaison chronométrée.|
 
## Mesures
Les poses sont échantillonnées sur 33 phases normalisées. La jambe démarre après un quart de la montée en IV. Le nombre de contacts cumulés dépend donc aussi du temps de présence dans la zone de contact. Un contact désigne une paire de capsules à une image. Distinguer les résultats avant et après correction. La translation globale déplace les pieds de 42 mm au maximum pour A et 78 mm pour B. Les erreurs IK sont mesurées avant cette translation. Les changements de position résiduels peuvent produire du glissement. L'équilibre statique ne prédit pas une chute dynamique.

Les huit premières et huit dernières phases peuvent évoluer différemment entre versions. Le comparateur conserve le même solveur de base et le même filtrage de collisions pour les deux versions. Le mode III est une référence fonctionnelle et les chronométrages ne sont pas ceux du binaire historique. Les timings Node incluent les poses, contacts et polygone, hors WebGL. Les compteurs de rendu décrivent la charge de dessin, pas un temps GPU.

La référence III reste disponible dans le sélecteur. Les exports historiques BIO conservent leur ancienne formule de marge. Employer Exporter les mesures AEQ pour les marges du polygone. L'import de capture requiert les 33 × 163 coordonnées et les mêmes phases. Conserver les animations en vol, retournées et au sol au statut de fragments locaux.
