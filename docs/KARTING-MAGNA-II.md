# VELOCITAS · Karts GLB et couleurs de course

OFFICINA 0.39.0 avec Origins 0.1.63-dev.130.41. Le banc conserve les commandes et mesures de [KARTING MAGNA I](KARTING-MAGNA-I.md).

Depuis la racine du dépôt OFFICINA, démarrer le banc avec le dossier du jeu.

```bash
OFFICINA_ORIGINS=/chemin/arkhe-origins node serve.mjs
```

Ouvrir [la grille de départ](http://127.0.0.1:8780/karting.html), choisir un profil et cocher **Voir le kart seul**. Tourner la vue à la souris ou avec le doigt. Contrôler les deux plaques et les raccords du modèle. Choisir un **Nom en course** et une peinture. Déplier les couleurs des autres pilotes pour les éditer séparément.

**Classement** présente les numéros de la grille, les noms et la position. Les noms par défaut identifient les mannequins d’essai. La position change pendant la course. Le numéro reste attaché à l’engagé. Le banc n’écrit pas dans le monde Origins.

## Vérification du raccordement

Les 64 fichiers admis par le port VELOCITAS comprennent quinze GLB. Les fichiers sont vérifiés par rapport à SHA256SUMS au montage puis à chaque lecture. Le volume autorisé pour un GLB figurant dans la liste est de 6 Mio. Les autres fichiers restent limités à 1 Mio. Le serveur lit les modèles du jeu. Les trois circuits statiques de présentation restent en dehors du port.

```bash
KART_ORIGINS=../arkhe-origins node --test tests/kart-*.test.mjs
```

Les deux serveurs étant en service, le test navigateur utilise Python, Playwright et Chromium.

```bash
python3 tests/karting_browser.py --origins http://127.0.0.1:8000/ --officina http://127.0.0.1:8780/karting.html
```

Le scénario contrôle les deux peintures, le nom de course, les positions, le pilotage, la pause, la caméra casque, le replay, l’export et la sortie depuis une disposition mobile.
