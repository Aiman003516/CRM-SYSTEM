// functions/src/index.ts
import * as admin from "firebase-admin";
import { setGlobalOptions } from "firebase-functions/v2";

// Set a longer timeout for all functions
setGlobalOptions({ timeoutSeconds: 300, memory: "1GiB" });


// Initialize Firebase Admin ONCE for the entire project
admin.initializeApp();

// --- Import and Export all handler functions ---
// This "barrel" export style is clean and scalable.

export * from "./handlers/userHandlers";
export * from "./handlers/dashboardHandlers";
export * from "./handlers/aiHandlers";


