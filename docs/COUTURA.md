# VESTIARIUM VI · COUTURA — OFFICINA 0.34.0

Base OFFICINA `e0c70dc52bb5eb586bef3986705739639d369721`. Côté ARKHÉ Origins, utiliser dev.130.28 avec les deux adaptateurs COUTURA. Les anciens GLB ne changent pas. Les patrons sont des créations visuelles locales. Aucun transfert de matière ou d’inventaire.

## Parcours joueur

1. Démarrer OFFICINA par `node serve.mjs 8780`. Relier le dossier du jeu si demandé. Pour démarrer avec un chemin explicite, utiliser `OFFICINA_AUTONOMIA=1 OFFICINA_ORIGINS=/chemin/vers/arkhe-origins node serve.mjs 8780`.
2. Depuis le jeu local en vue 3D, prendre le contrôle d’un adulte UAL compatible. Ouvrir **Garde-robe** puis **Créer ma tenue dans OFFICINA**. Garder les deux fenêtres ouvertes. Sans le jeu actif, ouvrir [Créer ma tenue](http://127.0.0.1:8780/vestiarium.html?joueur=1) pour créer et exporter.
3. Choisir la tenue de base. Dans **Patron libre**, essayer **Gilet cousu** ou créer une pièce vierge. Chaque carreau représente 50 mm dans le dessin. Les bords gauche et droit rejoignent les flancs. Les deux faces partagent le même axe horizontal.
4. Placer au moins trois sommets et fermer le contour. Glisser les points, les carrés de contrôle ou l’intérieur de la pièce. Les retouches 3D sont calculées au relâchement. Utiliser **Diviser** sur un bord ou **Couper** entre deux sommets non voisins.
5. Pour coudre, toucher un bord, sélectionner une autre pièce, puis toucher son bord correspondant. Activer l’inversion pour joindre le début du premier bord à la fin du second. Les coutures portent le même numéro sur les deux pièces. Toucher une couture orange pour la retirer. Comparer les longueurs et les écarts après assemblage.
6. Choisir le niveau de superposition et la finition. Charger éventuellement un PNG ou JPEG. Enregistrer avec **Garder** et exporter le JSON avant de changer de navigateur. Choisir une nouvelle tenue de base remplace la recette courante.
7. Dans l’atelier complet, sélectionner **Patron libre et haut** ou **Patron libre et veste** dans les intersections. Analyser la pose puis essayer les corrections bornées. Contrôler plusieurs animations.
8. **Envoyer la tenue au jeu** nécessite une fenêtre d’origine locale sur localhost ou 127.0.0.1 et le même personnage. Une confirmation indique le résultat. Autre possibilité, importer un GLB depuis la garde-robe. La tenue reste liée au personnage chargé et s’efface par **Restaurer la tenue du jeu**. Pour la retrouver après rechargement, garder la recette.

## Registre et critères

| ID | Responsable et dépendance | Résultat et domaine contrôlé |
|---|---|---|
| COU-01 | OFFICINA · éditeur | Création vierge, fermeture, annulation et retrait |
| COU-02 | OFFICINA et MORPHOS · contour | Dessin libre de 3 à 32 sommets, refus des contours échantillonnés croisés |
| COU-03 | MORPHOS · PANEL | Contrôles de Bézier quadratiques, conservation au milieu après subdivision |
| COU-04 | OFFICINA · index des bords | Découpe par corde et subdivision simultanée d’une couture, attaches conservées |
| COU-05 | OFFICINA · édition | Copie miroir des points et contrôles, indépendante après duplication |
| COU-06 | OFFICINA · éditeur | Deux bords orientés, refus des doubles attaches, numérotation et découture |
| COU-07 | MORPHOS et HYDROS · échantillons | 17 paires par couture, assemblage après sélection et mesure des écarts |
| COU-08 | OFFICINA · DRAPERIA et UAL | Enroulement sur le torse F ou M, poids du bassin et de la colonne, réessayage |
| COU-09 | HYDROS · textile | Contraintes de longueur et déformation maximale par rapport au patron déjà mis en forme |
| COU-10 | HYDROS · gravité | Relaxation bornée au changement de coupe. Tombé quasistatique partiel |
| COU-11 | HYDROS et OFFICINA · appuis | Trois couches, supports locaux échantillonnés et seconde passe si nécessaire. Contacts partiels |
| COU-12 | OFFICINA · finition | Boutons, poche et fermeture décoratifs, intégrés aux maillages. Aucun rangement ou mécanisme |
| COU-13 | OFFICINA · import | PNG ou JPEG local de 4 Mo maximum, réduit à 16 × 16 pixels RGBA. Les pixels sortant du panneau sont omis |
| COU-14 | Origins et OFFICINA · pont joueur | Équipement, refus de modèle incompatible, suspension en match, restitution et accusé de réception simulé |
| COU-15 | Transversal | Tests Node et rendu de contrôle. Qualification WebGL et tactile ouverte |

## Contrats techniques

La recette vestiarium/1 conserve ses anciennes clés. La propriété optionnelle look.coutura contient pieces et seams. Chaque pièce définit side, layer, color, trim, logo et points. Un point [x,y,cx,cy] porte le contrôle sortant facultatif. Une couture [a,i,b,j,reverse] relie deux pièces et deux bords indexés à partir de zéro. Huit pièces au maximum dans une grille de 500 × 600. Pas de trous internes ni de patron industriel à l’échelle. Le JSON permet la réédition, le SVG sert au contrôle.

Le client délègue le contour et le raffinement à MORPHOS 1.2.0-alpha.57 `0ad1e4f44d9e097214cf18adb5123f8811c50691`, la triangulation graphique à Three.js, puis la relaxation à HYDROS 1.5.24 `cd6ca5615643c53e01bc6ffb913a182594e33cc7`. Sources sélectives vérifiables par `sha256sum -c vendor/COUTURA.sha256`. Aucun changement du moteur physique global d’Origins. Le jeu reçoit des triangles déjà préparés.

La mise en forme est limitée aux deux torses UAL. L’éditeur utilise une enveloppe ajustée et des plans issus de la couche sous-jacente. Le haut du panneau reste ancré. OFFICINA déclenche huit itérations par modification géométrique et, si nécessaire, huit autres à temps nul pour les couches superposées. Les arêtes de référence sont celles du patron enroulé. L’animation ultérieure est squelettique. Des coutures incompatibles peuvent rester ouvertes. Le calcul ne garantit ni auto-collision ni séparation continue. Une mesure de déformation ne constitue pas un essai de résistance du textile.

L’export GLB complet conserve les panneaux, les couleurs de sommets, le squelette et le clip choisi. Le transfert direct envoie les inserts visibles des membres et laisse l’animation au jeu. Les accessoires rigides, les textures avancées et les plis dynamiques restent dans OFFICINA. Les GLB autonomes à manches courtes sans inserts conservent le vêtement opaque d’origine sous la coupe dans le jeu.

## Qualification

Depuis OFFICINA, exécuter `OFFICINA_ORIGINS=/chemin/vers/arkhe-origins DRAPERIA_BENCH=1 npm test`. Sans dossier relié, les épreuves dépendant des ressources sont ignorées. Les essais de retour exigent dev.130.28.

- 90 tests OFFICINA réussis avec les ressources. 16 tenues dont le gilet, 43 clips, 3 phases et 2 silhouettes donnent 4 128 poses. Le contrôle des 425 958 points animés échantillonnés vérifie la cohérence des coordonnées.
- Les quatre coutures du gilet donnent 68 paires avec un écart inférieur à 0,1 mm au repos. Sur Walk_Loop à 48 %, le diagnostic entre gilet et haut trouve encore 148 segments sur F et 246 sur M, soit environ 434 et 820 mm cumulés. Ces longueurs ne sont pas des profondeurs de pénétration.
- Les fenêtres simulées ont transmis les tenues sur les deux squelettes natifs. 90 routes HTTP vérifiées, 97 tests ciblés côté jeu, 17 côté HYDROS et 4 côté MORPHOS. La réouverture des deux GLB animés dans Three.js a donné moins de 0,1 mm d’écart pour un sommet sur 19 après transfert à 0,31 s de marche.
- Sur ce banc Node, le 95e centile du seul kit.tick de la tenue Ville vaut environ 0,017 ms et 0,006 ms. Le premier assemblage du gilet peut prendre plusieurs centaines de millisecondes. Ces chiffres excluent le rendu et ne prédisent pas les FPS.
