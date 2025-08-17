
// // functions/src/handlers/aiHandlers.ts
// import { HttpsError, onCall } from "firebase-functions/v2/https";
// import { onRequest } from "firebase-functions/v2/https";
// import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
// import * as logger from "firebase-functions/logger";
// import * as admin from "firebase-admin";
// import { GoogleGenerativeAI } from "@google/generative-ai";
// import cors from "cors";
// import Decimal from 'decimal.js';
// import { createHash } from "crypto";
// import Redis from 'ioredis';

// const db = admin.firestore();
// const DAILY_AI_LIMIT = 100;
// const DEFINITION_CACHE_TTL_SECONDS = 86400; // 24 hours
// const RESULT_CACHE_TTL_SECONDS = 3600; // 1 hour
// const allowedOrigins = ["http://localhost:5173", "https://crm-c-6d7ef.web.app"];

// const corsHandler = cors({
//   origin: async (origin, callback) => {
//     if (!origin || allowedOrigins.includes(origin)) {
//       callback(null, true);
//       return;
//     }
//     try {
//       const snapshot = await db.collection('firms').where('domain', '==', origin).limit(1).get();
//       callback(null, !snapshot.empty);
//     } catch (error) {
//       logger.error("CORS check failed:", error);
//       callback(new Error("Not allowed by CORS"));
//     }
//   },
// });

// // --- LAZY INITIALIZATION FOR CLIENTS ---
// let genAI: GoogleGenerativeAI | null = null;
// let redisClient: Redis | null | undefined = undefined;

// function initializeGenAI() {
//     if (!genAI) {
//         if (process.env.GEMINI_KEY) {
//             genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
//             logger.info("GoogleGenerativeAI client initialized.");
//         } else {
//             logger.error("FATAL: GEMINI_KEY secret is not populated in the environment.");
//         }
//     }
// }

// function getRedisClient(): Redis | null {
//     if (redisClient === undefined) {
//         if (process.env.REDIS_URL) {
//             try {
//                 redisClient = new Redis(process.env.REDIS_URL, {
//                     maxRetriesPerRequest: 3 
//                 });
//                 logger.info("Redis client configured.");
//             } catch (e) {
//                 logger.error("Failed to initialize Redis client.", e);
//                 redisClient = null;
//             }
//         } else {
//             logger.warn("REDIS_URL secret not set. Caching will be disabled.");
//             redisClient = null;
//         }
//     }
//     return redisClient;
// }


// // ===================================================================
// // AI-POWERED REPORT MARKETPLACE & GATEWAY FUNCTIONS
// // ===================================================================

// export const generateTemplateEmbedding = onDocumentCreated({
//     document: "reportTemplates/{templateId}",
//     secrets: ["GEMINI_KEY"],
// }, async (event) => {
//     initializeGenAI();
//     const templateData = event.data?.data();
//     if (!templateData || !genAI) {
//         logger.error("No data or AI client available for the event.");
//         return null;
//     }

//     const textToEmbed = `${templateData.templateName}. ${templateData.description}`;
//     try {
//         const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
//         const result = await embeddingModel.embedContent(textToEmbed);
//         const embedding = result.embedding.values;

//         logger.log(`Generated embedding for template ID: ${event.params.templateId}`);
//         return event.data?.ref.set({ embeddingVector: embedding }, { merge: true });
//     } catch (error) {
//         logger.error(`Error generating embedding for template ID: ${event.params.templateId}`, error);
//         return null;
//     }
// });

// export const generateSavedReportEmbedding = onDocumentUpdated({
//     document: "savedReports/{reportId}",
//     secrets: ["GEMINI_KEY"],
// }, async (event) => {
//     initializeGenAI(); // Ensure AI client is ready
//     const reportData = event.data?.after.data();
//     const beforeData = event.data?.before.data();
    
//     // Only run if the name/description changed, or if it's a new report without an embedding
//     if (!reportData || !genAI || (reportData.embeddingVector && reportData.reportName === beforeData?.reportName && reportData.description === beforeData?.description)) {
//         return null;
//     }

//     const textToEmbed = `${reportData.reportName}. ${reportData.description || ''}`;
//     try {
//         const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
//         const result = await embeddingModel.embedContent(textToEmbed);
//         const embedding = result.embedding.values;

