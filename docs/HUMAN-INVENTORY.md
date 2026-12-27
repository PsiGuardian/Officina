# INSPECTIO · inventaire détaillé des avatars actifs

Base Origins : `698cda7a0628966a1af3b464373923a3181d432bc6bdab3ebffb59ec2384ba26`. Deux avatars actifs (rôles human_f et human_m), une banque d'animations. Les modèles de prévisualisation séparés ne font pas partie de cette recette.

[Inventaire structuré : provenance, licence, empreintes, squelettes, primitives, matériaux, clips et pistes](human-inventory.json).
[Planche géométrique calculée sur les vrais GLB](human-inventory.png).

- Les deux avatars et la banque sont CC0-1.0, les SHA-256 sont vérifiés avant chargement.
- Chacun des avatars comporte zéro clip intégré ; les 43 clips compatibles proviennent de la banque UAL1. La marche sélectionnée dans Origins est Walk_Loop dans les deux cas, 195 pistes, 1,333333 s. L'empreinte des courbes et des temps est exactement la même.
- Les primitives textiles de chacun des deux GLB sont des partitions du maillage corporel. Les tableaux de positions sont identiques à ceux de la peau ; les indices utilisés diffèrent. Aucune tenue ample indépendante n'est cachée dans les deux modèles actifs. Les coques Origins ajoutent des volumes (haut, pantalon, chaussures), mais ne constituent pas encore un patron textile indépendant.
- Les matériaux retenus dans le rapport sont les propriétés glTF source. Les textures ne sont pas décodées par le banc numérique. La figure est une projection géométrique, pas un rendu WebGL ou une validation de la tenue in-game.
- L'inventaire des clips ne valide pas les poids du mélangeur en production ni le retargeting. Il ne faut pas substituer une course à la marche ni fabriquer une démarche caricaturale.

Reproduction : `node tools/inspect-origins.mjs /chemin/arkhe-origins inspection-output` puis `python3 tools/plate.py inspection-output`. Node 24, Three.js 0.170.0, NumPy et Pillow. Les temps et valeurs des pistes sont hachés via SHA-256 ; les indices bindings renvoient à trackBindings. Seules les métadonnées et la planche sont publiées, pas les GLB ni les fichiers locaux de positions.
