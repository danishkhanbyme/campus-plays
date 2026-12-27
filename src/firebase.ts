import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCaVM-3qhe9DGrQgeJBO2MUm7n48FpRBp4",
  authDomain: "campus-blitz.firebaseapp.com",
  projectId: "campus-blitz",
  storageBucket: "campus-blitz.firebasestorage.app",
  messagingSenderId: "746302844028",
  appId: "1:746302844028:web:0ea51e6499a47031d96df9"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();