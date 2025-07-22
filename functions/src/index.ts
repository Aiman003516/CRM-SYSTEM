// functions/src/index.ts
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

// ===================================================================
// EXISTING FUNCTION (UNCHANGED)
// ===================================================================
export const bulkAddUsers = onCall({ cors: true }, async (request) => {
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
// NEW DASHBOARD AGGREGATION & CALCULATION FUNCTIONS (ALL V2)
// ===================================================================

export const recalculateStats = onSchedule("every 60 minutes", async (event) => {
    logger.log("Running scheduled statistics recalculation...");
    const firmsQuery = await db.collection("firms").get();

    for (const firm of firmsQuery.docs) {
        const firmId = firm.id;
        const statsRef = db.collection("firm_stats").doc(firmId);

        const clientsSnap = await db.collection("clients").where("firmId", "==", firmId).get();
        const tasksSnap = await db.collection("tasks").where("firmId", "==", firmId).get();
        const servicesSnap = await db.collection("client_services").where("firmId", "==", firmId).get();
        const usersSnap = await db.collection("users").where("firmId", "==", firmId).get();
        const leadsSnap = await db.collection("leads").where("firmId", "==", firmId).get();

        const totalClients = clientsSnap.size;
        const openTasks = tasksSnap.docs.filter(d => d.data().status === "Pending").length;
        const overdueTasks = tasksSnap.docs.filter(d => d.data().status === "Pending" && new Date(d.data().dueDate) < new Date()).length;
        const totalRevenue = servicesSnap.docs.reduce((sum, doc) => sum + (doc.data().price || 0), 0);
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

        const serviceRevenue: { [serviceName: string]: number } = {};
        servicesSnap.docs.forEach(doc => {
            const service = doc.data();
            serviceRevenue[service.serviceName] = (serviceRevenue[service.serviceName] || 0) + (service.price || 0);
        });
        const topServices = Object.entries(serviceRevenue).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, revenue]) => ({ name, revenue }));

        const clientTasks: { [clientName: string]: number } = {};
        const clientNames: { [clientId: string]: string } = {};
        clientsSnap.docs.forEach(doc => {
            clientNames[doc.id] = doc.data().nameAr;
        });
        tasksSnap.docs.forEach(doc => {
            const task = doc.data();
            if (task.status === "Pending") {
                const clientName = clientNames[task.clientId] || "Unknown Client";
                clientTasks[clientName] = (clientTasks[clientName] || 0) + 1;
            }
        });
        const clientTaskDistribution = Object.entries(clientTasks).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([clientName, taskCount]) => ({ clientName, taskCount }));

        await statsRef.set({
            totalClients,
            openTasks,
            overdueTasks,
            totalRevenue,
            salesPipelineValue,
            topUsers,
            topServices,
            clientTaskDistribution,
        }, { merge: true });

        logger.log(`Successfully updated stats for firm ${firmId}`);
    }
    // No return value needed for a scheduled function, so we remove "return null;"
});

export const onLogCreate = onDocumentCreated("audit_logs/{logId}", async (event) => {
    const snap = event.data;
    if (!snap) return;
    const logData = snap.data();
    const firmId = logData.firmId;
    const statsRef = db.collection("firm_stats").doc(firmId);

    const newActivity = {
      id: snap.id,
      actorName: logData.actorName,
      action: `${logData.actionType} ${logData.targetType}: ${logData.targetName}`,
    };
    
    await statsRef.update({
        recentActivities: admin.firestore.FieldValue.arrayUnion(newActivity)
    });

    await db.runTransaction(async transaction => {
        const doc = await transaction.get(statsRef);
        const activities = doc.data()?.recentActivities || [];
        if (activities.length > 5) {
            const trimmedActivities = activities.slice(activities.length - 5);
            transaction.update(statsRef, { recentActivities: trimmedActivities });
        }
    });
});