# HUMANUM IV.9 · INCARNATIO

Depuis MAGNA, ouvrir Multitudo puis Incarnatio. Depuis la racine du dépôt, servir le projet en HTTP et ouvrir /magna/multitudo/incarnatio/index.html. Le serveur autonome node magna/multitudo/serve.mjs donne aussi accès au studio. Le studio ne modifie aucune sauvegarde.

## Contrat et registre

Origins est responsable de la présentation. Le monde fournit les états du corps, des véhicules, des surfaces et des émotions. La boucle du jeu transmet dt, la caméra et les poses déjà résolues. Le studio autonome a sa propre horloge. Les deux éditions partagent le même module. Aucun nouveau GLB. Les empreintes des six versions sont dans ../assets.json.

| ID | Intégration et dépendance | Qualification et limite |
|---|---|---|
| INC-01 | src/render3d.js sélectionne HUM-005 et conserve le rig UAL invisible comme source de pose | Remplacement sélectif à la troisième personne. Les autres identités et les tenues Coutura gardent leur apparence. |
| INC-02 | retarget.mjs suit bassin et extrémités, style.mjs module le geste | 16 poses pour chacun des cinq clips de repos, marche, jogging, sprint et assise. |
| INC-03 | Cheville guidée par la pose UAL, le support local et le vecteur vers les orteils | Résidu de cible mesuré. Les glissements et la plante entière restent à contrôler sur les pentes. |
| INC-04 | Poignet, orientation de la paume et segments des doigts suivent la prise. Les mains occupées excluent les gestes décoratifs. | 30 phalanges exercées. La position du poignet ne garantit pas le contact de chaque doigt. |
| INC-05 | Le conducteur hérite de la pose calculée par steering-presentation et de la correction du siège. | Banc Vesper avec cinq braquages. Contrôle visuel des autres habitacles à poursuivre. |
| INC-06 | Les escaliers utilisent les hauteurs de support du jeu. L’assise et le lit inhibent le rappel des pieds au sol. | Tests Ascensus et clip assis. Parcours complet escalier, fauteuil et lit à qualifier visuellement. |
| INC-07 | residentFaceCue pilote sourire, sourcils, aversion, ouverture de bouche et clignement. | Test de canaux et aperçu studio. La parole utilise le niveau vocal, sans analyse phonétique. |
| INC-08 | incarnatio-walls.js projette une enveloppe sur les panneaux des maisons et garages Rivage en secteur visible. | Test panneau et passage libre. Aucun masquage généralisé aux autres bâtiments. Les agents prioritaires sont exemptés. |
| INC-09 | live.mjs partage les ressources KTX2, LOD 0 à 2 individuels puis palettes instanciées aux LOD 3 et 4. | Deux instances distantes et deux personnages proches en rue. Six phases distantes à 15 Hz. Le calcul UAL du jeu reste actif. |
| INC-10 | tests/incarnatio-world.py appelle le rendu du monde libre sous Chromium WebGL 2. | Quartier régional chargé, cinq acteurs animés dans le cadrage. Mesure logicielle avec synchronisation, sans simulation continue ni extrapolation à 250 acteurs. |

## Sélection et gestes

Le champ family.humanum vaut HUM-005 pour demander explicitement ce modèle à un homme adulte, ou original pour conserver son modèle. Sans choix, le premier adulte masculin et les hommes adultes de palette deep utilisent HUM-005. La nage, le sport spécialisé et la caméra subjective restent sur les modèles du jeu. Les silhouettes HUM-005 partagent la même tête et la même tenue. Les tailles respectent humanHeight.

Le champ family.motionStyle accepte elegante, directe ou sobre quel que soit le personnage. Le réglage artistique initial est elegante pour F et directe pour M. Les trois profils modulent balancement, contre-rotation, avant-bras, inclinaison des poignets, écartement et courbure des doigts. Aucun changement de force, de compétence ou de décision. En studio le premier curseur actif donne priorité à la prise manuelle des deux mains. Le modèle féminin CORPUS est la référence de gestuelle déjà disponible, avec un niveau de détail inférieur à HUM-005.

## Reproduction

Dans les deux dépôts, Node 24 permet les contrôles suivants.

    node magna/multitudo/verify.mjs
    node --test magna/multitudo/tests/policy.test.mjs

Dans Origins avec les GLB UAL, les ressources du quartier et les dépendances du jeu disponibles localement, exécuter depuis la racine les commandes suivantes. Le banc géométrique remplace uniquement le décodage des pixels. Le banc navigateur requiert Playwright Python et Chromium, avec CHROME pour choisir le binaire.

    node tests/incarnatio-rig.mjs
    node --test tests/gressus.test.mjs tests/ascensus.test.mjs tests/vehicle-lod.test.mjs tests/steering-presentation.test.mjs tests/tactus-steering.test.mjs
    python tests/incarnatio-world.py 24 Incarnatio 60

La graine 427 initialise le quartier. Le test place quatre voisins autour du personnage contrôlé et attend neuf images consécutives avec quatre modèles actifs. reports9 contient le journal et la capture. Les mesures en mètres comparent des articulations à leurs cibles, après correction de la hauteur des chevilles. Les résultats matériels restent à établir sur ordinateur et mobile.
