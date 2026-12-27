# TECHNICA III · DYNAMICA

Base OFFICINA 0.5.0 (c52bbe63a873112bd19095b2b702366de77ee24b). Révision 0.6.0.

## Rapprochement

Le document REALISMUS d’Origins (dev.130.27, commit 403c2ee99903bb754d2bd181a16c79a481d163436efd589a7e9ebb95ace1a778) contient les 324 exigences. Le registre maître reste l’autorité des statuts. Les repères REALISMUS servent à la lecture et ne créent pas de nouveaux identifiants historiques.

| Priorité | Sujet | Références | État de cette livraison |
|---|---|---|---|
| P0 | Transfert du poids | ARK-007, ARK-009, FTB-039/040 | Déplacement du bassin prescrit et mesure de l’appui ; dynamique des forces du corps à faire |
| P0 | Rotation du bassin | FTB-038, FTB-046 | Rotation prescrite synchronisée aux poses ; qualification biomécanique ouverte |
| P0 | Armement et accélération | FTB-033 à 037 | Trajectoire de frappe échantillonnée et IK des jambes ; accélération du corps entier à calibrer |
| P0 | Pied d’appui | ARK-009, FTB-039/040 | Cheville ancrée par IK pendant le déplacement du bassin ; pas de marche avec alternance d’appuis |
| P0 | Dribbles manuels en déplacement | CER-04, FTB-006/013/017/030 | Conduite native disponible dans PEDILUDIUM ; contacts manuels mobiles à développer |
| P1 | Double contact | FTB-024 | Deux contacts indépendants, choix du second par le joueur et perte possible à qualifier |
| P1 | Roulette | FTB-022 | Rotation, appuis mobiles et contacts successifs à développer |
| P1 | Magnus | FTB-051/057 | Query HYDROS intégrée au banc et à l’option enroulé d’Origins ; coefficients non calibrés |
| P1 | Passes dirigées | CER-03, FTB-004/068 | Ciblage assisté d’un partenaire dans le match d’Origins ; réception et anticipation ouvertes |
| P1 | Gameplay | FTB-002/007/010, SPE-21 | Commandes enroulé et passe ciblée dans Origins ; contrôles manuels mobiles et qualification tactile ouverts |

Les états ci-dessus sont des constats de cette révision. Ils ne clôturent aucune tâche historique. Le registre de référence conserve également les autres domaines REALISMUS, dont les vêtements, la marche, les besoins animaux et les performances.

## Banc

Ouvrir `/technica.html` après `OFFICINA_ORIGINS=../arkhe-origins npm start`. Cocher le transfert du bassin et régler le vent latéral. La lecture interpole les positions et orientations des os enregistrés. La comparaison sans transfert conserve le banc stationnaire antérieur.

Le déplacement et le lacet du bassin sont des trajectoires prescrites, bornées et synchronisées au cycle du geste. L’IK maintient la cheville d’appui à sa cible et calcule les poses de la jambe active. Le modèle ne résout pas la dynamique intégrale du corps, la réaction au sol, les bras ni la récupération d’équilibre après impact. Le pied de frappe utilise un proxy sphérique vérifié contre la chaussure réelle. Une seule collision est acceptée par essai.

HYDROS calcule la traînée et la portance de Magnus à partir de la vitesse relative à l’air et du spin issu de l’impact. Les coefficients sont des hypothèses de banc. Les données de vol et les poses peuvent être exportées. Le vent est un réglage local du banc. Le jeu utilise pour le moment de l’air immobile pour les frappes techniques.

## Contrôles dans Origins

Les commandes historiques restent disponibles. En possession du ballon, Enroulé utilise un contact oblique. Passe ciblée sélectionne un partenaire admissible du match dans la direction générale du personnage, jusqu’à 35 m. La direction est assistée et la réception reste soumise au moteur de jeu. Aucun changement de trajectoire après la frappe ne force le ballon vers le partenaire. La géométrie de contact du jeu reste un proxy et n’est pas synchronisée à une chaussure articulée.

## Qualification

```bash
OFFICINA_ORIGINS=../arkhe-origins npm test
```

Tests ciblés sur deux avatars et deux pieds, proximité du contact, impulsion, ancrage, déplacement du bassin et influence du vent. La validation visuelle WebGL et les essais de commandes mobiles restent ouverts. Les seuils de contact proviennent du protocole TECHNICA précédent.
