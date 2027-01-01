# SIGNALIS X · Banc urbain et perception

La page URBIS utilise la perception d’Origins. Cocher « Piéton engagé » et faire varier « Perception ». Le trait indique la vue du conducteur, vert si la présence est perçue et orange dans le cas contraire. Le masque est imposé sur le banc. Dans Rivage, le jeu interroge la géométrie des constructions et des véhicules. Le profil de marqueurs des files isolées reste celui de SIGNALIS IX.

## Reproduction

Utiliser Node 24, une copie de confiance de IX au commit 49bc76f4517a98eff80416a7aed610d9fc911316d2e57cfe95ee7d31d26d834b et une copie de X. Depuis OFFICINA, exécuter

```sh
OFFICINA_SIGNALIS_BASE=../origins-ix OFFICINA_ORIGINS=../arkhe-origins \
  node --expose-gc tools/signalis-x.mjs > signalis-x.json
```

Le banc vérifie les empreintes des modules principaux et du manifeste de référence. Il exécute les contrôleurs natifs de circulation, de régulation et d’assistance. Chaque quartier indépendant réplique les axes principaux de Rivage avec dix rues transversales, vingt carrefours, quarante voitures en rue et dix sur les axes principaux. Les cycles sont décalés entre quartiers. Les effectifs désignent la somme des véhicules traités au même pas. Ils ne représentent pas une seule ville interconnectée.

La surface du banc est plane. Le déplacement cinématique simplifié ne mesure ni les obstacles physiques du monde, ni le rendu, ni les décisions générales des habitants. L’intégration réelle dans Rivage est mesurée séparément sous city.

## Protocole

- Préchauffage de chaque version sur 1 000 voitures pendant 80 pas, puis nouvelle initialisation par charge. Alternance de l’ordre IX et X à chaque pas.
- 200 pas de 100 ms simulées par charge avec passagers et sans piéton extérieur. Comparaison exacte par Object.is de x, z et vitesse à chaque pas, puis comparaison complète des véhicules et contrôleurs de feux à la fin.
- Mesure du CPU du processus par process.cpuUsage, hors assertions. Durées écoulées par pas en millisecondes. Des suites de tests s’exécutaient sur le même hôte. Les durées et les percentiles reflètent cette concurrence.
- Campagne de perception distincte après la mesure. Chaque carrefour reçoit un piéton, chaque véhicule est replacé sur son approche à 7 m/s. Vérification du freinage, d’une demande d’arrêt à 10 cm de la ligne, puis de l’absence de détection sous masque. Ces contrôles ponctuels portent sur les commandes, pas sur la distance parcourue pendant un freinage complet.

## Résultats

CPU cumulé en millisecondes pour les 200 pas, médiane et P95 en millisecondes par pas.

| Véhicules | CPU IX | CPU X | Gain CPU | IX médiane | X médiane | X P95 | Ordres de croisière réutilisés | Attentes au rouge réutilisées |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 5000 | 17333,0 | 9450,2 | 45,5% | 63,46 | 36,28 | 77,81 | 139694 | 253307 |
| 10000 | 18085,9 | 10722,9 | 40,7% | 76,10 | 40,80 | 116,22 | 281623 | 506043 |
| 20000 | 54984,4 | 31590,0 | 42,5% | 170,51 | 128,38 | 316,38 | 564073 | 1010230 |
| 50000 | 123381,1 | 75423,0 | 38,9% | 576,83 | 333,82 | 614,08 | 1412603 | 2524163 |

17 000 000 états comparés sans divergence de position ni de vitesse. Dans les contrôles de perception, 85 000 réponses de freinage, 85 000 arrêts demandés près de la ligne et 85 000 masquages conformes. Les mêmes conducteurs servent aux trois contrôles.
