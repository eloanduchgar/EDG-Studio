EDG STUDIO — VERSION DE BASE

Fichiers :
- index.html : structure de l'application
- style.css : interface et charte graphique
- app.js : authentification Firebase, stockage Firestore et outils de création

Mise en ligne :
1. Décompresser le ZIP.
2. Déposer les trois fichiers à la racine du dépôt GitHub Pages.
3. Dans Firebase Authentication, activer la méthode E-mail/Mot de passe.
4. Ajouter le domaine de votre site dans Authentication > Paramètres > Domaines autorisés.
5. Créer une base Firestore et appliquer les règles de sécurité adaptées (voir ci-dessous).

Règles Firestore minimales pour les publications personnelles :
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/posts/{postId} {
      allow read, create, update, delete:
        if request.auth != null && request.auth.uid == userId;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}

Important :
- La configuration Firebase est intégrée dans app.js et reprend la dernière configuration Web fournie.
- Si l'erreur API key invalide persiste, vérifier dans Firebase que apiKey et appId appartiennent bien à la même application Web.
- Les images sélectionnées sont utilisées localement pour l'export PNG ; elles ne sont pas envoyées dans Firestore ni synchronisées entre appareils.
- Les rappels fonctionnent uniquement lorsque le site reste ouvert.
- Les publications sur les réseaux sociaux restent manuelles. Aucun accès Instagram ni publication automatique.
- L'aide à la légende insère une trame fixe, sans intelligence artificielle.
