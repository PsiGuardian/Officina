# CONSOLIDATIO · OFFICINA 0.62.1

Deux branches divergentes sur six secondaires. Sur 28 entrées de différences, 18 avaient déjà la même empreinte. Les quatre autres branches secondaires étaient déjà intégrées.

Le registre [consolidatio-branches.json](consolidatio-branches.json) fixe la base, les têtes et les décisions. Chaque tête intégrée devient parent du commit de consolidation, avec main en premier parent. Aucun effacement de branche. La comparaison porte sur les différences depuis l’ancêtre commun. Le champ identical compte les objets déjà identiques à la base. Un fichier différent peut avoir évolué depuis le développement initial. La présence dans l’historique ne certifie pas chaque comportement ancien.

## PUGILATUS

- PERFECTIO IX retrouve le filtre des avis renseignés. Les doublons par geste et côté, avis vides, gestes obsolètes et avis d’un autre acteur sont exclus. GEOMETRIA X conserve les annotations par critère et son propre compteur.
- CORRECTIO XVI conserve le solveur GM3, ses transitions et son cache. Le test vérifie que les contacts à moins de 50 mm restent distincts des contacts accessibles pendant une transition. Aucune seconde copie du solveur.
- 44 tests avant et 45 après dans OFFICINA. Les 45 tests après intégration passent également dans Origins. Les suites couvrent PERFECTIO, FLUIDITAS, GEOMETRIA, RIGUEUR, REPERES, PROFILS et NEXUS. Les changements du carnet concernent la saisie et le chargement des avis, sans ajout dans la boucle de simulation.

Relancer avec `npm run test:consolidatio`. Les mesures en monde libre figurent dans le rapport homonyme d’Origins. Aucun GLB, matériau, son ou niveau de détail modifié.
