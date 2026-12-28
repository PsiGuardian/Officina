# OFFICINA 0.8.0 · Développer sur un cas isolé

La boucle de travail garde en mémoire la banque de clips et les deux avatars d’Origins. Elle importe directement les modules en cours d’édition. Le calcul du ballon reste dans Origins et HYDROS. Aucun serveur, monde peuplé, texture ou nouvel export GLB n’est nécessaire.

## Démarrer depuis le dossier OFFICINA

Commandes Bash testées sous Linux avec Node.js 24.24.0, Git et npm. Les dépôts sont ici voisins. Adapter le chemin du premier argument à l’installation locale. Le répertoire de travail doit être neuf.

```bash
npm run dev -- ../arkhe-origins --init ../essai-pied
npm run dev -- ../arkhe-origins --work ../essai-pied --watch
```

Modifier dans `../essai-pied/src` les fichiers `football-boots.js` ou `football-presentation.js`. Le premier décrit comment viser le contact à partir de la chaussure déformée. Le second place la chaîne hanche, genou, cheville et orteils. Le chargement des modules conserve leurs imports relatifs vers Origins. Exécuter uniquement des sources locales de confiance.

À chaque sauvegarde, OFFICINA attend 60 ms pour regrouper les écritures, recharge les deux modules ensemble puis compare chaque pose à la référence initiale. Un échec de syntaxe laisse la surveillance active. Des écritures identiques sont ignorées. Utiliser Ctrl+C pour arrêter. La session se ferme après 64 variantes pour limiter le cache des modules. Relancer si les GLB, les sources autres que les deux modules ou les dépendances changent. La session fige ces entrées.

L’option `--work` est facultative pour tester directement le dossier du jeu. Sans elle, les mesures portent sur les sources d’Origins. En mode surveillance, la référence est alors l’état de ces sources au démarrage.

## Vérification et transfert

```bash
npm run dev -- ../arkhe-origins --work ../essai-pied --full --report ../mesures.json
npm run dev -- ../arkhe-origins --work ../essai-pied --patch ../essai-pied.patch
git -C ../arkhe-origins apply --check ../essai-pied.patch
git -C ../arkhe-origins apply ../essai-pied.patch
npm run verify -- ../arkhe-origins football
```

L’export refait le parcours complet, rejette la perte d’une pose jusque-là valide, vérifie les empreintes des deux fichiers de départ, relit la variante et contrôle le patch avec Git. Il ne modifie aucun fichier du jeu. Les sorties JSON et patch sont créées sans écrasement. Le patch comprend seulement les modules édités. Après vérification dans le jeu, actualiser les manifestes de distribution pour la publication. Le fichier `base.sha256` est l’empreinte des deux textes de départ sérialisés ensemble, indépendamment du reste du dépôt.

Le JSON précise le périmètre, la version de Node, les versions des deux applications, les empreintes des sources et des GLB, les résultats des tirs et les cas refusés. Les champs `head` identifient le dernier commit de chaque dépôt accessible localement. Une copie sans historique donne `null`. Les empreintes identifient les variantes non commitées. Une erreur de chargement ou une assertion fatale peut interrompre le calcul avant l’écriture du rapport.

## Ce que couvre le banc

| Mode | Travail exécuté |
| --- | --- |
| Par défaut | 82 poses, dont les 18 refus historiques, leurs cas symétriques et des témoins des deux pieds |
| `--full` | 960 poses et 4 tirs de 48 échantillons, avec les deux avatars |
| `--watch --full` | Même contrôle complet à chaque sauvegarde |
| `--bench` | Une paire de chauffe puis sept paires ciblées et complètes alternées, médianes séparées |
| `--patch fichier` | Contrôle complet et production d’un diff compatible avec la base locale |

Le banc conserve les 16 phases successives de calcul des appuis, même quand seules certaines poses sont mesurées. Chaque variante recrée l’état d’appui et restaure les transformations squelettiques. Le même sommet déformé sert au calcul de la distance radiale et de la proximité du contact. Le test d’intégration vérifie l’égalité exacte entre les 82 lignes ciblées et leurs homologues du parcours complet. Une correction admise doit rester sous 5 mm d’écart radial et sous 25 mm du point de contact. Le contrôle de l’extérieur vérifie le côté du sommet le plus proche par rapport à l’axe cheville–orteils projeté au sol.

Les deux refus de sprint connus sont suivis par identifiant de modèle, clip, phase, geste et côté. La disparition d’un refus est admise. Tout nouveau refus déclenche l’échec du test de régression. L’essai des phases isolées ne couvre ni les transitions continues en match ni le rendu WebGL.

Depuis NATURALITAS, le replay appelle l'adaptateur de locomotion d'Origins lorsque celui-ci est présent, avant les mesures. Le mode historique de sport est utilisé sur les anciens dépôts qui le distinguent. À partir de DUELLUM XVI ANATOMIA, un seul profil natif est utilisé sur et hors du terrain ; le test exige alors 960/960 poses admises. Aucun changement de GLB ni de moteur de contact dans OFFICINA. Le rechargement à chaud reste limité aux deux modules de présentation de contact ; relancer l'atelier si la banque ou l'adaptateur de locomotion change.

## Regrouper les vérifications

```bash
npm run verify -- ../arkhe-origins football vetements marche faune performances
```

Choisir un ou plusieurs groupes. Par défaut, seul le football est exécuté. Chaque fichier de test est lancé une fois par dépôt avec les chemins des ressources renseignés. Les tests de la faune qui nécessitent les modèles privés gardent leurs conditions de disponibilité. Vérifier le nombre de tests ignorés sur chaque machine.

| Groupe | Portée des essais ciblés |
| --- | --- |
| football | Commandes, dynamique, contacts, poses, école et matchs |
| vetements | Vêtements, corps, transfert du squelette et comparaison des mesures textiles |
| marche | Appuis, clips et comparaison des traces de talons |
| faune | Huit fichiers couvrant notamment les besoins, les interactions et les animations |
| performances | Instrumentation METRIA et accès aux capacités des bibliothèques |

Le rechargement à chaud concerne les deux modules footballistiques. Les cinq groupes utilisent les tests existants dans des processus séparés. Une campagne ciblée réussie ne valide pas les performances sur GPU ou Android.
