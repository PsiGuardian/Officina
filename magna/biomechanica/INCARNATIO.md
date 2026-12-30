# PUGILATUS MAGNA VI · INCARNATIO

Depuis MAGNA, ouvrir **PUGILATUS · VI · Combats** sur localhost ou HTTPS. Le chargement initial associe HUM-005 et HUM-002 au niveau 2. Les modes III à V choisissent le solveur dans le studio VI. Le prototype de combat au sol du menu MAGNA demeure indépendant.

- **INC-01 et INC-02** — Sélections indépendantes A et B, doublons autorisés. Le mode solo masque B. Un changement de paire est préparé avant remplacement. Un chargement interrompu ou un fichier invalide préserve le dernier duo. L’import de A accepte un GLB complet du catalogue correspondant à la sélection.
- **INC-03 et INC-04** — Vérification de la taille et de SHA-256, du maillage articulé, des noms, de la hiérarchie et des matrices des 163 os. Conservation des matériaux du GLB, décodage KTX2. Les fichiers de personnages et leur manifeste restent sous la responsabilité de MULTITUDO.
- **INC-05 et INC-06** — Les poses de repos et les longueurs de segments sont lues séparément. Le bouton de distance propose une valeur en fonction du geste, de la portée de A et du torse de B. Le curseur reste libre. Cette valeur ne garantit pas une touche.
- **INC-07** — Rayons des capsules ajustés selon la largeur des épaules et les longueurs des bras et jambes. En V, tête, doigts et mains sont inclus. Ce sont des approximations des surfaces, sans collision triangle par triangle.
- **INC-08** — En V, choisir un geste de bras, une prise puis « Adapter la distance au geste ». La cible suit le partenaire pendant la correction. Avec le relâchement activé, la contrainte diminue entre les images 16 et 22. Le contrôle intérieur reste une approximation par le coude. La fermeture de la garde est procédurale.
- **INC-09** — Le choix manuel commun 0 à 4 recharge les deux surfaces. Le niveau 0 consomme davantage de mémoire. Les parties de chaque GLB sont concaténées dans l’ordre du manifeste.
- **INC-10** — Même laboratoire dans OFFICINA et Origins. Le mode exploration du monde ne démarre aucun duel automatiquement. Les tests ne qualifient ni les performances mobiles ni une simulation complète des projections ou du combat au sol.

## Vérifications depuis la racine

    node magna/biomechanica/contacts.test.mjs
    python3 magna/biomechanica/verify.py

Le second contrôle nécessite Playwright Python avec Chromium et les fichiers du catalogue. CHROMIUM permet de désigner un exécutable local. SNAPSHOT choisit le chemin facultatif de la capture initiale. Les tests comparent les articulations simulées et affichées, vérifient les textures, le mode solo, les prises, le rejet d’un import incorrect, les quatre paires au niveau 2, le changement de détail de HUM-005 et HUM-002 et deux instances du même personnage.
