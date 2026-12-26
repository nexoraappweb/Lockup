# LOKUP : rapport de fusion

## Différences entre les deux versions
La version « corrige » sert de base : elle reprend le code de la V10 lot 3 et y ajoute les styles des fiches commerces (lot 4), le filtre « En promotion », la modification des promotions, le comparatif des formules (admin), les sous-catégories, des titres d’accessibilité, les chemins de Retrouver sur les pages catégories, un générateur qui vérifie les fichiers et fonctionne sans domaine. Supabase et la synchronisation y sont toujours chargés. La V10 lot 3 n’apportait en plus que les médias de démonstration.

## Corrections faites ici
- Les références aux médias de démonstration sont ignorées : plus d’image cassée, un emplacement avec icône à la place.
- Le générateur ne réclame plus ces médias.
- La bibliothèque Supabase n’est plus insérée deux fois après un échec de chargement.

## Fichiers modifiés par rapport à « corrige »
- README.md
- assets/css/app.css
- assets/js/core.js
- assets/js/public.js
- assets/js/supabase.js
- outils/generer.py

## Fichiers différents de la V10 lot 3
- README.md
- assets/css/app.css
- assets/js/admin.js
- assets/js/core.js
- assets/js/find.js
- assets/js/pro.js
- assets/js/public.js
- assets/js/supabase.js
- categories/barbiers/index.html
- categories/beaute/index.html
- categories/boulangeries/index.html
- categories/coiffeurs/index.html
- categories/epiceries/index.html
- categories/fast-foods/index.html
- categories/food-trucks/index.html
- categories/garages/index.html
- categories/mode/index.html
- categories/pizzerias/index.html
- categories/restaurants/index.html
- categories/services/index.html
- categories/telephones/index.html
- outils/generer.py
- retrouver/index.html

## Pages
Aucune page créée : les deux versions avaient les mêmes 66 pages, et je n’ai pas ajouté de doublon. Pas de page /faq/ séparée. Pages corrigées : celles qui affichent des visuels, via les scripts et styles partagés.

- 404.html
- a-propos/index.html
- accessibilite/index.html
- admin/index.html
- aide/index.html
- categories/barbiers/index.html
- categories/beaute/index.html
- categories/boulangeries/index.html
- categories/coiffeurs/index.html
- categories/epiceries/index.html
- categories/fast-foods/index.html
- categories/food-trucks/index.html
- categories/garages/index.html
- categories/index.html
- categories/mode/index.html
- categories/pizzerias/index.html
- categories/restaurants/index.html
- categories/services/index.html
- categories/telephones/index.html
- cgu/index.html
- cgv-pro/index.html
- client/index.html
- comment-nous-classons/index.html
- commerce/index.html
- commerces/annecy/allo-mobile/index.html
- commerces/annecy/garage-des-alpes/index.html
- commerces/annecy/le-fournil-bleu/index.html
- commerces/annecy/primeur-du-marche/index.html
- commerces/grenoble/fusee-burger/index.html
- commerces/grenoble/institut-eclat/index.html
- commerces/grenoble/la-table-du-coin/index.html
- commerces/grenoble/le-camion-gourmand/index.html
- commerces/grenoble/studio-meche/index.html
- commerces/lyon/barbier-38/index.html
- commerces/lyon/cle-minute/index.html
- commerces/lyon/fil-coupe/index.html
- commerces/lyon/maison-levain/index.html
- commerces/lyon/pizza-nonna/index.html
- confidentialite/index.html
- connexion/index.html
- contact/index.html
- cookies/index.html
- decouvrir/index.html
- email-confirme/index.html
- index.html
- inscription/index.html
- maintenance/index.html
- mentions-legales/index.html
- merci/index.html
- mot-de-passe-oublie/index.html
- nouveau-mot-de-passe/index.html
- paiement-annule/index.html
- paiement-echoue/index.html
- paiement-reussi/index.html
- partenaire/index.html
- plan-du-site/index.html
- pro/index.html
- remboursement/index.html
- retrouver/index.html
- supprimer-mon-compte/index.html
- verifier-email/index.html
- videos/index.html
- villes/annecy/index.html
- villes/grenoble/index.html
- villes/index.html
- villes/lyon/index.html

## Fonctionnalités conservées (code présent, non testées une à une)
Recherche Retrouver tolérante aux fautes, filtres, catégories et villes, promotions, vérification, horaires, fiches, réseaux, produits et services, packs et quotas, sections administrables, menus.

## Tests Chromium (390, 768, 1280 px ; réseau externe bloqué ; la carte OpenStreetMap n’est donc pas testée)
Contrôlés : erreurs JS, réponses HTTP en erreur, images cassées, débordements, pages vides, scripts en double, liens internes (à 1280 px).
```
66 pages 198 chargements 0 anomalies
```

## Non fait ou restant
- Pas de test des clics : menus, formulaires, recherche, filtres, animations.
- Pas de relecture visuelle à l’œil.
- Connexion Supabase réelle et RLS non testées ; base distante non touchée.
- Les médias importés depuis l’interface restent dans le navigateur (IndexedDB) : les visiteurs ne les voient pas avant le stockage en ligne (LOT 5).
- Pas d’écran admin récapitulant les emplacements : voir EMPLACEMENTS-MEDIAS.md.
