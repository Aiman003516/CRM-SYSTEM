// Import the functions you need from the SDKs you need
// import { getAnalytics } from "firebase/analytics"; // Uncomment if you enabled Analytics
import { getAuth, signInWithCustomToken, signInAnonymously } from "firebase/auth"; // For Authentication
import { getFirestore } from "firebase/firestore"; // For Firestore Database
import { getStorage } from "firebase/storage"; // For Firebase Storage

import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBLqzuMRR5aNQWCWGc-wxaDEVbYXfbOLL0",
  authDomain: "accontingsystem-40699.firebaseapp.com",
  projectId: "accontingsystem-40699",
  storageBucket: "accontingsystem-40699.firebasestorage.app",
  messagingSenderId: "540162203859",
  appId: "1:540162203859:web:6925c243bc95bf67a37426",
  measurementId: "G-5VH36KB5H0"
};

// const ensureAuthReady = async () => {
//   if (initialAuthToken) {
//     try {
//       await signInWithCustomToken(auth, initialAuthToken);
//       console.log("Signed in with custom token from Canvas environment.");
//     } catch (error) {
//       console.error("Error signing in with custom token:", error);
//       // Fallback to anonymous sign-in if custom token fails
//       try {
//         await signInAnonymously(auth);
//         console.log("Signed in anonymously as custom token failed.");
//       } catch (anonError) {
//         console.error("Error signing in anonymously:", anonError);
//       }
//     }
//   } else {
//     // If no custom token is provided (e.g., local development), sign in anonymously
//     try {
//       await signInAnonymously(auth);
//       console.log("Signed in anonymously (no custom token provided).");
//     } catch (error) {
//       console.error("Error signing in anonymously:", error);
//     }
//   }
// };



// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
export { app, auth, db, storage, analytics,  };
// export{appId, ensureAuthReady}

// src/firebase.js


// IMPORTANT: Access the global variables provided by the Canvas environment
// These variables allow your app to connect to Firebase correctly within the preview.
// const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'; // Provided by Canvas
// const firebaseConfigFromCanvas = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null; // Provided by Canvas
// const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null; // Provided by Canvas


