EDG STUDIO — ATELIER DE COMMUNICATION
Version enrichie — Firebase Authentication + Firestore, sans Firebase Storage

FONCTIONNALITÉS
- Connexion et création de compte par Firebase Authentication (e-mail / mot de passe).
- Espace de travail privé par utilisateur.
- Sauvegarde automatique dans Firestore : pages, textes, thèmes, formats, légendes, hashtags et planning.
- Import de photos sans Firebase Storage : les images sont redimensionnées/compressées et conservées localement dans le navigateur.
- Formats Instagram : post vertical 1080 × 1350, carré 1080 × 1080, story/Reel 1080 × 1920.
- Formats Facebook : fil paysage 1200 × 630, carré 1200 × 1200, couverture 1640 × 624, couverture d’événement 1920 × 1005 et story 1080 × 1920.
- Formats complémentaires : flyer A4, document et diapositive 16:9.
- Carrousels multipages : ajouter, dupliquer, supprimer et réordonner les pages.
- Modèles de départ, neuf univers graphiques (républicain, environnement, éditorial, impact, minimal, méditerranéen, lavande, terracotta et monochrome), compositions, fonds et typographies.
- Champs dédiés aux identifiants @ Instagram et Facebook, ajoutés à la signature du visuel exporté.
- Légendes et hashtags modifiables, copie en un clic.
- Export PNG/JPEG d'une page ou ZIP de toutes les pages du carrousel.
- Calendrier mensuel avec ajout, modification et suppression des publications planifiées.
- Rappels navigateur jusqu'à 15 minutes avant l'heure prévue, si le site reste ouvert et notifications autorisées.
- Historique Annuler/Rétablir (jusqu'à 40 états).
- Bibliothèque de projets locaux : enregistrer plusieurs versions, rouvrir, supprimer, exporter/importer un fichier JSON.
- Publication sur les réseaux toujours manuelle. Aucune IA et aucune publication automatique.

INSTALLATION
1. Décompresser l'archive et déployer index.html, style.css et app.js ensemble.
2. Dans Firebase Authentication, activer le fournisseur Adresse e-mail / Mot de passe.
3. Ajouter le domaine exact du site dans Authentication > Settings > Authorized domains.
4. Créer/activer Firestore Database et publier firestore.rules.
5. AUCUN bucket Firebase Storage n'est nécessaire. Le fichier storage.rules peut être ignoré ou supprimé.
6. Ouvrir le site en HTTPS, créer un compte puis tester la sauvegarde et les exports.

PHOTOS ET STOCKAGE
Les photos importées ne quittent pas l'appareil : elles sont conservées dans le stockage local du navigateur. Elles ne sont donc pas partagées entre plusieurs appareils et peuvent être perdues si les données du navigateur sont effacées. Les projets JSON exportés servent à transférer les contenus textuels et la mise en page ; les photos doivent être réimportées sur un autre appareil.
Les projets sauvegardés dans la bibliothèque locale sont distincts du projet principal synchronisé dans Firestore.

CONFIGURATION FIREBASE
Le code utilise le projet edg-studio-6deaf et une configuration d'application Web précise. Tous les champs sont regroupés dans app.js. Si Firebase renvoie auth/api-key-not-valid, recopier la configuration complète depuis Firebase Console > Paramètres du projet > Vos applications > application Web utilisée. Ne pas mélanger apiKey et appId provenant de deux applications Web différentes.

RÈGLES ET LIMITES
Les règles Firestore limitent l'accès aux données au compte connecté propriétaire du dossier users/{uid}. Ne rendez pas les règles publiques.
Les rappels sont locaux : ils ne fonctionnent pas si le site est fermé ou si les notifications sont bloquées.
L'export ZIP utilise JSZip via CDN et nécessite une connexion Internet. L'activation des services Firebase, les règles et les restrictions de clé doivent être vérifiées dans la console du propriétaire.
