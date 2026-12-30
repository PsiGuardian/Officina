# HUMANUM V.1 · GENESIS

Dans MAGNA, ouvrir Multitudo puis Individualitas. Le portrait, l’angle, le sourire ouvert et le clignement permettent de contrôler les sept têtes dans OFFICINA. Les canaux d’expression ne sont disponibles qu’en LOD 0, 1 et 2. Le cadrage neutre permet de comparer les visages sans mouvement de regard. Les corps de la version IV.12 et les six ressources de HUM-005 restent la référence.

| Lot | Composant | Modification et contrôle |
|---|---|---|
| GEN-01 | Atelier et CORPUS | Anatomies natives recalées sur les UV communs, ajustement frontal individuel, raccords sur la peau existante. |
| GEN-02 | OFFICINA | Matériaux et guides capillaires de l’étude XIII repris sur les rubans existants. L’atelier et le jeu partagent les mêmes fichiers et le même adaptateur de peau. |
| GEN-03 | Ressources | Cinq niveaux par personnage. Comparaison exacte des positions sous le cou, des indices, poids, articulations et expressions avec IV.12. Contrôle du SHA-256 de chaque ressource réassemblée. |
| GEN-04 | INCARNATIO | Retargeting du repère de la semelle depuis UAL après la résolution de jambe. Le studio et les poses distantes emploient la même fonction d’orientation. |
| GEN-05 | Contrôles | Mesure des écarts de normale et de direction du pied par rapport au clip. Les angles mesurent le transfert du mouvement, sans conclure sur la biomécanique du clip, les appuis ou le glissement. |

Les indices de peau, points d’attache, commandes de clignement et d’expression sont hérités. Des différences persistent entre les patronages et les rendus, notamment à la naissance des cheveux, aux paupières et aux commissures. Les études de profil sont synthétiques. Le relief de ces angles demeure interprété.

Pour les vérifications, exécuter depuis la racine du dépôt les commandes suivantes.

    node magna/multitudo/verify.mjs
    node magna/multitudo/tests/individualitas.mjs
    node magna/multitudo/tests/sculptura.mjs
    node magna/multitudo/tests/naturalitas.mjs

Dans Origins uniquement, le banc des clips exige les modèles et les animations UAL.

    node tests/incarnatio-rig.mjs

# HUMANUM IV.12 · SCULPTURA

Dans MAGNA → Multitudo → Individualitas, sélectionner HUM-002 puis Portrait HD. Le bouton de cadrage neutre remet la tête, les paupières et la bouche au repos. Deux réglages supplémentaires permettent d’isoler le sourire ouvert et la fermeture des yeux sur les trois niveaux de proximité. Le monde libre conserve le choix automatique des niveaux.

Le LOD 0 dérive directement du maître HUM-005 IV.6 dont l’empreinte est enregistrée dans assets.json. Les LOD 1 à 4 utilisent ses déclinaisons avant transcodage KTX2. Le crâne est remodelé sur cette topologie commune suivant le patron frontal Europe. Les angles complémentaires sont des interprétations synthétiques. Le maître et les autres identités ne changent pas.

| ID | Travail sur HUM-002 | État de qualification |
|---|---|---|
| SCU-01 | Crâne, voûte, largeur temporale et cou ajustés en coordonnées de repos | Adaptation spécifique, pas de topologie indépendante |
| SCU-02 | Transition des joues et des pommettes | Relief encore marqué de trois quarts |
| SCU-03 | Mandibule, menton et raccord au cou | Contour à affiner |
| SCU-04 | Orbites, paupières, position des surfaces optiques, iris et sourcils | Commandes de fermeture vérifiées, cils encore crénelés |
| SCU-05 | Arête, projection de la pointe et ailes nasales | Profil interprété |
| SCU-06 | Lèvres, commissures, mâchoire et sourire ouvert | Dentition articulée héritée, expression à assouplir |
| SCU-07 | Raie centrale, mèches orientées et chignon bas décalé | Coiffure attachée à la tête, volumes encore réguliers |
| SCU-08 | Pigmentation projetée en UV, atlas 4096² en gros plan, relief et diffusion approchée du derme | Détail source limité par les références, diffusion temps réel approximative |
| SCU-09 | Comparaison frontale et superposition, profils et trois quarts | Contrôle visuel, sans mesure certifiée de ressemblance |
| SCU-10 | WebGL, cinq niveaux, empreintes et articulations | 203 448 triangles au LOD 0, au-dessus du budget indicatif. Performances GPU à qualifier |

