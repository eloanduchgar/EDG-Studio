# EDG Studio

Application web privée pour préparer et organiser des contenus Instagram. Publication manuelle : l'application ne publie pas sur Instagram.

## Mise en route Firebase

1. Crée un projet indépendant dans https://console.firebase.google.com/ (ne réutilise pas Copotins).
2. La configuration de l'application Web EDG Studio est déjà intégrée dans `app.js`.
3. Dans Authentication > Sign-in method, active **E-mail/Mot de passe**.
4. Dans Firestore Database, crée une base en mode production.
5. Colle le contenu de `firebase.rules` dans l'onglet Rules de Firestore et publie les règles.
6. Dans Authentication > Settings > Authorized domains, vérifie que le domaine de ton site sera autorisé.

## Mise en ligne GitHub Pages

1. Crée un dépôt GitHub privé ou public selon ton choix. Attention : les fichiers frontend sont visibles si le dépôt est public.
2. Envoie `index.html`, `style.css`, `app.js`, `manifest.webmanifest` à la racine.
3. Dans Settings > Pages, choisis le déploiement depuis la branche `main`, dossier `/root`.
4. Ouvre l'URL GitHub Pages.

Important : les identifiants de configuration Firebase côté navigateur ne sont pas des mots de passe. La sécurité repose sur Authentication et les règles Firestore. Ne place jamais de clé privée, mot de passe de service ou jeton secret dans ce projet frontend.

## Limites des rappels

Les notifications du navigateur nécessitent l'autorisation de l'utilisateur et que le site reste ouvert. Sur iPhone, les notifications web nécessitent généralement l'ajout du site à l'écran d'accueil et les autorisations correspondantes. Pour des rappels fiables même lorsque le site est fermé, il faudra ajouter un service serveur / notifications push.

## Fonctionnalités incluses

- Connexion et création de compte par e-mail
- Données isolées par utilisateur dans Firestore
- Brouillons, publications programmées et publiées
- Calendrier mensuel
- Générateur de légende basé sur tes informations (à relire)
- Import de tes photos et composition automatique d'un visuel carré 1080 × 1080 exportable en PNG
 dans l'éditeur
- Aperçu graphique et charte visuelle
- Notifications de rappel lorsque l'application est ouverte


## Création de visuels

EDG Studio ne comporte aucune fonctionnalité d'intelligence artificielle. La composition est réalisée par des règles graphiques classiques : tu importes une photo, renseignes ton contenu et le site compose un visuel carré exportable en PNG. Les suggestions de légendes sont des modèles prédéfinis et ne reposent pas sur une IA.
