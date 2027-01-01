# SIGNALIS VIII · PARSIMONIA

Le registre PAR-01 à PAR-12 est dans Origins. URBIS propose désormais 20 000 véhicules et affiche le nombre de lectures de files partagées et d’attentes confirmées. La vue de 180 images représente les véhicules par des marqueurs. Pour le jeu, importer un rapport METRIA de Rivage.

## PAR-01, PAR-11 et PAR-12 · Reproduction

Utiliser deux copies de confiance d’Origins. Le montage de référence est celui du commit 06735b2c1c67cd5ee1f44e58d631ee64eae1596635c9597dd95fa9f8e0d10d5f. Les empreintes du montage sont contrôlées avant import. Depuis OFFICINA avec Node 24, exécuter

```sh
OFFICINA_SIGNALIS_BASE=../origins-vii OFFICINA_ORIGINS=../arkhe-origins \
  node --expose-gc tools/signalis-v.mjs --parsimony > signalis-viii.json
```

Chaque moteur reçoit 80 pas de chauffe puis un nouvel état initial identique. On mesure 600 pas de 0,1 seconde par effectif et moteur, dans l’ordre VII puis VIII. Le temps écoulé par pas utilise performance.now. Le gain CPU compare les sommes des durées utilisateur et système via process.cpuUsage. Le relevé du tas tous les dix pas ne comprend pas le tampon externe de vérification. La copie et la comparaison des trajectoires sont hors chronométrage.

| Véhicules | Médiane VII | Médiane VIII | P95 VIII | Gain CPU | Paires position-vitesse vérifiées |
|---:|---:|---:|---:|---:|---:|
| 5 000 | 4,73 ms | 2,31 ms | 5,48 ms | 50,13 % | 3 000 000 |
| 10 000 | 11,86 ms | 8,70 ms | 15,44 ms | 26,08 % | 6 000 000 |
| 20 000 | 47,11 ms | 24,92 ms | 43,65 ms | 44,22 % | 12 000 000 |

Chaque position longitudinale et vitesse est comparée par Object.is. Les empreintes cumulées, les traversées et les statistiques de file concordent aussi. Aucun franchissement au rouge. L’espacement longitudinal minimal est de 1,86 m. À 20 000 véhicules, les compteurs indiquent 4 839 520 consultations de file et 1 073 669 attentes confirmées. Les consultations sont des événements, pas des véhicules distincts.

## Portée

Les quatre voitures par voie roulent vers +Z sur des approches indépendantes espacées de 128 m. Cette géométrie favorise la mutualisation. Le contrôle automatisé à 600 véhicules ajoute une intrusion transversale et compare les champs complets. En circulation mixte, les files non admissibles restent sur la grille. Les durées dépendent de la charge de la machine. Les cibles de 2, 5 et 12 ms ne sont pas atteintes lors de la campagne publiée.

Le contrôle séparé dans Rivage exécute 120 pas de world.step et driveStep avec 132 agents, 68 véhicules dont un en mouvement au maximum, et 10 carrefours. La médiane combinée observée est de 34,38 ms, le P95 de 84,17 ms et le P95 de conduite de 6,47 ms. Il ne permet pas de déduire les performances des grandes flottes dans le monde complet. Pas de rendu matériel qualifié.
