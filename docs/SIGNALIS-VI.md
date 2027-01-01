# SIGNALIS VI · FLUIDITAS

Le registre FLU-01 à FLU-10 et les règles de conduite sont dans Origins. Le montage SIGNALIS contrôle douze fichiers par empreinte, dont la fonction de hachage déjà utilisée par Origins. La page urbis.html permet de tester une arrivée de secours immédiate, une rue sans feu et les charges de 2 500 et 5 000 véhicules.

## FLU-09 · Reproduction

Depuis OFFICINA avec Origins voisin ou OFFICINA_ORIGINS défini, lancer node --expose-gc tools/signalis-v.mjs --large. Le fichier signalis-vi.json conserve la version Node, l’identité du montage et les résultats. Après 80 pas de chauffe, comparer 60 pas sans puis avec index sur des états neufs, puis mesurer 600 pas indexés de 100 ms simulées. La trace cumule les positions et vitesses arrondies. Les compteurs et l’espacement minimal sont aussi comparés.

| Véhicules | Médiane par pas | P95 | Traversées du centre | Rouges franchis | Espacement minimal |
|---:|---:|---:|---:|---:|---:|
| 2 500 | 5,10 ms | 11,80 ms | 7 024 | 0 | 1,86 m |
| 5 000 | 19,07 ms | 35,20 ms | 14 069 | 0 | 1,86 m |

Quatre voitures par approche indépendante, recyclées après dégagement. La longueur de référence pour la mesure longitudinale est de 4,5 m. Le tas JavaScript est échantillonné tous les dix pas. Les durées sont des temps écoulés sur une exécution et varient selon la machine. Le banc couvre la régulation, l’approche et la reprise. Il exclut le calcul des itinéraires, la physique complète, le rendu et les flux transversaux. Les scénarios transversaux sont testés séparément.

## FLU-10 · Mesure en ville

Le profil de 180 images affiche des marqueurs instanciés. Pour mesurer le rendu réel, importer dans metria.html un rapport v3 du jeu en ville. Le panneau Rivage retient uniquement les échantillons 3D actifs, hors inspection, avec des feux chargés à proximité. Les temps GPU exigent un identifiant distinct et un chronomètre valide. Aucun GPU matériel disponible pendant cette campagne. Les compteurs de dessin et les FPS de la ville restent à relever sur appareil.
