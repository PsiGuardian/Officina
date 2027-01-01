# MERCATURA VIII · CULINA et LECTUS

Ouvrir lectus.html à partir du serveur OFFICINA puis choisir les fichiers GLB d’Origins (assets/culina). Quand les deux dépôts sont servis côte à côte, le chargement est automatique. Le changement de couleur cible seulement Housse. L’atelier propose une vue de dessus, une vue en perspective, une caméra libre et les deux niveaux de détail.

## Lits à l’échelle réelle

| Matelas | Enveloppe avec linge, cm | Triangles proches | Triangles éloignés | Poids proche / éloigné |
|---|---|---:|---:|---:|
| 90 × 200 | 106,9 × 217,7 | 13 728 | 2 436 | 326 / 69 Kio |
| 140 × 200 | 156,7 × 217,7 | 15 552 | 2 796 | 369 / 78 Kio |

Deux patrons de six vues ont précédé le modèle maître paramétrique tools/lectus.py. Le rendu de contrôle est produit par réimport des GLB dans Blender. Les cinq maillages par modèle incluent un matelas indépendant et une couette à normales de tissu. Les pieds, le cadre et les oreillers restent fixes. L’animation de couchage appartient au personnage. La collision simplifiée suit le couchage au rez-de-chaussée et le cadre à l’étage, sans collision souple du linge. Les volumes textiles dépassent des emprises rigides.

## Contrôles courts

Les 240 places de couchage du rez-de-chaussée ont une approche accessible à l’initialisation et leurs identifiants sont conservés dans le jeu. Les tests relisent une sauvegarde et vérifient le nombre de places. Le contrôle WebGL des trois instances de chambre a vérifié la housse terre cuite sur les deux tailles puis le démontage. Les 32 contrôles ciblés du jeu incluent le repas interrompu, les quantités, la reprise des deux cuissons, les ustensiles absents, le rejet des aliments brûlés ou périmés et les deux orientations de façade.

## LEVITAS

Comparaison alternée sur le même état, après deux tours de chauffe, sept paires de huit recherches sur chacun des 121 comptoirs. La médiane CPU de 968 recherches de couteau passe de 77,528 à 4,284 ms (−94,5 %). Ce résultat est local au banc de recherche. Les quantités, supports et détenteurs restent lus en direct.

| Monde libre, graine 427, 240 humains mobiles | Avant | Après |
|---|---:|---:|
| Initialisation du banc Node, ms | 11 360 | 15 391 |
| CPU des six pas, ms | 9 845 | 15 510 |
| Pas le plus lent, ms | 3 491 | 9 540 |
| Pic RSS, Kio | 165 524 | 172 840 |
| Tas en fin de fenêtre, Mo | 43,24 | 63,40 |
| Appels à la sixième image, navigateur | 252 | 252 |
| Triangles à la sixième image | 107 250 | 107 274 |
| Images/s sur cinq intervalles de démarrage | 1,24 | 0,50 |
| Intervalle maximal, ms | 2 261 | 6 445 |

Le coût global augmente dans cette fenêtre. Les relevés initiaux dans culina.json illustrent une forte variabilité. Les mesures précèdent l’intégration de LEVITAS VII et la dernière correction de sélection des ingrédients. La comparaison navigateur a précédé l’indexation finale. Les quatre GLB sont testés séparément. Le démarrage de Rivage en rendu logiciel SwiftShader 880 × 510 ne charge pas tous les modèles et textures du jeu. Les scènes ne sont donc pas représentatives du rendu complet. GPU, VRAM, allocations cumulées, performances stabilisées et objectif de 60 images/s restent à qualifier.