//         logger.log(`Generated embedding for saved report ID: ${event.params.reportId}`);
//         // Use update instead of set to avoid race conditions with other updates
//         return event.data?.after.ref.update({ embeddingVector: embedding });
//     } catch (error) {
//         logger.error(`Error generating embedding for saved report ID: ${event.params.reportId}`, error);
//         return null;
//     }
// });


// export const findSimilarTemplates = onCall({
//     cors: allowedOrigins,
//     secrets: ["GEMINI_KEY"],
// }, async (request) => {
//     initializeGenAI(); // Ensure AI client is ready
//     if (!request.data.query) {
//         throw new HttpsError("invalid-argument", "A 'query' parameter is required.");
//     }
//     if (!genAI) {
//         logger.error("Generative AI client not initialized.");
//         throw new HttpsError("internal", "AI service is not configured.");
//     }

//     try {
//         const query = request.data.query;
//         const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
//         const queryResult = await embeddingModel.embedContent(query);
//         const queryEmbedding = queryResult.embedding.values;

//         const templatesSnapshot = await db.collection("reportTemplates").where("embeddingVector", "!=", null).get();
//         if (templatesSnapshot.empty) {
//             return { results: [] };
//         }

//         const results = templatesSnapshot.docs.map((doc) => {
//             const template = doc.data();
//             const templateEmbedding = template.embeddingVector;
//             let similarity = 0;
//             if (templateEmbedding && templateEmbedding.length === queryEmbedding.length) {
//                 for (let i = 0; i < queryEmbedding.length; i++) {
//                     similarity += queryEmbedding[i] * templateEmbedding[i];
//                 }
//             }
//             return { id: doc.id, ...template, similarity };
//         });

//         results.sort((a, b) => b.similarity - a.similarity);
//         return { results: results.filter((r) => r.similarity > 0.7).slice(0, 5) };
//     } catch (error) {
//         logger.error("Error finding similar templates:", error);
//         throw new HttpsError("internal", "An error occurred while searching for templates.");
//     }
// });


// // --- PLAN IMPLEMENTATION (Phase 1): New function to find semantically similar SAVED reports ---
// export const findSimilarSavedReports = onCall({
//     cors: allowedOrigins,
//     secrets: ["GEMINI_KEY"],
// }, async (request) => {
//     initializeGenAI(); // Ensure AI client is ready
//     if (!request.auth) {
//         throw new HttpsError("unauthenticated", "You must be logged in to search reports.");
//     }
//     if (!request.data.query) {
//         throw new HttpsError("invalid-argument", "A 'query' parameter is required.");
//     }
//     if (!genAI) {
//         logger.error("Generative AI client not initialized.");
//         throw new HttpsError("internal", "AI service is not configured.");
//     }

//     const uid = request.auth.uid;
//     const userDoc = await db.collection("users").doc(uid).get();
//     const firmId = userDoc.data()?.firmId;
//     if (!firmId) {
//         throw new HttpsError("failed-precondition", "User firm could not be determined.");
//     }

//     try {
//         const queryText = request.data.query;
//         const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
//         const queryResult = await embeddingModel.embedContent(queryText);
//         const queryEmbedding = queryResult.embedding.values;

//         const reportsSnapshot = await db.collection("savedReports")
//             .where("firmId", "==", firmId)
//             .where("embeddingVector", "!=", null)
//             .get();

//         if (reportsSnapshot.empty) {
//             return { results: [] };
//         }

//         const results = reportsSnapshot.docs.map((doc) => {
//             const report = doc.data();
//             const reportEmbedding = report.embeddingVector;
//             let similarity = 0;
//             if (reportEmbedding && reportEmbedding.length === queryEmbedding.length) {
//                 // Calculate dot product for similarity
//                 for (let i = 0; i < queryEmbedding.length; i++) {
//                     similarity += queryEmbedding[i] * reportEmbedding[i];
//                 }
//             }
//             return { id: doc.id, ...report, similarity };
//         });

//         results.sort((a, b) => b.similarity - a.similarity);
//         // Return top 3 matches with a high similarity score
//         return { results: results.filter((r) => r.similarity > 0.8).slice(0, 3) };
//     } catch (error) {
//         logger.error("Error finding similar saved reports:", error);
//         throw new HttpsError("internal", "An error occurred while searching for saved reports.");
//     }
// });



