# REGISTRUM GLB X · OPERATIO

OFFICINA 0.26.0 et port d’atelier d’ARKHÉ Origins. Bases des correctifs dans cet ordre, `5ff3f3120e8fc8b834751112399a5b0f9be46821` et `595eabb719e8d356cf8184ce703cf0456293da33fe18224187b7820889c2ee2b`. Aucun GLB ou vendor modifié.

## Essai local

Depuis OFFICINA avec les deux dépôts à jour, les modèles installés et Three.js disponible comme pour DEXTERITAS, lancer les commandes suivantes.

```sh
export OFFICINA_ORIGINS="$(realpath ../arkhe-origins)"
npm run operatio
OFFICINA_AUTONOMIA=1 node serve.mjs 8780
```

Ouvrir http://127.0.0.1:8780 et partir d’une scène vide dans AUTONOMIA.

- **DEXTERITAS · pelle à deux mains** — prendre avec E, creuser avec U, avancer d’environ 40 cm puis décharger avec U. R repose la pelle vide. Comparer les hauteurs avant et après. Un dépôt au même endroit rétablit le niveau.
- **OPERATIO · réserve, seau et bac** — prendre avec E, remplir près de la réserve avec B, avancer vers le bac avec Z ou W et verser avec U au-dessus de son ouverture. Le débit varie avec la pose et la hauteur. Vérifier la somme des stocks avec le bilan.
- **CONTACTUS · seau et table** — verser sur une cellule libre pour observer l’humidité. P suspend le geste, X annule avant validation. Exporter le JSON avec **Bilan matière** avant de quitter la session.

## Contrat et registre

Le cycle AUTONOMIA pilote le geste. OFFICINA lit les repères locaux, calcule leur position dans la scène et choisit la cible. Le port Origins appelle HYDROS spatial-matter épinglé à `2283dd1ceb0756d182d0f0f01881dfc994455c28`. Seuls les modules nécessaires sont exposés avec vérification des empreintes. La transaction est privée jusqu’à la fin du geste. Le journal et les stocks validés restent inchangés en cas d’annulation. Le bilan se vérifie en grammes pour chaque constituant.

| ID | Responsable et dépendance | Critère et qualification |
|---|---|---|
| OPE-01 | OFFICINA, DEXTERITAS | Reconnaissance pelle et seau calibrés, rôles explicites pour réserve et bac. |
| OPE-02 | Origins, repère du fer | Refus hors parcelle ou à plus de 12 mm du niveau local. |
| OPE-03 | HYDROS, cellule touchée | Extraction de 1 200 g et baisse de 12,8 mm dans le scénario de référence. |
| OPE-04 | OFFICINA, stock HYDROS | Charge visible et seconde excavation impossible avant vidage. |
| OPE-05 | Origins et OFFICINA, prise double | Marche chargée, dépôt sur une autre cellule ou remblai sur place. |
| OPE-06 | OFFICINA et HYDROS, réserve finie | Remplissage borné par la disponibilité et la capacité du seau. |
| OPE-07 | OFFICINA, NATURALITAS | Masse portée incluant le contenu pour l’équilibre et le geste. |
| OPE-08 | HYDROS, hauteur et angle | Versement progressif au-delà de 90 degrés avec six échantillons de geste. |
| OPE-09 | OFFICINA, ouvertures | Réception sous le bec, contrôle des obstacles et débordement vers le sol. |
| OPE-10 | HYDROS et OFFICINA, porosité | Saturation et excès liquide par cellule, teinte du sol. |
| OPE-11 | Origins, CONTACTUS | Recherche bornée de flexion par doigt. Réduction des intersections, absence totale non garantie. |
| OPE-12 | OFFICINA, travail HYDROS | Ajustement de l’effort et du rythme. Paramètres estimés, résistance tactile non calibrée. |
| OPE-13 | OFFICINA, ACTUS | Rôle, capacité, contenu, rayon, charge et repères edge et opening. Validation de données testée, contrôle manuel du navigateur à poursuivre. |
| OPE-14 | HYDROS, audit | Journal, stocks et écarts terre et eau. Annulation en cours de transfert testée. |
| OPE-15 | Intégration | Tests Node sur GLB et clips UAL, mesures CPU locales, inspection de poses hors ligne. WebGL interactif et Android à qualifier. |

## Domaine de validité

La parcelle temporaire couvre 2,25 m de côté en 9 × 9 cellules. Couche initiale de 20 cm, porosité 0,4 et densité des grains estimée à 2 500 kg/m³. Chaque cellule démarre avec 18 750 g de terre. La simulation suit les stocks et le travail, avec un budget de 2 048 commandes HYDROS par session. Le jet vertical et les surfaces de liquide sont des représentations simplifiées. Il n’y a ni simulation grain par grain ni propagation latérale de l’eau. Les profils de scène sont éditables. Une nouvelle géométrie d’outil exige aussi sa calibration de prise et de mouvement. Ce port concerne l’atelier autonome et ne modifie pas le terrain persistant du monde ouvert.
