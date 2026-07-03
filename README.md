# FavRecipe

A modern recipe-sharing web app built with HTML, CSS, JavaScript, and Firebase.

## Features

- Email/password authentication with verification and password reset
- Recipe publishing stored directly in Firestore
- Like and save/bookmark interactions
- Responsive Pinterest-inspired recipe grid
- User dashboard with uploaded and saved recipes
- Recipe details page with comments
- Clean dark UI with vibrant accent colors

## Project Structure

- `index.html` - landing page with search and featured recipes
- `login.html` - login form
- `signup.html` - registration form
- `forgot.html` - password reset page
- `dashboard.html` - authenticated user dashboard
- `upload.html` - recipe upload form
- `recipe.html` - recipe detail page
- `styles/style.css` - layout, cards, responsive styling
- `scripts/firebase-config.js` - Firebase initialization placeholder
- `scripts/auth.js` - authentication flows and route guards
- `scripts/recipes.js` - recipe loading, upload, like/save, comments
- `scripts/ui.js` - reusable UI utilities and mobile menu
- `firebase.rules` - starter Firestore security rules
- `firebase.json` - Firebase Hosting config
- `.firebaserc` - project alias placeholder

## Firebase Setup

1. Create a Firebase project at https://console.firebase.google.com.
2. Enable Authentication -> Email/Password.
3. Add a Web App and copy the Firebase config values.
4. Enable Firestore and create the database in production or test mode.

### Add config

Open `scripts/firebase-config.js` and replace the placeholder values with your Firebase app credentials:

```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

## Running Locally

This project is pure static HTML/CSS/JS, so you can run it with any local web server.

### Option 1: Live Server extension

Use VS Code Live Server or another static server to preview locally.

### Option 2: Simple Python server

```powershell
python -m http.server 5500
```

Then open `http://localhost:5500`.

## Firebase Deployment

Install the Firebase CLI if you haven't already:

```powershell
npm install -g firebase-tools
firebase login
firebase init
```

Choose Hosting and Firestore rules when prompted. Use `public` folder as `.` if asked.

Deploy:

```powershell
firebase deploy
```

## Firebase Security Rules

The starter rules are in `firebase.rules`.

- Firestore protects recipe creation and updates by verified users.

Review these rules and adjust them for production workflows.

## Notes

- The app uses Firebase compatibility SDK for easy integration.
- The recipe search is client-side against loaded results.
- The UI is designed for responsive desktop and mobile.

## Next Improvements

- Add a ratings system
- Add infinite scroll to the recipe feed
- Add recipe editing and deletion controls
- Add a dedicated favorites page
- Add richer search with Algolia or Firestore indexes

Enjoy building your portfolio-ready recipe platform!