Indexation par foyer, mise en commun des géométries, cache borné de quatre sources, changement de LOD avec hystérésis et montage de la seule maison visitée. Les tris de vaisselle sont effectués à la reconstruction de l’index. Le vieillissement parcourt les seules assiettes chargées. Le filtrage de caméra existant reste actif. Aucun bénéfice établi pour des imposteurs, de l’occlusion supplémentaire, du baking, des pools supplémentaires, de la quantification ou un second générateur en jeu. Aucune modification audio ou du bundler. Texture normale procédurale de 64 pixels de côté. Aucun décodeur Meshopt ou KTX2 supplémentaire imposé. Les maîtres restent reproductibles avec Python et NumPy.

    python tools/lectus.py ../arkhe-origins/assets/culina
    blender -b -P tools/lectus-render.py -- ../arkhe-origins/assets/culina Rendu.png
    CUL_BASE=../origins-avant OFFICINA_ORIGINS=../arkhe-origins node tools/culina.mjs
    OFFICINA_ORIGINS=../arkhe-origins node --test tests/{lectus,consumptio}.test.mjs

# MERCATURA VII · CONSUMPTIO

La page mercatura.html lit consumptio.json. Les cinq contrôles CNS du jeu couvrent le besoin individuel, les préférences, la liste et les arbitrages, le ragoût servi à deux, la poêlée de secours et la conservation des portions HABITARE. Le banc appelle directement Origins. La mesure du monde ne rejoue pas le scénario de cuisine.

## LEVITAS · Rivage, 240 habitants en mouvement

Node 24.24, graine 427, 204 habitants et 36 régionaux, sans animaux. Six pas de 0,5 s et cinq appels VIATOR de 0,1 s par pas. Deux exécutions consécutives, version antérieure puis candidate. La section initial conserve aussi les premiers relevés, plus sensibles aux autres processus. Le CPU cumule les fils du processus. Les durées murales sont distinctes.

| Mesure | Avant | Après |
|---|---:|---:|
| Modules JS concernés, octets | 197 023 | 202 888 |
| Initialisation du banc, ms | 5 980 | 5 065 |
| CPU des six pas, ms | 3 862 | 4 453 |
| Pas le plus long, ms | 1 644 | 1 852 |
| Temps MERCATURA cumulé, ms | 17,10 | 19,15 |
| Pic RSS, Kio | 165 516 | 173 868 |
| Tas JS en fin de mesure, Mo | 71,87 | 60,71 |
| CPU médian de 32 bilans, ms | 2,489 | 1,587 |

Après trois séries de chauffe, neuf paires alternées sur le même état, avec 22 528 unités de demande cumulées par lot de 32 bilans dans les deux versions. La médiane baisse de 36,2 % sur ce calcul. Le CPU total augmente de 15,3 % sur cette fenêtre de démarrage. La dispersion et la courte durée ne permettent ni attribution causale de cette hausse, ni conclusion en régime établi. Les variations nettes du tas incluent le ramasse-miettes et ne comptent pas les allocations.

Chromium logiciel SwiftShader, 880 × 510, 240 humains, premières sept images, 0,96 puis 0,60 image/s sur les six intervalles. Plus long intervalle de 3 810 puis 5 839 ms. À la sixième image, 252 appels et 107 250 triangles dans chaque cas. Plusieurs dizaines de ressources absentes dont GLB et textures, chargement asynchrone différent, temps GPU et VRAM inconnus. Ces données de secours ne qualifient ni la fidélité graphique ni les 60 images/s.

L’index des frigos évite le parcours des autres ressources. Les budgets et déficits sont partagés pendant une revue, les prix pendant un panier. Les contrôles physiques et le paiement restent actifs. Aucun traitement périodique global ajouté. La mise en commun de ces petits objets temporaires augmenterait le risque de conserver des réservations périmées, sans gain mesuré. Aucun changement de scène, maillage ou son. Culling, instancing, LOD, imposteurs, éclairage précalculé, quantification, génération, Meshopt, KTX2 et synthèse audio restent inchangés. Aucun changement du bundler ou des trajectoires.

## Reproduction

Depuis OFFICINA avec les modules de jeu accessibles et une copie de la révision précédente dans ../origins-avant. Utiliser Node 24. Le script émet un relevé individuel. Le rapport publié réunit les deux relevés, les contrôles du jeu et les mesures de rendu.

    OFFICINA_ORIGINS=../origins-avant node tools/consumptio.mjs
    OFFICINA_ORIGINS=../arkhe-origins CNS_BASE=../origins-avant node tools/consumptio.mjs
    OFFICINA_ORIGINS=../arkhe-origins node --test --test-name-pattern='CONSUMPTIO|LOGISTICA' tests/{mercatura,consumptio}.test.mjs

