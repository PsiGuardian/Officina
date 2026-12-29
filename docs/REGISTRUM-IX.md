# REGISTRUM GLB IX · DEXTERITAS

OFFICINA 0.25.0 et port de présentation Origins. Bases des correctifs · Officina `ee6898c94d8080550dbcc244f8c35f93e31d1bd1` et arkhe-origins `83ea6c64e5769768f214cea5c0edd6b76717c3abcbf791ec1bd4d5a1ecab2306`. Chaque correctif se contrôle avec `git apply --check` dans son propre dépôt. Les branches main actualisées contiennent déjà les changements. Les GLB et leurs licences restent inchangés.

## Essayer les gestes

Dans Officina avec les deux dépôts voisins, les modèles installés dans Origins et Three.js 0.170.0 disponible pour les tests Node.

```bash
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
npm run dexteritas
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780/ sur une scène vide et sélectionner AUTONOMIA.

- **DEXTERITAS · pelle à deux mains**. Incarner un personnage, appuyer sur E et attendre le portage. U engage la seconde main, abaisse le fer au sol, soulève la pelle et ramène la main libre. Le compteur progresse après un cycle validé.
- **CONTACTUS · seau et table**. E saisit le seau. U l’incline sur le côté de la main porteuse. P suspend ou reprend le geste. X inverse le mouvement avant validation. Un cycle achevé retire une des quatre unités de démonstration. Avancer puis appuyer sur R près de la table pour déposer.
- **Transfert**. Sur un objet à une seule prise disposant de place pour la seconde main, H déclenche le passage d’une main à l’autre. Le test utilise la carotte à l’échelle 0,45. L’atelier peut refuser un transfert si le second point ou les deux contacts sont insuffisants.
- **Édition**. Sélectionner un repère de type grasp ou hand. Régler la rotation de paume entre −75 et 75 degrés et la fermeture de chaque doigt entre 0 et 100 %. « Déplacer en 3D » montre un schéma de la paume et des cinq doigts. Les réglages facultatifs ACTUS sont roll en degrés et curl dans l’ordre pouce, index, majeur, annulaire, auriculaire, avec cinq valeurs normalisées. Les anciens repères restent lisibles.
- **Diagnostic**. Démarrer l’enregistrement CORPUS avant la prise. Le rapport ajoute les mesures de doigts, la main choisie, les éventuels contournements, la phase de travail, la distance tête–axe et le point de contact. Après un geste, la dernière opération reste visible jusqu’à la prochaine interaction.

## Architecture et limites

L’hôte conserve son unique boucle. Le port Origins fournit les profils de présentation, la trajectoire, les corrections du squelette et les mesures. OFFICINA sélectionne les objets, contrôle le parcours, valide ou annule les gestes, affiche les témoins et conserve les compteurs par instance dans la session. La validation intervient en fin de cycle. Les témoins de terre et d’eau sont locaux et indicatifs. Aucune modification du terrain, du réseau d’eau, de l’inventaire ou de la sauvegarde Origins. Les masses ACTUS restent celles déclarées par le créateur. Les distributions tierces et les moteurs physiques restent inchangés.

## Registre

| ID | Autorité et dépendance | Critère et résultat |
|---|---|---|
| DEX-01 | Origins · PREHENSIO | Cible opposée à l’index sur capsule calibrée. Géométrie testée, opposition effective conditionnelle. |
| DEX-02 | Origins · doigts UAL | Deux passes bornées sur manche ou anse, interpolation et amplitudes indépendantes. Testé sur outils. |
| DEX-03 | OFFICINA et Origins · triangles, capsules | Signaler les segments de phalange coupant un triangle et les profondeurs échantillonnées sur capsule. Testé, des intersections subsistent. |
| DEX-04 | Origins · poignet | Rouler autour de l’axe d’atteinte avec limite de 75°. Rotation testée, confort anatomique à qualifier. |
| DEX-05 | OFFICINA · épaules | Préférer la gauche si plus proche de plus de 45 mm. Affectation stable pendant le geste. Testé. |
| DEX-06 | OFFICINA · prise simultanée | Deux mains requises avant changement de main. Au moins une main en contact sur chaque image du transfert de la carotte, F et M. |
| DEX-07 | Origins · manche | Décaler la main secondaire selon les phases du coup de pelle. Essais de prise à deux mains réussis. |
| DEX-08 | Deux dépôts · pelle | Deux paumes à 25 mm au plus pendant la phase centrale, pointe à moins de 12 mm du sol, axe du manche à plus de 135 mm du repère de tête. Vérifié sur quatre parcours. |
| DEX-09 | Deux dépôts · seau | Inclinaison supérieure à 90°, conservation du stock en cas d’annulation, refus à vide. Testé. |
| DEX-10 | OFFICINA · articulation | Main choisie et suivi de poignée sur rotation et glissière, retour si la poignée devient inaccessible. Tests de mécanique sur scènes synthétiques, mobilier réel à qualifier. |
| DEX-11 | OFFICINA · balayage ACTUS | Déviation courte à proximité d’un bord si le personnage et la charge passent, arrêt devant une large cloison. Vérifié sur volumes simples, sans recherche globale de chemin. |
| DEX-12 | Origins · NATURALITAS | Écartement modulé par la masse et le geste, placement alterné. Qualification partielle sur sol plat. |
| DEX-13 | OFFICINA · ACTUS | Champs bornés et aperçu 3D schématique. Validation des données testée, ergonomie à qualifier. |
| DEX-14 | OFFICINA · CORPUS | Distinguer non mesuré, intersection, faible, proximité et opposition. Testé. |
| DEX-15 | Deux dépôts · suites liées | Seau F 30/120 Hz et M 60 Hz. Pelle F 30/60 Hz et M 60/120 Hz. Carotte F/M, pot et caisse F à 60 Hz. Empreintes contrôlées avant chargement. |

Une main acceptée mesure la distance entre la paume et le repère. Elle ne garantit aucune pression ni absence de pénétration des doigts. Les segments testés suivent les os dans une fenêtre locale du maillage. Une profondeur signée n’est disponible que sur les capsules de manche et d’anse. Le seuil de proximité est de 12 mm et une pénétration de capsule au-delà de 3 mm déclenche une alerte. Les essais utilisent les GLB réels et leur animation avec décodage de texture simulé. Les fréquences indiquent les pas de simulation imposés. WebGL, Android et les grandes scènes restent à mesurer.
