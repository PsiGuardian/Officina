# OFFICINA 0.30.0 · VESTIARIUM II · SARTORIA

Base OFFICINA `d6354dc8f1da69611592e0f73187549eb1ca6cf4`. Essais sur les ressources ARKHÉ Origins `256aabb42549859a3446a8d3a3f961b8a610fc1398fa75955f74049d6e784ff9`. Aucun GLB modifié ou redistribué. Le catalogue et GLB_MANIFEST du jeu restent les références pour les licences et empreintes.

## Démarrage

Depuis la racine OFFICINA, exécuter `node serve.mjs 8780` puis ouvrir [le vestiaire](http://127.0.0.1:8780/vestiarium.html). Pour le mode léger, lancer `OFFICINA_AUTONOMIA=1 node serve.mjs 8780`.

En l’absence de raccordement, l’accueil, SPECULUM et VESTIARIUM proposent une saisie du chemin local du dépôt de confiance. Indiquer le dossier qui contient package.json, assets et src. Le bouton « Relier Origins » rouvre le dialogue après fermeture. Une saisie valide vérifie les deux personnages et la banque UAL, puis recharge la page. Les autres onglets doivent être rechargés. Le raccordement reste actif pour ce processus. Pour le changer, redémarrer le serveur. La variable OFFICINA_ORIGINS permet de le définir au démarrage.

POST /raccord accepte du JSON local de même origine sur la boucle locale, avant le premier montage réussi uniquement. Le serveur lit les ports autorisés. Les deux versions de porous-relief.js ont des chemins et empreintes SHA-256 distincts dans lib/speculum-source.mjs. Le fichier correspondant à l’import doit être installé dans Origins. Aucun remplacement entre révisions.

## Registre

Responsable des quinze tâches, OFFICINA. Les patrons concernent uniquement les deux silhouettes Quaternius d’Origins au repos. Les fonctions de rendu réutilisent les coques et animations du jeu. Le rendu appelle le correctif des hanches avec le tick existant. Les mesures d’intersection sont déclenchées à la demande dans le worker SPECULUM qui utilise MORPHOS. Aucune nouvelle boucle physique.

| ID | Dépendance et critère observable | État |
|---|---|---|
| SAR-01 | Lire les repères du squelette et adapter manches, taille et genoux | Vérifié F/M |
| SAR-02 | T-shirt rond ou V, allongement de 0 à 9 cm | Implémenté |
| SAR-03 | Débardeur et bras découpés avec la même frontière | Implémenté |
| SAR-04 | Chemise avec col rapporté, boutons et poignets texturés | Implémenté |
| SAR-05 | Sweat ample avec capuche rabattue liée au buste | Implémenté |
| SAR-06 | Veste ouverte avec doublure partielle, blouson fermé ou manteau court | En qualification |
| SAR-07 | Jean, cargo à poches et jogging resserré aux chevilles | Implémenté |
| SAR-08 | Short et bermuda positionnés par rapport au genou | Implantation vérifiée F/M |
| SAR-09 | Chaussettes à bord renforcé et relief côtelé | Implémenté |
| SAR-10 | Baskets avec semelle, relief, laçage, œillets et languette stylisée | Implémenté |
| SAR-11 | Chaussures de ville, bottines et sandales pondérées entre pied et avant-pied | Vérifié sur poses |
| SAR-12 | Poches rapportées, bande de taille, fermeture et traces de couture | Partiel, ceinture intégrée et détails stylisés |
| SAR-13 | Corriger l’ourlet et examiner cinq paires de surfaces visibles | En qualification, croisements résiduels |
| SAR-14 | Ajuster l’aisance de 0 à 18 mm et la longueur, relire les recettes 0.29 | Vérifié par aller-retour |
| SAR-15 | Parcourir 13 tenues, 43 clips et 3 instants sur chaque silhouette | Vérifié pour les échantillons |

## Qualification reproductible

```bash
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
node --test tests/raccord.test.mjs
SARTORIA_SCAN=1 npm run vestiarium
```

Le parcours vérifie les poids, les transformations et des sommets échantillonnés à 5 %, 48 % et 90 % de chaque clip. Il vérifie aussi le retour au patron initial après modification. SARTORIA_SCAN ajoute les mesures géométriques à 48 % sur trois clips. Dans le vestiaire, sélectionner la zone, cliquer sur « Analyser la pose » et tourner la caméra. Le changement de pose ou de tenue annule le relevé. Les arêtes communes et contacts ponctuels sont comptés séparément. Le tracé se limite à 500 contacts.

Comparaison avec 0.29 sur les mêmes clips démarrés séparément, à 48 %, un tick de 1/30 s avec avance 2 et vent 1. Les nombres sont des paires de triangles partageant un segment hors arêtes communes. Les résultats peuvent varier avec l’historique des plis et du vent.

| Tenue et pose | Surfaces | F avant → après | M avant → après |
|---|---|---:|---:|
| Athlétisme · Walk_Loop | Haut et bas | 153 → 0 | 155 → 0 |
| Athlétisme · Walk_Loop | Haut et peau | 189 → 107 | 220 → 50 |
| Ville · Sitting_Idle_Loop | Veste et haut | 383 → 108 | 758 → 308 |
| Ville · Sitting_Idle_Loop | Haut et bas | 377 → 145 | 304 → 70 |
| Bord de mer · Crouch_Idle_Loop | Haut et bas | 318 → 72 | 248 → 50 |

Les surfaces comparées changent avec la coupe. La veste ouverte omet les triangles entièrement couverts. Les modèles fermés remplacent le haut visible. Les membres révélés proviennent du maillage de la tenue source. Il n’existe pas de corps intégral indépendant sous les vêtements. Les longueurs cumulées ne mesurent ni profondeur ni volume. La torsion de la hanche peut aussi déclencher le pli. Les détails rigides, accessoires et chaussures restent à examiner visuellement. Le rendu studio simplifie textures et éclairage. WebGL interactif et Android restent à qualifier.
