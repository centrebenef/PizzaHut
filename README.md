# Pizza Hut — boutique interactive

Prototype francophone responsive avec catalogue, recherche, filtres, fiches, configurateur 3D, promotions de démonstration, panier persistant, réception et espace client local.

## Démarrage

Python 3 est nécessaire pour le serveur local.

```powershell
python serve.py
```

Ouvrir http://127.0.0.1:8765. Les fichiers compilés sont inclus.

## Reconstruction du rendu

```powershell
python -m pip install ziglang Pillow
python build.py
```

Le programme C++ product.cpp construit les maillages. Le même code est compilé en WebAssembly pour WebGL 2 et en exécutable natif pour les aperçus PNG. Les paramètres de référence se trouvent dans views.json. Le rendu WebGL propose rotation, inclinaison, zoom et réinitialisation. Les flèches tournent la scène, Espace change son inclinaison et R la réinitialise. Un aperçu C++ est affiché en l’absence de WebGL 2. Les animations réduites sont respectées.

## Composition et ressources

La composition retenue place le texte à gauche et la photographie à droite sur ordinateur, puis empile les éléments sur mobile. Une composition centrée avec la photographie en fond intégral a été écartée car elle réduit la lisibilité du texte. Les couleurs de marque sont appliquées après ce choix.

Les photographies et le logo proviennent de pages officielles Pizza Hut. Les URL sont consignées dans sources.json. La photographie principale mesure 1900 × 1427 pixels. Les photographies de fiches issues de la page locale sont fournies en 354 × 177 pixels par la source. Les maillages et aperçus sont des illustrations procédurales et peuvent différer des produits photographiés. Les noms correspondent au catalogue américain consulté et la disponibilité dépend du lieu.

## Fonctionnement et limites

Les prix en euros, frais de livraison, suppléments et remises sont des valeurs de démonstration. La validation simule une commande et conserve son résumé dans le navigateur. Aucun paiement, compte distant, restaurant ou service de livraison réel n’est connecté. Les coordonnées et le panier sont stockés dans localStorage sur l’appareil.

## Vérifications

```powershell
python -m pip install playwright
# Avec le serveur local lancé et Microsoft Edge installé
python test_site.py
python test_accessibility.py
```

Les scripts vérifient le catalogue, les variantes, les suppléments, le panier après rechargement, la modification, la suppression, les promotions, la commande simulée, la navigation mobile, le clavier, l’historique et le repli sans WebGL 2. Les captures de vérification sont dans verification/. Les chemins Edge et l’URL du serveur peuvent être adaptés dans les scripts.