La vérification du manifeste courant porte sur VII. Le relevé VI conserve sa propre empreinte et sa référence d’origine.

# MERCATURA VI · LOGISTICA

La page mercatura.html présente les trajectoires mesurées à Rivage, le journal des arrêts et reprises, la réception, le paiement et la consommation d'énergie du caisson. Le rapport logistica.json est rattaché à l'empreinte du manifeste d'Origins.

Depuis OFFICINA avec Origins à côté, exécuter les contrôles ciblés suivants.

```sh
export OFFICINA_ORIGINS=../arkhe-origins
node tools/logistica.mjs > essai.json && mv essai.json logistica.json
node --test tests/mercatura.test.mjs
```

Le scénario partagé commence à la récolte. La sauvegarde du coffre chargé est reprise dans deux mondes indépendants de 60 habitants. Dans le premier, un obstacle piéton fixe est présenté à VIATOR pendant 16 secondes à la sortie du parking, y compris après rechargement. Dans le second, une voiture de test occupe le quai initial après le départ. Le véhicule chargé conserve sa pose, sa vitesse et ses contrôles natifs. Les deux essais s'arrêtent à la mise en réserve et contrôlent le bilan. Les tests unitaires Origins couvrent séparément les deux producteurs, la tournée commune et le transbordement. La campagne à grande population reste suspendue.

Les anciens fichiers mercatura.json, economia.json et abundantia.json restent associés aux mesures de MERCATURA V. Les commandes historiques suivantes concernent uniquement cette révision.

# MERCATURA V · ECONOMIA

La page mercatura.html lit les campagnes enregistrées. Aucun moteur commercial n'est recopié dans OFFICINA. Les rapports contrôlent les empreintes des modules Origins.

## Reproduction

Depuis OFFICINA, avec la version associée d'Origins et Node 24, exécuter les commandes suivantes. Les fichiers de travail peuvent être placés dans un répertoire temporaire.

```sh
set -e
export OFFICINA_ORIGINS=../arkhe-origins
d=$(mktemp -d)
node tools/mercatura.mjs > "$d/normal.json"
node tools/mercatura.mjs --rival > "$d/rival.json"
node tools/abundantia-load.mjs > "$d/load.json"
node tools/economia.mjs 2400 > "$d/small.json"
node tools/economia.mjs 5000 > "$d/medium.json"
node tools/economia.mjs 10000 > "$d/large.json"
node tools/economia.mjs 2400 150 > "$d/extended.json"
node tools/economia.mjs --report "$d/rival.json" "$d/small.json" "$d/medium.json" "$d/large.json" "$d/extended.json" > "$d/economia.json"
cp "$d/normal.json" mercatura.json
cp "$d/load.json" abundantia.json
cp "$d/economia.json" economia.json
node --test tests/mercatura.test.mjs
```

## Étendue des essais

