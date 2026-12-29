# OFFICINA · STRATA VI (0.13.0)

SPECULUM conserve ses modes Source et Coques. Le nouveau mode **STRATA · chemise + veste** appelle le port Origins `prepareGarmentLayer` sur les deux GLB vérifiés, après `fitGarmentShells`. Aucune copie des ressources binaires dans Officina. Source Origins utilisée pour le développement : `6b4d7f58fa88d581927feaab58db6814ec1cb121d65b0f0b8a39da872da3fb3f`, avec adaptateur qualifié STRATA `src/garment-presentation.js` SHA-256 `4110f90d7d26c0b5e3bd601b8b1f54d99a6559031c555b79f48de9b7d9a67fb1`.

- Isoler la surcouche, le haut, le pantalon, les chaussures ou la peau par les contrôles déjà présents.
- Basculer les **matériaux source** : la géométrie, le squelette et la phase restent inchangés. Chaque matériau original du GLB est conservé avant l'adaptation ; la surcouche générée n'a évidemment pas de matériau GLB source et conserve son matériau propre. Désactiver reproduit exactement le rendu adapté.
- La lecture et l'export JSON indiquent pour chaque partition la visibilité, les valeurs source/adaptées/actuelles, albédo, normale, rugosité, nombre de sommets/ourlets, couche générée et perte maximale de poids interpolée. Le diagnostic de distance de la veste prend la chemise comme référence (les autres vêtements conservent la peau comme référence).
- Le mode synthétique ne prétend pas disposer de ces couches.

Commande de qualification : `OFFICINA_ORIGINS=/chemin/Origins CHROMIUM_BIN=/chemin/chromium python tests/strata_browser.py`.
Chromium 158.0.8127.0 / ANGLE SwiftShader, deux vrais rigs et banque UAL1 avec empreintes vérifiées, phase Walk_Loop 0,37, même vue. Le PNG de départ (112700 octets, SHA-256 `c0220a09cf11997e72f91f2a7c9a5099bd16240007ed65d0bf0cfeb0f65a8765`) est reproduit octet pour octet après masquage/réaffichage et bascule/restauration du matériau. Veste masquée et matériau source donnent des images différentes. Export JSON valide ; fixture synthétique sans fausse couche ; zéro erreur JavaScript. Le test vérifie les valeurs réelles de matériau : haut source rugosité 0,96, adapté 0,93 et normale coton générée 64x64 ; veste 0,88, pas de fausse texture albédo. La géométrie reste celle de l'atelier. Pas de preuve de rendu Android/GPU physique ou de simulation de tissu libre.

Campagne native Officina : 53 réussis, 10 anciens essais opt-in non exécutés, aucun échec. Les documents historiques ANATOMIA, INCESSUS et TEXTURA exacts ont été récupérés pour lancer leurs tests ; aucune modification de ces documents.
