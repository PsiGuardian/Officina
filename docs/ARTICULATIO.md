# ARTICULATIO · contrôle court des vêtements

OFF-013 et OFF-020, qualification partielle. Node 24, depuis OFFICINA. Base OFFICINA 0506677d5663db9e88917d2fcc70741d1861c995 et Origins cb883e46f322d98cae22032efe56c8bae0125f98a9b88cd2bc913855a4dc0015.

- `node tools/articulatio.mjs` examine les 180 mesures archivées dans ANATOMIA.json, sans GLB ni lancement du monde. Utiliser cette commande pour hiérarchiser les défauts déjà mesurés.
- `node --test tests/articulatio.test.mjs` teste le comparateur et les refus.
- `node tools/articulatio.mjs base ../arkhe-origins` recalcule huit poses avec les trois GLB vérifiés. Remplacer base par full ou legs pour évaluer un transfert. Le rapport détaillé inspection-output/articulatio-MODE.json se charge dans tools/textura-view.html.
- Code 2 si une pose présente davantage de faces touchées ou de paires en intersection sur un vêtement, ou davantage de paires médiales source. Les contacts ponctuels sont exclus. Code 1 pour un audit invalide. Code 0 sur une campagne courte sans hausse. Le mode de consultation des archives ne bloque pas sur les défauts historiques.

## Choix des poses et résultats

Les deux avatars sont évalués à mi-parcours de Sitting_Enter et Walk_Loop, au quart de Crouch_Idle_Loop et en A_TPose. Ces poses ont été choisies à partir des défauts connus. Le contrôle court ne couvre pas les régressions sur d'autres phases et ne valide aucune nouvelle animation. Une variante prometteuse passe ensuite la [campagne complète](ANATOMIA.md) et la revue visuelle. Les zones de la carte sont des bandes approximatives au repos.

| Variante | Somme des temps internes sur 60 poses archivées | Sur 8 poses recalculées | Hausses locales, 8 / 60 poses |
|---|---:|---:|---:|
| Actuelle | 147,568 s | 17,330 s | 0 / 0 |
| Transfert complet | 135,724 s | 15,649 s | 6 / 51 |
| Jambes | 92,804 s | 15,339 s | 5 / 35 |

Sommes de elapsedMs hors démarrage et chargement, relevées lors de campagnes distinctes. Les 24 lignes sont identiques aux lignes historiques hors durée, y compris les paires de triangles. Le contrôle court retrouve la plus forte hausse du nombre de faces touchées dans les deux cas, à mi-assise. Le transfert complet ajoute 231 faces sur le haut féminin et le transfert des jambes en ajoute 47 sur le haut masculin. Aucun changement de geste ou de tenue en jeu.

Le calcul construit désormais une seule grille des surfaces source par pose, partagée entre les trois vêtements. Les surfaces médiales gardent leur propre index filtré. L'accélération globale provient surtout de la réduction de l'échantillon. Les données archivées restent une référence et ne sont jamais remplacées par une exécution rapide.
