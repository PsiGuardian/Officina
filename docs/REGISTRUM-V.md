# REGISTRUM GLB V · AUTONOMIA

OFFICINA 0.21.0 et Origins, port local v1. Bases du patch `Officina@54711c02f7481c3c2eec1561c60566ee116fbfe5` et `arkhe-origins@e3d73fa16e6c50e1c9798196bb26b03cc097216dce68aa5e404e199e232bbf14`. Appliquer chaque patch à son dépôt avec git apply après vérification par git apply --check. Si les deux branches main contiennent déjà cette version, ignorer les patchs.

## Essai sous Linux

Depuis le dépôt Officina avec les deux dossiers côte à côte et les GLB installés dans Origins, utiliser Node.js récent.

```bash
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
npm run autonomia
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780/ et choisir AUTONOMIA, puis le corps féminin ou masculin. Pour partir près d’un objet, ouvrir sa fiche dans le registre et utiliser le bloc scène locale. Le serveur lit le catalogue et les empreintes des ports. Il ne faut lancer aucun serveur du jeu. Sans la variable OFFICINA_AUTONOMIA, les autres bancs restent disponibles.

Z/S ou W/S pour avancer et reculer, Q/D ou A/D pour tourner, Maj pour courir, E pour agir, R pour déposer, F pour changer de caméra, espace pour sauter, Échap pour quitter. Utiliser Ajuster la scène, choisir un objet, modifier ses valeurs puis appliquer et fermer. Les repères sont en coordonnées locales. Libérer les objets ou quitter et reprendre le contrôle si une articulation est engagée.

Pour comparer deux variantes, mémoriser A, ajuster la scène, reprendre quelques secondes puis exporter A/B. Après Échap, essayer les actions à portée depuis la pose de départ. Le rapport distingue absence de prérequis, échec et réussite locale. Les actions sont indépendantes, sans constitution automatique d’un inventaire.

## Registre et critères de vérification

| ID | Responsable et dépendances | Critère et état |
|---|---|---|
| AUT-01 | OFFICINA, ACTUS | Sol et scène éditable, démarrage HTTP testé |
| AUT-02 | Origins, port autonome | Graphe limité à cinq modules pour la commande, sans régions ni horloge, testé |
| AUT-03 | OFFICINA, SPECULUM | Un rig et UAL à la demande, vérification des octets et SHA-256. Montage testé, chargement réel à qualifier |
| AUT-04 | Origins et Three.js | Taille humaine, compatibilité du squelette et adaptation UAL. Rendu F/M à qualifier |
| AUT-05 | VIATOR et FLUIDITAS | Marche, rotation, course, freinage et arrêt sur obstacle testés |
| AUT-06 | OFFICINA | Suspension et reprise dans la même scène, testées |
| AUT-07 | ACTUS | Transformations conservées, annulation si volume occupé, testée |
| AUT-08 | ACTUS | Édition numérique des repères existants. Création dans l’inspecteur. Interface à qualifier |
| AUT-09 | Origins CONTACTUS et OFFICINA | Prise paume ou poignet, siège et bassin après mixage. Tests sur os synthétiques, calage visuel à qualifier |
| AUT-10 | ACTUS | Empreintes orientées autour de Y pour appuis et capsule testées. Objets inclinés et collisions entre objets conservateurs par boîtes englobantes |
| AUT-11 | OFFICINA | Essais isolés des commandes accessibles, restauration testée. Les actions exclusives au monde restent signalées |
| AUT-12 | Origins et ACTUS | Rejet des pistes incompatibles, contrôle des noms et des clips manquants. Cas absent testé |
| AUT-13 | OFFICINA, compteur GLB | Temps CPU de mise à jour et soumission cumulés, échantillon de mixage par objet toutes les 30 images, appels et triangles par modèle, octets géométriques et estimation RGBA8 sans mipmaps. Aucun chronométrage GPU direct |
| AUT-14 | OFFICINA | Instantané A en mémoire puis export JSON des deux états et mesures. Comparer à durée et caméra égales. À qualifier dans le navigateur |
| AUT-15 | ACTUS et import-origins | Transfert local vérifié avec la pelle, ancre et action de prise conservées, second import identique |

L’hôte appelle move une fois par image avec un pas plafonné à 50 ms et fournit le déplacement admissible. Le port réutilise les consignes piétonnes sur terrain sec et les allures. ACTUS garde ses approximations locales pour le monde, les volumes, l’eau et les véhicules. Les conséquences biologiques, sociales et physiques complètes exigent la session Origins. Une réussite locale ne valide pas la parité avec le jeu.

## Transfert local

Après avoir quitté le contrôle, exporter la scène ACTUS puis exécuter depuis Officina, en adaptant le chemin du fichier.

```bash
node import-origins.mjs "$HOME/Téléchargements/scene.actus.json" "$OFFICINA_ORIGINS"
```

Le paquet peut contenir des ressources sous licence. Le conserver localement. L’importateur vérifie les empreintes et écrit dans local-assets/officina sous une clé de contenu. L’activation dans le monde reste explicite. Aucun GLB ni vendor modifié. Pour rouvrir dans l’atelier, importer ACTUS et reprendre le contrôle avec les mêmes ressources Origins installées.