- ECO-01 à ECO-08 · Rivage utilise 60 habitants et 32 véhicules. Dans un deuxième monde indépendant, la trésorerie du premier magasin est initialisée à zéro. Le concurrent reçoit la commande. Les deux scénarios contrôlent la somme des portefeuilles, des caisses et de l'exploitation à chaque pas, les rechargements, la panne, les quatre rémunérations et le rangement des achats. Le producteur, le livreur et l'employé de rayon peuvent être le même habitant. Les fonds de départ diffèrent entre les deux scénarios.
- ECO-09 · À population exacte, createWorld utilise la graine 427 sans habitat régional ni animaux. L’activation de CITE et des deux véhicules suffit au marché de test. L’observateur se trouve près du magasin avec une visibilité vide. Le moteur WORLD avance de 1 s, suivi de dix sous-pas VIATOR de 0,1 s. La mesure commune dure au plus 78 s, ou jusqu'à réception. Un deuxième essai à 2 400 prolonge la fenêtre jusqu’à 150 s. Les positions observées permettent de compter les habitants déplacés au moins une fois. Ce nombre ne mesure ni clients ni piétons simultanés.
- La première vérification exigeait plus de 130 m en 78 s. Cet objectif n’a pas été atteint sur les trois scènes denses. Le rapport sépare le critère de livraison, visible dans routeComplete, des contrôles de conservation et de déplacement. La prolongation à 2 400 obtient la réception à 102 s. À 5 000 et 10 000, les lots restent dans le coffre en fin de fenêtre. La livraison dans ces conditions reste à qualifier. Les essais ne désactivent aucun obstacle et n'accordent aucun paiement de réception à distance.
- Les durées de WORLD et VIATOR incluent METRIA, sans WebGL. cpuMs désigne le CPU du processus avec les contrôles du banc. medianMs et p95Ms sont les durées murales des pas. timing couvre seulement l'appel à marketStep. Des essais ont tourné en parallèle, donc les durées ne constituent pas une comparaison de machines ou de FPS.
- La campagne abundantia.json reste un test de caisse isolé. Pour la comparaison des budgets, les mêmes 128 acheteurs sans liquidités dépendent d'un autre adulte. Chaque variante inclut la revue des besoins. La première recherche les cohabitants client par client, la seconde cumule leurs fonds pendant la revue. Les réponses doivent être identiques. Quatre mesures alternées suivent le préchauffage. Les gains sont propres à ce scénario de paiement partagé.

## Historique de MERCATURA IV · ABUNDANTIA

Depuis OFFICINA avec Origins à côté, exécuter `OFFICINA_ORIGINS=../arkhe-origins node tools/mercatura.mjs > essai.json && mv essai.json mercatura.json` puis `OFFICINA_ORIGINS=../arkhe-origins node tools/abundantia-load.mjs > charge.json && mv charge.json abundantia.json` et `OFFICINA_ORIGINS=../arkhe-origins node --test tests/mercatura.test.mjs`. Ouvrir mercatura.html via le serveur HTTP. Le tableau affiche la dernière exécution enregistrée. Le champ source identifie le SHA-256 du manifeste SHA256SUMS d’Origins.

APR-01 à APR-07 restent sous la responsabilité du jeu. APR-08 utilise le scénario Rivage de SIGNALIS, graine 427. Le champ commence planté et vide de stock. WORLD avance de 0,5 s puis VIATOR effectue cinq pas de 0,1 s. Le banc vérifie le bilan après chaque pas, la vitesse de déplacement, la reprise en mouvement pendant la livraison puis pendant le retour du client, et la succession des transferts du lot réfrigéré. Une branche de la sauvegarde après chargement rend le véhicule indisponible pendant 55 s via flooded. Les huit unités doivent rester au coffre. Le contrôle des achats concurrents et des interruptions ciblées est dans tests/mercatura.test.mjs côté Origins. Toutes les combinaisons de panne et de saison ne sont pas couvertes.

Les temps METRIA mesurent la durée écoulée de la fonction de marché, hors conduite, moteur agricole, rendu et scénario de panne. processCpuMs couvre le processus de simulation et ses contrôles sur le trajet nominal. Les mesures dépendent de la machine. Le nombre de révisions mesure la fréquence des décisions, pas le pourcentage de gain CPU.

## Ressources

Les deux patrons multiangles Etal.png et Produits.png précèdent la modélisation. Rendu.png montre le kit GLB importé dans Blender. Les modèles procéduraux simplifient les détails des patrons. Le générateur tools/mercatura-kit.py requiert Python, Pillow et NumPy. Le manifeste assets/mercatura/manifest.json côté Origins référence les empreintes des patrons et du modèle. Toute modification du modèle impose de requalifier le rendu et ces empreintes.

## Qualification du retour

