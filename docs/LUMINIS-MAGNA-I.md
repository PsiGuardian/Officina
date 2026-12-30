# LUMINIS MAGNA I · OFFICINA 0.37.0

## Comparer deux rendus

Depuis la racine d’OFFICINA, démarrer le serveur avec le dossier du jeu à jour.

```sh
OFFICINA_ORIGINS=/chemin/arkhe-origins npm start
```

Ouvrir **LUMINIS · Rendu PBR** dans l’accueil ou [le panneau local](http://127.0.0.1:8780/speculum-lumen.html). **Comparer A / B** reprend le témoin SPECULUM VI, avec puis sans carte de normales selon la colonne. **Ciel et cinéma en B** active le profil PC ultra, l’étalonnage cinéma et le panorama chargé ou le ciel simulé. **Inverser A / B** permute toutes les variantes et recalcule les images.

- Choisir une des huit surfaces MATERIA ou ouvrir un GLB 2.0 autonome de 48 Mio au plus. ACTUS vérifie sa structure et rejette les ressources externes. Le chargeur habituel de l’atelier décode les textures. La scène principale est montrée au repos, sans jouer les clips. Son parent est centré et mis à l’échelle pour le cadrage. La hauteur affichée ne constitue donc pas une mesure.
- Sélectionner un matériau PBR du GLB. Tester une teinte multiplicative, un facteur de rugosité, un décalage métallique, un facteur de relief et une émission supplémentaire. Une même matière peut affecter plusieurs parties. Le réglage des normales agit sur le matériau choisi. Les textures et les maillages restent identiques. Les valeurs d’origine sont restaurées après chaque capture.
- Régler l’heure, l’exposition manuelle, la vue et le traitement tonal communs. Les deux colonnes donnent accès aux six profils et aux huit étalonnages d’Origins. Le réglage du ciel reste volontairement indépendant du profil pour isoler son effet. Le post-traitement dépend du budget du profil et de WebGL. Le rapport détaille le mode réellement utilisé, les pas de diffusion et la mémoire estimée des cibles. Le rendu direct ignore les réglages du post-traitement.
- Pour charger un ciel, utiliser un panorama Radiance RGBE 2:1, orientation `-Y +X`, entre 16 × 8 et 4096 × 2048 et de 40 Mio au plus. Le chargement sélectionne le ciel en B. La sonde préfiltrée de CAELUM se prépare avant la mesure.
- Inspecter les textures ou exporter le PNG et le rapport JSON. Pour rejouer une comparaison, recharger le même GLB et le même panorama si utilisés, puis choisir **Rejouer JSON**. Les données binaires et les chemins locaux sont exclus du rapport. Les empreintes SHA-256 du GLB, du panorama, des ports actifs, la version de Three, la résolution et les réglages sont vérifiés avant application. Le protocole `officina-lumen-speculum/2` remplace le protocole 1, qui n’identifiait que deux ports.

## Périmètre et intégration

**LUM-15** étend le panneau de SPECULUM déjà en place. MATERIA dépend maintenant d’un import relatif de `architecture-photo.js` qui manquait dans la liste des modules exposés. Le montage local à six routes lit la liste fermée dans `lib/speculum-lumen-source.mjs`, vérifie chaque entrée de `SHA256SUMS` et compare les octets à chaque service. Aucun module privé d’Origins n’est recopié dans OFFICINA. Un montage incomplet ou modifié rend le panneau indisponible.

**LUM-17** exploite le même renderer, les mêmes pixels 640 × 450 et le même point de vue dans les deux colonnes. Après préchauffage, six soumissions CPU sont chronométrées hors lecture de pixels. Les appels et triangles incluent les ombres et les passes supplémentaires. Les textures résidentes sont cumulées. Le banc n’infère aucun temps GPU, débit du jeu ou budget matériel à partir du CPU logiciel. La différence RGB ×4 mesure un écart, sans classer la qualité visuelle.

**LUM-18** se qualifie depuis la base OFFICINA `691402e76d943ca6ee61c0de8acc52fb42cb3149` avec les modules de la livraison Origins associée. Aucun fichier GLB n’a changé.

```sh
node --test tests/speculum-lumen.test.mjs
python3 tests/speculum_lumen_browser.py --origins /chemin/arkhe-origins --chromium /chemin/chromium --production-port 18983 --capture /tmp/luminis.png
```

Sans option de port, le test ouvre le serveur restreint de qualification. Le serveur complet requiert le catalogue et le manifeste de distribution du jeu. Le test ouvre le fichier local HUM-005 niveau 4 livré dans MULTITUDO.

## Résultats de qualification ciblée

Les quatre tests Node passent, y compris les refus de source modifiée et la restauration des matériaux. Le serveur de production `serve.mjs` a été exécuté sur une extraction ciblée des deux dépôts avec le catalogue, le manifeste de distribution et les sommes du jeu. L’identité du lot de six ports au moment de ce test était `e87ad931624e5146e2637412b7ca665a51ac1650bb23a93af6a4f202ad1dfbb6`.

| Témoin à 640 × 450 | Pixels différents | Appels A / B | Triangles A / B |
|---|---:|---:|---:|
| Enduit, normales absentes puis actives | 25 407 | 3 / 3 | 26 / 26 |
| Pierre à 16 h, mêmes profils | 29 035 | 3 / 3 | 26 / 26 |
| Pierre, émission et ciel simulé en B ultra | 288 000 | 3 / 6 | 26 / 40 |
| Pierre, Radiance synthétique 16 × 8 en B | 288 000 | 3 / 4 | 26 / 38 |
| HUM-005 niveau 4, détail haut, direct puis ultra et ciel simulé | 287 965 | 22 / 25 | 5 994 / 6 008 |

Three r170 et Chromium 131 sous SwiftShader WebGL2 ont produit les mêmes empreintes après rejeu du JSON exporté et lors de la permutation de la pierre avec post-traitement. Deux profils identiques donnent zéro pixel différent. Le GLB a livré huit matériaux PBR et cinq textures. Le navigateur a refusé la relecture avec une empreinte de modèle différente. La largeur de 375 pixels a été testée, sans débordement horizontal. Aucun appareil mobile physique ni autre GPU n’a été testé. La campagne se limite à l’atelier graphique.
