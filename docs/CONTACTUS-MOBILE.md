# LIBER PEDIS · CONTACTUS mobile

OFFICINA 0.7.0 propose un banc de course et de marche avec deux commandes de touche indépendantes. Le terrain est plat et le déplacement du personnage utilise Viator d’Origins. Les clips UAL Walk_Loop et Jog_Fwd_Loop fournissent la locomotion. Les jambes sont orientées par le solveur de contact existant d’Origins. La chaussure est calibrée sur le GLB original.

## Essayer

```bash
OFFICINA_ORIGINS=../arkhe-origins npm test
OFFICINA_ORIGINS=../arkhe-origins npm start
```

Ouvrir http://127.0.0.1:8780/contactus.html. Choisir l’allure, la distance initiale et les instants des touches droite puis gauche. La lecture affiche le rig, le ballon, les tentatives et les impulsions. Le calcul du banc s’effectue à 120 Hz et les poses sont enregistrées à 30 Hz pour la lecture.

## Contrat et limites

Le module réutilise `linearRadiusEntry` de HYDROS, épinglé à d8cdf8dbf3ebf515c4a0b7b5d5861eedf5b8d362, et le solveur d’impact rigide déjà fourni par Origins. La recherche du premier contact est continue pour les centres sphériques à vitesse linéaire pendant le pas. La proximité de la chaussure déformée est contrôlée sur le maillage échantillonné à la pose de fin de pas, avec une tolérance de 25 mm. Une vitesse de proxy supérieure à 12 m/s est rejetée. Les cibles inaccessibles sont rejetées par l’IK. Le ballon évolue librement entre les touches.

La trajectoire du pied et la fenêtre de commande restent guidées. Les appuis proviennent du clip, sans bilan des forces du corps. Une seconde touche peut échouer après éloignement du ballon. Ce banc ne qualifie pas encore un double contact réussi ni la roulette complète. Il ne modifie pas les commandes d’Origins. Les captures WebGL et la qualification mobile restent à effectuer.

## Registre

| Référence existante | Résultat |
|---|---|
| FTB-013 / CER-04 | Première conduite testée en déplacement dans le banc |
| FTB-024 / CER-04 | Deux demandes indépendantes, seconde touche conditionnelle, réussite du double contact à qualifier |
| FTB-022 / CER-04 | Roulette biomécanique à poursuivre |
| FTB-035 / ARK-003 | IK existante réutilisée avec rejet des cibles hors portée |
| FTB-041 / ARK-007 | Impulsion HYDROS et mesures du contact |
| OFF-006 / OFF-007 | Visualisation et export des mesures dans le banc |

Les états historiques restent inchangés. La prochaine étape est de qualifier le transfert des poses et des contacts continus dans Origins, puis les appuis et les deux semelles de la roulette.
