
// src/firebase.ts (or src/lib/firebase.ts)

// Firebase Core imports
import { initializeApp } from 'firebase/app';
import type { FirebaseApp } from 'firebase/app'; // Type-only import for FirebaseApp
import type { FirebaseOptions } from 'firebase/app'; // Type for your config object

// Import and export specific Firebase services you plan to use
// Use 'import type' for types, and regular 'import' for functions/values
import { getAuth } from 'firebase/auth';
import type { Auth } from 'firebase/auth';

import { getFirestore } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';

// import { getStorage } from 'firebase/storage';
// import type { Storage } from 'firebase/storage';

// If you enabled Google Analytics, uncomment and import:
// import { getAnalytics } from 'firebase/analytics';
// import type { Analytics } from 'firebase/analytics';

// Your web app's Firebase configuration (using environment variables is highly recommended)
 // For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig: FirebaseOptions = {
  apiKey: "AIzaSyBeZIGpenBwnZyt1U7HBfwupK9eS5tv8aw",
  authDomain: "crm-c-647ef.firebaseapp.com",
  projectId: "crm-c-647ef",
  storageBucket: "crm-c-647ef.firebasestorage.app",
  messagingSenderId: "956267302652",
  appId: "1:956267302652:web:7f807a9cc156307dbe5179",
  measurementId: "G-SBSTHCM0WL"
};

// Initialize Firebase App
const app: FirebaseApp = initializeApp(firebaseConfig);

// Initialize and export Firebase services
// This allows you to import `auth`, `db`, `storage` from './firebase'
export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
// export const storage: Storage = getStorage(app);

// If you enabled Analytics:
// export const analytics: Analytics = getAnalytics(app);

// Export the app instance itself if you need it elsewhere
export default app;