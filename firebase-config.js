import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getDatabase, ref, set, push, onValue, query, orderByChild, equalTo, get, child, update, remove } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyBHnae2lJXPoaGwD3yC4f0AOTo0osOE00w",
    authDomain: "power-81d5e.firebaseapp.com",
    databaseURL: "https://power-81d5e-default-rtdb.firebaseio.com",
    projectId: "power-81d5e",
    storageBucket: "power-81d5e.firebasestorage.app",
    messagingSenderId: "1012873005832",
    appId: "1:1012873005832:web:596e4fc5232f84d6f93abd"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

export { app, auth, db, ref, set, push, onValue, query, orderByChild, equalTo, get, child, update, remove };
