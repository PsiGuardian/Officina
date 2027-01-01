# MERCATURA I · Approvisionnement

Depuis OFFICINA avec Origins à côté, exécuter `OFFICINA_ORIGINS=../arkhe-origins node tools/mercatura.mjs > essai.json && mv essai.json mercatura.json` puis `OFFICINA_ORIGINS=../arkhe-origins node --test tests/mercatura.test.mjs`. Ouvrir mercatura.html via le serveur HTTP. Le tableau affiche la dernière exécution enregistrée. Le champ source identifie le SHA-256 du manifeste SHA256SUMS d’Origins.

APR-01 à APR-07 restent sous la responsabilité du jeu. APR-08 utilise le scénario Rivage de SIGNALIS, graine 427. Le champ commence planté et vide de stock. WORLD avance de 0,5 s puis VIATOR effectue cinq pas de 0,1 s. Le banc vérifie le bilan après chaque pas, la vitesse de déplacement, la reprise en mouvement et la succession des transferts du lot consommé. Une branche de la sauvegarde après chargement rend le véhicule indisponible pendant 55 s via flooded. Les huit unités doivent rester au coffre. Le contrôle des achats concurrents et des interruptions ciblées est dans tests/mercatura.test.mjs côté Origins. Toutes les combinaisons de panne et de saison ne sont pas couvertes.

Les temps METRIA mesurent la durée écoulée de la fonction de marché, hors conduite, moteur agricole, rendu et scénario de panne. processCpuMs couvre le processus de simulation et ses contrôles sur le trajet nominal. Les mesures dépendent de la machine. Le nombre de révisions mesure la fréquence des décisions, pas le pourcentage de gain CPU.

## Ressources

Les deux patrons multiangles Etal.png et Produits.png précèdent la modélisation. Rendu.png montre le kit GLB importé dans Blender. Les modèles procéduraux simplifient les détails des patrons. Le générateur tools/mercatura-kit.py requiert Python, Pillow et NumPy. Le manifeste assets/mercatura/manifest.json côté Origins référence les empreintes des patrons et du modèle. Toute modification du modèle impose de requalifier le rendu et ces empreintes.