// // ===================================================================
// // AI-POWERED NATURAL LANGUAGE REPORT BUILDER
// // ===================================================================
// export const interpretReportRequest = onRequest({
//     secrets: ["GEMINI_KEY", "REDIS_URL"],
// }, (request, response) => {
//     corsHandler(request, response, async () => {
//         try {
//             initializeGenAI();
//             const client = getRedisClient();

//             const idToken = request.headers.authorization?.split("Bearer ")[1];
//             if (!idToken) {
//                 response.status(401).send({ error: { message: "Unauthorized. No ID token provided." } });
//                 return;
//             }
//             const decodedToken = await admin.auth().verifyIdToken(idToken);
//             const uid = decodedToken.uid;

//             const userDoc = await db.collection("users").doc(uid).get();
//             if (!userDoc.exists) {
//                 response.status(404).send({ error: { message: "User profile not found." } });
//                 return;
//             }
//             const firmId = userDoc.data()?.firmId;

//             const firmDoc = await db.collection("firms").doc(firmId).get();
//             if (firmDoc.data()?.subscriptionType === 'basic') {
//                 response.status(403).send({ error: { message: "Upgrade to a Pro or Premium plan to use the AI Report Generator." } });
//                 return;
//             }

//             const today = new Date().toISOString().split('T')[0];
//             const usageRef = db.doc(`users/${uid}/usage/${today}`);
//             await db.runTransaction(async (transaction) => {
//                 const usageDoc = await transaction.get(usageRef);
//                 const currentCount = usageDoc.data()?.ai_requests || 0;
//                 if (currentCount >= DAILY_AI_LIMIT) {
//                     throw new Error("Daily AI usage limit reached.");
//                 }
//                 transaction.set(usageRef, { ai_requests: currentCount + 1 }, { merge: true });
//             });
            
//             if (!genAI) {
//                 throw new Error("AI service is not configured. Check secrets.");
//             }
            
//             const userPrompt = request.body.data.prompt;
//             if (!userPrompt) {
//                 response.status(400).send({ error: { message: "A 'prompt' string is required." } });
//                 return;
//             }

//             const cacheKey = `definition:${createHash('sha256').update(userPrompt).digest('hex')}`;
//             if (client) {
//                 const cachedResult = await client.get(cacheKey);
//                 if (cachedResult) {
//                     logger.log("AI definition cache HIT.", { key: cacheKey });
//                     response.status(200).send({ data: JSON.parse(cachedResult) });
//                     return;
//                 }
//             }
            
//             const systemPrompt = `
//               You are a data analysis expert for a CRM system. Your task is to convert a user's natural language request into a precise, executable JSON report definition.
//               **OUTPUT:** You MUST respond with ONLY a valid JSON object.
//               **Constraint Rules & Available Data:**
//               1. **dataSource:** MUST be one of: "clients", "tasks", "users", "reps", "services", "monthly_sales_summary".
//               2. **IMPORTANT:** If the user asks for monthly sales or revenue summaries, STRONGLY PREFER using the "monthly_sales_summary" dataSource as it is pre-aggregated and much faster.
//               3. **groupBy:** For any non-aggregated field (like "city"), its database \`sourceField\` must be in the 'groupBy' array.
//               4. **columns:** For "total sales", create a "SUM" calculation on the "totalSales" field.
//               5. **Available Fields:**
//                   * **clients:** nameAr, city, officeId, legalEntity, contractType, startDate, status, totalSales, totalRefunds, transactionCount
//                   * **tasks:** title, clientName, assignedToId, dueDate, status, type
//                   * **users:** nameAr, status, jobTitle
//                   * **reps:** nameAr, commission
//                   * **services:** serviceName, price
//                   * **monthly_sales_summary:** month, totalSales, transactionCount, year
//               **Example Prompt:** "Show me total sales per month"
//               **Example JSON Response:**
//               {
//                 "reportTitle": "Total Sales by Month",
//                 "queryUsed": "Summarized total sales grouped by Month",
//                 "definition": {
//                     "dataSource": "monthly_sales_summary",
//                     "filters": [],
//                     "groupBy": ["month", "year"],
//                     "columns": [
//                       { "header": "Month", "sourceField": "month" },
//                       { "header": "Year", "sourceField": "year" },
//                       { "header": "Total Sales", "calculation": { "function": "SUM", "field": "totalSales" } }
//                     ]
//                 }
//               }
//             `;
            
