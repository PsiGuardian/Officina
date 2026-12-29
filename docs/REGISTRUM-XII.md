# REGISTRUM GLB XII · EROSIO

OFFICINA 0.28.0, ARKHÉ Origins et HYDROS 1.5.23. Les trois correctifs ont les bases suivantes.

- PsiGuardian/Officina — 2e6bb80dd54c311cea69977ca55bbc24c0eec688
- PsiGuardian/arkhe-origins — 4c1101552f1bc0d2bf92ba62e69527acf7e5dcd2f3a5436a5b8712c3af96f3b6
- PsiGuardian/HYDROS — 788c14304afb6856d247fddb4338be610d327615

## Reproduction

Dans Officina, avec les modèles et dépendances de TRANSFORMATIO et les deux dépôts applicatifs à jour, lancer les commandes suivantes.

```sh
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
npm run erosio
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780. Dans une scène vide, choisir AUTONOMIA puis **EROSIO · barrage et sédiments** et le personnage. Le seau a fourni les quatre litres du bassin. Dans **EROSIO · eau, sol et sauvegarde**, cliquer sur Lancer le courant ou Pas de 0,1 s. La pause du courant laisse les gestes accessibles. Les commandes de réinitialisation remplacent la parcelle et les stocks, avec les outils reposés. Sauver les essais utiles avant de changer de témoin. La sauvegarde du navigateur conserve un seul emplacement. Le bouton Bilan matière exporte les stocks et les cumuls.

La pente se lit dans le sens X croissant. Les cônes indiquent le débit sortant, la teinte brune la charge en suspension. Une entaille préparée de 560 g abaisse la crête de 5,97 mm. Son déblai est conservé sur les côtés. Dans le témoin fixe, la capacité d’arrachement est nulle. Le seuil de brèche du banc est atteint quand le centre de la crête descend au niveau du fond amont initial, soit 17 100 g dans la cellule. Le seuil mesure le résultat et ne déclenche aucun transfert.

| Essai sans intervention, 150 pas | Eau aval incluant infiltration | Sol érodé | Dépôt net aval | Premier franchissement |
|---|---:|---:|---:|---|
| Intact | 0 ml | 0 g | 0 g | Aucun |
| Entaille fixe | 818 ml | 0 g | 0 g | Aucun |
| Entaille érodable | 3 634 ml | 1 319 g | 1 319 g | Pas 39 |

## Contrats

Source HYDROS `c1dc4cf7b29b97619a2dc758883387a9a89a8e32`, module porous-relief.js, SHA-256 `585c02a539e226af504242d1e365521c16b0232dcbc5fad4a1099bd862cf4f2e`. Charge sélective vérifiée par SPECULUM. Le tick AUTONOMIA ordonne les pas de 100 ms et suspend les échanges durant une transaction d’outil. Le calcul du relief est borné aux parcelles actives. Les colonnes comprennent un fond et un stock suspendu. Le registre spatial compte leur somme une fois. Le fer prélève exclusivement le fond. Le débit brut de sédiments additionne les franchissements de faces et peut dépasser la masse arrachée. Le cumul arraché moins le cumul déposé donne le stock en suspension. Le bilan aval du lit inclut également les éventuels travaux manuels.

Le format relief/2 conserve le stock mobile, les vitesses, les cumuls, le seuil et les appuis en attente. Lecture de relief/1 limitée aux parcelles de même signature et de même dimension. Sauvegarde de domaine uniquement. La géométrie des outils déplacés et la pose du personnage ne sont pas restaurées.

## Registre

| ID | Responsable et dépendance | Critère, résultat et limites |
|---|---|---|
| ERO-01 | HYDROS, échanges | Estimation du vecteur sortant, sens et affichage Three.js testés. |
| ERO-02 | HYDROS, pas fixe | Mémoire directionnelle bornée testée. Modèle réduit sans conservation de quantité de mouvement. |
| ERO-03 | HYDROS, gradient | Arrachement seulement au-dessus du seuil, contrôle fixe comparé. |
| ERO-04 | HYDROS, réponse locale | Dépendance à la résistance et à la saturation. Coefficients expérimentaux. |
| ERO-05 | HYDROS et Origins | Transport proportionnel au flux, vérification des grammes à chaque pas. |
| ERO-06 | HYDROS, suspension | Décantation et dépôt complet à sec. Reprise déterministe pendant le transport vérifiée. |
| ERO-07 | Origins, relief | Incision progressive sur un parcours amorcé. Apparition spontanée de réseaux non qualifiée. |
| ERO-08 | Origins et OFFICINA | Trois témoins, crête franchie par érosion au pas 39. Rupture par incision uniquement. |
| ERO-09 | HYDROS et OFFICINA | Profil homogène mixte, 45 % terre, 35 % sable, 20 % argile. Pas de tri granulométrique. |
| ERO-10 | HYDROS, saturation | Réponse de boue et résistance effective. Aucune calibration de portance réelle. |
| ERO-11 | Origins, NATURALITAS | Point de semelle verrouillé, pression indicative de 35 ou 52 kPa. Enfoncement plafonné à 25 mm par événement. |
| ERO-12 | OFFICINA et HYDROS | Redistribution conservatrice sous appui humide testée. Empreinte à la résolution de 25 cm. Validation visuelle de la marche à poursuivre. |
| ERO-13 | Origins, outil | Résistance effective pour le travail et le geste. Sans adhérence explicite de boue sur le fer. |
| ERO-14 | Origins, implantation des outils | Taille choisie au lancement de 9 × 9 à 17 × 17. Cas 15 × 15 testé. Frontières fermées, aucune extension à chaud. |
| ERO-15 | Intégration | Tests ciblés Node, deux GLB UAL à 60 Hz, rendu géométrique hors GPU, chronométrage et routes HTTP. WebGL interactif et Android restent à qualifier. |

Le modèle est destiné à la création de scènes. Il ne prédit pas la rupture d’un ouvrage réel.
