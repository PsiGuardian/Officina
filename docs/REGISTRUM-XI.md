# REGISTRUM GLB XI · TRANSFORMATIO

OFFICINA 0.27.0, port d’atelier Origins et HYDROS 1.5.22. Bases des correctifs dans cet ordre.

- PsiGuardian/Officina — f093bbf19b9d4f065922b56eb163bda392bccfe9
- PsiGuardian/arkhe-origins — 2b0771ec8f1eb8509a41b6b38e8e6227fb2b3768b5b51dd1352bb928367b2473
- PsiGuardian/HYDROS — 4b88e4e00bcc116c8f6c31645cb20686eea1bebf

## Démarrage

Depuis Officina, avec les modèles et les dépendances d’OPERATIO installés, utiliser les deux dépôts à jour. Le module HYDROS est distribué par Origins.

```sh
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
npm run transformatio
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780 puis AUTONOMIA dans une scène vide. Choisir **TRANSFORMATIO · rigole, pelle et seau**. La pente initiale descend vers les X croissants. Les déblais de préparation sont conservés dans la berge du fond. Appuyer sur E puis U. Observer les stocks dans le bandeau, reposer le seau avec R, rejoindre la pelle sur le côté, la prendre avec E puis utiliser U pour creuser et à nouveau U pour déposer ailleurs. Le geste requiert deux mains disponibles et une cible à portée.

Dans **TRANSFORMATIO · sol et sauvegarde**, choisir le sol homogène et ajuster la tangente de pente limite (0,1 à 1,5), l’infiltration (0 ou 0,00016 à 0,01 m/s), la mobilité (0,1 à 5 par seconde) et la résistance relative (0,5 à 2). Cliquer sur Appliquer. Sauver la parcelle remplace un emplacement local du navigateur. Restaurer dans la même configuration, hors geste et relecture. Le bilan matière reste exportable.

## Contrats

HYDROS, commit `788c14304afb6856d247fddb4338be610d327615`, fournit porous-relief.js, SHA-256 `0ce69aba41c1dd62f9c18a02ccb6f9221a79a19c8aacfc583715f6c0b0994068`. Le module est copié à l’identique après validation dans son dépôt. Le stock liquide total inclut la fraction retenue. La hauteur du support exclut l’eau libre. Les 81 cellules de 25 cm échangent avec leurs quatre voisines. Limites fermées. La simulation utilise une masse volumique sèche de 1 500 kg/m³ et une porosité de 0,4. Les trois profils sont des réglages expérimentaux.

Le tick AUTONOMIA pilote les pas de 100 ms avec rattrapage plafonné à 300 ms par image. Arrêt au repos, en pause, en relecture ou pendant les transactions d’outil. Le terrain est publié après audit. La révision de rendu suit aussi les pas de terrain, le journal spatial reste réservé aux transactions de matière. Le transit indique la somme brute des échanges sur les arêtes au dernier pas. La sauvegarde contient les stocks, les paramètres actifs, les commandes et le budget de travail. Elle exclut pose et position du personnage, placements mobiles et fraction de pas. La parcelle est locale à l’atelier.

## Registre et qualification

| ID | Autorité et dépendance | Résultat et limites |
|---|---|---|
| TRA-01 | OFFICINA, profil de parcelle | Terre, sable ou argile choisis explicitement. Pas de reconnaissance automatique du matériau d’un mesh. |
| TRA-02 | Origins et HYDROS, excavation | Travail dépendant du profil vérifié par comparaison argile et sable. |
| TRA-03 | Origins, eau retenue | Résistance locale dépendante de la saturation, loi estimée. |
| TRA-04 | OFFICINA, colonnes Origins | Sommets partagés, normales recalculées et appui interpolé. Travail au centre de la cellule ciblée. |
| TRA-05 | HYDROS, dépôt | Hauteur selon le stock. Les petits tas sous le seuil restent localisés. |
| TRA-06 | HYDROS, seuil de pente | Relaxation bornée, glissement et conservation testés. |
| TRA-07 | HYDROS, hauteur libre | Ruissellement vers les charges plus basses, sans inertie. |
| TRA-08 | HYDROS et OFFICINA | Rétention dans une cuvette, ouverture à la pelle et sortie vérifiées. Surfaces d’eau planes par cellule. |
| TRA-09 | HYDROS, pores | Infiltration progressive et redistribution en surface. Aucun transport capillaire latéral. |
| TRA-10 | OFFICINA, geste OPERATIO | Clapot en course au-dessus de 85 % dans la parcelle dégagée. Essai simulé à 30, 60 et 120 Hz. Pas de calcul inertiel complet. |
| TRA-11 | OFFICINA, CONTACTUS | Durée et engagement adaptés au profil, refus de contact conservés. Réaction aux chocs à approfondir. |
| TRA-12 | OFFICINA, DEXTERITAS | Décalage de la prise secondaire selon la résistance estimée. Calibration anatomique complémentaire nécessaire. |
| TRA-13 | OFFICINA, panneau de session | Paramètres bornés. Interaction visuelle navigateur à qualifier. |
| TRA-14 | Origins et OFFICINA | Reprise déterministe et refus d’un bilan altéré testés au niveau du domaine. |
| TRA-15 | Intégration | Tests Node sur les deux GLB UAL, empreintes, routes et chronométrage CPU. WebGL et Android restent à qualifier. |
