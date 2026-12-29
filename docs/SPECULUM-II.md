# OFFICINA 0.10.0 · SPECULUM II

Base Officina : `b4901af8dbc10e69de9efc45ac379331b20d1d1d`. Qualification avec les sources Origins de `ddbd4e51678de423e21c9a8ca461df80a678660b72c14064c9dd7723e06cba4d`. Aucun changement du moteur DUELLUM ou de la simulation Origins dans ce lot.

## Démarrer

```bash
OFFICINA_ORIGINS=/chemin/arkhe-origins npm start
```

Ouvrir http://127.0.0.1:8780/speculum.html. Les vues en jeu ne sont pas un nouveau laboratoire : les trois ateliers existants sont enrichis. En l'absence de vrais GLB, choisir explicitement **Fixture synthétique (sans GLB)** ; les modèles et animations de démonstration sont étiquetés. Sans Origins, leur masse/appuis est inconnue ; aucun second modèle de masse n'est inventé.

### SPECULUM

- Choisir un os, afficher ses axes X/Y/Z orientés par le quaternion mondial courant, position et quaternion local/monde, parent. Les limites articulaires des GLB ne sont pas inférées à partir des clips : inconnues lorsqu'elles ne sont pas déclarées.
- Afficher la projection centre de masse/appuis via le véritable adaptateur Origins `estimateBalance` et le proxy de segments existant. Les coefficients anthropométriques et patches d'appui ne sont **pas des masses mesurées ni des contacts dynamiques**. Hull, marge signée et partage de soutien sont des diagnostics géométriques/proxy, aucune décision de chute/force. Absence d'appui : 0 contact, marge nulle (au sens inconnu), pas de polygone. L'atelier conserve l'échelle source et affiche hauteur source/affichée et échelle root après vérification SHA du GLB. Les métadonnées de rôle du catalogue sont désormais transmises aux coques, et le serveur ne sert que la liste fermée de modules nécessaires (y compris les dépendances VESTIS/RESPIRATIO récentes). Le rapport indique identité de source Origins/commit lorsqu'il existe réellement.
- Phase normalisée commune historique toujours disponible. **Aligner les repères visuels de pas** échantillonne 60 poses de chaque clip puis reconnaît les pieds gauche/droit bas, avancés et se déplaçant en arrière dans la convention locale +Z. Un repère par pied, séparation cyclique admissible, mapping par morceaux gauche→droite→gauche. Les deux clips conservent leurs durées propres et les temps réels sont affichés. Un clip ambigu/statique reste en phase normalisée et signale l'indisponibilité. Ce ne sont jamais des événements d'appui physique.
- Les deux scènes partagent une caméra, des intensités lumineuses, le mode tonal (sans, linéaire, ACES) et l'exposition. Face/profil, verrouillage de l'orbite, valeurs explicites, PNG et rapport JSON. **Restaurer cadrage** reprend uniquement paramètres de vue/éclairage validés du rapport, ne change ni modèle ni simulation. Un fichier incompatible est refusé avant mutation. L'exposition est désactivée sans traitement tonal.

### TECHNICA

L'essai de geste réel continue d'utiliser le proxy chaussure existant et HYDROS; les paramètres ne changent pas. Le repère du contact n'est plus affiché à tous les instants : il est visible dans le voisinage échantillonné suivant l'instant natif, ou via **Aller à l'impact**. La position et la normale native de contact et l'impulsion appliquée au ballon sont distinctes ; normale unitaire jaune, impulsion magenta en N·s. La pose graphique au sous-pas d'impact reste interpolée, pas un rig résolu exactement à ce sous-pas. Les forces N (poids bleu, aérodynamique cyan si évaluée) sont enregistrées au moment de l'évaluation réellement utilisée dans le pas existant et annotées de leur intervalle, pas reconstruites par impulsion/dt. Les échelles graphiques sont affichées. Réaction sol/corps non fournie ; pas de force attribuée au pied. Les limites min/max flexion de l'IK (0,025–2,55 rad) sont indiquées comme contraintes du banc, pas des limites anatomiques de GLB.

**Témoin synthétique HYDROS** utilise deux sphères normées et le vrai port rigidImpact/rigidFreeStep, no chaussure ni ville. Le contact prescrit est évalué au pas de référence 1/120 s, sans prétendre simuler l'approche du pied. La suite est une courte chute libre, pas une réaction de sol. Il ne modifie aucun état PEDILUDIUM/Origins.

### PEDILUDIUM

Ouvrir http://127.0.0.1:8780/football.html?bare=1 via le lien **Banc nu · sans GLB**. Le terrain schématique, les buts et la sphère sont dimensionnés par PITCH natif. Aucun quartier, animation ou avatar GLB demandé ; silhouette synthétique, mesures d'os/chaussure inconnues et repères désactivés. Le moteur réel `driveStep` + `footballStep` demeure autorité unique. Démarre en pause. Pas à pas, commande, export/reprise ITERATIO existants. L'artefact distingue le mode visuel ; les empreintes des modèles de l'identité de session restent les identifiants du catalogue, pas une liste des GLB téléchargés. Le contrat de compatibilité strict ITERATIO conserve son contrôle des versions/empreintes et n'est pas assoupli par ce mode.

## Qualification

- Cinq tests nouveaux `tests/speculum-ii.test.mjs`: axes orthonormaux de la pose courante, limites inconnues; repères visuels de deux clips synthétiques 1 s et 1,4 s (phases gauche 0,9333 et 0,75; droite 0,4333 et 0,25), clip statique refusé; véritable estimateBalance Origins sur rig synthétique, 2 appuis puis zéro si soulevé; témoin HYDROS normal [0,0,1], point [0,0.4,0.0255] m, impulsion [0,0,1.3299914676] N·s, cohérence quantité de mouvement, poids [0,-4.2183,0] N, absence de contact avant l'événement et force inconnue hors intervalle; validation des réglages.
- 27 tests nommés réussis, zéro échec, dont 22 régressions SPECULUM, ACTUS, PEDILUDIUM, CONTACTUS, replay et interactions. Les cas historiques dépendant de GLB réels (TECHNICA/DYNAMICA, CONTACTUS marche/course, API de téléchargement du terrain) sont explicitement exclus. Les 33 commandes/91 pas ITERATIO gardent le SHA final historique `4bb45493504d8beaac741861fff257d26cb82740179fd44827a0d837c794a930`. Vérification du module Three 0.170.0 exact en blob Git `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`.
- `tests/speculum_ii_browser.py` : Chromium WebGL2 logiciel, les trois pages et vrais gestionnaires **sans injection**. SPECULUM axes, proxy, repères, éclairage, verrouillage, export/restauration, mauvais fichier refusé et PNG de 110 518 octets (taille indicative). TECHNICA témoin natif, sélection d'instant, force échantillonnée et avant contact inconnu. PEDILUDIUM banc nu 0 requête GLB, vrai pas natif, export/reprise avec état final égal. Aucune exception JS. Pas de rendu des véritables GLB privés, Android ou mesure de force biomécanique qualifiés.

## Registre Origins

OFF-002 qualifié localement (banc nu natif), OFF-007 qualifié localement (unités/provenance sur témoin HYDROS), OFF-014 qualifié localement (paramètres communs restaurables/PNG). OFF-005/006/008/011 partiels : vrais rigs, point du pied/ballon réel, masses/contacts physiques et synchronisation par appuis réels restent ouverts. OFF-003 n'est pas promu faute de GLB réel exécuté sur cette base.
