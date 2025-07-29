// functions/src/index.ts
import * as admin from "firebase-admin";

// Initialize Firebase Admin ONCE for the entire project
admin.initializeApp();

// --- Import and Export all handler functions ---
// This "barrel" export style is clean and scalable.

export * from "./handlers/userHandlers";
export * from "./handlers/dashboardHandlers";
export * from "./handlers/aiHandlers";