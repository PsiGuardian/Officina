# PUGILATUS MAGNA V · CONTACTUS

Ouvrir MAGNA puis le laboratoire BIOMECHANICA. Choisir V pour activer le nouveau solveur. Les options de préhension et de barrière concernent V. Pour observer une prise, sélectionner un mouvement de bras, l’image 16, puis réduire la distance. La pose est recalculée lors de chaque changement. Pour une comparaison, revenir à Mains libres, Espace libre, Geste seul et 84 cm, puis alterner IV et V.

|Lot|Fonction disponible et limite|
|---|---|
|CNT-01|12 capsules principales, deux paumes et dix capsules digitales par personne. Les doigts sont modélisés de la première à la troisième phalange.|
|CNT-02|Balayage par avancement conservatif sur les segments interpolés entre deux poses brutes. Recherche des traversées absentes aux deux extrémités, avec tolérance de 0,05 mm et 64 itérations. Le balayage signale les cas intermédiaires sans imposer leur résolution. Le partenaire de référence est fixe.|
|CNT-03|Correction de la profondeur sur dix passes au maximum. Les recouvrements résiduels restent visibles.|
|CNT-04|Chevilles d’appui ancrées dans le repère du monde. Les deux pieds de B restent ciblés pendant le recul du bassin.|
|CNT-05|Nouvelle résolution IK du bras ou de la jambe de A et des bras de B. Le retrait axial peut atteindre 34 cm. Il modifie l’allonge du geste.|
|CNT-06|Limiteur de glissement transversal selon le déplacement relatif et le retrait, borné à 28 mm. Approximation cinématique sans loi de frottement complète.|
|CNT-07|Estimation de compression locale bornée à 8 mm. Indicateur uniquement, aucune déformation de la peau.|
|CNT-08|Flexion procédurale des doigts pendant la tentative de prise. Les phalanges partagent une commande.|
|CNT-09|Cible de poignet et classification selon la distance et l’interférence. La liaison ne persiste pas entre deux poses.|
|CNT-10|Cible intérieure au coude, contrôle du côté et de la proximité. L’état établi est un candidat géométrique. Aucun verrou anatomique.|
|CNT-11|Répartition cinématique du retrait et du recul, sans calcul de force d’impact.|
|CNT-12|Marge d'appui des deux personnages dans le rapport. Correction latérale ponctuelle de A. La marge reste statique.|
|CNT-13|Scénario de chute de IV complété par un ressort amorti sur le rachis. Démonstration partielle, sans ragdoll complet.|
|CNT-14|Plan arrière à 19 cm du bassin initial de B ou trois cordes. Déflexion bornée et limitation du recul. Le reste de la cage ne fait pas partie du test.|
|CNT-15|Filtrage par boîtes englobantes, tests géométriques, campagne de poses, charge de rendu WebGL.|

## Utilisation des résultats

Les compteurs de l'écran et les fichiers de session utilisent 12 volumes en IV et 24 en V. Pour comparer à géométrie identique, utiliser CNT-comparatif.csv. La colonne contacts12 réévalue les deux sorties sur les 12 capsules de IV. La colonne contacts24 ajoute les mains aux deux sorties. Chaque couple de capsules est compté à chaque phase où il se recouvre. Les traversées et les recherches indéterminées concernent seulement V, les zéros en IV signifient que ce test est désactivé.

Les trois coordonnées des appuis sont comparées à leur position au repos, en tenant compte de la rotation et de la translation de B. La mesure de A porte sur le pied opposé au côté actif. La colonne retrait_m est la correction de la cible IK, distincte du déplacement de la cheville d'appui. Les temps CPU de sample excluent les mesures externes de comparaison et le rendu. Le taux de rafraîchissement matériel reste à qualifier. Les durées varient avec la charge de la machine.

Le calcul n'est pas une validation médicale ni un calibrage par capture réelle. Les mouvements au sol et aériens restent des fragments dans le repère debout. Le GLB de référence reste inchangé.
