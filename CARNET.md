# Carnet d’expérience

**Question.** De combien le nombre moyen d’essais augmente-t-il quand on exige un caractère hexadécimal nul supplémentaire au début d’une empreinte SHA-256 ?

## Prévision

Une position hexadécimale admet 16 valeurs. Sous l’hypothèse que les empreintes des messages distincts se comportent comme des tirages uniformes et indépendants, la probabilité d’obtenir au moins `d` zéros en tête vaut `1 / 16^d`. Le nombre d’essais jusqu’au premier succès suit alors une loi géométrique de moyenne `16^d`. Le facteur attendu entre deux niveaux consécutifs vaut **16**.

## Protocole et provenance

La campagne a été exécutée par Codex le **8 décembre 2026**, sous **Linux x86-64 avec Node.js 24.22.3**. Le plan fixait dix séries, trois difficultés et dix recherches par difficulté dans chaque série. Les 300 recherches ont toutes été conservées.

Le défi de chaque recherche a la forme `reference-v1-S{serie}-D{zeros}-R{rang}`. Pour chaque valeur entière du nonce, le programme calcule le SHA-256 du texte UTF-8 formé de ce défi, d’un deux-points et du nonce en notation décimale. Il commence au nonce 0 et s’arrête au premier préfixe valide. Le nombre d’essais vaut donc le nonce gagnant plus un. Le premier défi de la campagne a réussi au nonce 0, soit en un essai.

## Résultats

| Zéros exigés | Recherches | Total des essais | Moyenne prévue | Moyenne mesurée | Maximum |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 100 | 1 695 | 16 | 16,95 | 76 |
| 2 | 100 | 26 561 | 256 | 265,61 | 1 399 |
| 3 | 100 | 413 024 | 4 096 | 4 130,24 | 16 894 |

Les 300 recherches ont demandé **441 280 hachages**. Le passage d’un à deux zéros a multiplié la moyenne par 15,67. Le passage de deux à trois zéros donne **4 130,24 / 265,61 = 15,55** après arrondi, soit un écart d’environ 2,8 % avec le facteur théorique. [Les 300 lignes du CSV](mesures-reference.csv)

![Moyenne cumulée à trois zéros. Elle vaut 3 426,2 essais après dix recherches et 4 130,24 après cent, pour une moyenne théorique de 4 096.](convergence.png)

Après dix recherches à trois zéros, la moyenne était de 3 426,2 essais. Après cinquante, elle était de 4 809,68. Après cent, elle atteint 4 130,24. L’ordre des recherches rend visible l’influence d’une recherche particulièrement longue sur la moyenne d’un petit échantillon.

## Une observation à vérifier

À trois zéros, le défi `reference-v1-S4-D3-R6` a nécessité **16 894 essais**, soit plus de quatre fois la moyenne théorique. Son premier nonce gagnant, `16893`, donne l’empreinte suivante.

```text
00086d8b2699f8f0d31ba9cf730e7c91968ee35d1744b265db84f83236d78a55
```

La médiane des 100 recherches à cette difficulté vaut **2 856,5** essais. Des recherches longues comme celle-ci tirent la moyenne vers le haut. Un nouvel ensemble de messages produirait un nouvel échantillon. Relancer les mêmes messages reproduit exactement l’échantillon publié.

## Vérification et limites

Un deuxième programme, écrit en Python, a recalculé les messages avec `hashlib.sha256`. Pour chacune des 300 lignes, il est reparti du nonce zéro, a retrouvé le premier succès et a vérifié l’empreinte et le nombre d’essais du CSV. Le contrôle a abouti pour les trois niveaux. [Vérificateur Python](verifier.py)

La campagne JavaScript a duré environ 27 secondes dans cet environnement. Les durées en millisecondes du CSV incluent l’exécution du programme et ses pauses de traitement. La comparaison scientifique du projet porte sur le nombre entier d’essais. L’expérience simplifie la preuve de travail à une cible lisible et à un seul calcul SHA-256 par tentative.
