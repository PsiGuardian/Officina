# KARTING MAGNA III · IMMERSIO

OFFICINA 0.40.0 prolonge le [banc de conduite](KARTING-MAGNA-II.md). Les règles de jeu, les patrons, les accessoires, le squelette et les calculs des appuis restent dans Origins. Le banc garde uniquement ses témoins et son historique local.

## Ouverture

Depuis le dossier OFFICINA, lancer `OFFICINA_ORIGINS=/chemin/arkhe-origins node serve.mjs`, puis ouvrir [le banc](http://127.0.0.1:8780/karting.html). Changer d’onglet ouvre une nouvelle session. Exporter le relevé avant de quitter.

- **Circuit** conserve la course, la grille et le banc mécanique.
- **Équipement** permet de comparer les huit gabarits HUMANUM sur les cinq châssis, de tourner autour des pièces isolées et de régler les teintes et la visière. Les commandes de pédales et de braquage mettent à jour les écarts entre les extrémités du rig et leurs cibles. Les pièces debout montrent les deux patrons d’origine, avant adaptation au siège. Les LOD 1 et 2 du kart partagent la tenue allégée.
- **Club** permet de régler la confiance, la prudence et la distance d’une adulte témoin. Inviter Noor, réserver, tenter un portage et l’interrompre ou avancer par pas d’une seconde. Les actions sont validées par `club.js`. Les coordonnées du témoin sont transmises lors du dialogue et du départ du portage. La commande **Interrompre** simule son indisponibilité pendant le geste.

## Registre de qualification

| ID | Responsable | Dépendances | Critère et résultat |
| --- | --- | --- | --- |
| IMM-16 | OFFICINA · inspection | `apparel.js`, `model.js`, HUMANUM, dix GLB | Qualifié sous Chromium avec WebGL logiciel. Les deux coupes et les accessoires apparaissent dans le banc, la visière change le rendu mobile, les valeurs des contacts sont finies et les teintes figurent dans le relevé. |
| IMM-17 | OFFICINA · club | `club.js`, `drive.js` | Qualifié sous Chromium. Invitation refusée à distance puis acceptée, réservation, portage impossible sans accord, interruption, second essai jusqu’au passage, restitution et export vérifiés. |

La vérification initiale a utilisé une copie locale des 76 ports contrôlée par empreintes. L’intégration finale IMM-18 se vérifie après actualisation du manifeste d’Origins.

## Contrats et limites

`lib/kart-source.mjs` ajoute deux modules et dix GLB à la liste fermée. Chaque lecture repasse par le contrôle SHA-256. Le rendu de l’inspecteur ne demande une image qu’après une modification, un redimensionnement ou un mouvement de caméra. Les clones possèdent leurs matières personnalisées et leurs squelettes. Les ressources partagées sont libérées par la bibliothèque de modèles.

Les exports `officina-immersion/equipment/1` et `officina-immersion/club/1` incluent l’empreinte des ports. Le premier consigne les réglages, la caméra, la note et les distances en mètres en position assise. Le second fournit les étapes, les réponses et l’état du parc. Les écarts ne mesurent pas les intersections du tissu. Le banc du club ne charge ni la ville ni la sauvegarde du joueur. Les trajets, les conséquences sociales en ville et la continuité de la scène se qualifient dans Origins.

## Vérification reproductible

Avec Node.js 22 ou supérieur et Playwright Python, lancer les commandes suivantes depuis OFFICINA. Exécuter le dernier test dans un second terminal pendant que le serveur fonctionne.

```sh
KART_ORIGINS=/chemin/arkhe-origins node --test tests/kart-*.test.mjs
OFFICINA_ORIGINS=/chemin/arkhe-origins node serve.mjs
python3 tests/kart_immersion_browser.py --chromium /chemin/chromium
```
