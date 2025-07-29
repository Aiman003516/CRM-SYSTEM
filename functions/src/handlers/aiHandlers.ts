// functions/src/handlers/aiHandlers.ts
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import { GoogleGenerativeAI } from "@google/generative-ai";

const db = admin.firestore();

// Initialize Gemini AI. Ensure you have set the API key in your environment.
// Run: firebase functions:config:set gemini.key="YOUR_API_KEY"
let genAI: GoogleGenerativeAI;
try {
  const geminiKey = process.env.GEMINI_KEY || "";
  if (!geminiKey) {
    logger.warn("Gemini API key not found in environment variables. Using functions.config().");
    // Fallback for older config method
    const functions = require("firebase-functions");
    genAI = new GoogleGenerativeAI(functions.config().gemini.key);
  } else {
    genAI = new GoogleGenerativeAI(geminiKey);
  }
} catch (e) {
  logger.error("Could not initialize GoogleGenerativeAI. Check API key configuration.", e);
}


// ===================================================================
// AI-POWERED REPORT MARKETPLACE FUNCTIONS
// ===================================================================

/**
 * Triggered when a new report template is created.
 * It generates a vector embedding from the template's text and saves it back.
 */
export const generateTemplateEmbedding = onDocumentCreated("reportTemplates/{templateId}", async (event) => {
  const templateData = event.data?.data();
  if (!templateData) {
    logger.error("No data associated with the event.");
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

/**
 * A callable function to find report templates using semantic search.
 */
export const findSimilarTemplates = onCall({ cors: true }, async (request) => {
  if (!request.data.query) {
    throw new HttpsError("invalid-argument", "A 'query' parameter is required.");
  }

  try {
    const query = request.data.query;

    // 1. Generate an embedding for the user's search query
    const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const queryResult = await embeddingModel.embedContent(query);
    const queryEmbedding = queryResult.embedding.values;

    // 2. Get all templates from Firestore that have an embedding
    const templatesSnapshot = await db.collection("reportTemplates").where("embeddingVector", "!=", null).get();
    if (templatesSnapshot.empty) {
      return { results: [] };
    }

    // 3. Calculate the similarity between the query and each template
    const results = templatesSnapshot.docs.map((doc) => {
      const template = doc.data();
      const templateEmbedding = template.embeddingVector;

      // This is a "dot product" similarity calculation.
      let similarity = 0;
      if (templateEmbedding && templateEmbedding.length === queryEmbedding.length) {
        for (let i = 0; i < queryEmbedding.length; i++) {
          similarity += queryEmbedding[i] * templateEmbedding[i];
        }
      }

      return { id: doc.id, ...template, similarity };
    });

    // 4. Sort the results to show the most similar templates first
    results.sort((a, b) => b.similarity - a.similarity);

    // 5. Return top matches with a reasonable similarity score
    return { results: results.filter((r) => r.similarity > 0.7).slice(0, 5) };
  } catch (error) {
    logger.error("Error finding similar templates:", error);
    throw new HttpsError("internal", "An error occurred while searching for templates.");
  }
});

// ===================================================================
// CUSTOM REPORT BUILDER ENGINE
// ===================================================================

/**
 * A callable function that takes a "report definition" object from the frontend,
 * securely builds a Firestore query, runs it, and returns the processed data.
 */
export const generateCustomReport = onCall({ cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "The function must be called while authenticated.");
  }
  const firmId = (await db.collection("users").doc(request.auth.uid).get()).data()?.firmId;
  if (!firmId) {
    throw new HttpsError("failed-precondition", "User firm could not be determined.");
  }

  const definition = request.data;
  const { dataSource, filters, calculation } = definition;

  // Validate the data source to prevent arbitrary collection access
  const allowedDataSources = ["clients", "tasks", "users", "reps", "services"];
  if (!allowedDataSources.includes(dataSource)) {
    throw new HttpsError("invalid-argument", `Data source '${dataSource}' is not allowed.`);
  }

  let query: admin.firestore.Query = db.collection(dataSource).where("firmId", "==", firmId);

  // Apply filters securely
  if (Array.isArray(filters)) {
    for (const filter of filters) {
      // Basic validation for filter properties
      if (filter.field && filter.operator && filter.value !== undefined) {
        query = query.where(filter.field, filter.operator, filter.value);
      }
    }
  }

  const snapshot = await query.get();
  const data = snapshot.docs.map((doc) => doc.data());

  // Perform post-query aggregation
  if (calculation?.groupBy) {
    const groups: { [key: string]: any } = {};

    for (const item of data) {
      const groupKey = item[calculation.groupBy] || "N/A";
      if (!groups[groupKey]) {
        groups[groupKey] = {
          group: groupKey,
          value: 0,
          count: 0,
        };
      }
      
      groups[groupKey].count += 1;
      
      // Handle different aggregation metrics
      if (calculation.metric?.function === 'SUM' && calculation.metric.field) {
        groups[groupKey].value += item[calculation.metric.field] || 0;
      }
    }

    // Convert groups object to array
    const aggregatedData = Object.values(groups);
    return { results: aggregatedData };
  }

  // If no aggregation, return raw filtered data
  return { results: data };
});