Depuis la racine, lancer les vérifications suivantes.

    node magna/multitudo/tests/sculptura.mjs
    node magna/multitudo/tests/individualitas.mjs
    node magna/multitudo/tests/naturalitas.mjs
    node magna/multitudo/verify.mjs

Le test SCULPTURA compare les noms des articulations, le nombre de sommets du visage et les canaux du maître avec le modèle dérivé. Les matériaux dédiés sont identifiés par la propriété sculptura du derme. Les GLB en plusieurs parties se lisent dans l’ordre du manifeste.

# HUMANUM IV.11 · INDIVIDUALITAS

Depuis MAGNA ouvrir Multitudo puis Individualitas. Servir la racine en HTTP et ouvrir /magna/multitudo/incarnatio/index.html. Dans le studio, choisir le personnage, le niveau de détail, le cadrage et l’angle. Figer la pose puis faire varier le sourire. Les courtes distances permettent d’inspecter les défauts. La souris règle aussi l’azimut librement.

## Registre IV.11

Les maillages sont des adaptations du même modèle articulé, avec mise à jour des matrices inverses et des déplacements des morph targets. HUM-005 reste le témoin IV.7. Les planches générées à partir des quatre patrons servent de références artistiques. Les angles absents et la pigmentation sont interprétés. La surface faciale est en volume avec transfert partiel de couleur sur les UV.

| ID | Responsable et dépendance | Critère et état |
|---|---|---|
| IND-01 | Ressources ARKHÉ, base IV.6 | Sept profils de crâne, menton, nez, arcade et mandibule. Volumes de profil à confirmer. |
| IND-02 | Ressources et studio | Quatre visages féminins proches en LOD 0. Le relief des joues et des mâchoires garde une parenté visible. Sculpture individuelle en cours. |
| IND-03 | Visages et rig | Contour orbital, inclinaison des paupières, sourcils teintés, cils et clignement repris du rig. Fibres encore crénelées. |
| IND-04 | Studio, morphs et Derme | Bouche ajustée, lèvres et sourire progressif en proximité. Dentition commune, sourire ouvert à reprendre. |
| IND-05 | Ressources | Mèches, volume de la coiffure et chignons. Implantation et raccords de profil en cours. |
| IND-06 | Derme et textures | Pigmentation individuelle, relief partagé, éclairage diffus ajusté en coordonnées de repos. Microrelief propre à chaque visage à développer. |
| IND-07 | Modèles et animation | Morphologies et articulations adaptées aux proportions. 163 articulations sur chaque niveau. |
| IND-08 | NATURALITAS et matériaux | Teinte des ongles, variation des extrémités, 30 phalanges, gestes et commandes conservés. Anatomie des ongles commune. |
| IND-09 | Qualification visuelle | Par identité, patron, étude synthétique, IV.10, face, profil et sourire en WebGL. Écart géométrique et fidélité photographique non certifiés. |
| IND-10 | MULTITUDO et monde libre | 40 niveaux distincts à nombre de triangles décroissant. Limites nominales 4, 10, 23 et 48 m, hystérésis 10 %, interactions plafonnées au LOD 2. |

Le manifeste assets.json décrit les chemins logiques, les parties dans l’ordre, la provenance, la taille et la somme SHA-256 du GLB réassemblé. Les identifiants historiques des variantes désignent le LOD 2. Le témoin reste en KTX2, les sept dérivés utilisent JPEG et PNG. Les LOD 3 et 4 privilégient la silhouette et les poses partagées. Les budgets sont indicatifs, HUM-007 dépasse 180 000 triangles en gros plan. La performance sur matériel mobile reste à mesurer.

    node magna/multitudo/tests/individualitas.mjs

Le contrôle vérifie les 40 empreintes, les identités, les doigts et les triangles. Le validateur glTF signale des avertissements de hiérarchie et de génération de tangentes. Les contrôles techniques ne valident pas la ressemblance.

## Historique NATURALITAS IV.10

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
