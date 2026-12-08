# Un zéro de plus

Combien de tentatives faut-il pour obtenir un zéro de plus au début d’une empreinte SHA-256 ? Ce laboratoire web compare une prévision mathématique à 300 recherches réellement exécutées. Passer de deux à trois zéros a multiplié le nombre moyen d’essais par **15,55**. Le modèle prévoit un facteur **16**.

| Zéros exigés | Recherches | Moyenne prévue | Moyenne mesurée | Maximum observé |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 100 | 16 | 16,95 | 76 |
| 2 | 100 | 256 | 265,61 | 1 399 |
| 3 | 100 | 4 096 | 4 130,24 | 16 894 |

Les trois dernières colonnes s’expriment en essais par recherche. Les valeurs mesurées proviennent d’une campagne exécutée sous Node.js avec le même moteur de hachage que la démo. [Données brutes](mesures-reference.csv) · [Carnet d’expérience](CARNET.md)

## Voir l’expérience

La page `index.html` s’ouvre dans un navigateur récent. Elle présente la campagne dès l’ouverture. Le compteur permet de comparer deux messages. Par exemple, `labo:533` commence après hachage par `be474e5a`, tandis que `labo:534` donne `00d653c8`. Revenir au même message redonne exactement la même empreinte.

Le bouton **Lancer la série** génère ensuite de nouveaux défis sur l’appareil du visiteur. Les moyennes et les maxima de cette session apparaissent dans leur propre tableau. Un export CSV conserve les recherches des séries terminées. Si le navigateur demande une origine sécurisée, le projet peut être servi en local avec Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

La page est alors disponible à l’adresse <http://127.0.0.1:8000>. Le même dossier peut être servi tel quel par GitHub Pages.

## Reproduire et vérifier

Les défis de la campagne publiée sont fixés à l’avance. Le logiciel essaie successivement les compteurs entiers à partir de zéro. Une exécution avec les mêmes défis retrouve les mêmes compteurs, empreintes et nombres d’essais. La durée dépend de la machine.

```sh
python3 verifier.py
node campagne.cjs ./reproduction
python3 verifier.py ./reproduction/mesures-reference.csv
```

Le contrôle Python utilise la bibliothèque standard. La deuxième commande utilise Node.js 22 ou plus récent et écrit ses deux sorties dans un **nouveau dossier**. [Moteur JavaScript](moteur.js) · [Script de la campagne](campagne.cjs) · [Vérificateur indépendant](verifier.py)

## Réalisation

Le commanditaire a indiqué son intérêt pour le développement web et les cryptomonnaies. Codex, assistant d’intelligence artificielle, a proposé cette expérience, écrit l’application, exécuté les mesures et rédigé l’analyse. [Présentation courte du projet](GUIDE.md)

## Références

- La section 4 présente le principe de faire varier un compteur pour chercher une preuve de travail. [Livre blanc de Bitcoin](https://bitcoin.org/bitcoin.pdf#page=3)
- Le navigateur calcule l’empreinte à l’aide de l’API Web Crypto. [Documentation de SubtleCrypto.digest()](https://developer.mozilla.org/fr/docs/Web/API/SubtleCrypto/digest)
