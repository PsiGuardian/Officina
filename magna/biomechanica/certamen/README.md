# PUGILATUS MAGNA XIV · CERTAMEN
Module commun OFFICINA / Origins : présentation HUMANUM asservie au temps de PUGNA. Le moteur de combat reste propriétaire des contacts, de la position, de la durée, des règles, de l'IA et des scores. Aucun apprentissage.

## Sources
Les quatre nouvelles séquences sont de la **motricité générique au sol solo**, non de vrais couples de grappling. Captures originales CMU 140_01 (ventre → debout), 140_03 (côté → debout), 140_08 (dos → debout), 90_34 (roulade jambes écartées). Conversion BVH Bruce Hahne/CMU via https://github.com/Shriinivas/cmubvh ; le catalogue contient la SHA-256 de chaque fichier source, les fréquences et les durées. Conditions CMU : https://mocap.cs.cmu.edu/ et https://mocap.cs.cmu.edu/faqs.php. Pas de revente de données brutes. Les séquences ACCAD héritées sont CC BY 3.0. Les captures XI de coups hauts, frontaux et latéraux sont réutilisées, non dupliquées.
The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

## Exécution
- Les huit identités sont indépendantes de la discipline et de la garde. LOD 2 par défaut dans l'arène, empreinte SHA-256 et hiérarchie des 163 os vérifiées par INCARNATIO. Aucun repli silencieux vers les anciens GLB dans le chemin WebGL réel.
- Le temps d'un geste est retimé sur f.progress ; le pic mesuré est à 0,55 (limite de résolution de PUGNA). Le point de contact effectif peut être antérieur. Aucune modification du verdict ni de la mécanique de frappe.
- Le déplacement absolu reste PUGNA ; les poses sont recentrées sur le bassin, motion matching pour les changements d'intention locomotrice, raccord court puis correction IK limitée des pieds. Relâchement si la cible n'est plus accessible. Renouvellement d'appui sur reprise du contact.
- Les chutes, rôles au sol et relevés suivent l'état de combat, avec interpolations de pose et garde contre la pénétration du tapis par points/proxies. Ne pas confondre avec un solveur de collision corps-corps.
- Les gestes sans source exacte (low kick, genou, coude, check, saisies, feintes et grappling) utilisent des proxys visuels clairement signalés dans l'atelier. Les positions fermée, demi-garde, montée, latérale et dos restent à qualifier par captures synchronisées à deux. Ne pas considérer les proxys comme une validation.
- L'atelier permet de sélectionner tous les HUM, les deux gardes, les actions, le ralenti, l'arrêt sur image et les quatre nouvelles captures brutes, de désactiver le verrouillage pour comparaison et d'exporter des avis horodatés en CSV.
- Le joueur sélectionne A/B dans l'arène puis « Recommencer ». L'apparence ne modifie pas l'identité, les pesées ou les statistiques de l'habitant.

La validation géométrique, biomécanique et artistique est distincte de la réussite des tests logiciels.

## Résultats de qualification
Campagne navigateur Chromium/Three.js avec les huit GLB LOD 2 et les deux paires de gants du jeu : 325 poses par rig (2600 total), 22 gestes debout dans les deux gardes, cinq états au sol et les deux rôles, sortie du sol, sérialisation des transformations. Aucune valeur non finie, aucune modification des translations articulaires, aucune modification de l'origine gameplay. Erreur de phase du pic : 0 s sur gestes mesurés. Erreur de pénétration des *proxies* du tapis inférieure à 1e-5 m (pas une preuve de collision de la peau). Le contrôle d'appui comparatif utilise une marche avant synthétique constante 0,55 m/s, 100 images par rig et mode : maximum 23,97 → 0,66 cm ; moyenne inter-rigs 10,83 → 0,015 cm. Ne pas extrapoler aux accélérations, pivots, collisions, contacts corps-corps ou framerate réel. Résultats détaillés dans qualification.csv et qualification.json. Tests Node : six spécifiques XIV et tests de régression PUGNA/ARENA.