La préparation de l’essai gare la voiture du foyer a13–a19 via la commande park et les pas de manœuvre HABITARE lors de la première mise en rayon. Aucun stock ni besoin n’est modifié pour déclencher la commande. Le conducteur est sélectionné par le jeu. Le retour s’achève dans l’allée du garage pour permettre la descente et le retrait des achats. Le banc contrôle les deux cultures, l’identité de la voiture, la remise au froid de chaque ligne, la fermeture et la restauration. Le test Three.js vérifie l’angle du panneau articulé, le déplacement du sac et la suppression du montage temporaire. Aucun rendu GPU chronométré.

Le banc distingue la livraison, le trajet aller du premier acheteur et le retour avec son achat au coffre. Les distances sont intégrées sur les positions de VIATOR. La mesure se termine après la fermeture de la porte. Une nouvelle restauration contrôle le foyer, la présence de la portion dans le registre thermique et son âge. La trace route conserve les coordonnées des tronçons chargés. Le cumul refrigerated mesure les entrées dans le circuit domestique indépendamment des consommations ultérieures. Aucun nouveau modèle 3D n’est requis.

## Boutique et contrôle de charge

Le trajet natif à Rivage comprend 60 habitants et 32 véhicules. Il vérifie les accès avant et arrière, les obstacles, la réception, le paiement devant un salarié, la commission et le solde de caisse. Les tests de deux clients et de livraison le lendemain sont des tests ciblés côté Origins.

Le banc de charge utilise createWorld avec 2 400, 5 000 et 10 000 habitants et constitue des foyers de deux personnes. Il mesure en isolation le calcul collectif des besoins et une commande par foyer sur une série de chauffe puis quatre séries mesurées. Chaque essai de caisse dispose d’un stock de test réinitialisé de sept produits et d’un budget de 500 centimes. Les vérifications de conservation et du refus du second débit sont comprises dans le temps CPU. Les commandes sont successives. Ces effectifs ne correspondent pas à autant de clients présents dans la boutique. La circulation, les déplacements à pied et le rendu sont exclus. Le temps par panier varie avec le ramasse-miettes et la compilation du moteur JavaScript.

Les patrons Boutique.png et Verger.png sont antérieurs à Abundantia.glb. La vue Abundantia.png est une mise en scène dans Blender avec le toit retiré et des produits disposés pour la présentation. Le jeu dérive le contenu des rayons des lots réellement présents. Le générateur utilise les primitives de mercatura-kit.py. Exécuter `python tools/abundantia.py ../arkhe-origins/assets/mercatura/Abundantia.glb` pour reconstruire le complément. Le modèle Marche.glb est inchangé.

## SOMNUS I · QUIES

Depuis OFFICINA avec arkhe-origins à côté, exécuter `node tools/quies.mjs` et comparer à quies.json. L’essai utilise Rivage, graine 427, 204 habitants et 36 régionaux. Il contrôle les identités issues des CSV, échange les côtés d’un couple, exécute les transitions de POSITURA, interrompt un seul sommeil et revérifie les propriétaires.

Les sept séries alternées de 1 200 lectures de place donnent une médiane de 44,34 ms par parcours linéaire et 0,335 ms par index sur cette machine. Cette mesure isolée exclut la construction initiale de l’index. Elle ne représente ni le coût complet du sommeil ni le gain du moteur entier.

Servir les deux dépôts depuis leur répertoire parent et ouvrir quies.html. La vue réutilise le chargeur LECTUS et le panneau de parenté du jeu. Deux curseurs isolent les pressions. Les personnages ne sont pas dessinés dans cet atelier. La déformation reste visuelle, avec calcul sur le lit actif, géométrie locale et retour aux sommets sources à vide. Les quatre GLB pèsent toujours 862 768 octets au total.

Contrôle ciblé avec `OFFICINA_ORIGINS=../arkhe-origins node --test tests/quies.test.mjs tests/lectus.test.mjs tests/consumptio.test.mjs`. Les rapports historiques restent liés à leurs mesures initiales. Le manifeste courant est référencé par quies.json.

## SOMNUS II · FAMILIA

Depuis OFFICINA avec arkhe-origins à côté, exécuter `node tools/familia.mjs`. La fixture commune active les générations uniquement sur demande. Le nouveau monde libre les active dès la création. Le panneau Arbre familial de quies.html ouvre un échantillon de six personnes issu de la simulation. Les mouvements de couette et le couple du premier atelier sont conservés séparément.

