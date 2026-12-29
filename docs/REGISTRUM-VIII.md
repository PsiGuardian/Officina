# REGISTRUM GLB VIII · NATURALITAS

OFFICINA 0.24.0 · port Origins de présentation corporelle. Bases des patchs · Officina `c0c4cf3320c3fb4777d1e914b560d841217f7573` et arkhe-origins `0dea1f6480bbf67e68eb5318c4b77d0474479cf3a2d5d973aceb85ef231ec87e`. Chaque patch se vérifie dans son propre dépôt avec `git apply --check`. Après mise à jour des deux branches main, les patchs sont inutiles. Aucun binaire modifié.

## Essayer

Dans Officina, avec Origins voisin et Three.js 0.170.0 disponible pour les tests Node des deux dépôts.

```bash
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
npm run naturalitas
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780/ sur une scène vide. Dans AUTONOMIA, choisir **CONTACTUS · seau et table** et un personnage. Activer **CORPUS · enregistrer**, puis E. Observer les appuis avant la prise. Pendant le levage, P suspend ou reprend et X inverse le geste. Après le levage, avancer avec Z ou W et déposer près du plateau avec R. Le rapport JSON contient les mesures et la relecture conserve les 150 derniers échantillons.

Pour un autre objet rigide, ajouter une action de prise et utiliser **Proposer les prises** dans les repères. Ajuster les points en 3D. Au lancement avec une cible à saisir, une proposition complète les prises absentes. Une saisie existante reste prioritaire. Les profils de poignées du seau et du pot sont accessibles via le port Origins chargé. Vérifier la direction d’approche pour les objets tournés.

## Registre et critères

OFFICINA ordonne les mises à jour dans la boucle existante. Le port Origins intervient après AnimationMixer et restaure les corrections avant le mixage suivant. Les mesures et refus concernent la prévisualisation locale. Les règles physiques du jeu et les vendors restent inchangés.

| ID | Responsable et dépendance | Critère et état |
|---|---|---|
| NAT-01 | Origins · CALCEUS et marche | Suivre les semelles animées, verrou actif observé en portage. Qualification ciblée sur marche avant. |
| NAT-02 | OFFICINA et Origins · approche | Décomposer la préparation des appuis sur 550 ms avant la prise. Phase vérifiée. |
| NAT-03 | Origins · chaînes des jambes | Préserver l’orientation des chevilles pendant la flexion, rapporter angles et écarts au sol. Qualification sur sol horizontal. |
| NAT-04 | Origins · CONTACTUS | Compenser par le bassin et le dos, conserver les épaules dans la chaîne du bras. Contrôle visuel partiel. |
| NAT-05 | Origins · tête | Suivre la cible avec angles bornés et retour filtré. Contrôle visuel partiel, yeux indépendants hors périmètre. |
| NAT-06 | OFFICINA · poignées Origins | Prise du seau et des deux anses du pot avec mesures sur triangles. Vérifié. |
| NAT-07 | Origins · doigts | Ajuster séparément les doigts, mesurer trois points par doigt. Proximité à 12 mm contrôlée sur les cinq objets. |
| NAT-08 | OFFICINA · triangles locaux | Proposer un ou deux points et respecter les prises existantes. Vérifié sur géométries d’essai, sens à ajuster selon le modèle. |
| NAT-09 | OFFICINA · deux bras | Les deux paumes doivent atteindre la cible à 25 mm avant transfert. Caisse et pot vérifiés. |
| NAT-10 | Origins · équilibre | Estimer la marge chargée et sa prévision à 120 ms. Vérifié sur support synthétique et relevés UAL. Correction longitudinale bornée à 45 mm au repos pendant la flexion. |
| NAT-11 | OFFICINA · boîtes ACTUS | Refuser le déplacement de la charge à travers une cloison de 2 mm et en rotation. Vérifié sur volumes simples. |
| NAT-12 | Origins et OFFICINA · bras et obstacles | Essayer un second placement du coude si nécessaire, refuser le trajet bloqué. Qualification partielle, aucun contournement global. |
| NAT-13 | OFFICINA · phases | Suspendre, reprendre et inverser avant validation. Retour à la position initiale vérifié sur quatre levages et inversion d’articulation testée. X ne révoque pas une action déjà validée. |
| NAT-14 | OFFICINA et Origins · horloge hôte | Réutiliser les triangles et la fermeture, limiter les relevés d’équilibre à environ 20 Hz et les doigts à environ 10 Hz. Temps des contacts en ms et p95 Node disponibles. Budget mobile à qualifier. |
| NAT-15 | Deux dépôts · tests | Seau de 32 cm et 4 kg, table, F à 30 et 120 Hz, M à 60 Hz. Levages interrompus F à 60 Hz avec caisse, pot, pelle et carotte. Empreintes du catalogue contrôlées avant chargement. |

## Interpréter le rapport

Les distances sont en mètres et les angles en radians. Une marge négative indique une projection hors du support estimé. Une marge absente indique un support indéterminé. La prévision linéaire et la masse corporelle de référence de 72 kg servent à la visualisation. Le déplacement de semelle compare deux mesures consécutives du même sommet suivi. Il ne représente ni le glissement total ni la force de réaction du sol.

La distance non signée au maillage ne distingue pas intérieur et extérieur. Un doigt proche ne garantit aucune pression ni tenue mécanique. Les propositions reposent sur des maillages rigides statiques à échelle uniforme de 60 000 triangles maximum. Une zone de plus de 3 000 triangles ou un point éloigné de plus de 55 mm impose une fermeture estimée sur capsule. Les volumes balayés sont conservateurs et peuvent refuser un passage libre. Les obstacles mobiles, les contacts fins entre doigts et les scènes encombrées restent à qualifier. Les essais Node utilisent les squelettes et animations réels avec décodage des textures simulé. Le rendu WebGL et Android demandent une vérification distincte.
