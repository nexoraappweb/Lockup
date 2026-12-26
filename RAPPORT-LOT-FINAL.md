# LOKUP, lot final : corrections et tests

## Défauts trouvés et corrigés
- Cartes déplaçables verticalement : piste défilable en hauteur et animations d’entrée sur les cartes. Piste verrouillée à l’horizontale.
- Glissement saccadé à la souris : réécrit (seuil, alignement progressif sur une carte, durée unique de 520 ms, retour au début).
- Diaporama d’accueil : zoom qui continuait, remplacé par un fondu.
- Catégories : hauteur forcée des tuiles qui sortait les titres du cadre.
- Médias vides : fond de remplacement.
- Vidéos : nouvelle page sans contenu.
- Blocs invisibles avant défilement : apparition anticipée et secours après 2,5 s.

## Fichiers modifiés
assets/css/app.css, assets/js/core.js, assets/js/public.js

## Tests
- 198 chargements (66 pages à 390, 768 et 1280 px) : aucune erreur JavaScript, aucun fichier local manquant, aucun débordement horizontal. Les services externes étaient bloqués.
- Carrousels de l’accueil et de Découvrir : flèche « Suivant » et glissement à la souris réussis aux 3 largeurs, sans déplacement vertical.

## Deuxième passe
Corrigé : ligne barrant les numéros des étapes, icônes de remplacement sous le texte (catégories, étapes partenaire, bannières), titres inversés du mega-menu, bouton de réinitialisation des filtres ajouté sur Découvrir.

Testé : 115 clics de boutons sur 14 pages sans erreur JavaScript (un bouton Favori hors écran non cliqué) ; 128 liens internes sans cassure ; glissement au doigt émulé, défilement vertical de la page, Précédent, pause au survol et reprise ; recherche, filtre, tri, réinitialisation ; menu mobile et mega-menu ; formulaire Contact (indique que la demande n’est pas transmise).

## Non testé ou incomplet
- Vrai téléphone et Safari iOS.
- Parcours connectés des espaces client, commerçant et administrateur, inscription et connexion (Supabase inaccessible ici).
- Stripe non branché, envoi des formulaires non opérationnel.
- L’inspection visuelle a porté sur les pages principales, pas sur les 66.

## Fiches commerçant
Une devanture par pack quand aucune photo n’est publiée (vitrine éclairée Premium, auvent Business, plaque Starter), animations d’entrée, onglet de section actif. Fichiers : app.css, public.js.
