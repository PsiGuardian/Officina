# MERCATURA IV · ABUNDANTIA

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
