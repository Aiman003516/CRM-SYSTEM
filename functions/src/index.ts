// functions/src/index.ts (CORRECTED WITH CORS POLICY)

import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

admin.initializeApp();

// Helper to generate a random temporary password
const generateTempPassword = () => {
  return Math.random().toString(36).slice(-8);
};

// VVV--- THE FIX IS APPLIED HERE ---VVV
export const bulkAddUsers = onCall(
  // This 'cors' option tells your function which websites are allowed to call it.
  { cors: ["http://localhost:5173", "https://crm-c-6d7ef.web.app"] },

  async (request) => {
    // 1. Authentication & Authorization Check
    if (!request.auth) {
      logger.error("Function called while not authenticated.");
      throw new HttpsError(
        "unauthenticated",
        "The function must be called while authenticated."
      );
    }

    const actorUid = request.auth.uid;
    const userDoc = await admin.firestore().collection("users").doc(actorUid).get();
    const userProfile = userDoc.data();

    if (!userProfile || !userProfile.firmId) {
      logger.error(`User profile or firmId not found for UID: ${actorUid}`);
      throw new HttpsError(
        "failed-precondition",
        "User profile or firmId not found."
      );
    }

    const firmId = userProfile.firmId;
    const firmDoc = await admin.firestore().collection("firms").doc(firmId).get();
    
    const firmName = firmDoc.exists ? firmDoc.data()?.firmName : "Your Company";
    
    const usersToAdd: Array<{ nameAr: string, nameEn: string, email: string, roleName:string }> = request.data.users;

    if (!usersToAdd || !Array.isArray(usersToAdd)) {
      logger.error("Invalid argument: users array not provided.", { data: request.data });
      throw new HttpsError(
          "invalid-argument",
          "The function must be called with an array of users."
      );
    }
    
    const results = [];
    const rolesCache: { [key: string]: string } = {};

    for (const user of usersToAdd) {
      try {
        // 2. Find the Role ID from the Role Name
        let roleId = rolesCache[user.roleName];
        if (!roleId) {
          const rolesQuery = await admin.firestore().collection("roles")
              .where("firmId", "==", firmId)
              .where("name", "==", user.roleName)
              .limit(1).get();
              
          if (rolesQuery.empty) {
              throw new Error(`Role '${user.roleName}' not found.`);
          }
          roleId = rolesQuery.docs[0].id;
          rolesCache[user.roleName] = roleId;
        }

        // 3. Create Firebase Auth User
        const tempPassword = generateTempPassword();
        const userRecord = await admin.auth().createUser({
          email: user.email,
          password: tempPassword,
          displayName: user.nameEn,
          emailVerified: false,
        });

        // 4. Create Firestore User Document
        await admin.firestore().collection("users").doc(userRecord.uid).set({
          nameAr: user.nameAr,
          nameEn: user.nameEn,
          email: user.email,
          firmId: firmId,
          roleId: roleId,
          status: "Active",
          startDate: new Date().toISOString().split('T')[0],
          jobTitle: "Employee",
          phone: "",
        });

        // 5. Trigger Invitation Email (using Trigger Email Extension)
        await admin.firestore().collection("mail").add({
          to: user.email,
          template: {
            name: "user_invitation",
            data: {
              name: user.nameEn,
              firmName: firmName,
              loginUrl: "https://your-app-domain.com/login", // IMPORTANT: Remember to change this URL later
              email: user.email,
              password: tempPassword,
            },
          },
        });

        results.push({ email: user.email, status: "success" });
      } catch (error: any) {
        logger.error(`Failed to process user ${user.email}:`, error);
        results.push({ email: user.email, status: "error", reason: error.message });
      }
    }

    return { results };
});