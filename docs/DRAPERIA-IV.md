# OFFICINA 0.32.0 · VESTIARIUM IV · DRAPERIA

Base du patch OFFICINA `7b2c3c7effb76d3a0259994b697815ae278e90e7`. Les modèles, la banque UAL et les adaptateurs proviennent d’ARKHÉ Origins `256aabb42549859a3446a8d3a3f961b8a610fc1398fa75955f74049d6e784ff9`. Les GLB, licences et empreintes des modèles restent dans le dépôt du jeu. L’[audit historique DRAPERIA](DRAPERIA.md) compte les faces extérieures distinctes. Les chiffres ci-dessous comptent les segments entre paires de triangles et ne se comparent pas directement à cet audit.

## Utilisation

Lancer `node serve.mjs 8780` dans OFFICINA, ouvrir [VESTIARIUM](http://127.0.0.1:8780/vestiarium.html) et relier le dépôt du jeu si nécessaire.

1. Choisir le personnage et sa tenue. Inspection permet de voir le mannequin seul, les vêtements seuls, la superposition opaque, le mannequin filaire ou le rendu habillé. La caméra filtre les objets. Les mesures conservent les surfaces actives indépendamment de la vue.
2. Déplier Ajuster le patron pour modifier le buste, la manche, la taille, la jambe, le chaussant, la chaussette ou la profondeur des revers. Les gains sont en pourcentage. Les valeurs en millimètres sont des paramètres du patron au repos. Les mensurations correspondent aux distances entre articulations et à l’étendue longitudinale des pieds.
3. Choisir une pose et une paire de surfaces. Analyser la pose trace les segments. Corriger la coupe immobilise le personnage et compare des variantes bornées. Effacer annule le calcul. Une retouche acceptée modifie la recette et peut être annulée avant le prochain changement de tenue. L’export JSON et l’équipement dans AUTONOMIA réutilisent ces paramètres.
4. Tester la collection parcourt les 13 tenues prédéfinies sur la pose courante. Une paire absente est ignorée. La tenue active est restaurée avant chaque envoi au worker. Les 500 derniers relevés sont accessibles dans le bilan JSON. Utiliser le balayage des clips pour rechercher d’autres poses problématiques avant d’adopter la coupe.

## Contrats et limites

OFFICINA conserve un mannequin opaque composé de trois partitions compactées du modèle d’origine, du visage et des extrémités visibles. Les vêtements ont leurs propres sommets et indices. Ils partagent l’animation du squelette. Modifier le patron ne modifie pas les coordonnées du mannequin. Sa forme est celle de la combinaison source. Il ne restitue pas une anatomie indépendante acquise par scan. Les patrons restent spécifiques aux deux rigs pris en charge.

Le worker SPECULUM réutilise le prédicat MORPHOS. La retouche exige une longueur cumulée plus courte, avec les mêmes nombres de faces valides et sans hausse du nombre de segments, du nombre de contacts coplanaires ni de leur aire. Sur une paire secondaire disponible, le candidat retenu doit aussi préserver ces indicateurs, à 0,1 micromètre près pour la longueur. La peau du haut, la veste et la taille sont confrontées au torse source. Le torse est confronté à la peau visible. Le bas et les jambes utilisent le contrôle complémentaire sur la référence ou la partie visible. Chaussures et chaussettes ont uniquement leur contrôle direct. Si le meilleur candidat échoue au contrôle croisé, la tenue initiale est conservée. Ce choix local ne garantit aucune autre pose. Les segments ne mesurent ni profondeur ni volume. La mesure des chaussures inclut des contacts avec la semelle.

Les plis de flexion et de bassin et les modes de tombé d’Origins restent pilotés par le tick existant. Le correctif DRAPERIA suit l’angle entre chaque cuisse et le buste, même pendant une roulade. Il relève les panneaux avant du haut et de la veste. Les réglages de tombé limitent le mode vertical existant. Ces formes correctives ne résolvent pas les forces de contact ni la gravité sur un tissu libre.

## Registre

Responsable des adaptations de présentation et de qualification, OFFICINA.

| ID | Critère et dépendance | Résultat |
|---|---|---|
| DRA-01 | Isoler les surfaces du mannequin UAL | Vérifié, géométrie source conservée |
| DRA-02 | Lire les repères bilatéraux du squelette et les pieds | Vérifié F/M |
| DRA-03 | Retoucher les géométries séparément du mannequin | Vérifié, patrons dérivés de la source |
| DRA-04 | Ajuster l’épaisseur | Partiel, profondeur des revers uniquement. Zéro reprend le bord d’origine |
| DRA-05 | Comparer huit paires de surfaces | Disponible sur pose sélectionnée |
| DRA-06 | Mesurer, corriger ou annuler une coupe | Vérifié sur la marche et par tests de refus |
| DRA-07 | Isoler les superpositions et régler la veste | En qualification |
| DRA-08 | Relever le devant en position assise | Correctif visuel, croisements persistants |
| DRA-09 | Adapter le pli du bassin | Partiel, entrejambe à approfondir |
| DRA-10 | Modifier buste, emmanchures et manches | Réglages vérifiés |
| DRA-11 | Conserver une référence relative au buste en roulade | Comparaison F/M vérifiée à 48 % |
| DRA-12 | Mesurer pieds et chaussures et régler le chaussant | Partiel, contact géométrique |
| DRA-13 | Moduler le tombé | Partiel, mode vertical de présentation |
| DRA-14 | Préparer les cibles une fois et mesurer leur coût | CPU et tampons mesurés. GPU à qualifier |
| DRA-15 | Comparer la collection et contrôler les animations | 13 tenues sur une pose, stabilité sur 3 354 poses |

## Reproduction et mesures

```bash
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
DRAPERIA_BENCH=1 npm run vestiarium
node --test tests/{operatio,dexteritas,naturalitas,contactus-motion,corpus,autonomia,incarnatio,registrum,utilitas,play,officina,raccord}.test.mjs
```

En tenue Athlétisme sur Roll à 48 %, compression 0 puis 100 %, après stabilisation de 0,9 s, la longueur entre haut et bas passe de 1 473 à 1 412 mm sur F et de 1 225 à 1 169 mm sur M. Les segments passent de 231 à 229 et de 188 à 177. Sur Walk_Loop M à 48 %, la retouche de taille de −10 mm ramène le contrôle haut et peau visible de 49 à 22 segments, tandis que le contrôle complémentaire du torse reste à 353. L’essai des commandes de comparaison, de retouche et d’annulation utilise les modèles réels sous Node avec interface et worker simulés.

Le benchmark couvre 600 ticks après 120 de préchauffage, hors mixer, rendu et diagnostic. Les tampons du mannequin compact et des deux nouvelles cibles par haut, normales comprises, occupent 1 021 640 octets F et 937 092 octets M. Il ne s’agit pas de l’empreinte totale. La stabilité des sommets échantillonnés sur 13 tenues × 43 animations × 3 instants × 2 silhouettes ne certifie pas l’absence d’intersections. La qualification WebGL interactive et Android reste ouverte.
