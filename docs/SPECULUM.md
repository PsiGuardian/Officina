> Révision 0.10.0 : [SPECULUM II](SPECULUM-II.md) documente les axes, l'équilibre proxy, les repères visuels et la comparaison restaurable ; les mesures historiques de la page ci-dessous restent historiques.

# OFFICINA 0.3.0 · SPECULUM

Comparateur anatomique indépendant du monde Origins. Il utilise un seul renderer WebGL et deux scènes, une caméra et la même phase normalisée. Les textures natives sont demandées au chargeur GLTF de l'atelier ACTUS. Les modes Source et Coques chargent le même GLB et, pour le second, appellent directement l'adaptateur de production `fitGarmentShells` du dépôt Origins local. Les ressources et leurs licences restent dans Origins.

## Lancement

Depuis Officina, avec Node 24 et une installation complète d'Origins à côté :

```bash
npm test
OFFICINA_ORIGINS=../arkhe-origins npm start
```

Ouvrir http://127.0.0.1:8780/speculum.html. Le chemin doit correspondre au dossier contenant `assets/catalog.json` et `src`. Le serveur écoute uniquement en boucle locale et expose les trois GLB sélectionnés et trois adaptateurs de présentation. Chaque GLB est contrôlé par SHA-256 avant son analyse. Le serveur historique reste disponible sans la variable.

1. Sélectionner Femme/Homme pour comparer la marche, puis utiliser le même modèle à gauche et à droite pour isoler l'effet des coques.
2. Choisir Source/Coques Origins et charger. Masquer les couches individuellement ou activer squelette/fil de fer. Les caméras restent identiques.
3. Choisir un clip commun, arrêter à une phase normalisée ou avancer de 1/30 s du clip de gauche. Les durées propres aux deux clips sont respectées.
4. Échantillonner le cycle, visualiser l'influence d'un os ou mesurer les distances à la peau. Les repères de pose sont effacés lors d'un changement de phase.
5. Capturer les deux vues et exporter le JSON. Pour reproduire la comparaison, conserver ensemble le PNG et le JSON.

## Mesures et limites

- La mesure de distance utilise les sommets effectivement référencés par les triangles du vêtement, au maximum 220 par primitive, transformés par le skinning de la pose courante. Elle recherche le point le plus proche parmi les triangles réels de peau. Le signe est celui de la normale locale. La peau est ouverte et partiellement absente sous les vêtements : une valeur négative ne démontre pas une pénétration volumique. Le rapport enregistre les indices des points et triangles concernés.
- Le seuil visuel proche est 0,01 unité modèle, le seuil opposé est −0,001. Les modèles testés ont une échelle en mètres. Les mesures ne constituent ni un calcul de collision ni un solveur.
- Les poids de skinning sont échantillonnés sur les sommets utilisés. Le cycle comporte 31 poses avec positions et quaternions mondiaux des os retenus. Les trajectoires de pieds sont superposées et l'indicateur de déplacement horizontal près du minimum de hauteur ne représente pas encore le glissement lors d'un appui physique.
- Les coûts de rendu affichent le temps CPU de soumission de chaque vue et ses compteurs de triangles et d'appels. Les compteurs de ressources renderer sont communs. La durée GPU et les octets VRAM restent explicitement inconnus.
- L'éclairage, la caméra et la résolution sont communs aux deux vues, mais les PNG ne sont pas encore comparés automatiquement. La qualification WebGL native reste ouverte : le lanceur Chromium de l'environnement ne possède pas son exécutable. Aucune capture WebGL n'est revendiquée.

## Registre et raccordement REALISMUS

Références existantes reprises dans le registre d'Origins REALISMUS (OFF, INC, VES, PAR). Les repères SPE sont des sous-tâches d'atelier, sans transfert d'autorité ni duplication du registre maître. Les états ci-dessous distinguent code disponible, tests numériques et travail restant.

| Repère | Rattachement | Résultat et validation restant à faire |
|---|---|---|
| SPE-01 | OFF-003, OFF-014 | Implémenté, chargeur natif mutualisé ; rendu WebGL à qualifier |
| SPE-02 | OFF-011 | Implémenté, deux scènes avec comparaison de sexes ou du même modèle ; navigateur à qualifier |
| SPE-03 | OFF-014 | Implémenté, caméra unique et cadrage commun ; test souris/tactile |
| SPE-04 | OFF-012 | Implémenté, bascule de chaque couche ; contrôler les matériaux sur GPU |
| SPE-05 | OFF-012, VES-013 | Implémenté, peau et couches visibles séparément ; peau manquante sous tissu signalée |
| SPE-06 | OFF-013, VES-012 | Mesures numériques qualifiées sur les vrais GLB, deux phases, source/coques |
| SPE-07 | OFF-013 | Indices visuels implémentés ; test de pénétration volumique à développer |
| SPE-08 | OFF-005 | Squelettes visibles ; axes et limites articulaires restent à intégrer |
| SPE-09 | VES-011 | Poids échantillonnés sur un os sélectionné ; validation visuelle |
| SPE-10 | OFF-011 | Phase et pas 1/30 s ; pas physique OFF-009 distinct |
| SPE-11 | OFF-011, INC-002 | Phase normalisée commune ; synchronisation par événements d'appui à développer |
| SPE-12 | INC-001, INC-002 | Liste de clips compatibles communs ; traçage du sélecteur final dans Origins séparé |
| SPE-13 | INC-010 | Trajectoires d'os de pieds implémentées ; test visuel |
| SPE-14 | INC-010 | Indice horizontal basse hauteur ; vrais appuis HYDROS à intégrer |
| SPE-15 | INC-006 | Positions et quaternions de bassin exportés ; axes et amplitude détaillée à développer |
| SPE-16 | INC-007, INC-012 | Positions et quaternions épaules/bras exportés ; analyse comparative détaillée à développer |
| SPE-17 | VES-005, VES-017 | À développer, édition des paramètres du véritable adaptateur de coupe |
| SPE-18 | OFF-014, OFF-020 | Capture manuelle des deux vues (source/coques) ; séquence automatique à développer |
| SPE-19 | PAR-001, PAR-002, PAR-003 | Soumission CPU et compteurs ; mesures GPU, percentiles et mémoire par modèle à développer |
| SPE-20 | OFF-018, OFF-020 | Export JSON, version, SHA-256, clip, phase et caméra ; référence commit Origins à ajouter |
| SPE-21 | OFF-004 | Commandes natives en fixture, voir [PEDILUDIUM](PEDILUDIUM.md) |
| SPE-22 | OFF-002 | Terrain GLB existant réutilisé, géométrie et collisions testées, voir PEDILUDIUM |
| SPE-23 | OFF-006, OFF-007 | Mesure instantanée chaussure-ballon implémentée ; contact continu et impulsion à développer |
| SPE-24 | OFF-017, OFF-020 | À développer, captures de référence et seuils de comparaison |

## Reproduction numérique

```bash
node tools/speculum-probe.mjs ../arkhe-origins
```

[Rapport SPECULUM](speculum-metrics.json) : trois empreintes vérifiées, deux avatars, source/coques, deux phases du même Walk_Loop, 220 sommets par couche. Les 24 groupes de résultats comportent 5 280 distances. Ce banc numérique est sans textures et utilise le même module de mesure que la vue interactive. [Planche INSPECTIO](inspection.png) produite précédemment, à titre de référence géométrique.