//             const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash", systemInstruction: systemPrompt });
//             const result = await model.generateContent(userPrompt);
//             const responseText = result.response.text();
            
//             const jsonStart = responseText.indexOf('{');
//             const jsonEnd = responseText.lastIndexOf('}') + 1;
//             if (jsonStart === -1 || jsonEnd === 0) {
//                 logger.error("No valid JSON object found in AI response.", { responseText });
//                 throw new Error("The AI returned a non-JSON response.");
//             }
            
//             const jsonString = responseText.substring(jsonStart, jsonEnd);
//             const parsedResponse = JSON.parse(jsonString);

//             if (client) {
//                 await client.set(cacheKey, JSON.stringify(parsedResponse), 'EX', DEFINITION_CACHE_TTL_SECONDS);
//             }
            
//             response.status(200).send({ data: parsedResponse });

//         } catch (error: any) {
//             logger.error("Error in interpretReportRequest:", error);
//             if (error.message === "Daily AI usage limit reached.") {
//                  response.status(429).send({ error: { message: error.message } });
//             } else {
//                  response.status(500).send({ error: { message: "Failed to interpret the report request." } });
//             }
//         }
//     });
// });


// // ===================================================================
// // CUSTOM REPORT BUILDER ENGINE (The "Worker")
// // ===================================================================
// export const generateCustomReport = onRequest({
//     secrets: ["GEMINI_KEY", "REDIS_URL"],
// }, (request, response) => {
//   corsHandler(request, response, async () => {
//     try {
//         const client = getRedisClient();
//         const idToken = request.headers.authorization?.split("Bearer ")[1];
//         if (!idToken) { response.status(401).send({ error: { message: "Unauthorized" } }); return; }
//         const decodedToken = await admin.auth().verifyIdToken(idToken);
//         const uid = decodedToken.uid;
        
//         const firmId = (await db.collection("users").doc(uid).get()).data()?.firmId;
//         if (!firmId) { response.status(403).send({ error: { message: "User firm could not be determined." } }); return; }

//         const { definition, reportTitle, queryUsed } = request.body.data;
        
//         const cacheKey = `result:${firmId}:${createHash('sha256').update(JSON.stringify(definition)).digest('hex')}`;
//         if (client) {
//             try {
//                 const cachedResult = await client.get(cacheKey);
//                 if (cachedResult) {
//                     logger.log("Report result cache HIT.", { key: cacheKey });
//                     response.status(200).send({ data: JSON.parse(cachedResult) });
//                     return;
//                 }
//             } catch (e) {
//                  logger.error("Redis GET failed, proceeding without cache.", e);
//             }
//         }

//         const { dataSource, filters, groupBy, columns } = definition;

//         let firestoreQuery: admin.firestore.Query = db.collection(dataSource).where("firmId", "==", firmId);
//         if (Array.isArray(filters) && filters.length > 0) {
//             for (const filter of filters) {
//                 if (filter.field && filter.operator && filter.value !== undefined) {
//                     firestoreQuery = firestoreQuery.where(filter.field, filter.operator, filter.value);
//                 }
//             }
//         }

//         const snapshot = await firestoreQuery.get();
//         const rawData = snapshot.docs.map((doc) => doc.data());

//         if (!Array.isArray(groupBy) || groupBy.length === 0) {
//             const finalResponse = { reportTitle, queryUsed, data: rawData, originalDefinition: definition };
//             response.status(200).send({ data: finalResponse });
//             return;
//         }

