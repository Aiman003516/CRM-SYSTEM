// functions/src/index.ts
import { onCall, HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

admin.initializeApp();

// This function creates login-able users.
export const bulkAddUsers = onCall(
  { cors: ["http://localhost:5173", "https://crm-c-6d7ef.web.app"] },
  async (request) => {
    if (!request.auth) {
      logger.error("Function called while not authenticated.");
      throw new HttpsError("unauthenticated", "The function must be called while authenticated.");
    }

    const actorUid = request.auth.uid;
    const userDoc = await admin.firestore().collection("users").doc(actorUid).get();
    const userProfile = userDoc.data();

    if (!userProfile || !userProfile.firmId) {
      logger.error(`User profile or firmId not found for UID: ${actorUid}`);
      throw new HttpsError("failed-precondition", "User profile or firmId not found.");
    }

    const firmId = userProfile.firmId;
    const firmDoc = await admin.firestore().collection("firms").doc(firmId).get();
    const firmName = firmDoc.exists ? firmDoc.data()?.firmName : "Your Company";
    
    const usersToAdd: Array<{ [key: string]: any }> = request.data.users;

    if (!usersToAdd || !Array.isArray(usersToAdd)) {
      logger.error("Invalid argument: users array not provided.", { data: request.data });
      throw new HttpsError("invalid-argument", "The function must be called with an array of users.");
    }
    
    const productionUrl = "https://crm-c-6d7ef.web.app";
    const localUrl = "http://192.168.1.10:5173";
    const baseUrl = process.env.FUNCTIONS_EMULATOR === 'true' ? localUrl : productionUrl;
    const loginUrl = `${baseUrl}/login`;
    
    const results = [];
    const rolesCache: { [key: string]: string } = {};

    for (const user of usersToAdd) {
      const emailForAuth = user.email;
      try {
        // --- UPDATED: Destructure all known system fields ---
        const { 
            email, nameEn, nameAr, roleName,
            jobTitle, phone, startDate, nationalId,
            address, city, country, postalCode,
            emergencyContactName, emergencyContactPhone,
            bankName, iban, contractType, salary, notes,
            ...customFields 
        } = user;

        if (!email || !nameEn || !nameAr || !roleName) {
            throw new Error(`Missing required fields (email, nameEn, nameAr, roleName) for user data: ${JSON.stringify(user)}`);
        }

        let roleId = rolesCache[roleName];
        if (!roleId) {
          const rolesQuery = await admin.firestore().collection("roles").where("firmId", "==", firmId).where("name", "==", roleName).limit(1).get();
          if (rolesQuery.empty) { throw new Error(`Role '${roleName}' not found.`); }
          roleId = rolesQuery.docs[0].id;
          rolesCache[roleName] = roleId;
        }

        const tempPassword = Math.random().toString(36).slice(-8);
        const userRecord = await admin.auth().createUser({
          email: email,
          password: tempPassword,
          displayName: nameEn,
          emailVerified: false,
        });

        // --- UPDATED: Explicitly define all fields with null fallbacks ---
        const dataToSave = {
          // Required
          nameAr: nameAr, 
          nameEn: nameEn, 
          email: email, 
          firmId: firmId,
          roleId: roleId,
          status: "Pending",
          // Optional with fallbacks
          jobTitle: jobTitle || null,
          phone: phone || null,
          startDate: startDate || null,
          nationalId: nationalId || null,
          address: address || null,
          city: city || null,
          country: country || null,
          postalCode: postalCode || null,
          emergencyContactName: emergencyContactName || null,
          emergencyContactPhone: emergencyContactPhone || null,
          bankName: bankName || null,
          iban: iban || null,
          contractType: contractType || null,
          salary: salary || null,
          notes: notes || null,
          // All other fields from the CSV
          ...customFields,
        };

        await admin.firestore().collection("users").doc(userRecord.uid).set(dataToSave);

        await admin.firestore().collection("mail").add({
          to: email,
          template: { name: "user_invitation", data: { name: nameEn, firmName: firmName, loginUrl: loginUrl, email: email, password: tempPassword } },
        });

        results.push({ email: emailForAuth, status: "success" });
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
        logger.error(`Failed to process user ${emailForAuth}:`, error);
        results.push({ email: emailForAuth, status: "error", reason: errorMessage });
      }
    }
    return { results };
});