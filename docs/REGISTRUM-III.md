# REGISTRUM GLB III · UTILITAS
Bases de la migration depuis REGISTRUM II
- Origins 40e49d5442b3ad487d6d602d0a90d225df051b1bdedcaab8afde79fd8ad863ef
- Officina 704a26cdbc6a1d3606c1c592eb4f807457cb076c

## Utilisation
Avec Node 24, depuis Officina, lancer `OFFICINA_ORIGINS=/chemin/arkhe-origins node serve.mjs 8780`. Ouvrir http://127.0.0.1:8780 et Registre GLB. Dans Origins, ouvrir Catalogue GLB dans un monde procédural. Les deux applications doivent inclure ce jalon. Le serveur requiert l'installation locale compatible avec SPECULUM. Les fichiers GLB restent locaux. Pour les contrôles disque et géométrie, relier la racine contenant assets/.

Rechercher props-carrot et ouvrir le banc natif. Prendre puis manger. La carotte disparaît des ressources. Essayer aussi props-axe-bronze et props-barrel-apples. Le moteur du jeu choisit les options disponibles. Une scène logique isolée appartient au serveur, avec un seul essai actif, sans sauvegarde. Toute nouvelle ouverture remplace l'essai. Expiration après trois minutes d'inactivité. Un calcul est limité à 30 secondes et 160 pas de 0,25 seconde. Le personnage est initialisé près de l'objet dans un monde médiéval de graine 427. Aucun contournement des règles de manipulation. La fiche du catalogue permet ce test logique même en l'absence de maillage local. Le bouton de chargement 3D ACTUS ouvre un essai générique distinct.

Archiver la session avant de fermer. Douze instantanés au plus par origine web. Les exports répétés de la même session actualisent son entrée. Exporter le bilan JSON depuis le jeu et le lire dans Officina. Les compteurs de jeu, les essais ACTUS, les commandes natives et les coches manuelles sont distincts. Aucune suppression automatique. Les empreintes des fiches de référence sont celles du catalogue de départ.

## Registre et limites
|ID|Autorité et vérification|État|
|---|---|---|
|UTI-01|Origins, succès des transferts portables, activités comptées sur cible placée et frappes. Possession approximative pour le football.|Partiel|
|UTI-02|Rendu, capture manuelle de la prochaine image par caméra. Un appel de dessin ne prouve pas la visibilité des pixels.|Partiel|
|UTI-03|Rendu, filtre des modèles chargés sans dessin lors des captures. Les géométries fusionnées ou reconstruites peuvent perdre leur attribution.|Partiel|
|UTI-04|Origins, validation du placement et de l'appui dans le banc. ACTUS expose le collider. Pas de validation exhaustive mesh contre collider.|Partiel|
|UTI-05|Origins, échantillonnage des approches sur terrain sec et refus hors contexte. Un échec local ne prouve pas l'inaccessibilité universelle.|Partiel|
|UTI-06|Origins, transfert rigide existant et état de prise. Distance os de main vers surface à développer.|Partiel|
|UTI-07|Rendu, clip actif détecté à la mise à jour des poses ou lecture demandée en inspection. Pas de contrôle visuel des déformations.|Partiel|
|UTI-08|Origins, estimation des ressources par le module gpu-memory. Ne pas additionner les ressources partagées entre GLB.|Partiel|
|UTI-09|Rendu, appels et triangles estimés, temps CPU de préparation partiel. Chronométrage GPU individuel à développer.|Partiel|
|UTI-10|Officina appelle directement le contrat Origins utilitas via worker Node. Options, démarrage puis pas natifs. Cible unique, mobilier et objets. Animation 3D synchronisée, véhicules, organismes et scénarios multi-objets à développer.|Partiel|
|UTI-11|Lecture locale des plages nécessaires à la comparaison. Le chargement progressif 3D du stade reste à développer, plafond ACTUS 48 Mio.|Ouvert|
|UTI-12|Archivage local explicite par session, rétention bornée, testé.|Implémenté|
|UTI-13|Comparaison SHA-256 des positions et indices contigus dans l'ordre des primitives. Hors Draco, Meshopt, données entrelacées ou éparses. Matériaux, transformations et rigs non comparés.|Partiel|
|UTI-14|Origines des associations et impact déclaré dans le bilan. Dépendances dynamiques à qualifier avant retrait.|Partiel|
|UTI-15|Liste, recherche, verdict, historique et JSON. Les zéros indiquent l'absence d'événement capté.|Implémenté|

## Reproduction
Depuis Origins, exécuter `node --test tests/registrum.test.mjs tests/utilitas.test.mjs`.
Depuis Officina, exécuter `OFFICINA_ORIGINS=/chemin/arkhe-origins node --test tests/registrum.test.mjs tests/utilitas.test.mjs tests/play.test.mjs tests/officina.test.mjs`.
Les tests Node ne valident pas le rendu WebGL ou les contrôles mobiles.