//         const groups: { [key: string]: any } = {};
//         for (const item of rawData) {
//             const groupKey = groupBy.map((field) => item[field] || "N/A").join(" - ");
//             if (!groups[groupKey]) {
//                 groups[groupKey] = {};
//                 groupBy.forEach((field) => { groups[groupKey][field] = item[field] || "N/A"; });
//                 columns.forEach((col: any) => { if (col.calculation) { groups[groupKey][col.header] = new Decimal(0); } });
//                 groups[groupKey]["_count"] = 0;
//             }
//             groups[groupKey]["_count"] += 1;
//             columns.forEach((col: any) => {
//                 if (!col.calculation || col.calculation.function !== "SUM") return;
//                 const value = new Decimal(item[col.calculation.field] || 0);
//                 groups[groupKey][col.header] = groups[groupKey][col.header].plus(value);
//             });
//         }
//         let aggregatedData = Object.values(groups);
//         aggregatedData.forEach((group) => {
//             columns.forEach((col: any) => {
//                 if (col.calculation?.function === "COUNT") group[col.header] = new Decimal(group["_count"]);
//             });
//             Object.keys(group).forEach(key => {
//                 if (group[key] instanceof Decimal) group[key] = group[key].toNumber();
//             });
//             delete group["_count"];
//         });

//         const primaryMetrics = [];
//         const numericColumns = columns.filter((c: any) => c.calculation && ['SUM', 'COUNT'].includes(c.calculation.function));
//         for(const col of numericColumns.slice(0, 3)) {
//             const total = aggregatedData.reduce((sum, row) => sum + (row[col.header] || 0), 0);
//              primaryMetrics.push({
//                 label: col.header,
//                 dataKey: col.header,
//                 value: total,
//                 format: col.header.toLowerCase().includes('sales') ? 'currency' : 'integer',
//             });
//         }

//         const mainVisualization = {
//             suggestedChartType: 'bar',
//             xAxis: { dataKey: groupBy[0], label: groupBy[0] },
//             yAxis: { dataKey: numericColumns[0]?.header || '', label: numericColumns[0]?.header || '' }
//         };
        
//         const availableFilters = [];
//         if (rawData.length > 0) {
//             const potentialCatFields = ['city', 'status', 'type', 'legalEntity', 'contractType'];
//             for(const field of potentialCatFields) {
//                 if(rawData[0][field]) {
//                     const options = [...new Set(rawData.map(row => row[field]))].slice(0, 20);
//                      availableFilters.push({ field, displayName: field, type: 'categorical', options });
//                 }
//             }
//              if (rawData[0]['startDate'] || rawData[0]['dueDate']) {
//                  const dateField = rawData[0]['startDate'] ? 'startDate' : 'dueDate';
//                  availableFilters.push({ field: dateField, displayName: 'Date', type: 'date' });
//              }
//         }
        
//         const finalResponse = { reportTitle, queryUsed, primaryMetrics, mainVisualization, data: aggregatedData, availableFilters, originalDefinition: definition };
        
//         if (client) {
//             try {
//                 await client.set(cacheKey, JSON.stringify(finalResponse), 'EX', RESULT_CACHE_TTL_SECONDS);
//             } catch(e) {
//                  logger.error("Redis SET failed. Could not cache report result.", e);
//             }
//         }

//         response.status(200).send({ data: finalResponse });

//     } catch (error) {
//         logger.error("Error in generateCustomReport:", error);
//         response.status(500).send({ error: { message: "Failed to generate report." } });
//     }
//   });
// });

// // ===================================================================
// // DRILL-DOWN DATA FETCHER
// // ===================================================================
// export const getDrillDownData = onRequest({
//     secrets: ["GEMINI_KEY", "REDIS_URL"],
// }, (request, response) => {
//   corsHandler(request, response, async () => {
//     try {
//         const idToken = request.headers.authorization?.split("Bearer ")[1];
//         if (!idToken) {
//             response.status(401).send({ error: { message: "Unauthorized" } });
//             return;
//         }
//         const decodedToken = await admin.auth().verifyIdToken(idToken);
//         const uid = decodedToken.uid;
        
//         const firmId = (await db.collection("users").doc(uid).get()).data()?.firmId;
//         if (!firmId) {
//             response.status(403).send({ error: { message: "User firm could not be determined." } });
//             return;
//         }

//         const { definition, drillDownField, drillDownValue } = request.body.data;
//         const { dataSource, filters } = definition;

//         let firestoreQuery: admin.firestore.Query = db.collection(dataSource).where("firmId", "==", firmId);

//         if (Array.isArray(filters) && filters.length > 0) {
//             for (const filter of filters) {
//                 if (filter.field && filter.operator && filter.value !== undefined) {
//                     firestoreQuery = firestoreQuery.where(filter.field, filter.operator, filter.value);
//                 }
//             }
//         }
        
