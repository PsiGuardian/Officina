# ARKHÉ · OFFICINA 0.62.0

OFFICINA est un atelier autonome pour préparer des ressources GLB et rejouer leurs interactions. Il démarre avec un serveur Node local et embarque Three.js et les versions utilisées des quatre frameworks. La vue GLB n’instancie aucun monde complet ; PEDILUDIUM et TECHNICA appellent les ports natifs dans des bancs isolés.

## Démarrer

Décompresser l’archive et ouvrir un terminal dans le dossier `officina`. Avec Node.js 22 ou plus récent :

```bash
node serve.mjs
```

Ouvrir [http://127.0.0.1:8780](http://127.0.0.1:8780). Le port peut être passé en argument, par exemple `node serve.mjs 8781`.

**[KARTING MAGNA III · IMMERSIO](docs/KARTING-MAGNA-III.md)** ajoute [l’inspection des tenues](http://127.0.0.1:8780/karting.html?atelier=equipement) et [le banc du club](http://127.0.0.1:8780/karting.html?atelier=club) au circuit. Les trois vues utilisent les mêmes sources Origins vérifiées.

**[KARTING MAGNA II · VELOCITAS](docs/KARTING-MAGNA-II.md)** permet de piloter les karts à rapport fixe ou de comparer leurs mesures sur banc. Lancer `OFFICINA_ORIGINS=/chemin/arkhe-origins node serve.mjs`, puis ouvrir [le circuit](http://127.0.0.1:8780/karting.html).

**[LUMINIS MAGNA I · Rendu PBR](docs/LUMINIS-MAGNA-I.md)** prolonge SPECULUM VI. Comparer les profils d’Origins sur un matériau MATERIA ou un GLB local avec ciel simulé ou Radiance HDR, inspection des textures, export et rejeu. Démarrer avec `OFFICINA_ORIGINS=/chemin/arkhe-origins node serve.mjs`, puis choisir **LUMINIS · Rendu PBR** dans l’accueil.

**[SPECULUM II](docs/SPECULUM-II.md)**. Axes du squelette courant, projection masse/appuis explicitement proxy, alignement visuel de pas, cadrage/éclairage restaurables ; TECHNICA distingue l'impulsion N·s des forces N, avec témoin HYDROS synthétique ; PEDILUDIUM propose un banc nu du moteur natif sans chargement GLB/ville.

Choisir **Scènes d’exemple** pour disposer de cinq scénarios. Plusieurs GLB autonomes peuvent aussi être déposés dans la vue. L’inspecteur permet de régler leurs transformations, leurs volumes de test, leur masse et leur coefficient de frottement. **Placer un repère** ajoute un point local en cliquant sur un maillage. Sélectionner son rôle dans l’inspecteur. Les objets des scènes exemples sont des primitives créées par l’atelier.

## Qualifier une interaction

| Scénario | Calcul réalisé |
|---|---|
| Intersection | MORPHOS calcule l’intersection des deux boîtes orientées. Un contact de frontière est autorisé. Une intersection de volume échoue. |
| Passage, porte ou fenêtre | MORPHOS contrôle la pose initiale et chaque pose échantillonnée le long d’une translation ou d’une rotation autour d’un repère, sur l’axe vertical mondial. Le nombre d’échantillons est réglable. |
| Prise, assise et poste de pilotage | L’atelier compare la distance entre deux repères déclarés. Cette mesure peut servir à régler un siège, une poignée, une pédale ou une ceinture. La pose du corps et les mains restent à qualifier. |
| Impact | HYDROS traite un impact instantané entre deux sphères au contact. Il rapporte impulsion, pertes et résidu énergétique. La vitesse relative doit être dirigée vers la cible. |
| Appui | HYDROS évalue le cône de frottement d’un appui horizontal prescrit à partir de la masse, de la gravité et des efforts saisis. |
| Affordances similaires | ZETA compare les dimensions avec des objets annotés. Un candidat requiert deux exemples indépendants et concordants. Le résultat est une hypothèse. |

Le recueil d’exemples comprend un cas de portée volontairement hors limite. **Pas suivant** avance d’une échéance COUPLING et **Réinitialiser** rétablit les poses initiales. L’inspecteur sépare maillage, colliders, squelette et repères. Les flèches d’effort et d’impulsion ont une longueur d’affichage normalisée. Les compteurs de rendu donnent les images par seconde, les appels de dessin, les triangles et les textures.

## Enregistrer, rejouer et importer

**Exporter ACTUS** produit un `scene.actus.json` avec les ressources GLB, les SHA-256, les transformations, les points d’interaction et les scénarios. **Ouvrir ACTUS** contrôle de nouveau les empreintes avant de remplacer la scène.

```bash
node replay.mjs "/chemin/scene.actus.json" > rapport.json
node import-origins.mjs "/chemin/scene.actus.json" "/chemin/ARKHE-Origins"
```

La commande de rejeu retourne un code d’échec quand une assertion du recueil échoue. L’import Origins écrit un catalogue local identifié par l’empreinte du paquet dans `local-assets/officina/`. Les GLB sont nommés d’après leur contenu. Un nouvel import du même paquet vérifie les fichiers déjà en place. Le catalogue est prêt à être consommé par un adaptateur de jeu. L’apparition des objets dans ATLAS et la prise en charge par le worker territorial demandent encore ce branchement.

## Périmètre et vérification

Le contrôle GLB inspecte notamment l’en-tête, les blocs, les vues binaires, les accesseurs et les cycles du graphe. Le chargeur utilise les décodeurs locaux Draco, Meshopt et KTX2. Le validateur officiel Khronos reste à intégrer. La taille maximale est de 48 Mio par GLB et de 72 Mio par scène. Les ressources et décodeurs sont lus localement.

Les collisions expressément testées concernent les boîtes déclarées et les impacts sphériques. Le dégagement échantillonné peut manquer un obstacle fin entre deux poses. La chute libre avec rebonds, l’empilement dynamique, la locomotion et ses appuis, la préhension articulée et l’intégration physique des véhicules restent à relier aux capacités natives. Les animations GLB se lisent à part dans l’inspecteur. Les métriques GPU et mémoire détaillées et la qualification Android restent ouvertes.

`npm test` vérifie le contrat ACTUS et des scénarios exécutés par MORPHOS, HYDROS, COUPLING et ZETA. La campagne WebGL interactive exige une machine avec un navigateur compatible.

## Séparer création et jeu

1. Dans la liste **Scène**, la croix retire l’instance GLB sélectionnée. L’atelier indique les scénarios qu’elle emporte et les commandes qui perdent leur cible. Le fichier GLB d’origine est conservé.
2. Sélectionnez un GLB de personnage. Dans **Interactions → Rôle**, choisissez **Personnage jouable**. Vous pouvez associer des clips de repos, de marche, de course, de saut ou de nage. En l’absence d’association, l’atelier cherche un clip par son nom.
3. Sélectionnez un objet. Choisissez un profil rapide ou ajoutez les actions une à une. Réglez la portée et posez les repères utiles. Pour une porte, placez le repère `hinge` au pivot et, si nécessaire, `grasp` à la poignée. Le pivot agit sur l’instance GLB entière. Importez l’ouvrant comme instance séparée du bâtiment.
4. Cliquez sur **Tester en jeu**. Avancez avec ZQSD, WASD, les flèches ou les boutons tactiles. Maj accélère, E interagit, Espace saute, R dépose l’objet porté, F change la caméra et Échap revient à l’édition. Faites glisser dans la vue pour orienter la caméra. Les actions à portée sont cliquables.
5. Le journal explique notamment les ouvertures bloquées, les sorties empêchées par la ceinture ou les consommations refusées par l’inventaire. Il peut être exporté. À la sortie, l’atelier restaure les poses et remet à zéro l’inventaire d’essai, les portes et les objets déplacés.

**Parcours jouable** fournit un mannequin et des objets simples avec repères prêts à tester. **Copier la configuration → Appliquer la copie** transfère le rôle, les repères, les actions et les associations de clips vers une autre instance. Repositionnez les repères si les modèles diffèrent et choisissez de nouveau les cibles de commandes. **Dupliquer** garde les réglages et référence les mêmes octets GLB dans le paquet. Les anciens ACTUS restent ouvrables et les nouveaux gardent les actions et les clips associés lors de l’export et de l’import.

### Portée du mode jeu

- L’atelier exécute ouverture et coulissement, assise et lit, prise et dépose, poussée et traction, franchissement, embarquement et ceinture, commande liée, animation, collecte, dépense d’inventaire et aperçu de déplacement dans l’eau. Les collisions de déplacement utilisent des volumes englobants avec appuis simples. La conduite est un aperçu cinématique et les postures passent par les clips fournis.
- Le catalogue Origins reprend les 128 entrées de `ACTIONS` dans `dev.124 candidat.1`. Une action native peut être associée à un repère et enregistrée avec le GLB. En jeu, le journal signale **exécution à vérifier dans Origins**. Les échecs, le football, l’artisanat et les actions sociales gardent leur logique dans le moteur du jeu. Les ponts natifs, la pose procédurale du corps, les roues et les contacts détails restent à intégrer.
- La suite vérifie 11 cas sous Node, dont les collisions du personnage, la porte bloquée et commandée, l’inventaire, la ceinture, le retour à l’état initial et la persistance des actions. Cette suite couvre la logique du mode jeu. La validation graphique et les performances Android restent distinctes.

## INSPECTIO · Personnages d’Origins

[Planche, mesures et reproduction du diagnostic](docs/INSPECTIO.md). Ce banc hors ligne fonctionne sans démarrer le monde et sans importer les GLB dans ce dépôt.

## SPECULUM · Comparateur interactif

```bash
OFFICINA_ORIGINS=../arkhe-origins npm start
```

Ouvrir http://127.0.0.1:8780/speculum.html. [Documentation, registre REALISMUS et qualification](docs/SPECULUM.md).

## PEDILUDIUM · Terrain de football natif

Avec `OFFICINA_ORIGINS` pointant sur l'installation complète d'Origins, ouvrir http://127.0.0.1:8780/football.html. Le banc recharge le quartier, le ballon, un avatar et la bibliothèque d'animations existants. [Documentation et audit](docs/PEDILUDIUM.md).

## TECHNICA · Gestes articulés et impacts

Accessible depuis PEDILUDIUM ou http://127.0.0.1:8780/technica.html. Les essais isolés réutilisent les vrais rigs et le solveur HYDROS installé avec Origins, sans modifier la simulation de football native. [Documentation et registre](docs/TECHNICA.md).

## Développement rapide avec Origins

[Créer un espace isolé, rejouer les cas difficiles et vérifier le patch](docs/ITERATION.md). Le mode à chaud concerne la présentation des pieds et des chaussures. La commande de vérification accepte cinq groupes cumulables.

```bash
npm run dev -- ../arkhe-origins --watch
npm run verify -- ../arkhe-origins football vetements marche faune performances
```

## DEXTERITAS — semelle et appuis

Avec la branche Origins DEXTERITAS disponible localement :

```bash
GESTUS_ORIGINS=/chemin/vers/arkhe-origins DEXTERITAS=1 node --test tests/football-articulatio.test.mjs
```

Le replay opt-in ajoute 192 poses de semelle aux 960 gestes historiques, sur les mêmes deux GLB, pieds et phases de locomotion. Il utilise les véritables contacts d'Origins, sans ouvrir de monde. Résultat de référence : 179/192 poses admises (64/64 au repos, 60/64 au jogging, 55/64 en sprint) et 960/960 historiques. Les refus anatomiques restent visibles ; ces échantillons de phases ne sont pas un match ou une mesure WebGL. Sans DEXTERITAS, les essais historiques restent compatibles.

## ITERATIO · Session native reproductible

Dans PEDILUDIUM, **Pause**, **+1/60 s**, **Exporter session**, **Ouvrir session** et **Synchroniser** permettent de conserver un essai du moteur Origins. Une session associe un avatar et les ressources actives, les versions Origins/Officina et les empreintes des sources, puis la suite ordonnée de commandes et de pas. L'import rejoue le journal avec les fonctions natives avant de vérifier l'empreinte de l'état final ; une modification de la scène, des sources, d'un modèle ou du résultat est refusée. La reprise reste en pause. Un changement d'avatar démarre un nouvel essai. La limite est 4 096 lots ou 21 600 pas ; exporter avant de réinitialiser. Les mesures de pose restent dans **Exporter les mesures** et nécessitent le GLB réel.

[Contrat, périmètre et qualification ITERATIO](docs/SESSION-REPLAY.md).

## SENSORIUM III (0.11.0)

Depuis ACTUS, ouvrir **SENSORIUM**. Démarrer avec `OFFICINA_ORIGINS=/chemin/vers/arkhe-origins node serve.mjs`, puis utiliser l'adresse locale annoncée. Le laboratoire appelle le monde natif Origins; aucune ressource GLB n'est nécessaire dans cette scène isolée. Initialiser besoins, stocks, portes et pluie expérimentale ; avancer par pas fixes, inspecter le nez et la grille de traceurs, exporter/rejouer une session ITERATIO et vérifier son empreinte. Les deux sondes de vent sont strictement diagnostiques, pas du vent météorologique natif. Aucun résultat de GLB ou de physiologie réelle n'est revendiqué.

Voir [qualification SENSORIUM III](docs/SENSORIUM-III.md) et [matrice native](docs/SENSORIUM-MATRIX.json).

## EXEMPLARIA I (0.12.0)

SPECULUM compare désormais les deux vrais rigs UAL à l'échelle nominale du jeu (ou leur hauteur source sur demande), avec une sélection indépendante de la géométrie et de la banque UAL brute / morphologie Origins. Audit d'un cycle exportable : segments, bassin, thorax, direction/tangage des pieds et tous les poids de skin. Les modèles proviennent uniquement du checkout Origins explicitement raccordé : le catalogue et le manifeste de distribution doivent convenir (taille/SHA), puis les octets sont vérifiés avant service et import. Les ressources privées ne sont pas redistribuées.

Voir [EXEMPLARIA I](docs/EXEMPLARIA-I.md) et [mesures réelles](docs/EXEMPLARIA-I-metrics.json).

## STRATA VI (0.13.0)

SPECULUM compare désormais la surcouche réelle générée par Origins, permet d'isoler chaque partition et de restaurer les matériaux source sans changer la phase. Voir [STRATA VI](docs/STRATA-VI.md).

## PENETRATIO IV (0.14.0)

Dans SPECULUM, sélectionner **STRATA · chemise + veste**, le clip et la région, puis **Mesurer intersections**. Un instant ou 5/9 instants explicitement échantillonnés : triangles, segments et aires coplanaires exacts, arêtes communes à la source distinctes. Sélectionner un témoin et zoomer, revenir à un instant mesuré, exporter JSON et relire/recalculer le rapport. Option de comparaison réelle avec deux checkouts : `OFFICINA_ORIGINS=/chemin/candidat OFFICINA_ORIGINS_BASELINE=/chemin/base node serve.mjs`, puis cocher **Gauche · dépôt base** et charger. Les deux sources sont contrôlées indépendamment. Aucun calcul exhaustif à chaque image, ni profondeur de pénétration ni collision continue. Les modèles privés restent dans les checkouts.

Voir [PENETRATIO IV](docs/PENETRATIO-IV.md).

## AEQUILIBRIUM V (0.15.0)

Dans SPECULUM : charger deux rigs en **Coques Origins**, cocher **Semelles CALCEUS réelles**, recharger, choisir **Choix natif du clip** et **Aligner les repères visuels de pas**. Les débuts d’appui visuels résultent des semelles animées et du recul osseux, à 120 poses par cycle ; repères ambigus refusés. **Superposer référence UAL** affiche le vrai squelette source en jaune sur la pose actuelle, avec axes locaux dans l’inspection. **Mesurer 3 vitesses + arrêt/reprise** produit des courbes et des traces réelles de présentation (1,1/2,2/3,3 m/s prescrits, sprint 6 optionnel) : clips, poids, cadence, talons, appuis et bassin, comparaison brute/corrigée. Export JSON puis **Relire / recalculer démarches** avec provenance identique. Ce banc ne réimplémente pas VIATOR ; trajet prescrit sur plan, masse/appuis proxy, pas de forces réelles ni cadence gameplay mesurée. Voir [qualification AEQUILIBRIUM V](docs/AEQUILIBRIUM-V.md).

## CADENTIA IV (0.16.0)

AEQUILIBRIUM propose par défaut **Historique Origins**, qui appelle le port natif de cadence ordinaire à 0,99/1,98/3,3 m/s prescrits (adulte nominal), sans lissage du renderer ni simulation VIATOR. La marche reste Walk/Formal ; le **Rail GRESSUS** précédent reste explicitement expérimental. Le rapport v2 enregistre le régime, la cadence instantanée, les clips effectivement sélectionnés et sa provenance ; une ancienne mesure v1 se relit avec Officina 0.15.0 et ses sources exactes. Les courbes de glissement adaptent l’échelle aux mesures, sans saturer les pics. Pour le régime historique, raccorder Origins doté du port CADENTIA ; faute de port, choisir Rail, pas de substitution implicite. Voir [CADENTIA IV](docs/CADENTIA-IV.md).

### KARTING MAGNA IV · PORTATIO

L’atelier VELOCITAS → Équipement pilote → Portage à deux présente les gestes partagés avec Origins, avec sélection du châssis, de la tenue, du LOD et de la seconde de la manœuvre. L’écart calculé des paumes est exportable en JSON. Voir [le contrat et les limites](docs/KARTING-MAGNA-IV.md).

### URBIS II · VIVENTIA

Le banc URBIS lit les ports Origins vérifiés : phases du carrefour, passage piéton, commande de freinage et éclairage jour/nuit. Aucun moteur de circulation dupliqué.

### VIVENTIA III
Dans URBIS, le banc Garage utilise le port urbis-drive.js d’Origins dev.130.47. Régler la distance, le lacet et le décalage ou sélectionner la sortie autonome. Les segments décrivent la trajectoire théorique avant contrôle des obstacles du monde.

### OFFICINA 0.46 · Marche et course

L’atelier et SPECULUM partagent le raccord périodique des déplacements sur place. Dans SPECULUM, basculer « Raccord fluide » pour comparer au même point du cycle. Les pistes linéaires compatibles interpolent positions et rotations avec une tangente commune au raccord. Les déplacements de racine à grand écart, les gestes ponctuels et les sources GLB restent intacts. Le contrôle du sprint, du jogging et des deux marches sur le squelette UAL est reproductible avec `OFFICINA_ORIGINS=../arkhe-origins node --test tests/gait-loop.test.mjs`.

### OFFICINA 0.47 · Raccord v2
Les clips UAL de jogging et de sprint à échantillonnage uniforme raccordent aussi l’accélération. Pendant le fondu entre allures, les deux actions progressent de la même fraction de foulée. Le module de référence est lib/gait-loop.mjs. Le test avec OFFICINA_ORIGINS vérifie sa copie exacte dans le client autonome Origins.

## 0.48.0 · METRIA

Depuis l’accueil, ouvrir **METRIA · Performances**. Importer les campagnes JSON v3 du panneau Performances d’Origins sur un même parcours, avec la même résolution et les mêmes effectifs. Les intervalles entre dessins, le temps du fil principal et le GPU sont distincts. Un tiret indique une mesure absente. Les durées de sous-systèmes se recouvrent. Les barres indiquent la durée cumulée divisée par celle de la campagne.

Pour rejouer le monde médiéval 427 sans navigateur, utiliser Node 24 et le dépôt Origins voisin.

```sh
npm run metria -- ../arkhe-origins atlas-cost.json 24,100 60
npm run metria -- ../arkhe-origins accueil.json 2400 0
```

Le dernier argument indique le nombre de pas mesurés (0 pour la création et la relecture seules, 1 pour le démarrage à froid). Au-delà d’un pas, jusqu’à six pas de chauffe précèdent la mesure. Chaque pas couvre 0,5 s de simulation puis 30 mises à jour de conduite sans entrée. Le tableau des pas exclut ces mises à jour, mesurées à part. Les 40 animaux et les habitants des villages régionaux s’ajoutent au nombre saisi. Le test vérifie les effectifs à la relecture.

Les deux séries embarquées isolent les optimisations de collision sur la base Origins 14a991d5, avant la migration démographique. Les profils sont condensés sans histogrammes bruts. Les chronométrages Node dépendent de la charge du système. Ils ne mesurent ni le rendu, ni le taux d’images en jeu.

## 0.49.0 · Rencontres GLB

Ouvrir **GLB · Rencontres** depuis l’accueil ou METRIA. La référence embarquée se consulte hors connexion à Origins. Pour recalculer la campagne depuis un dépôt Origins de confiance, utiliser Node 24, Origins dev.130.51 ou la version ultérieure compatible, puis choisir **Campagne locale**.

```sh
npm run encounters -- ../arkhe-origins
DISTANCES=0,0.5,1,2,5,20 POPULATION=100 npm run encounters -- ../arkhe-origins essai.gz
```

Importer les fichiers personnalisés avec le bouton d’import. Le calcul se fait en dehors du serveur HTTP. Le fichier est remplacé uniquement en fin de campagne. Un export REGISTRUM v2 ajoute les usages et les compteurs graphiques des modèles dont le SHA-256 correspond. Le journal UTILITAS conserve les 256 dernières mesures de la session serveur, consultables pendant les essais, avec rafraîchissement toutes les trois secondes une fois ouvert. Une mesure CPU du fil trop courte pour le compteur peut être indisponible. La durée réelle est indiquée séparément.

- **Source** — manifeste distribué et catalogue, puis index historique et index de coûts joints par empreinte. Les modèles absents du poste restent testables via leurs contrats de simulation. Une empreinte divergente exclut le modèle de la campagne locale. La mention de vérification binaire concerne le poste de mesure.
- **Placement** — monde médiéval procédural, graine 427, quatre habitants sans villages supplémentaires par défaut. Chaque variante A reste fixe. B est proposé aux distances indiquées sur +X, dans le monde témoin puis avec A. Les deux sens sont indépendants. Inclut les rencontres de deux exemplaires du même modèle.
- **Passage** — contrôle ponctuel d’un adulte, des animaux terrestres admissibles et des véhicules à 0 et 90 degrés. Un volume libre ne garantit ni un trajet continu ni la sécurité d’un déplacement dynamique.
- **Interaction** — recherche des options humaines à distance variable sur appui admis. UTILITAS exécute en plus les actions initiales et leurs suites directes distinctes dans une scène séparée à un humain. Le chronomètre porte sur la dernière action et les pas qu’elle entraîne, hors préparation de la scène. Les actions dépendent des besoins, du stock et de la posture. Les séquences plus longues et les métiers spécialisés restent à qualifier.
- **Mesure** — CPU du processus dédié, y compris les travaux internes de Node, par lots de trois appels, cinq lots, après chauffe. La médiane décrit un coût local. Ne pas multiplier ce coût par la population sans mesurer les appels réels. Les contrôles de placement ne correspondent pas au coût de chaque image.

La référence utilise le monde a7adeef6 et le port isolé de dev.130.51 identifié par son empreinte. Sur 197 fichiers, 82 modèles ont fourni 87 variantes, 37 845 scénarios de placement avec témoins et 4 785 contrôles de passage avec témoins. 42 des 45 séquences ont été confirmées. Le banc et le tabouret restent sans confirmation, le sommeil sur le lit dépasse 40 secondes simulées. L’arène et l’enclos sont placés sur la grille étendue des rencontres mais restent hors de la grille initiale d’UTILITAS. Les 115 modèles sans contrat ne sont pas assimilés à des objets gratuits.

## SCALA · MULTITUDO — 0.50.0
Depuis [METRIA](./metria.html?multitudo), consulter la comparaison incluse ou importer un rapport local. Avec Origins dev.130.52 ou ultérieur, rejouer depuis OFFICINA avec `npm run metria -- ../arkhe-origins essai.json 2400 3 --multitudo`. Le nombre 3 fixe les pas à froid. Chaque pas combine 0,5 s logique et 30 mises à jour de conduite sans rendu. Le banc instancie le monde complet dans Node.

MUL-01 · CPU utilisateur et système du processus Node, instrumentation et GC inclus, hors création, empreintes et sauvegarde. Les fréquences divisent les comptes par la durée simulée. Les postes se recouvrent, notamment les requêtes de collision et les décisions. Le détail par passage ajouté après optimisation attribue tout le traitement de l’agent à son action de sortie ou à l’action précédente si elle se termine. La cible dépend du registre initial. Ce compteur ne mesure ni les interactions achevées ni le rendu du modèle.

MUL-03 · Origine e77d862c avec horloge CPU puis dev.130.52, graine 427. 2 400 fondateurs, 36 humains régionaux et 40 animaux. CPU cumulé 259,72 puis 67,84 s. Premier pas 223,97 puis 63,10 s. Les 2 436 décisions du démarrage concentrent la charge. Empreintes des actions et positions égales aux trois pas et état final identique. Les campagnes standard complémentaires à 24 et 100 habitants donnent aussi le même état après 60 pas mesurés. Une seule paire de mesures à froid ne caractérise ni le régime continu ni les FPS.

## SCALA II · LOCALITAS — 0.51.0

Ouvrir [LOCALITAS](./metria.html?localitas) pour consulter les deux campagnes. Dans OFFICINA, exécuter `npm run metria -- ../arkhe-origins continu.json 2400 24 --multitudo --warmup=3` pour rejouer puis importer le fichier. Enlever le dernier argument pour mesurer dès le premier pas. Les trois pas de démarrage ont leurs propres compteurs et empreintes. Le cumul de la fenêtre suivante couvre 24 pas de 0,5 s avec 30 mises à jour de conduite chacun. Le trait doré marque le début de la mesure. Les durées CPU du processus incluent le coût du profilage. La machine partagée et la collecte mémoire peuvent faire varier ces temps. Les comptes sont des appels du moteur, une requête de segment ne représente pas un trajet entier.

LOC-01 · [Rencontres](./encounters.html) affiche 197 références du manifeste et les mesures de 82 modèles avec contrat de placement, soit 87 variantes à cinq distances. Trois binaires présents localement ont été vérifiés. Les autres essais utilisent les contrats et volumes du moteur. Aucun coût de rendu n’est déduit. Comparaison avant la campagne de population sur la base 0dd22502 avec les ajustements de placement. Résultats inchangés pour 435 contrôles du monde, 37 845 placements orientés, 4 785 contacts et 45 séquences UTILITAS. Parmi elles, 42 confirmées, deux assises non confirmées et une mise au lit inachevée. Les 3 920 mesures témoins de scène immobile servent à 39 145 autres comparaisons de même position et contrat. Les scènes occupées sont remesurées et les actions avec mutation sont rejouées indépendamment.

LOC-05 · Graine 427, 2 400 fondateurs, 36 humains régionaux et 40 animaux. Identité des 27 empreintes de positions et actions et du SHA-256 de la sauvegarde. Les 2 436 décisions de démarrage se concentrent sur le premier pas, passé de 102,92 à 82,27 s CPU. Les 24 décisions en continu ont pris 2,78 s contre 2,12 s auparavant. Sur les 12 secondes simulées après démarrage, 59 424 passages, CPU de 75,83 à 39,46 s, pic de 7,56 à 3,01 s. Requêtes de collision de 232 991 à 88 102 et de segment de 10 351 à 6 537. Le seuil de réduction de 99,9 % reste ouvert. Au cours de la mesure intermédiaire sans disque englobant, 232 865 requêtes de collision et 34,39 s CPU au total. Le gain en nombre de requêtes du disque est observé, son gain CPU propre reste à établir. Cette fenêtre courte ne permet pas de conclure sur une journée de jeu.

## SCALA III · POTENTIA — 0.52.0

Dans [POTENTIA](./potentia.html), régler l’horizon, le marcheur et la scène. Les traits pleins montrent la portée à vitesse constante, les pointillés la suite de la prévision. Le scénario Ari / Aya est une bifurcation construite pour le test. Les deux autres sélections montrent des actions d’Origins à la graine 427. Aucun croisement prévu n’est enregistré comme une rencontre effective. Les poids sont des préférences exploratoires. Les passages complexes en voiture restent sous le contrôle de VIATOR.

Reproduction avec Origins dev.130.54 depuis le dossier OFFICINA

```sh
npm run metria -- ../arkhe-origins potentia-atlas.json 2400 24 --multitudo --warmup=3 --pair
npm run fields -- ../arkhe-origins fields.json
npm run potentia -- ../arkhe-origins potentia.json
npm run potentia-autonomy -- ../arkhe-origins potentia-autonomy.json
```

- ATLAS complet. Comparaison séquentielle sans puis avec POTENTIA. Graine 427, caméra synthétique en (0,0), visibilité à 160 m pour le second passage. Les trois pas de démarrage sont séparés des 24 pas de 0,5 s mesurés. Trente mises à jour de conduite par pas. Le script refuse les divergences de décisions comptées, de positions, d’actions ou d’état final. METRIA affiche le détail via [la campagne](./metria.html?potentia).
- Monde de départ. Trois pas autonomes depuis la création, sans extensions régionales, sans animaux ni parc résidentiel ATLAS. Empreinte de la sauvegarde à chaque pas. La vue complémentaire extrait 120 marcheurs parmi 2 400 habitants. Le scénario de bifurcation est livré séparément dans le même rapport.
- Charge de marche. Six pas avec parcours imposés et adultes alignés sur le terrain natif. Ordre natif, POTENTIA, POTENTIA, natif. Les deux passages de chaque mode sont moyennés. Les tests de foule et de ville complète ne sont pas interchangeables.
- Mesures CPU du processus Node sur une machine partagée, incluant la collecte mémoire et l’instrumentation. Les temps de rendu, le GPU et la génération des projections de diagnostic sont exclus. Les nombres de requêtes comptent les appels complets. La réutilisation continue à vérifier les éléments mobiles et les bornes locales.

Dans Origins, ouvrir **Performances** en 3D et choisir **Activer POTENTIA · expérimental**. Le réglage reste limité à la session et désactivé au lancement. Le bouton **Exporter les trajectoires · OFFICINA** produit ARKHE-POTENTIA.json avec jusqu’à 200 marcheurs et les trajets motorisés projetables. Le sélecteur de fichier de POTENTIA charge les données localement. Un export contient les noms et coordonnées du jeu.

La campagne instrumentée a donné 88 102 puis 58 147 contrôles de collision et 6 537 puis 1 585 requêtes de segment. Le temps CPU cumulé dans les collisions a diminué de 8,49 à 5,50 s. Le temps CPU total a augmenté de 43,32 à 52,62 s pour 12 s simulées. Les 27 empreintes des positions et actions, les comptes de décisions et l’état final correspondent. Ces durées sont sensibles à la charge de la machine partagée. Les 120 sujets de l’extrait autonome et les 80 de la ville complète n’avaient qu’une branche retenue par le filtre de compatibilité. Les variantes pondérées sont illustrées dans la scène de contrôle.

Sur le monde de départ, les 2 400, 5 000 et 10 000 décisions initiales correspondent dans les deux modes. À 10 000 habitants, les requêtes de segment passent de 15 923 à 9 082, les collisions de 211 680 à 213 639 sur les trois premiers pas. La certification initiale a donc un coût. Les six pas de marche imposée à 10 000 réduisent les contrôles de 99 908 à 69 490. Aucun de ces tests ne démontre une réduction de 99,9 % ou la fluidité en temps réel.

Contrôle complémentaire CPU sans chronométrage par requête. Rejouer avec `npm run metria -- ../arkhe-origins potentia-cross.json 2400 24 --multitudo --warmup=3 --cross`. Deux relectures du même point de sauvegarde sont exécutées dans le même processus. Le premier mode alterne à chaque pas. Le coût inclut la visibilité synthétique et la conduite. La vérification de la sérialisation des deux mondes est hors chronomètre et interrompt le test en cas de divergence. Les 24 états correspondent. Total natif 38,083 s CPU, POTENTIA 39,899 s CPU. Les résultats restent propres à cette fenêtre, à la graine et à la charge de la machine.

## SCALA IV · INDETERMINATIO

Dans Trajectoires, utiliser le curseur de la section ATLAS pour voir chaque pas différé, les prolongations et les contrôles réutilisés. Le lien METRIA affiche le coût CPU et le détail des requêtes. Les sections POTENTIA précédentes gardent leurs propres mesures historiques.

Reproduction avec Origins dev.130.55, graine 427, moteur logique sans rendu.

```sh
node tools/atlas-cost.mjs ../arkhe-origins indeterminatio.json 2400 24 --multitudo --warmup=3 --pair
node tools/potentia.mjs ../arkhe-origins indeterminatio-lanes.json 2400 --isolated
node --test tests/potentia.test.mjs
```

Le témoin utilise la simulation native sans caméra. La variante active POTENTIA et INDETERMINATIO avec un observateur à l’origine et une visibilité de 160 m. Les 3 pas de préchauffage participent au contrôle de cohérence. Seuls les 24 suivants entrent dans les variations affichées. Les requêtes comptées sont les appels complets de collision et les sondes de segment, pas les contrôles de validité ni le nombre de trajets entiers. Le temps CPU instrumenté inclut ces contrôles. Les deux passages proviennent de processus séparés sur une machine partagée. Les timings sont indicatifs.

Le second banc impose des trajets espacés initialement de 12 m sur le terrain natif. Les deux ordres d’exécution comparent six pas de 0,5 s. Le test vérifie aussi la sauvegarde finale. Les distances, changements de secteur et obstacles continuent à limiter les admissions.

## SCALA V · COHORTES

Ouvrir COHORTES dans la navigation, choisir la population puis le pas. La vue compare les décisions autonomes, les requêtes et le CPU de la pile expérimentale complète au mode natif. Elle distingue une révision de prévision, sa reconduction et une décision du jeu. L’import de trajectoires présente aussi le groupe et la date de révision fournis par Origins.

Reproduction avec Origins dev.130.56, Node et deux processus distincts.

```sh
node tools/potentia-autonomy.mjs ../arkhe-origins temoin.json --cohortes --control
node tools/potentia-autonomy.mjs ../arkhe-origins cohortes.json --cohortes --reference=temoin.json
node --test tests/potentia.test.mjs
```

Six pas à froid de 0,5 s avec la graine 427. Empreinte du monde sérialisé à chaque pas hors chronométrage. La mesure CPU comprend les sondes METRIA et exclut le rendu, la génération, les animaux et les extensions ATLAS. La première décision collective pèse fortement dans ce test. Un seul passage par mode sur machine partagée ne permet pas de déduire les performances en régime continu ni le gain propre à COHORTES.

Les groupes de priorité englobent les niveaux d’activation directs et les périmètres de vigilance. À 10 000 habitants, 8 204 sujets sont prioritaires au dernier pas. Les 18 sauvegardes comparées concordent. Les variations CPU sont de −13,50 %, +4,26 % et +2,78 % par population croissante. La cible de réduction de 99,9 % des requêtes reste ouverte.

## SCALA VI · DISCRETIO

Dans DISCRETIO, choisir un effectif et un instant. Le total prioritaire additionne urgences individuelles, observations directes et activités sensibles, sans recouvrement. Le voisinage conserve la précision spatiale. Les anciennes priorités apparaissent uniquement si l’empreinte au même pas concorde. Le compteur analytique dénombre les activités traitées par échéance pendant ce pas et non des habitants uniques.

Reproduction avec Origins dev.130.57, graine 427.

```sh
node tools/potentia-autonomy.mjs ../arkhe-origins temoin-dis.json --discretio --control
node tools/potentia-autonomy.mjs ../arkhe-origins discretio.json --discretio --reference=temoin-dis.json
node --test tests/potentia.test.mjs
```

Six pas à froid en processus séparés, sans rendu, extensions régionales, parc résidentiel ATLAS ni animaux. CPU instrumenté hors création et sérialisation. Les pourcentages CPU comparent le mode natif à toute la pile expérimentale. Un seul passage par mode sur machine partagée ne mesure pas un gain durable.

Au dernier pas, les variations CPU cumulées sont respectivement de +0,08 %, +21,19 % et +24,19 %. À 10 000 habitants, 206 activités sensibles restent prioritaires, 7 570 voisins seuls conservent leurs contrôles physiques et 300 activités évoluent par échéance. Aucun cas d’urgence individuelle au dernier pas de cette graine. Les urgences sont testées séparément dans Origins. Les 18 empreintes correspondent au témoin et à COHORTES.

## SCALA VII · EVENTUS

Ouvrir EVENTUS depuis l’accueil. Choisir la population, puis les six pas, le démarrage, les cinq pas suivants ou le pas sélectionné. Les tableaux affichent les temps CPU du processus Node, les nombres d’appels, les moyennes et les parts du total. Le JSON donne aussi les sous-catégories de décisions et de collisions.

```sh
node tools/potentia-autonomy.mjs ../arkhe-origins temoin-ev.json --eventus --control
node tools/potentia-autonomy.mjs ../arkhe-origins eventus.json --eventus --reference=temoin-ev.json
node --test tests/potentia.test.mjs
```

Le témoin publié utilise Origins 4d185cf52351c5a660e32df1fe73533132edb16c394892f450b22e67bbf5a6fa sans option expérimentale. Le second processus utilise dev.130.58 avec observateur fixe et visibilité vide. Graine 427, six pas de 0,5 s, décisions libres, sans animaux, extensions régionales, parc résidentiel ATLAS ni rendu. Création et empreintes des sauvegardes hors chronométrage. Une exécution par variante sur machine partagée. Les sondes supplémentaires coûtent du CPU côté essai. Les cinq derniers pas ne constituent pas une mesure de longue durée.

Durées inclusives. La révision est comprise dans le contrôle des événements. La recherche d’élèves peut faire partie d’une décision. Les collisions peuvent faire partie de la marche et des décisions. Ne pas additionner ces lignes. Une sonde absente ne vaut pas zéro.

| Habitants | CPU natif (ms) | CPU EVENTUS (ms) | Variation des six pas | Variation hors premier pas |
|---:|---:|---:|---:|---:|
| 2 400 | 10 835 | 9 074 | −16,25 % | +1,56 % |
| 5 000 | 28 522 | 23 505 | −17,59 % | +13,08 % |
| 10 000 | 64 207 | 54 639 | −14,90 % | +41,19 % |

Les 18 sauvegardes concordent avec le témoin natif et la campagne DISCRETIO. Sur le dernier pas à 10 000 habitants, le calendrier distribue 669 échéances. Les contrôles détectent 654 interruptions et 8 410 prévisions restent valides. La visite individuelle de simulation persiste. Le gain du premier pas ne permet pas de conclure à une amélioration continue.

## SCALA VIII · SELECTIO

Le rapport historique `selectio.json` compare le profil EVENTUS d’Origins dev.130.58 et le profil SELECTIO de dev.130.59. Pour reproduire la comparaison, utiliser deux arborescences séparées. La première doit correspondre au commit 3a83d32f97f3267879cca1fe618f56a8e6e77e0317933f5ee6ddd2add9aa8c0a.

```sh
node tools/potentia-autonomy.mjs ../origins-eventus temoin-sel.json --selectio --control
node tools/potentia-autonomy.mjs ../arkhe-origins selectio.json --selectio --reference=temoin-sel.json
node --test tests/potentia.test.mjs
```

Six pas de 0,5 s à la graine 427, hors génération, rendu, sérialisation, animaux et extensions régionales et résidentielles. Le compteur de décisions couvre les appels autonomes à la sélection. Dans ce scénario, tous ces appels surviennent au premier pas. Les reconductions de plans concernent les profils de règles. Les exclusions sont des occurrences et les ressources classées restent soumises à la validation du trajet. Le premier tableau porte sur les six pas. Le sélecteur de fenêtre permet de distinguer le démarrage des cinq pas suivants.

| Habitants | Décisions EVENTUS (ms) | Décisions SELECTIO (ms) | Variation CPU totale | Variation hors premier pas |
|---:|---:|---:|---:|---:|
| 2 400 | 3 150 | 2 203 | +7,09 % | +31,95 % |
| 5 000 | 10 875 | 5 716 | −20,45 % | +3,49 % |
| 10 000 | 29 706 | 7 445 | −43,81 % | +1,37 % |

Un témoin EVENTUS et deux passages SELECTIO sur machine partagée. Le rapport retient le second passage, exécuté sans tests en parallèle. Le premier donnait respectivement 2 596, 5 725 et 8 217 ms CPU pour les décisions. Le pic à 10 424 ms au troisième pas de 10 000 habitants est redescendu à 3 188 ms lors du second passage. Les empreintes des deux campagnes concordent avec les 18 états du témoin. Aucune conclusion sur la fluidité en rendu ni sur un régime continu.

## SCALA IX · TRANSITUS

Dans le panneau TRANSITUS, comparer les colonnes avant et après puis choisir une population, un pas ou une fenêtre CPU. Le témoin utilise Origins dev.130.59 (212a9aef6ae457f2cc6cc43d17db50a5214d54a6e23ded50e8f53f53d0174da5), l’essai dev.130.60. Base OFFICINA bb0071b1f9792a8d2107467e7f67586e7c79ada4.

```sh
node tools/potentia-autonomy.mjs ../Origins-SELECTIO /tmp/scala-control.json --transitus --control
node tools/potentia-autonomy.mjs ../arkhe-origins transitus.json --transitus --reference=/tmp/scala-control.json
node --test tests/potentia.test.mjs
```

Node 24.24.0, une paire de passages successifs sur machine partagée. Chaque monde médiéval de graine 427 évolue librement pendant 27 pas consécutifs de 0,5 s. Observateur fixe éloigné, visibilité vide, sans animaux, extensions régionales, parc résidentiel ATLAS ou rendu. Les trois premiers pas restent consultables séparément. La fenêtre mesurée couvre 12 secondes de jeu. Les sondes inclusives de temps CPU du processus ont un coût et se recouvrent. Ces mesures ne prédisent ni les FPS ni la stabilité sur une session longue.

Chaque pas intermédiaire compare l’empreinte de l’état du générateur aléatoire, du temps écoulé et, pour chaque habitant, de son identité, sa position horizontale, son action, sa santé et ses besoins. Seul le dernier pas sérialise le monde entier afin de ne pas matérialiser les poses différées en cours de campagne. Les réutilisations incluent les consultations successives d’un même habitant.

| Habitants | CPU total (ms) | Pic (ms) | Collisions (ms) | Marche (ms) | Franchissements (ms) |
|---:|---:|---:|---:|---:|---:|
| 2400 | 30079 → 21961 | 2851 → 2078 | 18731 → 12332 | 4888 → 3521 | 1900 → 880 |
| 5000 | 62856 → 33658 | 7793 → 6412 | 37173 → 17079 | 9194 → 4815 | 3208 → 1346 |
| 10000 | 142796 → 93065 | 21959 → 20544 | 76828 → 40514 | 18950 → 11628 | 6752 → 3122 |

SELECTIO → TRANSITUS. Les 81 comparaisons concordent, dont trois sauvegardes finales. Les volumes de requêtes de collision restent identiques. Le gain porte sur le coût de leur traitement.

À 10 000 habitants, au pas 20, la phase Habitat et production occupe 16 842 ms sur 20 544 ms CPU. La présélection géométrique ne résout donc pas ce pic.

## SCALA X · HABITATIO

Le panneau permet de sélectionner le pic de la phase « Habitat et production » du témoin, de comparer le même pas et de localiser le nouveau maximum. La table présente aussi le pic de CPU total, qui peut survenir à un autre pas. Les sous-mesures sont incluses dans le total. La ligne thermique comprend fumée, retours d’ustensiles et séchage. La production mesure cultures et froid alimentaire. Les compteurs de phase incluent les vérifications d’échéance.

Pour reproduire la campagne depuis OFFICINA 0.59.0 avec Origins dev.130.61, préparer un témoin dans un répertoire temporaire. Conserver les mêmes sondes WORLD et METRIA sur les deux versions et restaurer uniquement les trois modules métier de TRANSITUS. Base OFFICINA ac3609b28b8cd131522ee70630705d782e9d8137.

```sh
origins=../arkhe-origins
base=f13996de98a5f1e37cd48eb87d3bc7e62c45c7a0889369db2fe79d315056c758
control=$(mktemp -d)
git -C "$origins" archive HEAD src frameworks vendor magna package.json | tar -x -C "$control"
git -C "$origins" archive "$base" src/familia.js src/domus.js src/garment-material.js | tar -x -C "$control"
node tools/potentia-autonomy.mjs "$control" "$control/control.json" --habitatio --control
node tools/potentia-autonomy.mjs "$origins" habitatio.json --habitatio --reference="$control/control.json"
node tools/habitatio-cycles.mjs "$control" "$origins"
node --test tests/potentia.test.mjs
```

Même protocole que TRANSITUS, avec deux processus Node 24.24.0 successifs sur machine partagée. Une paire de mesures par effectif, graine 427, monde médiéval sans rendu, animaux, extensions régionales ni parc résidentiel ATLAS. Après trois pas de démarrage, 24 pas de 0,5 s mesurés en continu. Le pas 20 déclenche le premier cycle familial. La comparaison de cycles séparée utilise 12 mondes de 32 habitants avec changements de relations, indisponibilités et décès. Elle ne sert pas au chronométrage.

| Habitants | Pic habitat (ms) | Cycle familial au pas 20 (ms) | Pic total (ms) | Cumul total (ms) |
|---:|---:|---:|---:|---:|
| 2400 | 759.27 → 90.95 | 742.61 → 49.01 | 1777.79 → 1355.85 | 23067.98 → 18925.40 |
| 5000 | 4845.49 → 57.17 | 4800.96 → 30.53 | 6398.63 → 1894.32 | 37390.39 → 29341.29 |
| 10000 | 20123.03 → 118.73 | 20035.26 → 60.51 | 23857.52 → 5343.32 | 97807.99 → 73475.57 |

TRANSITUS → HABITATIO, temps CPU du processus hors démarrage. Le maximum de chaque colonne est indépendant. Les 81 empreintes concordent avec le témoin instrumenté et les traces TRANSITUS archivées. Les compteurs de décisions, de collisions et de sondes de trajet sont identiques. Les gains portent principalement sur la recherche familiale. Aucune accélération systématique des cultures ou du froid ne peut être déduite de ces mesures très courtes.

Le scénario différentiel sur 144 cycles a produit 139 unions et 140 changements de logement, avec des mondes identiques à chaque comparaison.

## SCALA XI · CONTACTUS

Depuis OFFICINA 0.60.0, sélectionner CONTACTUS puis une population et un pas. Le bouton de pic affiche le maximum du temps CPU des requêtes complètes du témoin après démarrage. La table distingue les requêtes de collision passant par le contrôle complet, leur coût CPU et le CPU total, qui comprend aussi la construction et la consultation des certificats. Les temps des étapes se recouvrent.

- `built` compte les certificats créés pour des mailles de 2 m.
- `hits` compte les consultations de certificats existants. `shared` en isole celles effectuées par un habitant différent du créateur.
- `clear` compte les contrôles conclus sans lancer la requête complète. Une consultation peut encore aboutir à la vérification native.
- `detours` compte les reprises directes évitées, chacune pouvant impliquer plusieurs échantillons de collision. Ces valeurs ne doivent pas être additionnées pour calculer le gain. Celui-ci compare les compteurs natifs.
- `invalidated` compte les invalidations du décor, hors fin de passe et changement de tableau.

Reproduction avec deux copies d’Origins, HABITATIO au commit 854729569a6f4ee8c9153f3754296cc9ccb687d2da47ceb1ae5c48cfbac9a9a5 et CONTACTUS dev.130.62. Base OFFICINA e5438ebfd2763beec09c99f39357335ce009d41a.

```sh
node tools/potentia-autonomy.mjs ../Origins-HABITATIO /tmp/contactus-control.json --contactus --control
node tools/potentia-autonomy.mjs ../arkhe-origins contactus.json --contactus --reference=/tmp/contactus-control.json
node --test tests/potentia.test.mjs
```

La campagne publiée exécute les deux versions successivement sur machine partagée sous Node 24.24.0. Pour chaque population, 27 pas continus de 0,5 s dont les trois premiers servent au démarrage. Monde médiéval, graine 427, observateur éloigné, visibilité vide, sans animaux, extensions régionales, parc résidentiel ATLAS ni rendu. Les traces intermédiaires couvrent le temps, le générateur aléatoire, les identifiants, les positions horizontales, les actions, la santé et les besoins. Le dernier pas compare la sauvegarde complète. Une paire de mesures donne une indication de coût et ne suffit pas à estimer les FPS.

| Habitants | Requêtes complètes | Réduction | CPU des requêtes (ms) | CPU total (ms) | Pic CPU (ms) |
|---:|---:|---:|---:|---:|---:|
| 2 400 | 780 394 → 270 747 | 65,31 % | 13 638 → 2 234 | 23 601 → 14 419 | 2 107 → 982 |
| 5 000 | 1 625 568 → 561 765 | 65,44 % | 19 289 → 2 872 | 32 628 → 18 781 | 2 336 → 1 212 |
| 10 000 | 3 229 735 → 1 112 817 | 65,54 % | 38 772 → 5 650 | 73 235 → 41 826 | 4 669 → 3 050 |

HABITATIO → CONTACTUS sur les 24 pas hors démarrage. Les 81 comparaisons concordent, dont trois sauvegardes finales. Les volumes de décisions et de sondes de trajet sont identiques. Les réductions de requêtes ne correspondent pas à des suppressions de contrôles des objets mobiles.

## SCALA XII · PERSISTENTIA

Le panneau PERSISTENTIA compare CONTACTUS à Origins dev.130.63. Le CPU total comprend les consultations et les mises à jour du cache. La colonne des requêtes complètes mesure uniquement les appels restant au solveur. Un témoin de mur peut nécessiter un nouveau test sur cette seule maison, notamment pour tenir compte d’une porte en mouvement.

- `retained` compte les mailles dont la sélection fixe a été reconduite au premier accès de la passe.
- `changed` compte les sélections fixes reconstruites localement. Les révisions du décor sont suivies séparément dans `contactus.invalidated`.
- `blocked` compte les blocages confirmés sans nouvelle requête complète. `sharedBlocks` compte les réemplois pour un autre habitant. `cores` compte les confirmations par inclusion dans la zone de blocage. Ces deux sous-ensembles peuvent se recouvrir.
- `evicted` compte les sorties du cache limité à 4 096 mailles par monde.

Reproduction depuis OFFICINA 0.61.0 avec une copie d’Origins au commit 98ad02cd6412bdffe3ddd1a91d37db4696cb07eafd1965e76f66495620e0f57e et une copie de dev.130.63. Base OFFICINA bdeb7d5986505929419724687e67f2e39b2cb06b.

```sh
node tools/potentia-autonomy.mjs ../Origins-CONTACTUS /tmp/persistentia-control.json --persistentia --control
node tools/potentia-autonomy.mjs ../arkhe-origins persistentia.json --persistentia --reference=/tmp/persistentia-control.json
node --test tests/potentia.test.mjs
```

Même protocole que CONTACTUS, avec un témoin et un passage final sous Node 24.24.0 sur machine partagée. Les 27 pas continus de 0,5 s incluent trois pas de démarrage. La table porte sur les 12 secondes de jeu restantes. Monde médiéval de graine 427 sans rendu, extensions régionales, parc résidentiel ATLAS ni animaux, observateur distant et visibilité vide. Les déplacements de mobilier et les changements de porte sont testés séparément dans Origins. Les temps ne prédisent ni la cadence graphique ni le comportement sur une session longue.

| Habitants | Requêtes complètes | Réduction | CPU des requêtes (ms) | CPU total (ms) | Pic CPU (ms) |
|---:|---:|---:|---:|---:|---:|
| 2 400 | 270 747 → 26 242 | 90,31 % | 2 105 → 926 | 13 514 → 13 298 | 910 → 1 004 |
| 5 000 | 561 765 → 51 168 | 90,89 % | 2 991 → 1 147 | 20 235 → 17 725 | 1 179 → 1 050 |
| 10 000 | 1 112 817 → 102 173 | 90,82 % | 6 476 → 2 325 | 48 187 → 39 022 | 2 742 → 2 212 |

CONTACTUS → PERSISTENTIA sur les 24 pas hors démarrage. Les 81 comparaisons concordent, dont trois sauvegardes finales. Les volumes de décisions et de sondes de trajet sont identiques. Les réductions de requêtes ne correspondent pas à des suppressions de contrôles des objets mobiles.

À 2 400 habitants, la faible baisse du CPU cumulé accompagne une hausse du pic de 910 à 1 004 ms. À 10 000 habitants, 891 733 des 1 010 644 blocages réutilisés concernent un autre habitant que celui ayant fourni le témoin.

## SCALA XIII · CONTINUITAS · 0.62.0

Base OFFICINA 202b7aa665e83c0c4b18fb1e5e29303a718fab22. Témoin Origins PERSISTENTIA e069eb0d9317cf0d16382f7349631c112175dfe69e117e38ca25dc5bed4d91cb. La page potentia.html détaille les réemplois de trajets, les prolongations, les emprunts aux pas précédents et les consultations directes.

```sh
node tools/potentia-autonomy.mjs ../Origins-PERSISTENTIA /tmp/continuitas-control.json --continuitas --control
node tools/potentia-autonomy.mjs ../arkhe-origins continuitas.json --continuitas --reference=/tmp/continuitas-control.json
node tools/continuitas-lookup.mjs ../Origins-PERSISTENTIA ../arkhe-origins
node --test tests/potentia.test.mjs
```

Même protocole continu que PERSISTENTIA sous Node 24.24.0 sur machine partagée. Chaque monde avance sans rechargement pendant 27 pas de 0,5 s. Les trois premiers pas sont exclus des temps et des compteurs ci-dessous. Monde médiéval, graine 427, observateur distant, visibilité vide, sans rendu, animaux, extensions régionales ni parc résidentiel ATLAS. Ces mesures sur 12 secondes simulées ne prédisent ni les FPS ni la stabilité sur une session longue.

| Habitants | Requêtes complètes | Réduction | CPU des requêtes (ms) | CPU total (ms) | Pic CPU (ms) |
|---:|---:|---:|---:|---:|---:|
| 2 400 | 26 242 → 25 544 | 2,66 % | 1 184 → 947 | 14 519 → 12 878 | 1 289 → 1 088 |
| 5 000 | 51 168 → 49 796 | 2,68 % | 1 200 → 1 164 | 17 772 → 17 098 | 1 308 → 1 089 |
| 10 000 | 102 173 → 99 634 | 2,49 % | 2 294 → 2 534 | 39 777 → 43 122 | 2 193 → 3 191 |

PERSISTENTIA → CONTINUITAS sur les 24 pas hors démarrage. Les 81 comparaisons concordent, dont trois sauvegardes finales. Les volumes de décisions sont identiques. Les réductions de requêtes ne correspondent pas à des suppressions de contrôles des objets mobiles.

À 10 000 habitants, la réduction cumulée face à HABITATIO passe de 96,84 % à 96,92 % sur les 3 229 735 requêtes de référence. Le CPU total augmente de 8,41 % et le pic de 45,53 %. Au pas 16, les décisions représentent 904 ms des 3 191 ms, les requêtes complètes 140 ms. Les sondes inclusives se recouvrent. Une passe intermédiaire avant filtrage des cibles lointaines montrait déjà une hausse du CPU total de 8,31 % à cet effectif. Aucun gain global à 10 000 habitants n’est établi.

Le banc de consultation mesure séparément pedestrianClear sur les mêmes 99 habitants dont le passage libre est certifié. Après deux lots de chauffe, dix paires alternées de 101 376 appels par version donnent une médiane des moyennes de 1,671 → 1,228 µs CPU par appel (−26,51 %). Chaque position est sondée quatre fois de suite et chaque appel doit réutiliser un certificat libre. Ce cas favorable inclut les contrôles dynamiques. Il exclut les constructions, les blocages et les défauts de cache.
