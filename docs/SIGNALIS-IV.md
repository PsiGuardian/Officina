# SIGNALIS IV · CIRCULATIO 4.0.0

Base OFFICINA e1caab55c65e0469a77b4d5ac6a70c0329abfedc. Le registre CIR-01 à CIR-15 est dans docs/SIGNALIS-IV.md du dépôt Origins. Le banc URBIS utilise directement son contrôleur et son rendu. Les six modules et trois GLB sont vérifiés par checkedSource au montage et à la lecture. Le banc dispose d'une admission indépendante du panorama HDR.

Avec Node 22 ou supérieur et les deux dépôts voisins, lancer depuis OFFICINA.

```bash
OFFICINA_ORIGINS=../arkhe-origins node --test tests/urbis.test.mjs tests/signalis.test.mjs
OFFICINA_ORIGINS=../arkhe-origins node serve.mjs
```

Ouvrir urbis.html sur le serveur local. Choisir la vue et le temps du cycle. À 27 s, comparer la phase ordinaire à la demande de secours sur la rue secondaire. À 10 s, sélectionner la sortie encombrée ou cocher le piéton. En panne, les ordres d'arrêt restent actifs. L'affichage est un instantané au temps choisi. Le canevas 2D schématise l'approche, le canevas 3D charge les feux Origins. Le rapport URBIS inclut le cas et l'empreinte du montage lorsque l'atelier complet est disponible.

CIR-15, trois tests ciblés réussis avec Origins raccordé. Le contrôle porte sur les fichiers, leurs empreintes, la liste autorisée et le refus après modification. La qualification WebGL interactive reste ouverte.
