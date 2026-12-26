# LOKUP

Plateforme de découverte des commerces locaux. Site statique (HTML, CSS, JavaScript), sans installation.

## Mettre en ligne sur GitHub Pages

1. Décompressez le ZIP.
2. **Depuis un ordinateur** (nécessaire pour envoyer des dossiers), envoyez tout le contenu du ZIP à la racine de votre dépôt : `index.html` doit être à la racine et le dossier `assets/` doit rester un dossier (ne déposez pas seulement ce qu'il contient). Le site de GitHub limite l'envoi à 100 fichiers à la fois : faites-le en plusieurs fois, ou utilisez GitHub Desktop. Le fichier caché `.nojekyll` peut être omis.
3. Dépôt › Settings › Pages › « Deploy from a branch » › `main` / `(root)`.

Pour obtenir le `sitemap.xml` (référencement Google), lancez une fois sur un ordinateur avec Python :

    python3 outils/generer.py https://votre-pseudo.github.io/votre-depot/

## Accès de démonstration

Page `connexion/` : un bouton pour le client, un choix de commerce pour le commerçant, un bouton pour l'administrateur.

**Ces accès ne sont pas protégés.** N'importe quel visiteur peut ouvrir l'administration, mais ses modifications ne s'appliquent qu'à son propre navigateur. La vraie protection arrivera avec Supabase.

## Ajouter un vrai commerce

1. Administration › Commerces › Ajouter. Décochez « Fiche fictive de démonstration ».
2. Administration › Commerces › bouton « Médias » de la fiche : importez les photos.
3. Administration › Réglages › **Télécharger data.js**.
4. Sur GitHub, remplacez `assets/js/data.js` par ce fichier. La mise à jour prend une dizaine de minutes.

Faites ces étapes toujours depuis le même appareil et le même navigateur : les modifications non exportées restent là. Gardez chaque `data.js` comme sauvegarde.

Limitez-vous à quelques photos par commerce (le fichier grossit avec chaque image). Les vidéos importées ne sont pas publiées par ce moyen : elles attendent le stockage en ligne.

## Avant de présenter le site au public

- Supprimer ou dépublier les commerces de démonstration.
- Compléter les mentions légales, la confidentialité, les CGU et les CGV (Réglages › Pages légales). Les passages entre `[crochets]` sont à remplir et à faire valider.
- Renseigner l'e-mail et le téléphone de contact (Réglages).
- Fixer les tarifs (Abonnements).

## Ce qui est encore simulé

| Fonction | Aujourd'hui | Plus tard |
|---|---|---|
| Comptes et connexion | accès de démonstration | Supabase |
| Formulaires | enregistrés sur l'appareil du visiteur, e-mail proposé si une adresse de contact est renseignée | Supabase |
| Paiements | aucun | Stripe |
| Statistiques | chiffres fictifs, plus les clics de ce navigateur | Supabase |
| Photos et vidéos de démonstration | visuels générés, identifiés comme démo | vos propres médias |
| Carte | fond OpenStreetMap (conditions d'usage à respecter si le trafic augmente) | |

**Important :** tant que Supabase n'est pas branché, une demande de référencement envoyée par un commerçant ne vous parvient **que** s'il envoie l'e-mail proposé. Elle n'apparaît pas dans votre administration.

## Organisation

- `assets/js/data.js` : tout le contenu.
- `assets/js/core.js` : socle commun ; `public.js`, `client.js`, `pro.js`, `admin.js` : les quatre espaces.
- `assets/css/app.css` : l'apparence ; `assets/brand/` : logos ; `assets/fonts/` : polices.
- `assets/media/` : vos photos et vidéos (voir EMPLACEMENTS-MEDIAS.md).
- `assets/geo/communes.json` : liste des communes, remplie par `outils/communes.py` (facultatif).
- `outils/generer.py` : régénère les pages HTML (titres, descriptions, plan du site) et vérifie que tous les fichiers cités existent.
