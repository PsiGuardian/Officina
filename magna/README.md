# MAGNA · Atelier 0.3.0

Ouvrir magna/index.html depuis le serveur de chaque projet. Le menu principal contient un accès à l’atelier. Celui-ci ne modifie ni les sauvegardes ni les acteurs en service. Les ressources sont chargées à la demande. Le rendu se déclenche sur changement de vue ou de pose. Les deux modèles restent en cache jusqu’à la fermeture de la page.

## HUMANUM III · OSSA

Choisir OSSA dans le menu Représentation. Sélectionner une pièce par clic, numéro, nom français ou latin. Les voisins directs sont verts. Les liens indirects restent consultables dans la liste des relations. Isoler recentre la caméra. Le repère affiche une boîte orientée et un point rouge au barycentre. Superposer le corps permet de contrôler le recalage. Les 206 pièces GLB de chaque adulte sont chargées à la demande dans une seule géométrie skinnée, hors aides visuelles, attachée au squelette existant. Un changement de pose est piloté par le panneau CORPUS. Aucun nouveau cycle d’animation ni calcul de dynamique.

Les surfaces dérivées et leurs notices sont isolées dans humanum/ossa sous CC BY-SA 4.0. Les deux adaptations partent du même atlas masculin. La variante féminine est recalée sur son rig, sans validation indépendante par imagerie. Hyoïde et triquétrums complètent Écorché, la limite sacrococcygienne est estimée et seuls les six osselets sont synthétiques. Le visage et la tenue sont deux adaptations artistiques du patron. Blender préserve un matériau de peau plus élaboré que le GLB. Les acteurs du monde et leurs fichiers historiques ne changent pas.

Chaque fichier Ossa-*.json utilise le repère du GLB au repos en mètres. centerM est le barycentre volumique à densité constante et l’origine du maillage local. orientationXYZW oriente les axes principaux de la distribution des sommets, avec axe dominant Y, sans valeur d’axe clinique. dimensionsM et boxOffsetM définissent la boîte locale. Un axe principal peut changer de signe entre deux profils. Les décalages rigides de pose sont appliqués par le pivot driver, avec mise à l’échelle héritée lors de la respiration. Le même transformé pilote le repère et la géométrie. Les glissements articulaires complexes et la pénétration entre os ou avec la peau ne sont pas résolus.

Les masses des os utilisent une densité uniforme de scénario fixée à 1 200 kg/m³ sur le volume signé des surfaces fermées. Ces valeurs ne proviennent pas de mesures de densité osseuse. Les masses des segments corporels de CORPUS incluent déjà les tissus. Ne pas additionner ces deux modèles. Les boîtes sont des aides de présentation, sans activation HYDROS. Aucun axe de butée, force ou point d’insertion fictif n’est injecté. Le graphe est descriptif et les arêtes agrègent les contacts par paire.

Le manifeste MORPHOS et les modules anatomia et corpus à la révision b827c1b6b2c75ed6b30f4e6c4a7a229d4c01d6d4 ont été examinés. Le profil de contrôle CORPUS générique limite le nombre de joints à 64. Ces ressources visuelles utilisent directement les fichiers de l’atelier et le rig déjà livré. Aucun changement de vendor, de limite ou de contrat générique.

## HUMANUM

Inventaire ciblé sur les chemins des acteurs et de l’arène. Dans Origins, assets/catalog.json et src/arena-view.js désignent humans-superhero-female-fullbody et humans-superhero-male-fullbody. Les deux fichiers chargés avec GLTFLoader comportent chacun 65 os et aucun clip embarqué. La banque animations-ual1-standard est externe. Chaque nouveau rig partage 49 noms exacts avec son prédécesseur. Vérifier notamment Head et head, les pivots de l’avant-bras et la chaîne vertébrale. Un nom commun ne garantit ni les axes ni la pose de repos.

Réutiliser src/organism-rig.js pour le cadrage et la compatibilité des clips, src/rig-retarget-presentation.js pour le transfert, src/contact-presentation.js et src/arena-pose.js pour les chaînes, src/arena-gloves.js pour les gants. Requalifier les volumes et l’habillage avant de modifier les identifiants dans src/humanitas.js. Dans OFFICINA, glb-index.js référence les anciens personnages. lib/autonomia.mjs utilise la banque commune. Conserver lib/corpus-session.mjs, lib/contactus-motion.mjs et lib/vestiarium.mjs pour les essais de pose, contacts et vêtements. Ne pas appliquer automatiquement les masques historiques.

