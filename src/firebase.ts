// src/firebase.ts
import { initializeApp, type FirebaseApp } from 'firebase/app';
import type { FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

// Your web app's Firebase configuration
// IMPORTANT: You MUST replace these placeholder values with your actual Firebase config
const firebaseConfig: FirebaseOptions = {
   apiKey: "AIzaSyBeZIGpenBwnZyt1U7HBfwupK9eS5tv8aw",
  authDomain: "crm-c-647ef.firebaseapp.com",
  projectId: "crm-c-647ef",
  storageBucket: "crm-c-647ef.firebasestorage.app",
  messagingSenderId: "956267302652",
  appId: "1:956267302652:web:7f807a9cc156307dbe5179",
  measurementId: "G-SBSTHCM0WL"
};

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
// Initialize Firebase App
const app: FirebaseApp = initializeApp(firebaseConfig);

// Initialize and export Firebase services
export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
export const storage: FirebaseStorage = getStorage(app); // Ensure this is exported

export default app;




