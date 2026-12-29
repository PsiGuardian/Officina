# OFFICINA · ITERATIO I — session PEDILUDIUM native

Base Officina : `7ce1866f9ce8125c82a8a9dfcef2679d3edc80b5`. Base Origins d'essai : `9715e2b1914368f76854c8c4292d82a30f502ed00dc4c8d407fb783b616e0d8b`.

## Inventaire du laboratoire existant

- ACTUS : import GLB autonome (en-têtes, buffers, accesseurs, cycles, tailles, SHA-256), retrait d'une instance et des scénarios/cibles dépendants, export de scène et réimport vérifié. Exemple primitives, duplication, configuration d'actions, poses, animations. Le mode jouer utilise les proxies déclarés d'Officina et ne prétend pas réaliser toute la physique d'Origins.
- MORPHOS/HYDROS/COUPLING/ZETA : contrôles boîtes, portées, impact sphérique, appui, pas des scénarios et reconnaissance de formes, et rejeu par `replay.mjs`.
- SPECULUM : inspection anatomique, clips et distances locales ; PEDILUDIUM : commandes Origins et fixture terrain/ballon/avatar ; TECHNICA, CONTACTUS : essais de gestes articulés via les adaptateurs natifs ; ITERATION : copies isolées et campagne scripts. Import de scène ACTUS et export de session PEDILUDIUM restent deux contrats distincts.

## Session jouable

1. Démarrer Officina avec `OFFICINA_ORIGINS` pointant sur une installation complète d'Origins. Ouvrir PEDILUDIUM. L'avatar actif est lié à une session ; changer d'avatar démarre un nouvel essai.
2. Pause arrête l'envoi des pas (une requête déjà expédiée peut s'achever). **+1/60 s** transmet exactement un pas par le chemin habituel ; au besoin attendre la réponse native en cours. Les contrôles clavier/tactiles et les frappes restent inchangés. Une frappe en pause est une commande distincte à pas nul ; le numéro de séquence évite une double application même si le nombre de pas est inchangé.
3. **Exporter session** place le banc en pause et produit le journal JSON `officina-pediludium-session/1` : scène, avatar, SHA-256 des quatre modèles réellement sélectionnés, dt, versions des deux installations, commit et indicateur dirty lorsqu'un vrai dépôt Git local correspond à leur racine, empreinte SHA-256 de l'arbre de sources Origins (src, vendor/frameworks, frameworks, package.json), de l'adaptateur et du protocole Officina. Une copie sans Git porte des commits nuls ; aucun commit n'est emprunté à un dépôt parent. L'état final observé et le SHA du monde natif canonique (hors durée CPU) sont exportés, ainsi que caméra, suivi, repères et puissance de vue. Les contacts géométriques instantanés sont disponibles séparément dans **Exporter les mesures** et ne sont pas recalculés sans GLB.
4. **Ouvrir session** : contrôle strict de scène, modèle, empreintes, version, borne, séquence et commandes ; nouvelles primitives natives identiques, sans autre moteur ni cycle démographique. Relecture depuis le fixture initial, SHA du monde final et état observé comparés. La session active n'est remplacée qu'après succès. Un journal incohérent, périmé, fautif ou destiné à un autre avatar est refusé. Un changement de sources sur disque impose de redémarrer le serveur avant export ou import. Le banc revient en pause après reprise ; **Synchroniser** récupère l'état natif si une réponse réseau a été perdue.
5. Les 4 096 lots/21 600 pas sont une limite explicite (pas de troncature silencieuse) ; exporter et réinitialiser. Le serveur ne conserve que huit sessions locales, fichiers JSON de reprise limités à 1 Mio, requêtes de même origine. Une erreur native bloquante conserve index, tick, commande, texte d'erreur et identité; même sans snapshot valide le diagnostic est exportable et n'est pas réimporté comme réussite. Les mesures graphiques d'une pose doivent être rééchantillonnées après reprise; la phase exacte d'un mixer n'est pas reconstruite par le serveur.

## Qualification ciblée

```sh
OFFICINA_ORIGINS=/chemin/installation-origins node --test tests/session-replay.test.mjs tests/play.test.mjs tests/officina.test.mjs
OFFICINA_ORIGINS=/chemin/installation-origins node --test --test-name-pattern='Pediludium natif' tests/football-native.test.mjs
OFFICINA_ORIGINS=/chemin/installation-origins CHROMIUM_BIN=/chemin/chromium python3 tests/session_replay_browser.py
```

17 essais natifs réussis : cinq nouveaux contrôles, six play, cinq ACTUS et un PEDILUDIUM natif historique. Les ports Officina épinglés ont été rétablis dans une copie temporaire. Test nominal avec les véritables `driveStep` et `footballStep` d'Origins : 33 entrées, 91 pas à 1/60 s, deux commandes de frappe au même tick, empreinte mondiale exacte `4bb45493504d8beaac741861fff257d26cb82740179fd44827a0d837c794a930`. Reprise à 91 pas puis 92e pas identique, indépendamment de la durée CPU. L'empreinte des 169 fichiers Sources de la fermeture textuelle d'essai est `a51de425bb90c9d69f69bc0c2f81247ec016b7ebae85d522446f9c18e517d5f6`. Les fichiers GLB ne sont pas disponibles ; aucun commit n'a été inventé pour la copie sans Git. Les contrôles de provenance ont aussi utilisé un vrai dépôt Git local créé uniquement dans une fixture temporaire, avec commit vérifié et mutation dirty reconnue.

API réelle : pause et pas, refus d'une séquence obsolète, refus d'empreinte modèle sans mutation de session, export/import et poursuite. Le test Chromium utilise la page, les commandes et le serveur natifs de production ; seul l'initialiseur visuel est substitué par une fixture synthétique en raison de l'absence des GLB. Deux pas, export, troisième pas, reprise au deuxième, nouveau troisième, refus du modèle incompatible et synchronisation sans dérive ; aucun pageerror. L'ancien test HTTP nécessitant le GLB du terrain et un essai TECHNICA sur rig réel n'a pas été sélectionné. Les commandes de possession et de football sont les primitives du moteur natif, pas des approximations du banc ACTUS. Aucun rendu des vrais modèles, contact anatomique supplémentaire, jeu complet ou Android n'est prétendu.