//         firestoreQuery = firestoreQuery.where(drillDownField, '==', drillDownValue);

//         const snapshot = await firestoreQuery.get();
//         const detailData = snapshot.docs.map(doc => doc.data());

//         response.status(200).send({ data: detailData });

//     } catch (error) {
//         logger.error("Error in getDrillDownData:", error);
//         response.status(500).send({ error: { message: "Failed to fetch drill-down data." } });
//     }
//   });
// });


// functions/src/handlers/aiHandlers.ts
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { onRequest } from "firebase-functions/v2/https";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { GoogleGenerativeAI } from "@google/generative-ai";
import cors from "cors";
import { createHash } from "crypto";
import Redis from 'ioredis';

const db = admin.firestore();
const DAILY_AI_LIMIT = 100;
const DEFINITION_CACHE_TTL_SECONDS = 86400;
// const RESULT_CACHE_TTL_SECONDS = 3600;
const allowedOrigins = ["http://localhost:5173", "https://crm-c-6d7ef.web.app"];

const corsHandler = cors({ origin: allowedOrigins });

// --- LAZY INITIALIZATION FOR CLIENTS ---
let genAI: GoogleGenerativeAI | null = null;
let redisClient: Redis | null | undefined = undefined;

/**
 * Initializes the GoogleGenerativeAI client if it hasn't been already.
 */
function initializeGenAI() {
    if (!genAI) {
        if (process.env.GEMINI_KEY) {
            genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
            logger.info("GoogleGenerativeAI client initialized.");
        } else {
            logger.error("FATAL: GEMINI_KEY secret is not populated in the environment.");
        }
    }
}

/**
 * Initializes and returns the Redis client if it hasn't been already.
 */
function getRedisClient(): Redis | null {
    if (redisClient === undefined) {
        if (process.env.REDIS_URL) {
            try {
                redisClient = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 3 });
                logger.info("Redis client configured.");
            } catch (e) {
                logger.error("Failed to initialize Redis client.", e);
                redisClient = null;
            }
        } else {
            logger.warn("REDIS_URL secret not set. Caching will be disabled.");
            redisClient = null;
        }
    }
    return redisClient;
}

// ===================================================================
// AI-POWERED REPORT MARKETPLACE & GATEWAY FUNCTIONS
// ===================================================================

export const generateTemplateEmbedding = onDocumentCreated({
    document: "reportTemplates/{templateId}",
    secrets: ["GEMINI_KEY"],
}, async (event) => {
    initializeGenAI(); // Ensure AI client is ready
    const templateData = event.data?.data();
    if (!templateData || !genAI) {
        logger.error("No data or AI client available for the event.");
        return null;
    }
    const textToEmbed = `${templateData.templateName}. ${templateData.description}`;
    try {
        const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
        const result = await embeddingModel.embedContent(textToEmbed);
        const embedding = result.embedding.values;
        return event.data?.ref.set({ embeddingVector: embedding }, { merge: true });
    } catch (error) {
        logger.error(`Error generating embedding for template ID: ${event.params.templateId}`, error);
        return null;
    }
});

export const generateSavedReportEmbedding = onDocumentUpdated({
    document: "savedReports/{reportId}",
    secrets: ["GEMINI_KEY"],
}, async (event) => {
    initializeGenAI(); // Ensure AI client is ready
    const reportData = event.data?.after.data();
    const beforeData = event.data?.before.data();
    if (!reportData || !genAI || (reportData.embeddingVector && reportData.reportName === beforeData?.reportName)) {
        return null;
    }
    const textToEmbed = `${reportData.reportName}. ${reportData.description || ''}`;
    try {
        const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
        const result = await embeddingModel.embedContent(textToEmbed);
        return event.data?.after.ref.update({ embeddingVector: result.embedding.values });
    } catch (error) {
        logger.error(`Error generating embedding for saved report ID: ${event.params.reportId}`, error);
        return null;
    }
});


