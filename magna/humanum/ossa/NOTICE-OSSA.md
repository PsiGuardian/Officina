# Crédits des géométries OSSA

Écorché, https://github.com/Charleeh/ecorche/tree/320805e06aee51e2e6f6b22533eb2a59d43f2d4d, CC BY-SA 4.0. Modèle dérivé de BodyParts3D, © The Database Center for Life Science, CC BY 4.0, et de Z-Anatomy par Gauthier Kervyn, CC BY-SA 4.0. Les détails de l’historique des licences et des modifications antérieures figurent dans ATTRIBUTION.md.

La source model/ecorche.meshopt.glb (SHA-256 cc43a8b4f218bee5da78d6c1746bd21470d1d93c6878e33b4ccdbcfc7a72b98e) est renommée ecorche.glb dans les sources de construction. Les 198 maillages étiquetés comme os dans cette source indiquent tous BodyParts3D comme origine.

Modifications par ARKHÉ Origins pour HUMANUM III · OSSA

- Décodage, conversion en mètres et isolation des maillages osseux, suppression des autres couches, des normales et des couleurs de la source.
- Regroupement des trois éléments du sternum sous un même identifiant et correspondance de 196 os adultes avec les identifiants OSSA.
- Adaptation des positions, proportions et orientations aux deux personnages. Ces modèles sont des adaptations artistiques et ne représentent pas des examens médicaux individuels.

Les géométries adaptées sont diffusées sous [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Lors d’une redistribution, conserver les crédits, identifier les modifications, joindre ce lien et placer les adaptations sous la même licence sans restriction supplémentaire. Aucun soutien des auteurs d’origine n’est impliqué.

Le décodeur meshopt.mjs fourni uniquement dans les sources de construction avec sa licence provient de Three.js r170, examples/jsm/libs/meshopt_decoder.module.js. Copyright © 2016–2022 Arseny Kapoulkine, licence MIT dans meshoptimizer-LICENSE.md.

## Compléments directs BodyParts3D

Les maillages FJ3201.obj (hyoïde), FJ3285.obj et FJ3390.obj (triquétrums) proviennent de [BodyParts3D 4.0](https://github.com/jixiangying/anatomy/tree/be67a977abe25a36f59793fda86a506618fd4d27/isa_BP3D_4.0_obj_99). BodyParts3D, (c) The Database Center for Life Science licensed under [CC Attribution-Share Alike 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/). Les fichiers OBJ originaux conservent leurs avis de licence. Adaptations distribuées sous CC BY-SA 4.0 après conversion en mètres, changement d’axes et recalage estimé sur le référentiel d’Écorché.

## Séparation sacrococcygienne

Le maillage Sacrum de la source est continu. La section horizontale à Y = 0,89905 m dans le repère source est une estimation visuelle de la limite sacrococcygienne. Elle ne constitue pas un repérage anatomique validé. Deux triangles superposés de sens opposé ont été retirés. Les deux pièces issues de la coupe sont refermées et contrôlées par incidence des arêtes orientées et conservation du volume signé.

## Géométries complémentaires et transformations

Les six osselets sont des approximations artistiques générées par ARKHÉ. Référence morphologique générale [Cleveland Clinic](https://my.clevelandclinic.org/health/body/ossicles). Les adaptations comprennent la séparation de la jonction sacrococcygienne, la correction des incidences, la déformation vers les deux poses, le rapprochement de certaines extrémités, les repères locaux et les normales. La fermeture topologique ne certifie pas l’absence d’intersections. L’atlas de départ est masculin pour les deux adaptations.
