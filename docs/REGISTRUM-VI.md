# REGISTRUM GLB VI · CORPUS

OFFICINA 0.22.0 et Origins, port de présentation CORPUS v1.
Bases compatibles des patchs · Officina `a7f998f7338f436059102c31bc0e356d3020d8a7` et arkhe-origins `bfd65d1f558ac49cf3eda05de7fb0dd7d25659105bf22827c4c7baac83be87db`. Les deux patchs sont indépendants à appliquer à leur base avec git apply après vérification par git apply --check. Après mise à jour des deux main, les patchs sont inutiles.

## Démarrage

Depuis Officina, avec Origins installé à côté, ses GLB et sa dépendance Three.js 0.170.0 disponible pour les tests Node.

```bash
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
npm run corpus
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780/ et importer un objet ou charger le parcours jouable. Sélectionner la caisse pour essayer la prise à deux mains. Dans l’inspecteur, choisir Déplacer en 3D sur le point à régler ou utiliser Placer un repère puis cliquer sur le maillage. Les axes X, Y, Z sont rouge, vert, bleu. L’anneau or règle le lacet autour de Y. Maintenir Maj pour déplacer par centimètres dans le monde ou tourner par 15°. Tourner la caméra si un axe se confond avec la vue. Échap ferme l’outil. Annuler déplacement et Rétablir portent sur les gestes du manipulateur, jusqu’à 64 modifications. Le formulaire valide les coordonnées à la fin du geste.

Sélectionner AUTONOMIA, la cible puis un des deux personnages. S’approcher avec ZQSD ou WASD, agir avec E, déposer avec R, changer de caméra avec F, quitter avec Échap. En mode jeu, le bouton CORPUS lance la capture et la visualisation. Arrêter, glisser le curseur pour examiner une pose, reprendre ou exporter le rapport avant de quitter. Une nouvelle capture ou la sortie efface les poses. Le rapport contient des mesures, la relecture des poses reste locale. Ajuster la scène permet aussi de modifier les coordonnées numériques des objets libres pendant une pause.

## Contrats

Les points ACTUS utilisent les coordonnées locales du modèle avant la transformation de l’objet. Le champ facultatif yaw en degrés est limité à ±180. Son absence vaut zéro. Le premier grasp est la prise droite, le deuxième la gauche. Pour une prise double, vérifier l’ordre des mains avec la capture. La correction vise le poignet à partir de la paume et conserve les longueurs des segments. Le point seat ou driver désigne la surface sous le bassin. Le point lie désigne la surface sous le bassin couché. Les repères foot facultatifs visent les chevilles gauche puis droite en position assise. Pour une porte, hinge reste le pivot et grasp décrit la poignée.

L’horloge est celle de l’atelier. Restauration des corrections, déplacement ACTUS, AnimationMixer, contacts, observation puis rendu. Les corrections de présentation réemploient CONTACTUS. Les volumes locaux n’appliquent aucune force. Le contrôle automatique distingue absence de données, observation, seuils respectés et situation à contrôler. Les seuils de diagnostic sont des conventions d’atelier.

| ID | Autorité et dépendances | Résultat et limites |
|---|---|---|
| COR-01 | Origins, modèles Quaternius | Deux GLB contrôlés par SHA-256, revue hors navigateur en quatre poses par corps. WebGL et Android à vérifier |
| COR-02 | Origins, UAL | 43 clips compatibles par rig. Échantillon numérique par clip, sans décodage des textures en test Node |
| COR-03 | OFFICINA, Three.js | Translation sur trois axes locaux et rotation autour de Y. Repères uniquement |
| COR-04 | OFFICINA, rayons caméra | Glissement, capture du pointeur, annulation et rétablissement testés en événements simulés |
| COR-05 | Origins, paumes | Portage automatique selon la morphologie. Prise et dépose du seau réel sur quinze pas |
| COR-06 | Origins, CONTACTUS | Cibles accessibles et hors portée, restauration des articulations. Aucune extension des os |
| COR-07 | OFFICINA et Origins | Double prise testée, priorité à la main droite. Une erreur résiduelle peut persister côté gauche |
| COR-08 | Origins, UAL | Assise animée et alignement du bassin, marge locale de 9 cm à échelle unitaire |
| COR-09 | Origins, CONTACTUS | Appuis immobiles testés sur un décalage de 2 cm |
| COR-10 | Origins, CONTACTUS | Couchage procédural orienté sur le repère avec profil de lit standard, sans adaptation universelle au matelas |
| COR-11 | OFFICINA, volumes | Détection indicative des pénétrations par capsules et boîtes orientées. Les sphères et la peau détaillée sont exclues |
| COR-12 | OFFICINA, scène | Lignes vertes et rouges en capture, associées aux volumes affichables de l’atelier |
| COR-13 | OFFICINA, capture | Fenêtre glissante de 150 poses à environ 10 Hz maximum. Groupes de scène et os du personnage, sans audio ni relecture du moteur |
| COR-14 | OFFICINA, CORPUS.json | Alerte au-delà de 25 mm pour main ou pénétration. Contacts enregistrés dès 3 mm. Aucun verdict global de parité physique. Essais du profil, de la relecture et des poses dans la campagne commune. Vérifier les tests ignorés si les GLB locaux manquent |
| COR-15 | INCARNATIO et ACTUS | Transmission après contrôle modèle et empreinte, repères affichés sur les objets simples du montage manuel. Persistance par export ACTUS |

## Vérification dans le jeu

Avec le serveur du jeu lancé séparément, rouvrir la fiche du GLB dans le registre, choisir INCARNATIO et lancer la scène jouable. Activer les emprises. Les cônes dorés représentent les repères transférés des modèles compatibles. Si plusieurs instances partagent un GLB, sélectionner celle à transférer. Le profil de diagnostic est associé à l’instance pendant la session. Les configurations de production restent sous le contrôle du jeu. Les véhicules, organismes, modèles composites et autres chemins de rendu ne bénéficient pas tous des cônes. Pour une sauvegarde locale utiliser Exporter ACTUS puis, si souhaité, l’importateur existant.

```bash
node import-origins.mjs "$HOME/Téléchargements/scene.actus.json" "$OFFICINA_ORIGINS"
```

Aucun GLB ni vendor modifié. Les licences et empreintes des ressources restent celles du catalogue.
