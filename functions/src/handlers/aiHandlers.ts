// functions/src/handlers/aiHandlers.ts
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { onRequest } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { GoogleGenerativeAI } from "@google/generative-ai";
import cors from "cors";
import Decimal from 'decimal.js';

const db = admin.firestore();

// --- Define Allowed Origins ---
const allowedOrigins = [ "http://localhost:5173", "https://crm-c-6d7ef.web.app" ];

// --- UPDATED: Simpler CORS configuration for onRequest functions ---
const corsHandler = cors({ origin: allowedOrigins });

// Initialize Gemini AI client
let genAI: GoogleGenerativeAI;
try {
  if (process.env.GEMINI_KEY) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
  } else {
    logger.error("GEMINI_KEY secret not found in environment variables.");
  }
} catch (e) {
  logger.error("Could not initialize GoogleGenerativeAI.", e);
}


// ===================================================================
// AI-POWERED REPORT MARKETPLACE FUNCTIONS
// ===================================================================
export const generateTemplateEmbedding = onDocumentCreated({
    document: "reportTemplates/{templateId}",
    secrets: ["GEMINI_KEY"],
}, async (event) => {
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

    logger.log(`Generated embedding for template ID: ${event.params.templateId}`);
    return event.data?.ref.set({ embeddingVector: embedding }, { merge: true });
  } catch (error) {
    logger.error(`Error generating embedding for template ID: ${event.params.templateId}`, error);
    return null;
  }
});

