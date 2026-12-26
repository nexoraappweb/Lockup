# LOKUP : LOT 5, étape 2

## Tests au clic (Chromium, réseau externe bloqué : rien n’a été écrit dans Supabase)
| Résultat | Test | Détail |
|---|---|---|
| OK | menu mobile : ouverture | 15 liens |
| OK | menu mobile : fermeture Échap |  |
| OK | mega-menu : ouverture | 23 liens |
| OK | mega-menu : fermeture Échap |  |
| OK | logo vers accueil depuis page imbriquée | / |
| OK | recherche nom | « La Table du Coin » → 1 ['La Table du Coin'] |
| OK | recherche faute de frappe | « LaTable du Coin » → 1 ['La Table du Coin'] |
| OK | recherche métier | « pizza » → 1 ['Pizza Nonna'] |
| OK | recherche ville | « coiffeur Annecy » → 1 ['Studio Mèche'] |
| OK | recherche sans résultat | « zzzzqqqq » → 0 [] |
| OK | catégorie : liste | 1 |
| OK | formulaire contact : champs obligatoires |  |
| OK | formulaire contact : réaction à la validation | Demande enregistrée / Version de démonstration : elle est conservée sur cet appareil et visible dans l’admini |
| OK | formulaire lead : champs obligatoires |  |
| OK | formulaire lead : réaction à la validation | Demande enregistrée / Version de démonstration : elle est conservée sur cet appareil et visible dans l’admini |
| OK | formulaire signup : champs obligatoires |  |
| OK | formulaire signup : réaction à la validation | MT / Message de test assez long / Se déconnecter |
| OK | formulaire login-pro : réaction à la validation | Espace commerçant / Voir le site / LT |
| OK | mot de passe oublié : formulaire présent | Mot de passe oublié  Indiquez l’e-mail de votre compte : vous recevrez un lien pour choisi |
| OK | fiche : liens de contact réels | 5 réels, 1 de démonstration |
| OK | espace client : rubriques | 7 : accueil,profil,favoris,historique,adresses,notifications,preferences [] |
| OK | espace pro : rubriques | 16 : tableau,stats,fiche,logo,photos,videos,galerie,menu,produits,horaires,contacts,reseaux,promotions,abonnem |
| OK | espace admin : rubriques | 17 : tableau,commerces,clients,commercants,abonnements,demandes,contenus,pages,emplacements,medias,videos,prom |
| OK | emplacements : liste | 42 |
| OK | emplacements : chemin manquant signalé |  |
| OK | emplacements : import local étiqueté |  |
| OK | filtres Découvrir : Vérifiés | 3 sur 14 |
| OK | filtres Découvrir : Promotions | 5 sur 14 |
| OK | filtres Découvrir : Ouvert maintenant | 8 sur 14 |
| OK | filtres Découvrir : Lyon | 5 sur 14 |
| OK | filtres Découvrir : Vérifiés + Lyon | 1 sur 14 |
| OK | filtres Découvrir : Vérifiés + Promotions + Lyon | 1 sur 14 |
| OK | tri | 14 sur 14 |
| OK | tri distance | 14 sur 14 |
| OK | tri az | 14 sur 14 |
| OK | tri new | 14 sur 14 |
| OK | réinitialisation | 0 puis 14 |
| OK | FAQ | 5 questions |

Contrôle technique final :
```
66 pages 198 chargements 0 anomalies
```

## Inspection visuelle
Haut de 16 pages types à 390, 768 et 1280 px, sur captures. Les 66 pages n’ont pas été regardées une par une.
- Corrigé : tuiles sans visuel trop hautes sur mobile et tablette ; page Aide trop vide.
- À remplir par vous : la consigne « [Racontez ici…] » visible sur À propos, et l’e-mail officiel manquant sur Contact.
- Restant : grandes zones vides tant que les médias manquent ; pages de catégorie clairsemées avec peu de commerces.

## Corrections et ajouts
- Écran Admin > Emplacements médias (`assets/js/admin.js`).
- FAQ sur la page Aide (`assets/js/pages.js`).
- Tuiles sans visuel réduites (`assets/css/app.css`).

## Pages
Aucune page HTML créée. Aide complétée, vue Emplacements ajoutée à l’admin. Les sous-catégories sont des filtres dans les pages catégories, sans pages distinctes.

## Fonctionnalités
| Fonctionnalité | Page | Fonctionnement | Données locales | Supabase | État |
|---|---|---|---|---|---|
| Menu mobile, mega-menu, logo | Toutes | Navigation | Oui | Non | Fonctionnel et testé |
| Recherche Retrouver | Retrouver | Nom, métier, ville, faute de frappe | Oui | Non | Fonctionnel et testé |
| Filtres, tri, réinitialisation | Découvrir | Vérifiés, promotions, ouverture, ville | Oui | Non | Fonctionnel et testé |
| Emplacements médias | Admin | Liste, chemin ou import local | Oui | Non | Fonctionnel et testé |
| FAQ | Aide | Cinq questions | Non | Non | Fonctionnel et testé |
| Formulaires contact et partenaire | Contact, Partenaire | Contrôle et enregistrement sur l’appareil | Oui | Non | Fonctionnel et testé |
| Inscription et connexion | Connexion, Inscription | Accès de démonstration sans mot de passe | Oui | Code présent, non testé | Présent, partiel |
| Mot de passe oublié | Mot de passe oublié | Formulaire affiché | Oui | Code présent, non testé | Présent, partiel |
| Espace client | Client | 7 rubriques s’ouvrent, actions non testées | Oui | Non testé | Présent, partiel |
| Espace commerçant | Pro | 16 rubriques s’ouvrent, actions non testées | Oui | Code présent, non testé | Présent, partiel |
| Administration | Admin | 17 rubriques s’ouvrent, actions non testées | Oui | Code présent, non testé | Présent, partiel |
| Boutons de contact | Fiches | Liens présents, non cliqués | Oui | Non | Présent, partiel |
| Carte | Fiches | OpenStreetMap, non testée | Oui | Non | Présent, partiel |
| Photos et vidéos des commerçants | Pro | Restent dans le navigateur | Oui | Non | Présent, partiel |
| Synchronisation | Toutes | sync.js, non testée | Oui | Code présent | Présent, partiel |
| Envoi d’e-mails | Formulaires | Rien n’est envoyé | Non | Non | À développer |
| Stockage des médias en ligne | Admin, Pro | Supabase Storage | Non | Non | À développer |
| Authentification réelle de l’admin | Admin | Accès ouvert par un simple bouton | Non | Non | À développer |
| Paiement des abonnements | Pro | Stripe, hors périmètre | Non | Non | À développer |

## Poids
CSS 68 Ko, JavaScript 416 Ko, polices 151 Ko. Temps de chargement non mesuré.

## Reste à faire
- Priorité : protéger l’administration avant toute mise en ligne réelle.
- Tests au clic non faits : sous-catégories, fil d’Ariane, boutons de retour, pied de page (cibles vérifiées seulement), favoris, partage, filtres Livraison et Catégorie, modifications dans les trois espaces, carrousels, animations, réduction des animations.
- Design premium et animations : pas retravaillés à cette étape.