Contrôle Rivage à 240 habitants, graine 427. Seize enfants parmi les cent habitants centraux et seize chambres distinctes. Un témoin part du pied de l’escalier, traverse chaque segment avec levelWalk et les contrôles du sol, ouvre la porte, s’allonge dans son lit, se réveille après un bruit local et redescend. Le banc ne mesure pas un trajet depuis une autre rue. La succession simulée à part répartit 1 001 centimes et les droits d’un foyer. Les deux appels successifs vérifient l’absence de double versement.

Comparatif court avec `SOMNUS_FAMILIA=1 node tools/consumptio.mjs`. Six cycles actifs et 240 habitants déplacés. Temps CPU cumulé observé de 10,58 s à 7,84 s, pic RSS de 170 216 à 171 712 Kio. Les foyers changent par conception. Ces durées isolées sur un environnement partagé ne démontrent pas un gain généralisable. Les quatre GLB pèsent toujours 862 768 octets et les matériaux PBR restent ceux de LECTUS. Les tests de la version courante vérifient familia.json, les résultats historiques demeurent dans quies.json.

## FAMILIA III · INFANTIA — atelier v3

Depuis OFFICINA avec Origins dans le dossier voisin arkhe-origins, lancer `node tools/infantia.mjs > infantia.json` puis `node --test tests/infantia.test.mjs`. Servir les deux dépôts sous le même serveur HTTP et ouvrir `/Officina/quies.html`. Le sélecteur affiche le berceau ou le lit double. La famille sur trois générations est un témoin distinct de la liste des élèves. Les règles et les objets 3D viennent d’Origins.

Le scénario court utilise 24 habitants locaux et 36 régionaux. Départ d’un élève depuis sa position initiale à 12,58 m de la classe, accompagnateur à 15,70 m. Fin du cours accélérée puis retour à pied de 161,81 m en six points de passage avec évitement local. Le point de rencontre sert de classe. Contrôles distincts avec positions préparées pour le couchage et la montée dans la voiture parentale arrêtée. Un passage à 18 ans provoqué permet de vérifier les droits et l’attribution d’une adresse libre. Ce parcours ne couvre ni une journée continue ni un trajet motorisé complet.

### LEVITAS · relevé court de développement

Rivage, graine 427, 240 habitants en mouvement, SOMNUS_FAMILIA=1 node tools/consumptio.mjs. Comparaison ponctuelle avant les derniers ajustements de chargement et de garde.

| Indicateur | Avant | Après |
|---|---:|---:|
| Initialisation Node en ms | 12 184,5 | 5 582,4 |
| CPU cumulé sur six cycles en ms | 6 647,8 | 5 716,1 |
| Plus long cycle en ms | 3 575,1 | 2 869,1 |
| Pic RSS en Kio | 169 228 | 171 172 |
| Tas JS navigateur en Mo | 67,0 | 80,3 |
| Première image en ms | 19 223 | 18 774 |
| Appels et triangles à la sixième image | 248 et 102 174 | 248 et 102 174 |
| Images par seconde sur le court relevé | 0,44 | 0,38 |
| Intervalle maximal en ms | 9 093 | 8 570 |
| GLB de literie en octets | 862 768 | 862 768 |

Chromium 880 × 510, SwiftShader, six images au démarrage sur copie partielle. Des ressources manquent, dont 39 requêtes après modification. Le premier relevé a dépassé le délai de collecte après écriture des mesures. Aucun profil matériel GPU, VRAM ou comptage des allocations. La baisse CPU de 14 % n’est pas une estimation stabilisée. La mémoire et la cadence navigateur se dégradent sur cet essai. Objectif de 60 images par seconde non validé.

Index locaux, échéances et calcul des traits à la filiation limitent les parcours répétés. Le berceau mutualise 32 barreaux par instanciation. Visibilité et LOD du mobilier conservés. Aucun changement de compression, imposteurs, éclairage, audio ou rendu global sans bénéfice mesuré sur ce scénario.
