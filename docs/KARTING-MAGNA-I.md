# KARTING MAGNA I · VELOCITAS

OFFICINA 0.38.0 · compatible avec Origins 0.1.63-dev.130.40 · banc local à rapport fixe.

## Ouvrir le banc

Depuis OFFICINA, choisir le dossier d’Origins à l’accueil ou lancer le serveur avec le chemin du jeu.

```bash
OFFICINA_ORIGINS=/chemin/arkhe-origins node serve.mjs
```

Ouvrir [VELOCITAS](http://127.0.0.1:8780/karting.html). La configuration nécessite le dossier du jeu et son fichier `SHA256SUMS` à jour. Le banc fonctionne sans lancer la ville.

1. Choisir le pilote d’essai, le kart et l’état de la piste. Dans **Tracé, kart et affichage**, régler le type de pneu, la pression à froid et la masse.
2. Choisir **Mesurer sur banc**. Le calcul se déroule dans un worker temporaire avec une voiture neuve par épreuve.
3. Lire les mesures dans le panneau. **Exporter JSON** enregistre les conditions, les mesures et les empreintes des modules utilisés. Modifier la configuration efface le résultat précédent.
4. Revenir à la **Grille** puis **Tester sur piste**. **Pilote IA** permet d’observer la séance. **Télémétrie** donne accès aux appuis, températures, secteurs et opérations d’entretien. Les 24 identités d’essai sont temporaires. Aucun résultat de l’atelier ne modifie une partie.

## Protocole

Le moteur de piste est importé du jeu. Le banc fournit les entrées et lit les sorties à 120 Hz. Toutes les valeurs viennent du simulateur. Elles permettent des comparaisons entre versions, sans homologation sur piste.

| Essai | Entrée | Mesures |
|---|---|---|
| Départ arrêté | Pleins gaz pendant 20 s | Temps jusqu’à 30 km/h, pointe sur cette durée, distance, travail mécanique et état des pneus |
| Freinage à froid | 40 km/h, roues synchronisées, frein maximal | Distance jusqu’à 0,05 m/s, durée, blocage et état des freins. Une absence d’arrêt sous 15 s donne une valeur nulle JSON |
| Virage | Braquage de 25 %, vitesse cible de 18 km/h | Rayon calculé sur les deux dernières secondes, vitesse obtenue, appuis extrêmes et torsion estimée |
| Entretien | Sévérité d’impact de 8 m/s puis réparation à l’arrêt | Dommages au châssis avant et après intervention |

La piste du banc est plane, asphaltée et vierge de gomme déposée. Le travail moteur en Wh ne représente ni la consommation de carburant ni l’autonomie réelle. Les données de la course ne recalibrent jamais le banc.

## Responsabilités et contrôles

- KART-01 et KART-20. Le lecteur commun `lib/checked-source.mjs` dessert LUMINIS et VELOCITAS avec deux listes séparées. La liste `lib/kart-source.mjs` autorise 47 fichiers. Vérification SHA-256 au montage et à la lecture, rejet des liens symboliques et fichiers modifiés. Le manifeste contrôle la cohérence du dossier local, sans authentifier son auteur.
- KART-02 à KART-18. Le même chapitre, ses modèles, les contrôles et les règles de course sont chargés par les deux hôtes. Le banc KART-14 fournit des mesures reproductibles des fonctions KART-03 à 07 et KART-13. Le suivi des compétences et du championnat reste dans le jeu.
- KART-19. Une seule boucle d’affichage dans l’atelier. Le worker de mesure se termine après le calcul ou à la fermeture de l’atelier. La piste reste utilisable sans mesure préalable.

## Reproduire les contrôles

Avec les deux dossiers côte à côte, depuis OFFICINA, exécuter les tests Node.js. Le second contrôle nécessite Playwright Python avec Chromium et les deux serveurs ouverts. Il utilise un profil temporaire.

```bash
KART_ORIGINS=../arkhe-origins node --test tests/kart-*.test.mjs
python3 tests/karting_browser.py --origins http://127.0.0.1:8000/ --officina http://127.0.0.1:8780/karting.html
```

L’essai navigateur couvre le chargement, le son, le départ, l’accélération au clavier, la pause, la caméra casque, le replay, l’export JSON et le retour. Le rendu logiciel et le redimensionnement de la fenêtre ne qualifient ni les performances GPU ni les périphériques physiques.