export const findSimilarTemplates = onCall({ 
  cors: allowedOrigins,
  secrets: ["GEMINI_KEY"],
}, async (request) => {
  if (!request.data.query) {
    throw new HttpsError("invalid-argument", "A 'query' parameter is required.");
  }
  if (!genAI) {
      logger.error("Generative AI client not initialized.");
      throw new HttpsError("internal", "AI service is not configured.");
  }

  try {
    const query = request.data.query;
    const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const queryResult = await embeddingModel.embedContent(query);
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


// ===================================================================
// AI-POWERED NATURAL LANGUAGE REPORT BUILDER
// ===================================================================
export const interpretReportRequest = onCall({
    secrets: ["GEMINI_KEY"],
    cors: allowedOrigins,
}, async (request) => {
    if (!genAI) {
        logger.error("Generative AI client not initialized.");
        throw new HttpsError("internal", "AI service is not configured.");
    }
    const userPrompt = request.data.prompt;
    if (!userPrompt) {
        throw new HttpsError("invalid-argument", "A 'prompt' string is required.");
    }

    const systemPrompt = `
      You are a helpful assistant. A user will provide a description of a report they want to build.
      Your task is to analyze the text and extract two things:
      1. A concise, descriptive name for the report.
      2. A list of suggested column headers based on the user's description.

      You MUST respond with ONLY a valid JSON object with the following structure:
      {
        "reportName": "string",
        "suggestedColumns": ["string"]
      }

      Example User Prompt: "I need a report showing the total sales and total refunds for each city to calculate the net income."
      Example JSON Response:
      {
        "reportName": "Net Income by City",
        "suggestedColumns": ["City", "Total Sales", "Total Refunds", "Net Income"]
      }
    `;
    
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash", systemInstruction: systemPrompt });
        const result = await model.generateContent(userPrompt);
        const responseText = result.response.text();
        const jsonResponse = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
        
        return JSON.parse(jsonResponse);
    } catch (error) {
        logger.error("Error in interpretReportRequest:", error);
        throw new HttpsError("internal", "Failed to interpret the report request.");
    }
});

export const buildReportDefinitionFromEditor = onCall({
    secrets: ["GEMINI_KEY"],
    cors: allowedOrigins,
}, async (request) => {
    if (!genAI) {
        logger.error("Generative AI client not initialized.");
        throw new HttpsError("internal", "AI service is not configured.");
    }
    const editorConfig = request.data.editorConfig;
    if (!editorConfig || !editorConfig.columns) {
        throw new HttpsError("invalid-argument", "Valid 'editorConfig' is required.");
    }

    const systemPrompt = `
      You are a data analysis expert for a CRM system. Your task is to convert a user's visual report configuration into a precise, executable JSON object.

      **INPUT:** You will receive a JSON object from our Report Editor. It contains a list of columns. Each column has a header and a 'logic' object describing its source.
        - A 'logic.type' of 'direct' means the data comes from a database field. You must determine the most likely 'dataSource' for the whole report based on the fields used. If multiple dataSources are implied, choose the most prominent one.
        - A 'logic.type' of 'formula' means it's a calculation based on other column headers.

      **OUTPUT:** You MUST respond with ONLY a valid JSON object with the following structure:
      {
        "dataSource": "string",
        "filters": [],
        "groupBy": ["string"],
        "columns": [
          {
            "header": "string",
            "sourceField": "string",
            "calculation": { "function": "COUNT" | "SUM" | "AVG", "field": "string" },
            "customLogic": "string"
          }
        ],
        "visualization": "table"
      }

      **Constraint Rules & Available Data:**
      1.  **dataSource:** MUST be one of: "clients", "tasks", "users", "reps", "services".
      2.  **groupBy:** For any column that is a 'direct' field without an aggregation (like SUM or AVG), its 'sourceField' must be included in the 'groupBy' array.
      3.  **customLogic:** For formula columns, translate the formula into a string using the *database field names* that correspond to the headers in the formula (e.g., "[Total Sales] - [Total Refunds]" becomes "totalSales - totalRefunds").
      4.  **Available Fields:**
          * **clients:** nameAr, nameEn, city, officeId, legalEntity, contractType, startDate, endDate, status, totalSales, totalRefunds
          * **tasks:** title, clientId, clientName, assignedToId, dueDate, status, type
          * **users:** nameAr, nameEn, status, jobTitle, startDate
          * **reps:** nameAr, nameEn, phone, email, commission
          * **services:** serviceCode, serviceName, price, startDate, endDate

      **Example Input:**
      {
        "columns": [
          { "header": "City", "logic": { "type": "direct", "dataSource": "clients", "field": "city", "aggregation": "NONE" } },
          { "header": "Total Sales", "logic": { "type": "direct", "dataSource": "clients", "field": "totalSales", "aggregation": "SUM" } },
          { "header": "Net Income", "logic": { "type": "formula", "formula": "[Total Sales] - [Total Refunds]" } }
        ]
      }

      **Example Response:**
      {
        "dataSource": "clients",
        "filters": [],
        "groupBy": ["city"],
        "columns": [
          { "header": "City", "sourceField": "city" },
          { "header": "Total Sales", "calculation": { "function": "SUM", "field": "totalSales" } },
          { "header": "Net Income", "calculation": { "customLogic": "totalSales - totalRefunds" } }
        ],
        "visualization": "table"
      }
    `;
    
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash", systemInstruction: systemPrompt });
        const result = await model.generateContent(JSON.stringify(editorConfig));
        const responseText = result.response.text();
        const jsonResponse = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
        
        return JSON.parse(jsonResponse);
    } catch (error) {
        logger.error("Error in buildReportDefinitionFromEditor:", error);
        throw new HttpsError("internal", "Failed to build the report definition.");
    }
});


// ===================================================================
// CUSTOM REPORT BUILDER ENGINE (The "Worker")
// ===================================================================
export const generateCustomReport = onRequest({
    secrets: ["GEMINI_KEY"],
}, (request, response) => { // <-- UPDATED: Simplified function signature
  corsHandler(request, response, async () => { // <-- UPDATED: corsHandler now wraps the entire logic
    try {
        const idToken = request.headers.authorization?.split("Bearer ")[1];
        if (!idToken) {
            response.status(401).send({ error: { message: "Unauthorized" } });
            return;
        }
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        const uid = decodedToken.uid;
        
        const firmId = (await db.collection("users").doc(uid).get()).data()?.firmId;
        if (!firmId) {
            response.status(403).send({ error: { message: "User firm could not be determined." } });
            return;
        }

        const definition = request.body.data;
        const { dataSource, filters, groupBy, columns } = definition;

        const allowedDataSources = ["clients", "tasks", "users", "reps", "services"];
        if (!allowedDataSources.includes(dataSource)) {
            response.status(400).send({ error: { message: `Data source '${dataSource}' is not allowed.` } });
            return;
        }

        let query: admin.firestore.Query = db.collection(dataSource).where("firmId", "==", firmId);

        if (Array.isArray(filters)) {
            for (const filter of filters) {
                if (filter.field && filter.operator && filter.value !== undefined) {
                    query = query.where(filter.field, filter.operator, filter.value);
                }
            }
        }

        const snapshot = await query.get();
        const data = snapshot.docs.map((doc) => doc.data());

        if (!Array.isArray(groupBy) || groupBy.length === 0) {
            response.status(200).send({ data: { results: data, definition: definition } });
            return;
        }

        const groups: { [key: string]: any } = {};

        for (const item of data) {
            const groupKey = groupBy.map((field) => item[field] || "N/A").join(" - ");

            if (!groups[groupKey]) {
                groups[groupKey] = {};
                groupBy.forEach((field) => {
                    groups[groupKey][field] = item[field] || "N/A";
                });
                columns.forEach((col: any) => {
                    if (col.calculation) {
                        groups[groupKey][col.header] = new Decimal(0);
                    }
                });
                groups[groupKey]["_count"] = 0;
            }

            groups[groupKey]["_count"] += 1;

            columns.forEach((col: any) => {
                if (!col.calculation) return;
                const { calculation } = col;

                if (calculation.customLogic) {
                    const logicParts = calculation.customLogic.split(" ").map((p: string) => p.trim());
                    if (logicParts.length === 3) {
                        const [fieldA, operator, fieldB] = logicParts;
                        const decimalA = new Decimal(item[fieldA] || 0);
                        const decimalB = new Decimal(item[fieldB] || 0);
                        let result = new Decimal(0);
                        if (operator === "-") result = decimalA.minus(decimalB);
                        else if (operator === "+") result = decimalA.plus(decimalB);
                        else if (operator === "*") result = decimalA.times(decimalB);
                        else if (operator === "/" && !decimalB.isZero()) result = decimalA.dividedBy(decimalB);
                        
                        groups[groupKey][col.header] = groups[groupKey][col.header].plus(result);
                    }
                } else if (calculation.function === "SUM") {
                    const value = new Decimal(item[calculation.field] || 0);
                    groups[groupKey][col.header] = groups[groupKey][col.header].plus(value);
                }
            });
        }

        let aggregatedData = Object.values(groups);
        aggregatedData.forEach((group) => {
            columns.forEach((col: any) => {
                if (col.calculation?.function === "AVG") {
                    const total = group[col.header];
                    group[col.header] = group["_count"] > 0 ? total.dividedBy(group["_count"]) : new Decimal(0);
                } else if (col.calculation?.function === "COUNT") {
                    group[col.header] = new Decimal(group["_count"]);
                }
            });
            Object.keys(group).forEach(key => {
                if (group[key] instanceof Decimal) {
                    group[key] = group[key].toString();
                }
            })
            delete group["_count"];
        });

        response.status(200).send({ data: { results: aggregatedData, definition: definition } });

    } catch (error) {
        logger.error("Error in generateCustomReport:", error);
        response.status(500).send({ error: { message: "Failed to generate report." } });
    }
  });
});