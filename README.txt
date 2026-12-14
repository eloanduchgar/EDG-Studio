EDG STUDIO — ATELIER DE COMMUNICATION
Version finalisée — Firebase + création graphique

FONCTIONNALITÉS
- Connexion et création de compte par Firebase Authentication (e-mail / mot de passe).
- Espace de travail privé par utilisateur.
- Sauvegarde automatique dans Firestore : pages, textes, thèmes, formats, légendes, hashtags et planning.
- Import de photos personnelles dans Firebase Storage (10 Mo maximum, images uniquement).
- Création de publications Instagram verticales (1080 × 1350), carrées (1080 × 1080), stories / couvertures de Reels (1080 × 1920).
- Formats supplémentaires : flyer A4/A5, document et diapositive 16:9.
- Pages multiples pour carrousels : ajouter, dupliquer, supprimer, réordonner.
- Modèles prédéfinis, quatre univers graphiques, quatre compositions, quatre fonds et quatre typographies.
- Légende et hashtags éditables, avec bouton de copie.
- Export PNG ou JPEG d'une page ; export ZIP de toutes les pages en mode carrousel.
- Calendrier mensuel, planification, modification et suppression des contenus prévus.
- Rappels navigateur jusqu'à 15 minutes avant l'heure prévue, si le site reste ouvert et si les notifications sont autorisées.
- Publication Instagram toujours manuelle. Aucune IA et aucune publication automatique.

INSTALLATION
1. Décompresser l'archive.
2. Déployer index.html, style.css et app.js ensemble à la racine du site (GitHub Pages ou autre hébergement HTTPS).
3. Dans Firebase Authentication, activer le fournisseur « Adresse e-mail / Mot de passe ».
4. Dans Authentication > Settings > Authorized domains, ajouter le domaine exact du site.
5. Créer/activer Firestore Database et publier firestore.rules.
6. Activer Firebase Storage et publier storage.rules.
7. Ouvrir le site en HTTPS, créer un compte puis tester la sauvegarde, l'import photo et les exports.

CONFIGURATION FIREBASE
Le code utilise le projet edg-studio-6deaf et une configuration d'application Web précise. Tous les champs sont regroupés dans app.js. Si Firebase renvoie auth/api-key-not-valid, recopier la configuration complète depuis Firebase Console > Paramètres du projet > Vos applications > application Web utilisée. Ne pas mélanger apiKey et appId provenant de deux applications Web différentes. Vérifier également les restrictions de la clé API et les domaines autorisés.

RÈGLES ET CONFIDENTIALITÉ
Les règles Firestore et Storage limitent les accès aux données et images au compte connecté propriétaire du dossier users/{uid}. Ne rendez pas les règles publiques.
Les clés Firebase Web ne sont pas des mots de passe ; la protection des données repose aussi sur les règles Firebase et les domaines autorisés.

LIMITES À CONNAÎTRE
- Les rappels sont des notifications locales du navigateur : ils ne fonctionnent pas si le site est fermé, si l'appareil est éteint ou si les notifications sont bloquées.
- Le site ne publie pas directement sur Instagram ; les exports sont à publier manuellement.
- Les exports de carrousel utilisent JSZip via CDN : connexion Internet requise.
- L'activation des services Firebase, les règles et les restrictions de clé doivent être vérifiées dans la console du propriétaire. Le code seul ne peut pas les activer à distance.
