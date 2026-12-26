# LOKUP — Lot 5, étape 3

## Corrections
- Administration : accès de démo supprimé, fermée par défaut, ouverte seulement après vérification du compte par Supabase (`lk_admins`).
- Démos client et commerçant supprimées, remplacées par les comptes en ligne. Lien Administration retiré du pied de page. La déconnexion ferme aussi la session Supabase.
- À propos : nouveau texte, sans consigne provisoire.
- Contact : adresse dans `window.LK_CONFIG` (début de `assets/js/data.js`) ; aucun mailto si vide ; plus d’annonce d’envoi.

## État de la sécurité admin
- Vérifié avec un Supabase SIMULÉ : sans session, commerçant, client = fermé ; admin = ouvert.
- NON vérifié sur votre vrai projet. Le verrou JavaScript ne masque que l’interface : la protection des données vient des politiques RLS de `supabase-sync.sql`.
- À faire : exécuter ce script, y mettre votre e-mail à la place de VOTRE_EMAIL (compte créé au préalable), puis tester avec un compte non admin.
- `supabase-comptes.sql` reçu et vérifié (voir Droits commerçants).
- Le garde de l’espace commerçant reste local (modifiable dans son propre navigateur).

## Droits commerçants
- Lecture du SQL (non exécuté) : un commerçant écrit seulement la vitrine des fiches que vous lui attribuez ; aucune règle ne lui permet de s’en attribuer, de devenir admin, de modifier le contenu du site ou le stockage.
- Corrigé : une vitrine mal formée cassait la fiche (reproduit en simulation) ; `online.js` filtre maintenant les formats.
- Ajouté au SQL : date fixée par le serveur, données obligatoirement en objet, modération par l’admin (sans bouton dans l’interface).
- Restant : la vitrine écrase vos corrections admin sur ses champs ; les quotas des formules ne sont pas vérifiés par le serveur ; les photos ajoutées par un commerçant ne sont pas publiées.

## Tests fonctionnels
| Élément | État |
|---|---|
| Verrou admin | Fonctionnel en simulation |
| Liens du pied de page | Cibles présentes |
| Emplacements médias | 42 comptés ; remplacement local seulement |
| Formulaires | Partiels : enregistrés sur l’appareil, aucun envoi |
| Connexion client / commerçant, déconnexion | Code présent, non testé |
| Réseaux sociaux des fiches de démo | Visuels |
| Recherche, filtres, sous-catégories, carrousels, retours arrière, contacts, erreurs | Non retestés |

## Inspection visuelle
- 66 pages à 390, 768 et 1280 px, contrôle AUTOMATIQUE : débordement, images, texte provisoire, erreurs JS. Aucun débordement ni erreur détecté.
- Images signalées : tuiles de carte bloquées hors réseau (17 fiches). `pro/` à 390 px : très peu de texte (écran non inspecté).
- Contrôle à l’œil : À propos, Contact, Connexion, Admin à 390 px uniquement.

## Restant
- Design et animations (point 6) non retravaillés.
- Les photos de démonstration ne sont pas dans l’archive (pictogrammes à la place).
- E-mail officiel, nom de domaine, mentions légales entre crochets.
- Deux schémas Supabase coexistent (`lk_*` et `profiles`/`shops`) : en choisir un avant la migration.

## Encore local
Favoris, historique, avis, demandes, inscriptions locales, médias importés, formules (Stripe non branché), statistiques.

## Pages contrôlées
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
