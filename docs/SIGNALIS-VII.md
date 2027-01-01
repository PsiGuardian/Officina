# SIGNALIS VII · CONTINUITAS

Les règles et le registre CON-01 à CON-10 restent dans Origins. Ce banc monte les mêmes contrôleurs après vérification des empreintes. Dans URBIS, choisir 5 000 ou 10 000 véhicules pour profiler les marqueurs sur 180 images. Le panneau METRIA de Rivage lit les rapports 3D du jeu, y compris les véhicules dont le rendu des phares a été écarté hors champ.

## CON-09 · Campagne CPU

Avec le dépôt voisin arkhe-origins ou OFFICINA_ORIGINS défini sur une copie de confiance, lancer depuis OFFICINA

```sh
node --expose-gc tools/signalis-v.mjs --continuity > signalis-vii.json
```

Après 80 pas de chauffe, chaque exécution repart du même état. Comparaison sur 600 pas de 0,1 s entre la grille SPATIUM reconstruite par phase et la grille persistante avec échéances. Les règles de conduite sont communes aux deux. Le temps par pas est mesuré par performance.now et le gain CPU par process.cpuUsage, temps utilisateur et système cumulés. Le tas est échantillonné tous les dix pas. Une exécution par variante dans l’ordre référence puis optimisée, avec fluctuations possibles de la machine.

| Véhicules | Médiane référence | Médiane optimisée | P95 optimisé | Gain CPU | Réutilisation des listes |
|---:|---:|---:|---:|---:|---:|
| 5 000 | 12,18 ms | 3,69 ms | 8,24 ms | 72,49 % | 98,74 % |
| 10 000 | 37,99 ms | 14,13 ms | 25,03 ms | 64,01 % | 98,75 % |

Les empreintes cumulées des positions et vitesses arrondies, les traversées, les redémarrages et les espacements concordent. Aucun passage au rouge, marge longitudinale minimale de 1,86 m. Le test complémentaire à 600 véhicules compare tous les champs après chacun des 180 pas.

La part de candidats écartés vaut 1 − candidats parcourus / (recherches de voisinage × (effectif − 1)). Les taux de 99,940 % et 99,970 % prennent comme base un parcours exhaustif théorique. Ils dépendent du scénario de quatre véhicules par file, axes indépendants espacés de 128 m. Ils ne mesurent ni un gain CPU ni la différence avec SIGNALIS VI. Les mesures de charge excluent la physique complète, le rendu et les flux croisés.

## CON-10 · Intégration de Rivage

La commande exécute aussi 120 pas du monde et de VIATOR sur une ville déterministe avec foyers, garages et trajet vers town-east. Les modules d’entrée sont contrôlés par SHA256SUMS. Pour 132 agents, 68 véhicules dont un en mouvement au maximum et 10 carrefours, la médiane combinée atteint 15,23 ms et le P95 23,91 ms. La conduite seule atteint 1,63 ms au P95. Ce scénario vérifie le branchement du jeu, sans extrapolation aux grandes flottes. Aucun contexte WebGL matériel disponible. Pour le rendu complet, utiliser un enregistrement METRIA 3D sur appareil.
