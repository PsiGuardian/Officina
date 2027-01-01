# SIGNALIS V · INTELLIGENTIA 5.0.0

Base OFFICINA c7ecdc153559c7447fdc6888e78ab1e9b96a9c45. Le registre SIG-01 à SIG-08 est dans docs/SIGNALIS-V.md d'Origins. L'atelier URBIS importe les décisions de ce dépôt, sa grille SPATIUM et son chronomètre GPU.

## Reproduire les essais

Depuis OFFICINA, avec Node 24 et les deux dépôts voisins, exécuter les commandes suivantes.

```bash
OFFICINA_ORIGINS=../arkhe-origins node --test tests/signalis.test.mjs tests/urbis.test.mjs
OFFICINA_ORIGINS=../arkhe-origins node --expose-gc tools/signalis-v.mjs
OFFICINA_ORIGINS=../arkhe-origins node serve.mjs
```

Dans urbis.html, choisir la phase, l'appel, l'intention et la situation. Le schéma indique la direction demandée. La seconde jonction à 60 m sert de référence pour le calcul de l'onde verte. Le bouton de mesure lance 180 images de repères de véhicules instanciés, puis restitue le carrefour. Le temps CPU du contrôleur exclut la soumission graphique. Les requêtes GPU ne concernent que les repères. Si l'extension manque, le résultat reste nul. La taille des matrices ne mesure pas toute la mémoire graphique.

## Résultats du banc Node

Le rapport signalis-v.json conserve la version Node, l'empreinte des ports et les comptages. Groupes de quatre voitures par voie synthétique avec réinjection après dégagement. Chaque essai représente 600 pas de 0,1 s après préchauffage. Les groupes utilisent le contrôleur réel, avec déplacement longitudinal simplifié. Les coûts excluent la ville complète, le rendu et la physique VIATOR.

| Véhicules | Traversées | p95 direct en ms | p95 adaptatif en ms | Pic échantillonné du tas adaptatif en Mio |
|---:|---:|---:|---:|---:|
| 100 | 300 | 0,39 | 0,16 | 9,45 |
| 500 | 1 500 | 3,52 | 3,46 | 11,84 |
| 1 000 | 3 000 | 11,17 | 7,73 | 24,20 |

Aux deux premières charges, le chemin reste direct. Les écarts de temps entre répétitions reflètent la variabilité de la machine. À 1 000 véhicules, la grille réduit la durée au prix de mémoire supplémentaire. Les mesures du tas sont celles du processus Node, prélevées tous les dix pas. Les empreintes cumulées des positions et vitesses arrondies, les nombres d'attentes et les passages coïncident pour chaque paire. Aucun passage au rouge détecté. Ces essais ne mesurent pas la fluidité du jeu complet.

Quatre tests ciblés réussis, dont le traitement de l'absence de chronomètre graphique avec un moteur de rendu simulé. Le poste de qualification ne dispose pas de GPU matériel accessible. La vérification visuelle et le chronométrage WebGL sur matériel restent ouverts.
