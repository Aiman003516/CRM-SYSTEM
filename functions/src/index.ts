// functions/src/index.ts
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated, onDocumentDeleted, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

// ===================================================================
// EXISTING FUNCTION (UNCHANGED)
// ===================================================================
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
        
        const dataToSave = {
          nameAr: nameAr, 
          nameEn: nameEn, 
          email: email, 
          firmId: firmId,
          roleId: roleId,
          status: "Pending",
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


// ===================================================================
// HYBRID DASHBOARD FUNCTIONS (INSTANT TRIGGERS + SCHEDULED REPORTS)
// ===================================================================

const getOrCreateStatsDoc = async (
  transaction: admin.firestore.Transaction,
  firmId: string
): Promise<FirebaseFirestore.DocumentReference> => {
  const statsRef = db.collection("firm_stats").doc(firmId);
  const statsDoc = await transaction.get(statsRef);
  if (!statsDoc.exists) {
    transaction.set(statsRef, {
      totalClients: 0, openTasks: 0,
    });
  }
  return statsRef;
};

// --- INSTANT TRIGGERS (For simple, critical KPIs) ---

export const onClientCreate = onDocumentCreated("clients/{clientId}", (event) => {
  const firmId = event.data?.data().firmId;
  if (!firmId) return null;
  return db.runTransaction(async (transaction) => {
      const statsRef = await getOrCreateStatsDoc(transaction, firmId);
      transaction.update(statsRef, { totalClients: admin.firestore.FieldValue.increment(1) });
  });
});

export const onClientDelete = onDocumentDeleted("clients/{clientId}", (event) => {
  const firmId = event.data?.data().firmId;
  if (!firmId) return null;
  return db.runTransaction(async (transaction) => {
      const statsRef = await getOrCreateStatsDoc(transaction, firmId);
      transaction.update(statsRef, { totalClients: admin.firestore.FieldValue.increment(-1) });
  });
});

export const onTaskUpdateForStatus = onDocumentUpdated("tasks/{taskId}", (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!before || !after || before.status === after.status) return null;

  const firmId = after.firmId;
  const increment = after.status === "Completed" ? -1 : 1;
  return db.runTransaction(async (transaction) => {
      const statsRef = await getOrCreateStatsDoc(transaction, firmId);
      transaction.update(statsRef, { openTasks: admin.firestore.FieldValue.increment(increment) });
  });
});

export const onTaskCreate = onDocumentCreated("tasks/{taskId}", (event) => {
    const taskData = event.data?.data();
    if (!taskData || taskData.status !== "Pending") return null;
    const firmId = taskData.firmId;
    return db.runTransaction(async (transaction) => {
        const statsRef = await getOrCreateStatsDoc(transaction, firmId);
        transaction.update(statsRef, { openTasks: admin.firestore.FieldValue.increment(1) });
    });
});


// --- SCHEDULED FUNCTION (For complex, non-critical reports) ---

export const recalculateHeavyStats = onSchedule("every 15 minutes", async (event) => {
    logger.log("Running scheduled heavy statistics recalculation...");
    const firmsQuery = await db.collection("firms").get();

    for (const firm of firmsQuery.docs) {
        const firmId = firm.id;
        const statsRef = db.collection("firm_stats").doc(firmId);

        const tasksSnap = await db.collection("tasks").where("firmId", "==", firmId).get();
        const usersSnap = await db.collection("users").where("firmId", "==", firmId).get();
        const leadsSnap = await db.collection("leads").where("firmId", "==", firmId).get();

        const overdueTasks = tasksSnap.docs.filter(d => d.data().status === "Pending" && new Date(d.data().dueDate) < new Date()).length;
        const salesPipelineValue = leadsSnap.docs
            .filter(d => ['New', 'Qualified', 'Proposal'].includes(d.data().status))
            .reduce((sum, doc) => sum + (doc.data().value || 0), 0);

        const taskCompletions: { [userId: string]: number } = {};
        tasksSnap.docs.forEach(doc => {
            const task = doc.data();
            if (task.status === "Completed") {
                taskCompletions[task.assignedToId] = (taskCompletions[task.assignedToId] || 0) + 1;
            }
        });
        const topUserIds = Object.entries(taskCompletions).sort((a, b) => b[1] - a[1]).slice(0, 5);
        const topUsers = await Promise.all(topUserIds.map(async ([userId, count]) => {
            const userDoc = usersSnap.docs.find(d => d.id === userId);
            return { name: userDoc?.data().nameAr || "Unknown User", completedTasks: count };
        }));

        const pipelineByStage: { [key: string]: { count: number; value: number } } = {};
        leadsSnap.docs.forEach(doc => {
            const lead = doc.data();
            if (!pipelineByStage[lead.status]) {
                pipelineByStage[lead.status] = { count: 0, value: 0 };
            }
            pipelineByStage[lead.status].count += 1;
            pipelineByStage[lead.status].value += lead.value || 0;
        });
        const pipelineByStageArray = Object.entries(pipelineByStage).map(([stage, data]) => ({ stage, ...data }));

        await statsRef.set({
            overdueTasks,
            salesPipelineValue,
            topUsers,
            pipelineByStage: pipelineByStageArray,
        }, { merge: true });

        logger.log(`Successfully updated heavy stats for firm ${firmId}`);
    }
});