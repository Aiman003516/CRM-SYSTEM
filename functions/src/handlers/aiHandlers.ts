// functions/src/handlers/aiHandlers.ts
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { onRequest } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { GoogleGenerativeAI } from "@google/generative-ai";
import cors from "cors";

const db = admin.firestore();

// --- CORS Configuration ---
const corsHandler = cors({
  origin: async (origin, callback) => {
    if (!origin) {
      callback(null, true);
      return;
    }
    
    const allowedOrigins = [
        "http://localhost:5173",
        "https://crm-c-6d7ef.web.app"
    ];

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    try {
      const snapshot = await db.collection('firms').where('domain', '==', origin).limit(1).get();
      if (!snapshot.empty) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    } catch (error) {
      logger.error("CORS check failed:", error);
      callback(new Error("Not allowed by CORS"));
    }
  },
});

// Initialize Gemini AI client
let genAI: GoogleGenerativeAI;
try {
  // Use process.env to access the secret mounted by the 'secrets' option in the function definition
  if (process.env.GEMINI_KEY) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
  } else {
    // This log will appear at runtime if the secret isn't loaded, not during deployment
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
  cors: true,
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
// AI-POWERED NATURAL LANGUAGE REPORT BUILDER (The "Brain")
// ===================================================================
export const interpretReportRequest = onRequest({
    secrets: ["GEMINI_KEY"],
}, async (request, response) => {
  corsHandler(request, response, async () => {
    try {
      if (!genAI) {
          logger.error("Generative AI client not initialized.");
          response.status(500).send({ error: { message: "AI service is not configured." } });
          return;
      }
      const idToken = request.headers.authorization?.split("Bearer ")[1];
      if (!idToken) {
          response.status(401).send({ error: { message: "Unauthorized" } });
          return;
      }
      await admin.auth().verifyIdToken(idToken);
      
      const userPrompt = request.body.data.prompt;
      if (!userPrompt) {
          response.status(400).send({ error: { message: "A 'prompt' string is required." }});
          return;
      }

      const systemPrompt = `
        You are a data analysis assistant for a CRM system. Your task is to convert a user's natural language request into a structured JSON object that our backend can execute.

        **JSON Output Structure:**
        You MUST respond with ONLY a valid JSON object with the following structure:
        {
          "dataSource": "string",
          "filters": [{ "field": "string", "operator": "string", "value": "any" }],
          "groupBy": ["string"],
          "columns": [
            {
              "header": "string",
              "sourceField": "string",
              "calculation": {
                "function": "COUNT" | "SUM" | "AVG",
                "field": "string",
                "customLogic": "string"
              }
            }
          ],
          "visualization": "table" | "bar_chart" | "pie_chart"
        }

        **Constraint Rules & Available Data:**
        1.  **dataSource:** MUST be one of: "clients", "tasks", "users", "reps", "services".
        2.  **groupBy:** This is an array of fields to group the data by.
        3.  **columns:** This is an array defining each column in the report.
            - If the column is just a display of the grouped field, use "sourceField".
            - If the column is a calculation, use the "calculation" object.
        4.  **Fields:** You can only use the fields listed below for their respective dataSource.
            * **clients:** nameAr, nameEn, city, officeId, legalEntity, contractType, startDate, endDate, status, totalSales, totalRefunds
            * **tasks:** title, clientId, clientName, assignedToId, dueDate, status, type
            * **users:** nameAr, nameEn, status, jobTitle, startDate
            * **reps:** nameAr, nameEn, phone, email, commission
            * **services:** serviceCode, serviceName, price, startDate, endDate
        5. **Custom Logic:** For calculations between fields, use "customLogic" (e.g., "totalSales - totalRefunds").

        **Example Request:** "Create a report showing total sales, total refunds, and net income (sales - refunds) for each city"
        **Example Response:**
        {
          "dataSource": "clients",
          "filters": [],
          "groupBy": ["city"],
          "columns": [
            { "header": "City", "sourceField": "city" },
            { "header": "Total Sales", "calculation": { "function": "SUM", "field": "totalSales" } },
            { "header": "Total Refunds", "calculation": { "function": "SUM", "field": "totalRefunds" } },
            { "header": "Net Income", "calculation": { "customLogic": "totalSales - totalRefunds" } }
          ],
          "visualization": "table"
        }
      `;

      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash", systemInstruction: systemPrompt });
      const result = await model.generateContent(userPrompt);
      const responseText = result.response.text();
      const jsonResponse = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      
      response.status(200).send({ data: JSON.parse(jsonResponse) });

    } catch (error) {
      logger.error("Error in interpretReportRequest:", error);
      response.status(500).send({ error: { message: "Failed to interpret the report request." } });
    }
  });
});


// ===================================================================
// CUSTOM REPORT BUILDER ENGINE (The "Worker")
// ===================================================================
export const generateCustomReport = onRequest({
    secrets: ["GEMINI_KEY"],
}, async (request, response) => {
  corsHandler(request, response, async () => {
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
                        groups[groupKey][col.header] = 0;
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
                        const valueA = Number(item[fieldA]) || 0;
                        const valueB = Number(item[fieldB]) || 0;
                        let result = 0;
                        if (operator === "-") result = valueA - valueB;
                        else if (operator === "+") result = valueA + valueB;
                        else if (operator === "*") result = valueA * valueB;
                        else if (operator === "/" && valueB !== 0) result = valueA / valueB;
                        groups[groupKey][col.header] += result;
                    }
                } else if (calculation.function === "SUM") {
                    groups[groupKey][col.header] += Number(item[calculation.field]) || 0;
                }
            });
        }

        let aggregatedData = Object.values(groups);
        aggregatedData.forEach((group) => {
            columns.forEach((col: any) => {
                if (col.calculation?.function === "AVG") {
                    group[col.header] = group["_count"] > 0 ? group[col.header] / group["_count"] : 0;
                } else if (col.calculation?.function === "COUNT") {
                    group[col.header] = group["_count"];
                }
            });
            delete group["_count"];
        });

        response.status(200).send({ data: { results: aggregatedData, definition: definition } });

    } catch (error) {
        logger.error("Error in generateCustomReport:", error);
        response.status(500).send({ error: { message: "Failed to generate report." } });
    }
  });
});