export const findSimilarTemplates = onCall({ 
  cors: allowedOrigins,
  secrets: ["GEMINI_KEY"],
}, async (request) => {
  initializeGenAI(); // Ensure AI client is ready
  if (!request.data.query) {
    throw new HttpsError("invalid-argument", "A 'query' parameter is required.");
  }
  if (!genAI) {
      logger.error("Generative AI client not initialized.");
      throw new HttpsError("internal", "AI service is not configured.");
  }

  try {
    const queryText = request.data.query;
    const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const queryResult = await embeddingModel.embedContent(queryText);
    const queryEmbedding = queryResult.embedding.values;

    const templatesSnapshot = await db.collection("reportTemplates").where("embeddingVector", "!=", null).get();
    if (templatesSnapshot.empty) {
      return { results: [] };
    }

    const results = templatesSnapshot.docs.map((doc) => {
      const template = doc.data();
      const templateEmbedding = template.embeddingVector;
      let similarity = 0;
      if (templateEmbedding && templateEmbedding.length === queryEmbedding.length) {
        for (let i = 0; i < queryEmbedding.length; i++) {
          similarity += queryEmbedding[i] * templateEmbedding[i];
        }
      }
      return { id: doc.id, ...template, similarity };
    });

    results.sort((a, b) => b.similarity - a.similarity);
    return { results: results.filter((r) => r.similarity > 0.7).slice(0, 5) };
  } catch (error) {
    logger.error("Error finding similar templates:", error);
    throw new HttpsError("internal", "An error occurred while searching for templates.");
  }
});

export const findSimilarSavedReports = onCall({
    cors: allowedOrigins,
    secrets: ["GEMINI_KEY"],
}, async (request) => {
    initializeGenAI(); // Ensure AI client is ready
    if (!request.auth) {
        throw new HttpsError("unauthenticated", "You must be logged in to search reports.");
    }
    if (!request.data.query) {
        throw new HttpsError("invalid-argument", "A 'query' parameter is required.");
    }
    if (!genAI) {
        logger.error("Generative AI client not initialized.");
        throw new HttpsError("internal", "AI service is not configured.");
    }

    const uid = request.auth.uid;
    const userDoc = await db.collection("users").doc(uid).get();
    const firmId = userDoc.data()?.firmId;
    if (!firmId) {
        throw new HttpsError("failed-precondition", "User firm could not be determined.");
    }

    try {
        const queryText = request.data.query;
        const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
        const queryResult = await embeddingModel.embedContent(queryText);
        const queryEmbedding = queryResult.embedding.values;

        const reportsSnapshot = await db.collection("savedReports")
            .where("firmId", "==", firmId)
            .where("embeddingVector", "!=", null)
            .get();

        if (reportsSnapshot.empty) {
            return { results: [] };
        }

        const results = reportsSnapshot.docs.map((doc) => {
            const report = doc.data();
            const reportEmbedding = report.embeddingVector;
            let similarity = 0;
            if (reportEmbedding && reportEmbedding.length === queryEmbedding.length) {
                // Calculate dot product for similarity
                for (let i = 0; i < queryEmbedding.length; i++) {
                    similarity += queryEmbedding[i] * reportEmbedding[i];
                }
            }
            return { id: doc.id, ...report, similarity };
        });

        results.sort((a, b) => b.similarity - a.similarity);
        return { results: results.filter((r) => r.similarity > 0.8).slice(0, 3) };
    } catch (error) {
        logger.error("Error finding similar saved reports:", error);
        throw new HttpsError("internal", "An error occurred while searching for saved reports.");
    }
});

