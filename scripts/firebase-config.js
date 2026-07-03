const firebaseConfig = {
  apiKey: "AIzaSyCznjlqSerpt_-4xQoY5709JiZ7G-PYM-A",
  authDomain: "favreci.firebaseapp.com",
  projectId: "favreci",
  messagingSenderId: "152922741185",
  appId: "1:152922741185:web:0c59e94b75f67905003740"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const recipesCollection = db.collection('recipes');
const usersCollection = db.collection('users');
