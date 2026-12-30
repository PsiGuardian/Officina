# ARKHÉ Origins · HUMANUM IV.8 · MULTITUDO

Ouvrir MULTITUDO depuis l’accueil d’Origins ou d’OFFICINA, ou depuis MAGNA. Le banc est autonome et ne modifie ni sauvegarde, ni comportement des habitants du monde libre. Dans le dossier de l’atelier, Node 24 suffit pour lancer le serveur local.

    node verify.mjs
    node serve.mjs

Ouvrir http://127.0.0.1:8760/ dans un navigateur WebGL 2. Sélectionner la population et utiliser Approche ou Visage. Le mode individuel est coûteux à 250 habitants. Le sélecteur LOD 4 fige la géométrie pour la comparaison. Les fichiers de la livraison autonome sont complets. Sur GitHub les trois gros GLB sont répartis en parties binaires et réassemblés en mémoire par store.mjs. Les empreintes portent sur les GLB complets. Le chargement vérifie la taille et, en contexte sécurisé ou local avec Web Crypto, le SHA-256. Three.js r170 fourni sous licence MIT, transcodeur Basis Universal sous Apache-2.0.

## Contrat et registre

La fonction createCrowd(renderer, scene, config, capacity) est un adaptateur de rendu Three.js. L’application appelante fournit à update les positions en mètres, orientations en radians, identifiants entiers uniques positifs ou nuls, caméra perspective, hauteur en pixels et temps de présentation en millisecondes. Attendre la mise à jour avant le rendu et avant l’appel suivant. Libérer par dispose. Le banc conserve un terrain horizontal et un axe Y vertical. Le monde de jeu garde l’autorité sur les déplacements et les collisions.

| ID | Réalisation | Vérification ou limite |
|---|---|---|
| MUL-01 | Ressources GLTFLoader partagées par niveau | Une lecture de LOD 4 pour la série complète. Aucune fusion des textures entre niveaux différents. |
| MUL-02 | InstancedMesh pour LOD 3 et 4 | Onze primitives par niveau, 18 appels de décor dans le banc. |
| MUL-03 | Palette de 163 os par phase dans une texture flottante | Quatre ou huit phases de repos partagées. Les gros plans ont un rig individuel. |
| MUL-04 | Seuils projetés, hystérésis et masque de transition complémentaire pendant 280 ms | La silhouette peut changer. Le fondu est immédiat en pause. |
| MUL-05 | Frustum et projection conservative des huit coins du volume | Un mur opaque aligné sur X, observateur côté Z positif. Aucun retrait derrière d’autres acteurs. |
| MUL-06 | Sélection des niveaux sous budget et libération des ressources inutiles | Estimation par modèle, hors surcoûts du pilote, poses personnelles et transitions. Priorité au maître même au-delà de la cible. |
| MUL-07 | Anticipation de caméra sur 250 ou 450 ms, maintien de 650 ms | Estimation linéaire selon le déplacement axial. Pas de prédiction du comportement. |
| MUL-08 | 10, 25, 50, 100, 250 instances de HUM-005 | Mesures et captures dans results/. |
| MUL-09 | Profil léger par RAM, cœurs et type de pointeur | Limite de densité de pixels, phases et budget. Vérifié par tests logiques, matériel mobile non testé. |
| MUL-10 | Accès Origins et OFFICINA, adaptateur réutilisable | Intégration dans les ateliers. Le rendu des PNJ en partie reste inchangé. |

## Protocole reproductible

    node --test tests/policy.test.mjs
    CHROME=/chemin/chromium python tests/bench.py
    CHROME=/chemin/chromium python tests/view.py
    node tests/report.cjs

Les scripts de navigateur demandent Playwright Python et Chromium dans un environnement de test isolé. Le rapport utilise sharp. La scène de test est éclairée sans carte d’ombre. Deux images d’échauffement puis sept mesures par variante et population, ordre alterné. Caméra fixe, LOD 4, animation de repos échantillonnée toutes les 125 ms simulées et même décor. La référence utilise les mêmes données IV.7 avec textures partagées, un squelette et onze appels par individu. MULTITUDO combine instanciation, poses partagées et occlusion. Aucun de ces résultats ne constitue une mesure de la partie complète ou de la consommation électrique.

Le temps inclut la mise à jour, le rendu et une lecture synchrone d’un pixel sous Chromium 131 et SwiftShader. Le système est partagé, les séries sont courtes. L’écart RVB est calculé sur la dernière image entière, décor compris. Les silhouettes capturées ne sont pas strictement identiques. À 250 habitants, 451 pixels diffèrent sur 230 400, écart maximal de 64 sur un canal. Les résultats ne démontrent pas la fidélité de toutes les poses. Le maître conserve le fichier IV.6 optimisé et les matériaux de peau et de cornée. La lumière diffère du studio de portrait.
