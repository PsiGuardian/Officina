# SIGNALIS IX · INDETERMINATIO

Le registre SIN-01 à SIN-12 et les règles de conduite sont dans Origins. Le banc URBIS étend le sélecteur à 50 000 véhicules. Le profil de 180 images affiche des marqueurs. Il reste distinct de la campagne CPU et du rendu de Rivage.

## Reproduire la comparaison

Utiliser deux copies de confiance. La référence Origins est le commit 617cfea5766ed6aed2988396732be1a36a91d795cf5301df85d9cc858eb8db58. L’outil vérifie le montage de référence et le montage courant avant import. Depuis OFFICINA avec Node 24, exécuter

```sh
OFFICINA_SIGNALIS_BASE=../origins-viii OFFICINA_ORIGINS=../arkhe-origins \
  node --expose-gc tools/signalis-v.mjs --indeterminatio > signalis-ix.json
```

Le banc utilise des voies indépendantes espacées de 128 m, quatre voitures par voie, un pas de 0,1 s et une vitesse cible de 5 m/s. La remise en circulation ne se fait qu’après le dégagement de la dernière voiture. Les géométries mixtes et les interventions sont vérifiées séparément.

Chaque mode reçoit 60 pas de chauffe. On repart ensuite d’un état initial commun pour 600 pas. L’ordre des quatre exécutions tourne à chaque pas pour réduire le biais de charge. Le gain CPU compare la somme des temps utilisateur et système mesurés par process.cpuUsage. La médiane et le P95 décrivent la durée écoulée par pas. Les comparaisons sont effectuées hors chronométrage. La remise à jour des positions demandées est incluse.

- En observation continue, VIII et IX produisent les mêmes indicateurs routiers. Comparaison exacte par Object.is de la position longitudinale et de la vitesse de chaque voiture à chaque pas.
- En observation espacée, les deux moteurs désactivent la collecte détaillée et livrent leurs états tous les 50 pas. IX peut différer des positions. Les états complets sont comparés à la référence continue toutes les cinq secondes simulées et la sauvegarde finale de IX est contrôlée.
- Le ratio de décisions évitées mesure les pas-véhicule en projection ou en suspension. Son dénominateur est le produit du nombre de véhicules par le nombre de pas. Il ne représente pas un gain CPU.

## Contrat de lecture

read() restitue des références empruntées pour observation synchrone. Ne pas les conserver pour écrire. interrupt() et l’accès à vehicles restituent d’abord les positions et abandonnent le mode exclusif avant une intervention. save() capture les valeurs matérialisées et l’horloge. La reprise reconstruit les certificats à partir des états sauvegardés.

La mobilité différée est limitée aux segments admis par le contrôleur. Dans la ville, le conducteur reste sous VIATOR, avec une observation mutualisée et une attente optimisée au rouge. Aucun résultat de cette campagne ne qualifie le rendu de 50 000 modèles 3D.

## Mesures sur le banc de files isolées

Durées par pas en millisecondes. Chaque gain CPU est calculé par rapport à VIII avec la même fréquence de lecture. Les durées incluent les restitutions demandées. Le P95 concerne le mode continu de IX.

| Véhicules | VIII médiane | IX médiane | IX P95 | Gain CPU continu | VIII médiane espacée | IX médiane espacée | Gain CPU espacé |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 5000 | 5,97 | 4,50 | 9,69 | 25,2% | 6,17 | 3,65 | 41,1% |
| 10000 | 8,87 | 4,88 | 13,16 | 41,9% | 7,98 | 3,90 | 52,5% |
| 20000 | 18,67 | 11,59 | 21,79 | 39,9% | 15,99 | 7,49 | 49,5% |
| 50000 | 94,31 | 48,13 | 80,58 | 45,4% | 68,49 | 53,44 | 20,1% |

Le contrôle séparé de Rivage figure sous city dans signalis-ix.json. Les résultats du banc ne mesurent ni le rendu GPU ni la cadence du jeu complet.
