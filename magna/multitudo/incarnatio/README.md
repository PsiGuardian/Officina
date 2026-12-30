# HUMANUM IV.10 · NATURALITAS

Depuis MAGNA, ouvrir Multitudo puis Naturalitas. Depuis la racine du dépôt, servir le projet en HTTP et ouvrir /magna/multitudo/incarnatio/index.html. Le serveur autonome node magna/multitudo/serve.mjs donne aussi accès au studio. Le studio ne modifie aucune sauvegarde.

## NATURALITAS

Les désormais huit identités possèdent chacune un fichier jouable. HUM-005 conserve son maître et ses cinq LOD. Les sept nouveaux modèles ont chacun un maillage de jeu dérivé du LOD2 IV.6, des corrections de proportions et une texture faciale par patron. Les articulations et leurs matrices inverses suivent la transformation morphologique. Les traits communs au modèle de base restent perceptibles. Les vues de profil, les coiffures, la finesse des paupières et le rendu féminin de proximité restent à qualifier. Les patrons frontaux ne mesurent pas la profondeur. Aucun seuil de ressemblance n’est certifié.

| Patrons | Masculin | Féminin |
|---|---|---|
| Europe | HUM-001 | HUM-002 |
| Asie de l’Est | HUM-003 | HUM-004 |
| Afrique de l’Ouest | HUM-005 | HUM-006 |
| Maghreb | HUM-007 | HUM-008 |

| ID | Adaptateur ou ressource | Vérification et limite |
|---|---|---|
| NAT-01 | naturalitas.mjs | Respiration déphasée, pauses et balancement sans déplacement physique. |
| NAT-02 | style.mjs et dynamics | Trois profils personnalisables, phases individuelles. Le pas UAL reste commun. |
| NAT-03 | retarget.mjs et roll | Cible talon et avant-pied sur pente modérée. Les discontinuités sont laissées aux appuis du jeu. |
| NAT-04 | retarget.mjs | Transfert latéral du bassin et abaissement visuel limité à 32 mm en cas de jambe tendue. |
| NAT-05 | express, fingers et retarget | 30 phalanges contrôlées. Les corrections de prise UAL ont priorité. Les contacts pulpe par pulpe ne sont pas certifiés. |
| NAT-06 | dynamics et express | Accents de conversation asymétriques sur les mains libres. La voix ne dicte pas de gestes sémantiques. |
| NAT-07 | regard et tête | Suivi visuel filtré, convergence en conversation et mouvements oculaires. |
| NAT-08 | dynamics | Filtrage temporel du style et du regard entre états. Aucune interpolation des contraintes de contact. |
| NAT-09 | models | Quatre modèles féminins articulés, prévisualisations Blender, 163 articulations par rig. Travail artistique en cours. |
| NAT-10 | batches.mjs | Palette actualisée une seule fois par phase effectivement utilisée et par intervalle. Vérification du changement de groupe dans le même intervalle. Profil matériel restant. |

Dans OFFICINA, MAGNA donne accès à PUGILATUS III–V. Le bouton Charger HUM-005 du jeu résout directement le modèle IV.7 LOD2 avec contrôle SHA-256. Le banc de contacts reste distinct de la simulation du monde libre.

## Historique INCARNATIO IV.9

Origins est responsable de la présentation. Le monde fournit les états du corps, des véhicules, des surfaces et des émotions. La boucle du jeu transmet dt, la caméra et les poses déjà résolues. Le studio autonome a sa propre horloge. Les deux éditions partagent le même module. Le manifeste ../assets.json décrit les six niveaux de HUM-005 et les sept variantes de jeu ajoutées en IV.10.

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

Le champ family.humanum accepte HUM-001 à HUM-008 ou original. Sans choix, le premier adulte masculin utilise HUM-005 et les autres adultes reçoivent une variante stable par identifiant et sexe. Le style reste indépendant de cette distribution. Les ressources sont chargées à la demande. Les groupes distants partagent les poses par identité. Les sept nouveaux modèles conservent leur géométrie à distance, ce qui augmente le coût si de nombreuses identités différentes sont visibles. La nage, le sport spécialisé, la caméra subjective et les tenues Coutura utilisent encore la présentation historique.

Le champ family.motionStyle accepte elegante, directe ou sobre quel que soit le personnage. Le réglage artistique initial est elegante pour F et directe pour M. Les trois profils modulent balancement, contre-rotation, avant-bras, inclinaison des poignets, écartement et courbure des doigts. Aucun changement de force, de compétence ou de décision. En studio le premier curseur actif donne priorité à la prise manuelle des deux mains. Le studio présente les huit modèles et ne modifie pas la sauvegarde.

## Reproduction

Dans les deux dépôts, Node 24 permet les contrôles suivants.

    node magna/multitudo/verify.mjs
    node magna/multitudo/tests/naturalitas.mjs
    node --test magna/multitudo/tests/policy.test.mjs

Dans Origins avec les GLB UAL, les ressources du quartier et les dépendances du jeu disponibles localement, exécuter depuis la racine les commandes suivantes. Le banc géométrique remplace uniquement le décodage des pixels. Le banc navigateur requiert Playwright Python et Chromium, avec CHROME pour choisir le binaire.

    node tests/incarnatio-rig.mjs
    node --test tests/gressus.test.mjs tests/ascensus.test.mjs tests/vehicle-lod.test.mjs tests/steering-presentation.test.mjs tests/tactus-steering.test.mjs
    python tests/incarnatio-world.py 24 Incarnatio 60

La graine 427 initialise le quartier. Le test place quatre voisins autour du personnage contrôlé et attend neuf images consécutives avec trois modèles proches dont une femme et deux instances distantes. reports9 contient le journal et la capture. Les mesures en mètres comparent des articulations à leurs cibles, après correction de la hauteur des chevilles. Les résultats matériels restent à établir sur ordinateur et mobile.