// ===================================================================
// AI-POWERED NATURAL LANGUAGE REPORT BUILDER
// ===================================================================
export const interpretReportRequest = onRequest({
    secrets: ["GEMINI_KEY", "REDIS_URL"],
}, (request, response) => {
    corsHandler(request, response, async () => {
        try {
            initializeGenAI();
            const client = getRedisClient();

            if (!genAI) {
                throw new Error("AI service is not configured. Check secrets.");
            }
            
            const idToken = request.headers.authorization?.split("Bearer ")[1];
            if (!idToken) {
                response.status(401).send({ error: { message: "Unauthorized. No ID token provided." } });
                return;
            }
            const decodedToken = await admin.auth().verifyIdToken(idToken);
            const uid = decodedToken.uid;

            const userDoc = await db.collection("users").doc(uid).get();
            if (!userDoc.exists) {
                response.status(404).send({ error: { message: "User profile not found." } });
                return;
            }
            const firmId = userDoc.data()?.firmId;

            const firmDoc = await db.collection("firms").doc(firmId).get();
            if (firmDoc.data()?.subscriptionType === 'basic') {
                response.status(403).send({ error: { message: "Upgrade to a Pro or Premium plan to use the AI Report Generator." } });
                return;
            }

            const today = new Date().toISOString().split('T')[0];
            const usageRef = db.doc(`users/${uid}/usage/${today}`);
            await db.runTransaction(async (transaction) => {
                const usageDoc = await transaction.get(usageRef);
                const currentCount = usageDoc.data()?.ai_requests || 0;
                if (currentCount >= DAILY_AI_LIMIT) {
                    throw new Error("Daily AI usage limit reached.");
                }
                transaction.set(usageRef, { ai_requests: currentCount + 1 }, { merge: true });
            });
            
            const userPrompt = request.body.data.prompt;
            if (!userPrompt) {
                response.status(400).send({ error: { message: "A 'prompt' string is required." } });
                return;
            }

            const cacheKey = `definition:${createHash('sha256').update(userPrompt).digest('hex')}`;
            if (client) {
                const cachedResult = await client.get(cacheKey);
                if (cachedResult) {
                    logger.log("AI definition cache HIT.", { key: cacheKey });
                    response.status(200).send({ data: JSON.parse(cachedResult) });
                    return;
                }
            }
            
            const systemPrompt = `
              You are a data analysis expert for a CRM system. Your task is to convert a user's natural language request into a precise, executable JSON report definition.
              **OUTPUT:** You MUST respond with ONLY a valid JSON object.
              **Constraint Rules & Available Data:**
              1. **dataSource:** MUST be one of: "clients", "tasks", "users", "reps", "services", "monthly_sales_summary".
              2. **IMPORTANT:** If the user asks for monthly sales or revenue summaries, STRONGLY PREFER using the "monthly_sales_summary" dataSource as it is pre-aggregated and much faster.
              3. **groupBy:** For any non-aggregated field (like "city"), its database \`sourceField\` must be in the 'groupBy' array.
              4. **columns:** For "total sales", create a "SUM" calculation on the "totalSales" field.
              5. **Available Fields:**
                  * **clients:** nameAr, city, officeId, legalEntity, contractType, startDate, status, totalSales, totalRefunds, transactionCount
                  * **tasks:** title, clientName, assignedToId, dueDate, status, type
                  * **users:** nameAr, status, jobTitle
                  * **reps:** nameAr, commission
                  * **services:** serviceName, price
                  * **monthly_sales_summary:** month, totalSales, transactionCount, year
              **Example Prompt:** "Show me total sales per month"
              **Example JSON Response:**
              {
                "reportTitle": "Total Sales by Month",
                "queryUsed": "Summarized total sales grouped by Month",
                "definition": {
                    "dataSource": "monthly_sales_summary",
                    "filters": [],
                    "groupBy": ["month", "year"],
                    "columns": [
                      { "header": "Month", "sourceField": "month" },
                      { "header": "Year", "sourceField": "year" },
                      { "header": "Total Sales", "calculation": { "function": "SUM", "field": "totalSales" } }
                    ]
                }
              }
            `;
            
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash", systemInstruction: systemPrompt });
            const result = await model.generateContent(userPrompt);
            const responseText = result.response.text();
            
            const jsonStart = responseText.indexOf('{');
            const jsonEnd = responseText.lastIndexOf('}') + 1;
            if (jsonStart === -1 || jsonEnd === 0) {
                logger.error("No valid JSON object found in AI response.", { responseText });
                throw new Error("The AI returned a non-JSON response.");
            }
            
            const jsonString = responseText.substring(jsonStart, jsonEnd);
            const parsedResponse = JSON.parse(jsonString);

            if (client) {
                await client.set(cacheKey, JSON.stringify(parsedResponse), 'EX', DEFINITION_CACHE_TTL_SECONDS);
            }
            
            response.status(200).send({ data: parsedResponse });

        } catch (error: any) {
            logger.error("Error in interpretReportRequest:", error);
            if (error.message === "Daily AI usage limit reached.") {
                 response.status(429).send({ error: { message: error.message } });
            } else {
                 response.status(500).send({ error: { message: "Failed to interpret the report request." } });
            }
        }
    });
});