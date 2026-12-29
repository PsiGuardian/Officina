# OFFICINA 0.4.0 · PEDILUDIUM

SPE-21 à SPE-23, rattachés à REALISMUS OFF-002, OFF-003, OFF-004, OFF-006, OFF-007 et OFF-018. L'atelier ouvre les véritables modèles d'Origins et exécute les commandes natives dans un état minimal, sans créer de monde, démarrer une boucle démographique ou charger la carte. Le code de simulation d'Origins est importé sur le serveur Node local ; les dépendances transitives de Viator et Football sont nécessaires, aucune simulation globale n'est instanciée.

## Installation et usage

Dans Officina, avec une installation locale complète d'Origins et ses dépendances Node installées :

```bash
OFFICINA_ORIGINS=../arkhe-origins npm test
OFFICINA_ORIGINS=../arkhe-origins npm start
```

Ouvrir http://127.0.0.1:8780/football.html. Sélectionner l'avatar, jouer au clavier ou via les boutons tactiles. Z/W/↑ avance, S/↓ recule, Q/A/← et D/→ tournent, Maj court. 1 = tir, 2 = passe, 3 = lob. La conduite est le dribble automatique natif en avançant vers le ballon, accessible également par maintien du bouton Conduite. La puissance native varie de 30 % à 100 %. Le lob est la commande historique proposée pour un centre ; un centre ciblé vers un partenaire demeure à développer. La caméra est orientable. Les boutons Pause et +1/60 s permettent de figer et inspecter une pose.

## Ressources et géométrie

| GLB | Rôle | Octets | Qualification |
|---|---|---:|---|
| football-district | Quartier et terrain jouables | 16 156 364 | SHA-256, dimensions, rayons au sol, quatre probes collisions natives |
| football-ball | Ballon | 4 066 040 | SHA-256 et boîte source ; diamètre de jeu 0,22 m via PITCH.radius |
| football-stadium | Stade distinct, aperçu | 78 329 452 | SHA-256 et métadonnées ; aucune calibration physique PITCH pour ce modèle dans ce banc |

Le GLB du quartier mesure environ 91,86 × 11,48 × 132,52 m, dont la pelouse zemin forme une surface de 45 × 25 m. Les 15 rayons verticaux échantillonnés rencontrent zemin à environ −0,003 m sous le repère du jeu. Le rectangle de lignes réglementaires d'Origins mesure 40,50 × 21,50 m ; la largeur réglementaire des buts vaut 3,10 m et leur hauteur 2,00 m. Ces valeurs viennent directement de PITCH.

Les douze rayons horizontaux explorent les deux plans de but : les premières surfaces identifiées se trouvent aux environs de ±22,50 m, derrière les lignes contractuelles ±20,25 m. Ils ne suffisent pas à identifier individuellement les poteaux ou les marquages texturés. Un recoupement visuel des buts et lignes avec le maillage est nécessaire avant une correction. Le contrôle de collision natif retrouve les deux clôtures latérales testées, autorise le centre et l'accès échantillonné. Le stade de 75 Mio est inventorié sans chargement graphique, et ne peut pas être sélectionné comme terrain de jeu avec la calibration du quartier.

## Autorité et interfaces

- Le serveur importe les véritables fonctions Origins `driveStep`, `kickFootball`, `footballStep`, `footballOptions`, `footballGround` et les constantes PITCH et URBAN. Le fixture ne crée qu'un joueur adulte possédé, un ballon et un terrain. Aucun cycle d'IA ou de match social n'est exécuté.
- Le serveur ne simule que les pas explicitement demandés par l'interface : un pas de 1/60 s, au maximum six pas par requête. Le navigateur affiche les états reçus et anime le modèle à partir des clips compatibles. Le temps de jeu peut ralentir si le serveur ne répond pas à temps.
- Le serveur est local, accepte les POST JSON de même origine et garde au plus huit sessions en mémoire. Les ressources GLB sont vérifiées avant chargement. Les fichiers sources importants figurent avec leurs empreintes SHA-256 dans les exports.
- Les tirs, passes, lobs, touches automatiques de conduite, buts, sorties et verrou de frappe restent les règles existantes. Aucun nouveau dribble ni effet spécial n'a été activé artificiellement.
- L'instrumentation graphique relève, avant une frappe, la distance du centre du ballon à l'os du pied le plus proche puis la distance au triangle de chaussure skinné le plus proche. La différence avec le rayon du ballon est une mesure instantanée, non un contact continu. Le moteur actuel autorise une frappe jusqu'à 1,25 m de distance acteur-ballon. Aucun clip de frappe football n'existe dans la bibliothèque UAL1 de 43 clips auditée. Il faut développer une véritable séquence articulée puis qualifier la fenêtre de contact et l'impulsion avec HYDROS avant de modifier le gameplay compétitif.
- Le benchmark mesure le temps CPU de soumission de chaque lot de pas natifs, incluant la commande si présente. Les compteurs de rendu sont accessibles dans l'interface mais la durée GPU et la VRAM restent inconnues.

## État du registre

| Référence | État | Critère restant |
|---|---|---|
| OFF-002 / SPE-22 | Implémenté, terrain réel et scène isolée | Validation visuelle native, alignement des buts |
| OFF-003 | Qualifié numériquement | Stade distinct à calibrer |
| OFF-004 / SPE-21 | Commandes natives qualifiées sur fixture | Validation clavier/tactile dans navigateur |
| OFF-006 / SPE-23 | Instrumentation instantanée implémentée | Contact pied-ballon continu et animation de frappe |
| OFF-007 | À développer | Force, impulsion, spin, restitution du solveur |
| OFF-009 | Pas natif football qualifié | Pas physique articulé |
| OFF-018 / OFF-020 | Exports et audit reproductible | Comparaison graphique, temps GPU et VRAM |

## Reproduction du rapport

```bash
node tools/football-inventory.mjs ../arkhe-origins > docs/football-inventory.json
```

[Rapport JSON](football-inventory.json) avec empreintes des trois GLB, sondes géométriques, essais natifs et percentiles CPU. Sur la base dev.130.27, les essais de tir et de lob ont marqué, la passe a roulé et ralenti, et la conduite a déplacé le ballon. Les tests de non-régression couvrent aussi le refus d'une frappe trop éloignée, le verrou de frappe, les sorties et la clôture. Les mesures CPU sont propres à cette machine et ne représentent pas le coût du jeu complet. Chromium n'a pas d'exécutable disponible dans l'environnement de qualification actuel : l'interface graphique est implémentée et reste à tester en WebGL.

## Suite TECHNICA

[Atelier TECHNICA](TECHNICA.md) : gestes articulés indépendants, contrôle géométrique de la chaussure et impacts HYDROS dans le banc isolé. Le mode de football natif reste disponible pour la comparaison. L'intégration des gestes au gameplay en déplacement reste à qualifier.

## ITERATIO · Reprise reproductible

Le journal du banc native conserve chaque commande effectivement remise au serveur et son index causal, y compris les frappes à pas nul, séparées des mesures CPU et des distances instantanées de chaussure. **Ouvrir session** ne remplace la session active qu'après relecture native et vérification de l'état final ; **Synchroniser** permet de vérifier la position du serveur après un incident de transport. Les contrôles existants restent la seule autorité. Voir [SESSION-REPLAY](SESSION-REPLAY.md).
