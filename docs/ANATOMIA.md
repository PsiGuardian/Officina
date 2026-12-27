# ANATOMIA · transfert squelettique des animations UAL

Laboratoire isolé, sans monde, chargé avec les GLB locaux vérifiés par SHA-256. Base Origins `89555eaf7ae155a16ef22719e188baa907ac4ec57985f958438db76224833236`. Opérateur générique MORPHOS alpha.56, commit `74a0316e0cd21b63c890170613b6e1bceaa3f426`. Prédicat exact de surface inchangé depuis le pin précédent.

## Observation et expérience

Les deux squelettes homologues de 65 os étaient déformés par les translations locales absolues de la banque UAL : la largeur entre les hanches passait de 22,28 cm (femme) et 22,86 cm (homme) à 17,80 cm. Les 43 clips comprennent 195 canaux chacun. Les translations autres que le pelvis sont des offsets de repos à la précision numérique près. Le candidat conserve les offsets et échelles locaux de l'avatar, change de repère les rotations et transfère uniquement la translation relative du pelvis. Le second candidat applique le transfert aux descendants des deux cuisses, le reste demeure source. Aucun nouveau poids de peau et aucun GLB modifié.

Les deux candidats suppriment 1 958 paires d'intersections détectées entre surfaces médiales opposées du maillage source sur les 60 poses homologues (2 avatars, BIND et T-pose, quatre phases de chacun des sept clips). Les résultats agrégés sont des **sommes de faces affectées par pose**, pas des nombres de faces uniques ni des mesures de volume.

| Cas | Haut F | Pantalon F | Haut H | Pantalon H | Paires médiales |
|---|---:|---:|---:|---:|---:|
| Actuel | 2114 | 3988 | 4594 | 3460 | 1958 |
| Transfert complet | 5617 | 2885 | 4333 | 2424 | 0 |
| Transfert jambes | 2229 | 2986 | 4914 | 2377 | 0 |

La T-pose passe de 252 à 0 paires vêtement/source au pantalon féminin et de 182 à 0 au masculin. La marche et l'assise présentent toutefois des régressions du haut féminin (marche 226 → 673 faces cumulées ; assise immobile 605 → 1460 lors du transfert complet). L'essai d'écartement des bras de 12° n'a pas résolu le problème. **Les deux variantes restent exclusivement expérimentales.** La production ne change ni d'animation ni de vêtements avec ce jalon.

## Reproduction

Node 24. Les textures sont remplacées par un substitut dans la fixture Node : seules la géométrie et les animations sont testées. Exécuter depuis OFFICINA avec Origins à jour et les GLB réels installés :

```bash
ANATOMIA_ORIGINS=../arkhe-origins node --test tests/anatomia.test.mjs
DRAPERIA_MAP=1 node tools/draperia-audit.mjs ../arkhe-origins inspection-output/anatomia-current.json BIND A_TPose Walk_Loop Jog_Fwd_Loop Sprint_Loop Sitting_Enter Sitting_Idle_Loop Crouch_Idle_Loop Punch_Cross
DRAPERIA_MAP=1 DRAPERIA_RETARGET=1 node tools/draperia-audit.mjs ../arkhe-origins inspection-output/anatomia-full.json BIND A_TPose Walk_Loop Jog_Fwd_Loop Sprint_Loop Sitting_Enter Sitting_Idle_Loop Crouch_Idle_Loop Punch_Cross
DRAPERIA_MAP=1 DRAPERIA_RETARGET=1 DRAPERIA_RETARGET_SCOPE=legs node tools/draperia-audit.mjs ../arkhe-origins inspection-output/anatomia-legs.json BIND A_TPose Walk_Loop Jog_Fwd_Loop Sprint_Loop Sitting_Enter Sitting_Idle_Loop Crouch_Idle_Loop Punch_Cross
```

Ouvrir chaque rapport détaillé dans `tools/textura-view.html`. Le fichier [ANATOMIA.json](ANATOMIA.json) conserve les chiffres par pose ; les rapports générés localement contiennent toutes les paires et coordonnées de la cartographie.

## Qualification et limites

430 poses évaluées par test (43 clips × 5 phases × 2 avatars), offsets/échelles/largeur des hanches vérifiés, banque source immuable, cache par scène et variante. Les octets logiques des tableaux de clés passent pour chaque banque compilée complète de 6 858 020 à 2 758 916 (-59,77 %), sans mesure RAM/VRAM globale : le cache peut conserver les deux banques. Ce travail est effectué à la compilation des clips, sans calcul additionnel par image. Trois tests OFFICINA réussis (dont deux vérifications du visualiseur). Présence d'intersections de surface échantillonnées, ni volume ni profondeur ni preuve continue entre échantillons. Aucun test visuel WebGL/Android ni qualification des appuis et de la démarche effective dans le jeu. Prochaine priorité : retargeting du haut, aisselles et taille, constraints cinématiques de contact et véritable patron textile.
