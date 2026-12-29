# REGISTRUM GLB IV · INCARNATIO
Bases compatibles
- PsiGuardian/arkhe-origins c80362a528277f5a4f2d803d0b12795c4544f610aa2fc5ffcd18f89fc06a381a
- PsiGuardian/Officina e3a222bd359eb78905a354dd19fbecd1d713122c

## Démarrage local
Installer les deux révisions IV et les GLB locaux. Dans le dépôt du jeu, exécuter `python3 tools/serve.py 127.0.0.1 8760`. Dans le dépôt Officina, exécuter `OFFICINA_ORIGINS=/chemin/arkhe-origins node serve.mjs 8780`. Si le raccordement des laboratoires SPECULUM est indisponible, le mode 3D intégré fonctionne aussi avec `node serve.mjs 8780` et le serveur Origins séparé. Ouvrir http://127.0.0.1:8780/ et recharger les onglets après mise à jour.

Registre GLB → fiche → INCARNATIO → Lancer la scène jouable. Le port du jeu est modifiable. Utiliser le même hôte local dans les deux adresses. L'intégration utilise un document 3D local, le référent HTTP et un MessageChannel réservé à cette vue. Les commandes retournent au jeu pour validation. Le moteur de jeu assure seul la simulation, la caméra, les déplacements et les animations. Le rendu ACTUS est suspendu pendant cette session. Le moteur complet reste chargé avec une population initiale réduite. Les deux contextes graphiques peuvent consommer de la mémoire. L'atelier conserve une clé de sauvegarde distincte pour le monde, les préférences générales restent partagées.

Cliquer dans la vue ou utiliser Clavier → jeu. Déplacement ZQSD ou WASD, Maj pour courir, E pour l'accès véhicule. Utiliser les actions du jeu ou les boutons contextuels de l'atelier. Recommencer réinitialise la scène et son historique. Exporter le rapport avant fermeture.

## Plan de vérification
Depuis le dépôt Officina, Node 24, exécuter `OFFICINA_ORIGINS=/chemin/arkhe-origins npm run incarnatio`. La commande lance les tests ciblés des deux dépôts. Les essais de simulation ne nécessitent pas de rendu. La scène démarre avec six habitants demandés, graine 427, civilisation médiévale. Le placement initial est borné. Les échecs sont signalés par modèle. Les GLB sans contrat de placement restent accessibles via les autres outils d'inspection.

|ID|Essai et autorité|État|
|---|---|---|
|INC-01|OFFICINA ouvre la vue du jeu et observe les états toutes les 300 ms au maximum. Canal testé sur interface simulée.|Intégré, navigateur à qualifier|
|INC-02|Origins sélectionne le modèle du personnage adulte dans la population. La préférence de sexe dépend des habitants disponibles.|Maillages locaux à qualifier|
|INC-03|Possession, marche, commandes contextuelles et retour humain via les contrôles du jeu.|Simulation testée|
|INC-04|Lecture du clip actif sur le mélangeur du personnage.|Observation partielle, gestes procéduraux hors clips|
|INC-05|Montage à la main droite et distance entre pivots. Cette distance ne mesure pas le contact des doigts avec la surface.|Partiel|
|INC-06|props-carrot, prise, marche et dépose avec contrôle du détenteur.|Testé|
|INC-07|Ajouter jusqu'à cinq références secondaires dans la liste. Scène testée avec carotte, banc et table. Les modèles secondaires suivent leurs propres règles de placement.|Partiel|
|INC-08|props-bench et props-bed-twin1, admission des actions asseoir et lit.|Admission testée, postures à observer|
|INC-09|medieval-door-1-flat, medieval-window-wide-flat1, puis props-table-large en mode Réfrigérateur. La fenêtre nécessite une position intérieure. Le réfrigérateur est celui du foyer existant.|Commandes testées, ouverture complète vérifiée pour le réfrigérateur|
|INC-10|props-table-large en mode Cuisine. L'essai fournit au moins deux provisions initiales. Vérification du débit et du plat produit.|Testé|
|INC-11|vesper-prototype, entrée, verrou de transition puis sortie au repos.|Testé sur le Vesper|
|INC-12|fauna-horse-fitted pour approcher un cheval, fish-goldfish pour incarner un poisson et revenir à l'humain.|Échantillon testé|
|INC-13|Afficher les emprises active des boîtes des dimensions du catalogue, alignées sur les axes. Aucun remplacement du solveur. Les emprises ne suivent pas la rotation d'un véhicule et ne représentent pas ses contacts exacts.|Partiel|
|INC-14|Commande npm et scénarios reproductibles avec tests du canal et des objets Three.js.|Ciblé|
|INC-15|Avertissements et export JSON des 300 dernières transitions observées. Les états de chargement, de caméra ou de montage transitoire peuvent déclencher une alerte.|Partiel, pas de capture vidéo ni de mesure GPU dédiée|

La campagne WebGL, le clavier réel, le tactile, les performances sur machine cible et les 179 combinaisons individuelles restent à qualifier. Les essais ne modifient aucun GLB.
