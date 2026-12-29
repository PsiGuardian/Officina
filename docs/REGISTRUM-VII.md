# REGISTRUM GLB VII · CONTACTUS

OFFICINA 0.23.0 et Origins, port de transition v1. Bases des patchs · Officina `9024dbc7095b4ef55b244c4422da30e055d8dd01` et arkhe-origins `34bb17bfbca1f303c4465d0a7b72b786281e1ad524db01c66db148511a5dab20`. Chaque patch se vérifie dans son propre dépôt avec git apply --check. Après mise à jour des deux branches main, les patchs sont inutiles.

## Reproduire le parcours

Depuis Officina, avec Origins à côté et Three.js 0.170.0 installé dans Origins pour les tests Node.

```bash
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
npm run contactus
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780/ sur une scène vide. Dans AUTONOMIA, sélectionner **CONTACTUS · seau et table**, puis un corps. Les GLB du personnage, d’UAL, du seau en bois et de la grande table doivent être installés dans Origins. Le scénario attribue au seau une hauteur de 32 cm et une masse de démonstration de 4 kg.

1. Démarrer l’enregistrement CORPUS si souhaité.
2. Appuyer sur E ou sélectionner la prise du seau. L’approche est locale et commence à portée d’interaction.
3. Attendre la fin du levage. Avancer vers la table avec Z ou W et relâcher à son bord.
4. Appuyer sur R pour déposer. Sans plateau admissible, le contrôleur essaie le sol et refuse une pose obstruée.
5. Arrêter la capture. Examiner les phases avec le curseur. Exporter le rapport avant de quitter. **Corriger le repère** quitte la session et ouvre le manipulateur sur le point concerné. Le geste de correction est manuel. Exporter ACTUS pour conserver la scène.
6. Pour tester une porte ou un tiroir, ajouter une action hinge ou slide avec son pivot ou axe, puis un repère grasp ou hand. Une articulation bloquée retrouve sa pose initiale.

## Ordonnancement et limites

L’horloge reste celle de l’atelier. Restauration des corrections, déplacement et progression, mixage UAL, correction des appuis et des mains, puis mesure et rendu. La prise native attend le contact. Un refus ramène les bras au repos. Les commandes concurrentes sont ignorées pendant le geste. Le banc de répétition immédiate reste un contrôle fonctionnel ACTUS. Les captures en jeu servent au diagnostic temporel.

| ID | Autorité et dépendances | Résultat et limites |
|---|---|---|
| CNT-01 | OFFICINA et ACTUS | Approche rectiligne à portée et refus devant un mur. Aucun contournement automatique |
| CNT-02 | OFFICINA | Rotation bornée par le chemin angulaire court. La caméra suit le corps |
| CNT-03 | Origins et CONTACTUS | Interpolation quintique, prise après validation des mains, retour progressif |
| CNT-04 | Origins et PREHENSIO | Fermeture sur un cylindre local de référence, correction mémorisée par main et relâchement. Aucun calcul de pression réelle |
| CNT-05 | Origins | Bassin, colonne, jambes et maintien des cibles de cheville sur le parcours de ramassage |
| CNT-06 | Origins | Transfert visuel de la charge pendant le levage. Forces et équilibre dynamique à qualifier dans HYDROS |
| CNT-07 | Origins | Masse déclarée utilisée pour la durée et les corrections visuelles bornées. Aucune limite physiologique inférée |
| CNT-08 | OFFICINA | Filtrage en coordonnées du personnage, suivi de la rotation et maintien pendant la marche |
| CNT-09 | OFFICINA | Dépose sur le plateau réel avec cinq sondes, contrôle de la pose finale et repli au sol. Aucune garantie de balayage continu du volume porté |
| CNT-10 | Origins et UAL | Fondu entre clips et interpolation de la racine pour s’asseoir et se relever |
| CNT-11 | Origins et CONTACTUS | Transition couchée et retour par le mélangeur de postures existant. Profil de lit standard |
| CNT-12 | OFFICINA | Rotation ou translation échantillonnée et poursuite de la poignée. Une poignée hors de portée reste diagnostiquée |
| CNT-13 | OFFICINA et Three.js | Rayons sur triangles pour la dépose. Le reste du corps conserve les capsules et boîtes CORPUS |
| CNT-14 | OFFICINA | Phase et erreurs enregistrées, retour depuis la relecture vers le repère dans l’inspecteur. Capture limitée à 150 poses |
| CNT-15 | INCARNATIO | Transfert par modèle et empreinte des repères et des descriptions grab, hinge, slide, sit, lie et board. Contrôle de complétude côté jeu. Le jeu garde ses propres actions de production |

## Vérifications

Le test du seau utilise les maillages et animations réels, compare les SHA-256, suit le contact, contrôle les phases, la vitesse, le déplacement de la paume et la position finale du seau sur la table. Les images des textures sont neutralisées dans Node. Configurations mesurées · féminin 30 et 120 Hz, masculin 60 Hz. Les fréquences désignent des pas de simulation imposés. La tolérance de 25 mm vise l’écart paume-repère pendant le levage, le transport et la dépose. Les résultats ne mesurent ni un débit graphique matériel ni le contact exact de la peau avec le métal.

Les cas GLB sont signalés comme ignorés lorsque les fichiers ne sont pas installés. Vérifier les compteurs. Tests complémentaires dans Origins avec node --test tests/viator.test.mjs tests/fluiditas.test.mjs tests/metria-collision-context.test.mjs. Le navigateur interactif, les textures, le tactile Android et le parcours complet via deux serveurs restent à vérifier. Aucun GLB ni vendor modifié.
