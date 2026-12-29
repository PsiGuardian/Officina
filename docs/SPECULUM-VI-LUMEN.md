# OFFICINA 0.17.0 · SPECULUM VI · LUMEN

Base Officina `41451f3c559ebd8b8f91bc0848564423b266f5c1`. Témoin Origins `72c4d4207a6dca2f89ea7a222a4e55a8d9fda5ec4a439ec4ee2fdb797395b380`. Aucun changement Origins ou registre 324.

## Lancer

```sh
OFFICINA_ORIGINS=/chemin/arkhe-origins npm start
```

Ouvrir SPECULUM puis **LUMEN · matériaux**, ou `http://127.0.0.1:8780/speculum-lumen.html`. Le serveur reste exclusivement sur 127.0.0.1. Sans montage Origins compatible, afficher l'indisponibilité et ne jamais substituer une palette factice. La sélection appelle directement `createMateriaPalette`, `buildMateriaPiece` et les fonctions `sampleSolarLight`/`applySolarDirection` natives. Aucun noyau recopié dans Officina. Architecture SPECULUM : validation de cadrage partagée, renderer unique, même éprouvette, deux captures à résolution fixe et vue commune. Les cinq surfaces du port sont sélectionnables ; trois cadrages figés dont rapproché et rasant, heure, exposition et traitement tonal. Les deux profils isolent la normale MATERIA, pas toutes les autres différences des profils graphiques jeu. Même ombre 512² dans A et B quand LUX fournit une lumière directe ; le ciel et la direction changent seulement avec l'heure. La géométrie correspond à un volume natif explicite, non une maison habitée ou une scène reconstructrice.

Le serveur n'expose que les deux modules texte nommés sur des routes fixes. Leur empreinte doit être unique dans le SHA256SUMS Origins et égale aux octets lus à chaque service, aucun symlink ni chemin arbitraire. Le descripteur LUMEN est indépendant de l'identité SPECULUM anatomique déjà utilisée pour ses relectures. Sans module ou manifeste, seul LUMEN est indisponible. Aucune ressource privée, aucun téléchargement d'actif. Le test a monté exactement les deux modules et lignes de SHA du commit Origins, pas le dossier de football.

## Mesurer et rejouer

Comparer A/B préchauffe les deux profils sur la même surface. Pour chaque profil, six temps CPU de soumission hors capture, la médiane, appels de dessin et triangles (ombre incluse), textures résidentes cumulées et octets de base des cartes de palette. La lecture image n'est effectuée qu'après la campagne. Les SHA-256 portent sur les pixels RGBA 640×450 ; la différence affiche RGB ×4 et rapporte pixels modifiés, écart maximal et moyen. Inverser les profils ne modifie pas focale, lumière ou geometry. Le timer GPU est annoncé disponible ou non, le temps GPU reste explicitement non mesuré, aucun FPS extrapolé. Les textures peuvent rester actives en cache et s'accumuler lors des changements de familles : ne pas assimiler compteurs à des octets VRAM mesurés.

Exporter JSON enregistre seulement version de protocole et de renderer, empreintes et configuration, métriques et SHA d'image. Rejouer JSON contrôle version, identité exacte des deux ports, résolution et configuration avant mutation. Une relecture recalcule les pixels, le CPU et les mesures, ne rejoue pas un temps CPU prétendument déterministe. PNG contient les trois images. Les octets d'image ne sont pas inclus dans le JSON. Pas de garantie d'identité entre matériels différents.

## Qualification ciblée

```sh
node --test tests/speculum-lumen.test.mjs
python3 tests/speculum_lumen_browser.py --origins /chemin/arkhe-origins --chromium /chemin/chromium
```

2/2 tests Node : montage fermé, refus port hors liste, empreinte modifiée et symlink, méthode HEAD, validation de la configuration et de la source avant replay, delta RGB exact. Syntaxe du serveur principal contrôlée ; le navigateur utilise le vrai port HTTP de montage LUMEN et le panneau, dans un serveur local à liste fermée pour éviter de charger les autres ateliers et dépendances. Three r170, blob exact Officina `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`, Chromium WebGL2 SwiftShader. Sources vérifiées :

- MATERIA `7e553d5792dbc855019b0e79c9a1e131708623f4f346a2873c9abcffc458e9d5`
- LUX `665f74f72a16be77373b30a921b01f27433026ccde002e6c88cb8c23f74461e1`

| Témoin 640×450 | Pixels différents | Max RGB | Appels A/B (ombre incluse) | Triangles A/B | Octets palette |
|---|---:|---:|---:|---:|---:|
| Enduit 12h bas/haut | 25 407 / 288 000 | 6 | 3 / 3 | 26 / 26 | 196 608 |
| Enduit bas/bas | 0 | 0 | identiques | identiques | 196 608 |
| Pierre 16h bas/haut | 29 035 / 288 000 | 12 | 3 / 3 | 26 / 26 | 393 216 cumulés |

Export JSON réellement téléchargé depuis l'interface et réimporté : les deux SHA d'images sont rigoureusement restaurés, malgré la sélection d'une autre famille entre-temps. Capture de l'interface vérifiée. Médians CPU sur le témoin enduit 0,50 / 0,20 ms et pierre 0,25 / 0,55 ms ; dispersion élevée sur logiciel, ne pas déduire un gain de FPS. Timer GPU disponible dans le témoin mais non interrogé. ARBOR/ombres des arbres ne sont pas ajoutés dans cette campagne (aucun actif privé nécessaire), aucun test physique, partie entière, Android ou mesure GPU matériel. OFF-014 est prolongé dans l'atelier ; aucun nouveau statut n'est attribué au registre maître.
