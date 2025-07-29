// functions/src/handlers/dashboardHandlers.ts
import { onDocumentCreated, onDocumentDeleted, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";

const db = admin.firestore();

const getOrCreateStatsDoc = async (
  transaction: admin.firestore.Transaction,
  firmId: string
): Promise<FirebaseFirestore.DocumentReference> => {
  const statsRef = db.collection("firm_stats").doc(firmId);
  const statsDoc = await transaction.get(statsRef);
  if (!statsDoc.exists) {
    transaction.set(statsRef, {
      totalClients: 0,
      openTasks: 0,
      overdueTasks: 0,
      salesPipelineValue: 0,
      topUsers: [],
      pipelineByStage: [],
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
    // Assuming a "leads" collection exists for sales pipeline
    const leadsSnap = await db.collection("leads").where("firmId", "==", firmId).get();

    const overdueTasks = tasksSnap.docs.filter((d) => d.data().status === "Pending" && new Date(d.data().dueDate) < new Date()).length;

    const salesPipelineValue = leadsSnap.docs
      .filter((d) => ["New", "Qualified", "Proposal"].includes(d.data().status))
      .reduce((sum, doc) => sum + (doc.data().value || 0), 0);

    const taskCompletions: { [userId: string]: number } = {};
    tasksSnap.docs.forEach((doc) => {
      const task = doc.data();
      if (task.status === "Completed") {
        taskCompletions[task.assignedToId] = (taskCompletions[task.assignedToId] || 0) + 1;
      }
    });

    const topUserIds = Object.entries(taskCompletions).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const topUsers = await Promise.all(topUserIds.map(async ([userId, count]) => {
      const userDoc = usersSnap.docs.find((d) => d.id === userId);
      return { name: userDoc?.data().nameAr || "Unknown User", completedTasks: count };
    }));

    const pipelineByStage: { [key: string]: { count: number; value: number } } = {};
    leadsSnap.docs.forEach((doc) => {
      const lead = doc.data();
      const status = lead.status || "Unknown";
      if (!pipelineByStage[status]) {
        pipelineByStage[status] = { count: 0, value: 0 };
      }
      pipelineByStage[status].count += 1;
      pipelineByStage[status].value += lead.value || 0;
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