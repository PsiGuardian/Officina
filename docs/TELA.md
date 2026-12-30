# VESTIARIUM VII · TELA — OFFICINA 0.35.0

Base OFFICINA `2c0a8b905bb02c6841c376118525836d7b70b5ee`. Associer ARKHÉ Origins 0.1.63-dev.130.29. Le parcours de création de [COUTURA](COUTURA.md) est conservé. La limite passe à douze panneaux et l’équipement est désormais enregistré dans la sauvegarde du jeu.

## Essayer

1. Dans OFFICINA, lancer `OFFICINA_ORIGINS=/chemin/vers/arkhe-origins npm start`. Ouvrir [Vestiarium](http://127.0.0.1:8780/vestiarium.html) ou rejoindre l’atelier depuis la garde-robe du personnage adulte dans Origins. Le dossier du jeu fournit les GLB UAL et l’adaptateur de simulation.
2. Choisir **Gilet cousu**, puis **Manches** et **Pantalon** pour obtenir dix panneaux, quatorze coutures et deux emplacements libres. Gilet cousu remplace le patron courant. Manches et Pantalon ajoutent chacun quatre pièces. Un pantalon seul utilise le tissu du bas. Une création mixte utilise le tissu du haut pour tous ses panneaux libres.
3. Pour tracer une nouvelle forme, utiliser **+ Pièce**, choisir buste, manche ou jambe, la face, puis placer au moins trois points. Les coordonnées du patron se projettent de la racine du membre au poignet ou à la cheville. Modifier les courbes et relier les bords avec **Coudre**. Contrôler le sens des coutures. Les couches se règlent par panneau.
4. Activer **Tissu dynamique** et lancer un clip. Désactiver pour comparer au suivi squelettique. La pause fige la pose. **+ 1/30 s** avance le calcul. Un retour ou saut dans la chronologie réinitialise les vitesses. La mesure affichée concerne le dernier pas du mannequin principal. Le temps CPU exclut le dessin WebGL. Un pic de déformation ou de pénétration invite à inspecter la pose.
5. Dans **Intersections**, comparer les manches à la peau, le pantalon au bas ou les couches 2 et 3 à la couche 1. Le nombre de segments et leur longueur cumulée changent avec la triangulation. Comparer les mêmes poses et examiner le maillage. Une mesure de profondeur des capsules ne donne pas une longueur d’intersection entre surfaces.
6. Conserver la recette JSON pour reprendre les retouches. Transférer au jeu ou exporter le GLB complet pour le même mannequin. Sauvegarder la partie après équipement ou retrait. Les créations simples sans supplément TELA gardent le suivi du squelette. Les GLB externes contiennent la peau et éventuellement un clip, la dynamique est calculée par Origins ou OFFICINA.

## Registre et critères

| ID | Autorité et dépendance | Critère et résultat |
|---|---|---|
| TEL-01 | MORPHOS, contour COUTURA | Remeshing à la modification du patron, pas nominal de 24 mm au buste et 32 mm aux membres. 256 repères conservés sur le gilet. |
| TEL-02 | MORPHOS, TEL-01 | Aire conservée en 2D et diagonales améliorées. Qualité médiane des triangles du gilet de 0,123 à 0,9996 sur une échelle de 0 à 1. |
| TEL-03 | HYDROS, UV de TEL-01 | Réponses distinctes de chaîne et de trame, essais directionnels. |
| TEL-04 | HYDROS, TEL-03 | Cisaillement approché par liens obliques. |
| TEL-05 | HYDROS, TEL-01 | Flexion par distance entre sommets opposés. |
| TEL-06 | HYDROS, horloge hôte | Gravité en mètres par seconde carrée, pas explicite et pause contrôlée. |
| TEL-07 | HYDROS et Origins, TEL-06 | Inertie relative aux cibles animées, remise à zéro sur saut. |
| TEL-08 | Origins et HYDROS, TEL-07 | Plans locaux, huit capsules animées, correction bornée et résidu suivi. En qualification sur poses extrêmes. |
| TEL-09 | HYDROS, TEL-01 | Voisinage spatial borné hors arêtes et coutures. Détection discrète aux sommets. |
| TEL-10 | HYDROS et OFFICINA, TEL-09 | Contacts entre panneaux libres de plusieurs couches dans une tenue. Appuis sur les pièces natives lors de l’ajustement. Les contacts face contre face restent ouverts. |
| TEL-11 | HYDROS, TEL-08 | Limitation du glissement tangentiel relatif aux plans mobiles. Profils de présentation sans étalonnage mécanique. |
| TEL-12 | Origins, TEL-07 et TEL-13 | Pli visuel modulé par flexion au coude et au genou, en complément de la déformation du maillage. |
| TEL-13 | OFFICINA, TEL-01 | Manches, jambes, taille et fourche éditables, symétrie, dessin, découpes et annulation. Deux squelettes UAL. |
| TEL-14 | Origins, GLB PANNEA avec supplément TELA v1 | Transfert, validation avant remplacement, rechargement et retrait dans la sauvegarde du monde. |
| TEL-15 | OFFICINA et Origins, TEL-01 à 14 | Budgets, contrôles et planche de poses. Mesures CPU locales, qualification WebGL et Android ouverte. |

Le noyau MORPHOS 1.2.0-alpha.58 provient de `00d3cd6083f3c212d9b48780d34208b3cebfb1b8`. Contrôle par `sha256sum -c vendor/TELA.sha256`. HYDROS 1.5.26 provient de `5c11da6e0546f7bef481a2a1438a25cd8e92ab8a` et est servi depuis Origins par SPECULUM avec contrôle d’empreinte. La relaxation initiale conserve la version COUTURA. Les deux présentations utilisent le même adaptateur TELA du jeu, sans boucle de simulation supplémentaire.

## Qualification locale

Avec Node 24, exécuter `OFFICINA_ORIGINS=/chemin/vers/arkhe-origins DRAPERIA_BENCH=1 npm test`. La commande `npm run vestiarium` cible le vestiaire, avec la même variable de dossier. Sans les modèles, les tests UAL sont omis.

- 94 tests OFFICINA sans omission, 100 tests ciblés d’Origins, 28 de HYDROS et 7 de MORPHOS. Contrôle HTTP local de 93 routes avec la source montée. Échange entre fenêtres simulées. Huit créations relues dans Three.js et rééquipées après sérialisation du monde.
- 16 tenues, 43 clips, 3 poses et 2 mannequins donnent 4 128 poses. Coordonnées vérifiées sur 425 958 points échantillonnés. Le gilet passe de 4 414 à 1 103 sommets et de 8 568 à 1 946 triangles.
- Sur la pose de marche à 48 % du banc de régression, gilet contre haut, 74 segments et 344 mm cumulés sur F, 118 et 701 mm sur M. COUTURA donnait 148 et 434 mm, 246 et 820 mm. Le maillage a changé. Des intersections persistent.
- Essai continu distinct sur le gilet, les manches puis le pantalon, 36 pas par extrait de marche, accroupissement et roulade. Pour l’ensemble de dix pièces, 12 images par clip à partir de 40 % sur les 43 clips et les deux mannequins, soit 516 pas à 30 Hz. Écart de couture maximal de 1,27 mm sur F et 1,10 mm sur M, sans saturation du budget de paires. Ces extraits ne couvrent pas les clips en entier.
- Les poses les plus contraintes laissent jusqu’à 86 mm de pénétration dans les capsules simplifiées, avec des déformations relatives locales pouvant atteindre 391 % sur certaines arêtes. Ces maxima n’établissent aucune garantie d’absence de traversées du corps. Le raccord de la fourche, les épaules et les plis en flexion profonde restent à améliorer.

### Mesure du calcul textile

Un passage local de marche de 300 images à 60 images par seconde, les 60 premières écartées. Durées par pas actif de l’adaptateur. Les tampons décrits comprennent indices, attributs et positions de référence des panneaux. Ils excluent le solveur, le squelette et le GPU.

| Création | Sommets | Pas mesurés par mannequin | Médiane F / M en ms | 95e centile F / M en ms | Tampons en octets |
|---|---:|---:|---:|---:|---:|
| Gilet | 1 103 | 240 | 4,85 / 2,19 | 12,51 / 4,83 | 95 700 |
| Manches | 1 268 | 240 | 2,74 / 2,70 | 9,33 / 5,80 | 104 928 |
| Pantalon | 1 452 | 240 | 3,91 / 3,15 | 10,49 / 7,38 | 120 000 |
| Ensemble | 3 823 | 120 | 7,48 / 8,66 | 11,56 / 14,58 | 320 628 |

Au-delà de 2 400 sommets, cible de 30 Hz. Au-delà de 3 400, deux itérations. Au-delà de 6 400, suivi squelettique seul et avertissement. En jeu, priorité au porteur contrôlé et à un porteur voisin. Les temps dépendent de la charge et du préchauffage. La planche externe provient des sommets animés par Three.js, avec éclairage et rendu Blender. La fluidité de la scène complète et le stockage IndexedDB sur appareils réels restent à mesurer.