Les deux adaptations de la base MakeHuman comportent une tenue par régions de matériaux, sans simulation de tissu. Les tailles de conception sont 1,81 et 1,69 m. Les 163 os pilotent la déformation. Le clip fléchit les dix doigts. Le pouce se dirige vers les doigts longs. Les 206 entrées d’anatomie constituent une nomenclature distincte. Les capsules sont indicatives. Les limites, masses, insertions et forces ne sont pas calibrées. Les valeurs nulles et listes vides indiquent un manque de données. Le référentiel ne vaut pas validation anatomique. Aucune modification des frameworks.

### CORPUS · ANA-01 à ANA-20

Le tableau ANA de roadmap.json décrit chaque développement et sa limite. Les six cadrages suivent les repères du rig. Les déplacements numériques du panneau sont des poses de présentation. Les écarts pouce–index utilisent les extrémités osseuses, indépendamment de la peau. Les 58 vecteurs distaux sont exprimés en mètres dans les axes de repos du GLB avant conversion dans le repère local de chaque os. Le bouton de pose neutre réinitialise les angles et les volumes.

Le panneau de masses normalise les proportions de référence De Leva par leur somme. Les masses de scénario ne sont pas des pesées. La cible Muscle et la cible Volume modifient seulement la surface. Les valeurs sont bornées à 68 % de chaque déplacement artistique supplémentaire. Les normales de base restent fixes pour ces deux cibles. Les sections sont extraites du maillage de travail en pose neutre. Les capsules des doigts sont des propositions de volumes non résolues par HYDROS.

Les applications utilisent le même module humanum/corpus.mjs. Origins conserve ses acteurs de production. Les deux dépôts restent sans nouvelle dépendance. Pour répercuter une évolution, comparer les SHA-256 des fichiers de l’atelier, hormis le chemin des imports dans index.html.

## PUGILATUS

Origins conserve src/pugna.js à 120 Hz, ses contacts HYDROS, la mémoire événementielle ZETA, les profils de src/pugna-profiles.js, les juges, les compétitions et les commandes. Les quatre profils existants concernent boxe, kick-boxing, sanda et MMA. src/arena-boundary.js reste responsable de la présentation des limites. Aucun second moteur de combat identifié dans les modules OFFICINA inspectés.

Le registre distingue les 28 commandes historiques des familles candidates. legacyCandidate propose un rapprochement fonctionnel, sans activer de geste. Les URL de discipline cadrent la recherche. Elles ne prouvent pas la légalité d’une action. La référence FIAS de combat concerne les jeunes et ne valide pas les adultes. La nomenclature IJF inclut des gestes interdits. Les noms français, synonymes, variantes et sources individuelles restent à compléter. Les catégories se recoupent encore entre disciplines. Toute entrée est exclue du jeu tant que les conditions, défenses, contres, interruptions, coûts, animations, arbitrage et tests en situation ne sont pas validés.

Dans les transitions PUGNA, le passage suit closed, half, side, mount et back. Le renversement échange le dessus et revient à half. Une sortie peut revenir debout selon rôle et fatigue. La projection aboutit en garde en MMA seulement. La matrice décrit des possibilités et omet les tentatives sans effet. Une case vide est non renseignée. Les lignes Hypothèse ne sont pas des décisions physiques.

Essai reproductible dans le panneau des prises. Choisir le contrôle latéral, prendre A gauche, engager puis terminer pour atteindre SOL-33. En demi-garde le résultat est SOL-35. Recommencer à droite. En cours de sortie, perdre l’appui, rompre le contact ou occuper l’autre ligne avec B doit annuler la tentative. Relâcher le blocage puis réengager. A gauche et B droite convoitent la même ligne. Le premier contrôle est conservé jusqu’au relâchement. Cette simplification ne calcule ni couples, ni profondeur, ni lutte continue. Le panneau ne pilote pas les personnages 3D.

## Qualification

Depuis la racine d’Origins, exécuter `node --test magna/tests/*.test.mjs`. Depuis OFFICINA, utiliser `node --import ./magna/tests/officina.mjs --test magna/tests/*.test.mjs` sous Node 22.15 ou supérieur. Exécuter `node magna/tests/bench.mjs` pour mesurer le seul exercice logique. Sur Node 24.24, 100 000 cycles ont consommé 58 ms CPU avec 46,7 Mo résidents pour le processus entier. Aucune extrapolation au jeu. Restent à mesurer sur ordinateur et mobile les temps CPU et GPU, la mémoire graphique, les contacts de peau et la stabilité en jeu.
