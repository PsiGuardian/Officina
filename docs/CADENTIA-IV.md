# OFFICINA 0.16.0 · CADENTIA IV

Le banc AEQUILIBRIUM antérieur utilisait volontairement la référence GRESSUS (cadence 2,4 à 3,3 m/s prescrits), contrairement à la marche historique Origins. Le mode **Historique Origins**, désormais par défaut, appelle le port partagé `ordinaryHumanGaitRate` (sans allocation, même arithmétique qu'ANIMATIO, adulte nominal, 0,99/1,98/3,3 m/s prescrits). Les clips natifs Walk/Formal restent sélectionnés ; aucun jogging ralenti n'est substitué à la marche. Le mode Rail GRESSUS demeure accessible, identifié comme stress test. Pas de nouvelle physique. Le mode historique utilise la cadence instantanée du port, sans reproduire la vitesse filtrée, les admissions de terrain ni le lissage du renderer. Le sprint optionnel conserve `calibratedGait` quand disponible.

Le rapport `officina-aequilibrium/2` encode le régime et cadence instantanée/source, modèles, sources et port de cadence commun actuel. Il est recalculé au chargement ; les rapports v1 requièrent Officina 0.15.0 et les sources correspondantes. Un dépôt sans port historique ne déclenche pas de substitution silencieuse. Les courbes ont désormais une échelle en mm/échantillon déterminée par les valeurs réelles (pas de plateau artificiel à 33 mm) ; absences hors paires comparables conservées, pose courante distincte du parcours mesuré.

## Qualification isolée

Vrai Chromium 158, ANGLE/SwiftShader, page SPECULUM et routes réelles dans serveur de qualification isolé, deux GLB stock M/F et banque UAL authentifiés, candidat de présentation CADENTIA. 6/6 Node (AEQUILIBRIUM et PENETRATIO), 6 essais × 101 échantillons, 62 paires constantes/essai, export/recalcul avec empreinte finale identique `ee0cec994d39e03a0dbd815690441e6ad633d58d333f283f76a9237bf91287d7`, aucune erreur imprévue. Capture profil inspectée : échelle F 0–101,2 mm/échantillon à 3,3 m/s et tracé réel, pas une pose de parcours animée.

| Prescrit m/s | Clip F/M | Rate historique | Fréquence cycle mesurée Hz |
|---:|---|---:|---:|
| 0,99 | Walk_Formal_Loop / Walk_Loop | 0,45 | 0,3375 |
| 1,98 | idem | 0,90 | 0,6750 |
| 3,30 | idem | 1,50 | 1,1250 |

Poids effectifs total 1, arrêt et reprise, bassin avant/après correction invariant. Distance intégrée identique F/M 2,4508 / 4,9016 / 8,1693 m. À 3,3 m/s, **aucune paire de talons verrouillés** sur ce banc 30 Hz : glissement en appui visuel F 5,305→5,309 m, M 4,680→4,690 m cumulés. C'est un défaut résiduel constaté sur cette trajectoire prescrite et ces poses, pas une preuve de régression du renderer entier. La correction native CADENTIA se limite à l'invariance de seuil à faible vitesse ; aucun changement de la cadence historique, des limites, des clips sportifs ou de la physique. Banc de six essais 1,62–2,44 s CPU indicatif sur machine partagée ; pas FPS matériel. Les ressources et captures privées ne sont pas redistribuées.

Test : `OFFICINA_ORIGINS=/chemin/origins CADENTIA_CAPTURE_DIR=/dossier/prive CHROMIUM_BIN=/chemin/chromium python tests/cadentia_browser.py` (le test de comparaison de provenance sollicite également deux montages, voir paramètres PENETRATIO). Le serveur de qualification peut omettre les services de jeu non concernés avec `PENETRATIO_FIXTURE_SERVER=1`.
