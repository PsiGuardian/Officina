# INCESSUS · contrôle rapide des talons

INC-008, INC-009 et INC-013 restent en qualification. Base OFFICINA 3ce1400 et Origins cb883e4. Les deux avatars et la banque UAL sont contrôlés par empreinte. Les commandes suivantes fonctionnent depuis OFFICINA sous Node 24, avec les GLB locaux installés.

```bash
node tools/incessus.mjs ../arkhe-origins base
ANATOMIA_ORIGINS=../arkhe-origins node --test tests/incessus.test.mjs
```

La première commande exporte les trajectoires dans inspection-output/incessus-base.json. Remplacer base par full ou legs pour les transferts expérimentaux. La seconde compare les trois variantes au [relevé compact](INCESSUS.json). Sans ANATOMIA_ORIGINS les essais sur GLB sont ignorés. Toute modification d'une fenêtre ou de son déplacement au-delà de 0,01 mm déclenche une revue du relevé, y compris si le résultat semble meilleur. Aucune réécriture automatique de la référence.

## Méthode et limites

Chaque cycle est lu à vitesse native sur 240 phases. Après ajustement aux tailles de référence de GRESSUS et habillage Origins, le laboratoire choisit au repos un sommet extérieur bas et arrière de chaque chaussure, centré sur l'axe du talon. Il suit ce même sommet déformé. Une fenêtre regroupe au moins trois phases consécutives à 1 cm ou moins du minimum vertical du talon sur le cycle, avec jonction du début et de la fin de boucle. Une hauteur constante ne suffit pas à délimiter une fenêtre.

La dérive est la distance horizontale maximale depuis le premier échantillon de la fenêtre en simulant une avance rectiligne sur +Z à la vitesse de référence GRESSUS. Le rapport donne aussi les cycles par minute et la distance théorique parcourue à cette vitesse. Les pics dépendent de la durée des fenêtres. La phase basse du talon peut survenir sans contact au sol, surtout en sprint. Ces valeurs ne certifient ni glissement sur appui fixe ni vitesse réelle du personnage. Les correctifs de pose du jeu et HYDROS ne sont pas exécutés. Aucune modification du sélecteur ni du rendu.

| Clip de référence | Cycles/min | Pic gauche / droit, femme (cm) | Pic gauche / droit, homme (cm) |
|---|---:|---:|---:|
| Walk_Loop | 45 | 3,82 / 3,62 | 3,96 / 3,76 |
| Walk_Formal_Loop | 45 | 4,06 / 3,86 | 4,14 / 3,94 |
| Jog_Fwd_Loop | 64,29 | 4,15 / 4,12 | 4,61 / 3,59 |
| Sprint_Loop | 90 | 13,09 / 22,55 | 11,43 / 22,84 |

Les variantes n'apportent pas d'amélioration systématique. Pour Walk_Loop masculin, la fenêtre gauche passe de 64 à 72 échantillons avec le transfert des jambes et le pic passe de 3,96 à 6,22 cm. Examiner les phases communes avec les contacts physiques avant de modifier la cadence.
