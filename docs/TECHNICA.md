> Révision 0.10.0 : [SPECULUM II](SPECULUM-II.md) distingue les vecteurs de contact/impulsion et les forces effectivement évaluées à l'intervalle sélectionné, avec témoin HYDROS explicite sans GLB.

> Révision 0.6.0 : voir [DYNAMICA](DYNAMICA.md) pour le transfert du bassin, le vent et les limites actuelles. Les résultats ci-dessous concernent la version 0.5.0.

# OFFICINA 0.5.0 · TECHNICA

Banc de qualification des gestes sur les ressources déjà disponibles dans Origins. Le terrain et le ballon sont les GLB existants. L'atelier conserve le football natif de PEDILUDIUM ; il mène un essai à partir d'une pose de référence stationnaire, puis permet de rejouer le calcul à vitesse variable. Il ne modifie aucun fichier d'Origins ou de ses frameworks.

## Utilisation

```bash
OFFICINA_ORIGINS=../arkhe-origins npm test
OFFICINA_ORIGINS=../arkhe-origins npm start
```

Ouvrir http://127.0.0.1:8780/technica.html ou accéder à TECHNICA depuis PEDILUDIUM. Choisir le personnage et le pied, régler puissance, angle et distance supplémentaire au ballon, puis cliquer sur un geste. La scène affiche le chemin du ballon, le repère du contact, la sphère du pied, le résultat HYDROS et les mesures de pose. La lecture peut être arrêtée, ralentie ou parcourue image par image. Le JSON exporté contient tous les états des os et du ballon.

## Autorité des calculs

- Origins fournit `solveContact` et les chaînes de jambe de `contact-presentation.js`, la pose Idle_Loop et les vrais squelettes. Aucun allongement de bone n'est utilisé. Un pied de soutien reste en pose de référence. La cible décrit une trajectoire composée de préparation, frappe et récupération. L'orientation de la cheville est conservée depuis la pose de référence ; les bras, le bassin, le transfert de masse et la réaction au choc restent à travailler.
- La géométrie skinnée effective de la chaussure détermine le sommet de support dans la direction du geste. Authored proxy : sphère de rayon 0,026 m, décalée vers l'intérieur de cette chaussure. On estime sa vitesse par différence entre poses à 120 Hz, on raffine les candidats à 12 subdivisions du pas puis la distance réelle au triangle de chaussure le plus proche est contrôlée. Un impact candidat est rejeté si cette distance diffère du rayon du ballon de plus de 8 mm. Cela qualifie une proximité échantillonnée et un impact de proxy, pas un solveur de contact continu entre un maillage déformable et une sphère.
- HYDROS (sélection du commit 926ba5d2c12518f64e595267e7e0965c494c19ef déjà intégrée dans Origins) exécute `rigidGeometry`, `rigidImpact`, `rigidInertia`, `createRigidWorld` et `stepRigidWorld`. Le modèle utilise un ballon de masse 0,43 kg, un rayon 0,11 m, une masse effective de pied supposée de 2,5 kg, restitution de frappe 0,45 et friction 0,55. Ces paramètres sont des hypothèses de banc et doivent être calibrés sur des données de football. Une seule impulsion chaussure-ballon peut être acceptée par essai ; après l'impact, HYDROS intègre le ballon et le sol à sous-pas adaptatifs. L'impulsion opposée calculée sur la masse effective ne pilote pas encore le corps.
- Aucun modèle de force aérodynamique Magnus n'est utilisé. Le spin est effectivement calculé et intégré dans la mécanique existante, mais il n'entraîne pas encore une courbe aérienne réaliste. Le banc n'intègre pas non plus de réseau de joueurs ni de sélection automatique de destinataire.

## Résultats

![Trajectoires calculées par HYDROS sur la scène d'essai](technica-trajectories.png)

[Rapport JSON](technica-audit.json) : 28 essais, deux avatars, deux pieds, sept gestes. 24 impacts acceptés sur les six gestes de contact et quatre passements de jambes sans impact. Les distances réellement mesurées entre chaussure et ballon aux instants acceptés restent dans la tolérance de 8 mm, avec un maximum absolu constaté d'environ 2,62 mm sur ce protocole. Le déplacement de l'os du pied de soutien vaut zéro sur ces essais stationnaires ; ce résultat ne constitue pas un bilan dynamique d'équilibre.

Sur la configuration masculine pied droit, le tir atteint environ 3,68 m/s, la passe 2,51 m/s, le lob développe une vitesse verticale initiale de 1,38 m/s, l'enroulé génère environ −7,89 rad/s autour de l'axe vertical. Les vitesses restent modérées pour un vrai tir de football, car la trajectoire articulée est volontairement bornée. Les variations de puissance règlent directement la durée du geste. Les essais suivants devront qualifier les vitesses de frappe, les angles de cheville et la dynamique du corps entier.

## Raccordement REALISMUS

| Développement | Référence | État |
|---|---|---|
| Contact pied-ballon | OFF-006, OFF-007, SPE-23, PED-04 | Impact proxy HYDROS avec contrôle de proximité réel, qualifié en banc ; contact continu et restitution au corps à développer |
| Animation articulée | OFF-005, INC-010 | Sept gestes stationnaires sur les vrais rigs, qualification visuelle WebGL ouverte |
| Conduite rapprochée | CER-04 | Conduite historique PEDILUDIUM conservée ; touches en locomotion à développer |
| Passement de jambes | OFF-005 | Feinte calculée sans contact dans les quatre essais |
| Crochets | CER-04 | Deux directions testées ; transfert de poids et déplacement du joueur à intégrer |
| Roulette et double contact | CER-04 | À développer, impacts multiples, appuis mobiles et repositionnement |
| Tir enroulé | CER-03 | Spin et impulsion oblique qualifiés ; force aérodynamique à développer |
| Centres et passes ciblées | CER-03, CER-04 | Aim manuel et lob disponibles ; réception et ciblage de partenaire à développer |
| Effets et trajectoires | OFF-007 | Spin calculé par HYDROS ; traînée, Magnus, roulement à calibrer |
| Interface gestes | SPE-21 | Atelier interactif implémenté, replay de calcul ; intégration aux commandes natives en jeu à poursuivre |
| Second stade | OFF-002 | Inventorié, calibration et qualification distinctes à effectuer |

## Reproduction

```bash
node tools/technica-audit.mjs ../arkhe-origins > docs/technica-audit.json
python3 tools/technica-plot.py
```

Les tests incluent les essais réels des 28 combinaisons, la qualification de l'API locale et les non-régressions des modules OFFICINA. Les mesures CPU par essai sont des mesures de calcul du banc numérique et ne garantissent pas une simulation en temps réel. Le chemin WebGL n'a pas été exécuté dans cet environnement (Chromium sans exécutable). Les images de trajectoire sont issues des données numériques, pas des captures WebGL.
