# PUGILATUS MAGNA VIII · FLUIDITAS

Étude de l’exécution de référence commune. L’atelier existe dans OFFICINA et dans le module MAGNA d’Origins. Accès par le sélecteur VIII du studio de combat, ou en ouvrant /magna/biomechanica/?version=8 sur le serveur local. La version VII reste sélectionnée par défaut.

## Essayer

1. Choisir les deux acteurs, leurs gardes et leurs styles. Inverser les acteurs pour faire exécuter la série au partenaire. Le répertoire est identique pour tous. Seules les dimensions et la pose de repos dépendent du modèle.
2. Choisir la série du profil ou une technique isolée. Les 22 entrées sont F001–006, F008–011, F013, F018, F030–032, F040, F045 et F061–065. Les jabs partent de la main avant et le cross de la main arrière. Le choix du côté est libre pour les autres gestes sans rôle imposé.
3. Déclencher une amorce, régler la distance et la défense de B, puis lire au ralenti. Une exécution exacte peut être hors de portée, bloquée ou esquivée. Une feinte ne produit pas de réaction d’impact. Le bouton de distance propose une valeur approximative.
4. « Enchaîner sur ce style » réserve le changement pour la fin de la série. Les pieds se replacent successivement sur 32 intervalles. La nouvelle série conserve l’avance ou le recul acquis. Sélectionner directement un profil initialise une étude distincte. Un changement de garde est manuel.
5. Exporter le contrôle de la série pour obtenir les positions d’appui, la phase et les anomalies à chaque pose. Un écart IK mesure la distance entre l’extrémité obtenue et la cible calculée par le solveur. Une petite erreur ne prouve pas la justesse de la cible elle-même.

## Ce qui reste à valider

Les 18 profils pilotent garde, cadence, appuis et exemples de frappes. Ils ne constituent pas une IA tactique complète. Les autres disciplines, les 32 idées complémentaires, les projections, la saisie et le sol restent hors de ce lot. S03-02 illustre une trajectoire basse F030. Le balayage F059 et la capture ne sont pas simulés par cet exemple. Le sparring est un studio avec partenaire défensif. Le système de combat du monde ouvert est inchangé.

Les durées et amplitudes sont des hypothèses déterministes. Une frappe a 33 poses et les séries partagent chaque raccord. La première collision de la main ou de la jambe au cours de l’aller est recherchée sur les poses discrètes. La correction inclut l’avant-bras. Il reste possible de manquer un contact entre deux poses ou lors du rappel. Les capsules ne couvrent pas toute la surface du maillage. Une barrière est indicative. La marge de sustentation statique ne prédit pas la stabilité dynamique.

Les contrôles signalent les données non finies, la perte d’appui déclaré, une réponse à une feinte, les flexions hors plages du solveur (coude 8–145°, genou 3–139°), une dérive de l’orteil ancré de plus de 3 mm entre deux poses, un écart de cible au-delà de 10 mm pour A ou une pénétration de capsules au-delà de 5 mm. Ce sont des seuils d’ingénierie provisoires. L’inspection visuelle doit encore porter sur les doigts, la garde opposée, les pivots, la trajectoire, les contacts de surface et la continuité des vitesses.

## Entraînement différé

Ce module ne stocke aucun niveau ou compteur et n’active ni fatigue, ni erreur aléatoire, ni gain d’expérience. La référence validée devra être versionnée par geste, côté et contexte. Une future progression pourra alors distinguer pratique en salle et répétitions en combat, vérifier la qualité des répétitions et suivre la maîtrise par combattant et par geste. Le style n’est jamais lié à un identifiant HUM. Tout nouveau modèle devra être compatible avec le squelette et ajouté au catalogue de chargement.

## Reproduire les essais

Depuis la racine du dépôt, avec Node, Python, Playwright et Chromium installés. CHROMIUM peut désigner le chemin de l’exécutable. Aucun appel de publication n’est effectué.

    node --test magna/biomechanica/*.test.mjs
    python3 magna/biomechanica/verify.py
    OUTPUT=styles.csv python3 magna/biomechanica/verify8.py
    OUTPUT=gestes.csv python3 magna/biomechanica/validation8.py

La campagne de styles associe A et B par paires complémentaires au LOD 2. Les deux utilisent le même profil et des gardes opposées à 1,60 m. La campagne de gestes étudie HUM-005 et HUM-002 au LOD 2 avec les deux côtés, les feintes, plusieurs distances et trois défenses. Les rapports comptabilisent les écarts. Vérifier leurs colonnes d’anomalies même si le programme termine sans exception.
