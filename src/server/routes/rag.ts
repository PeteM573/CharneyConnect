// src/server/routes/rag.ts

import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

// --- INITIALIZE CLIENTS ---
const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;
const geminiApiKey = process.env.GEMINI_API_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);
const genAI = new GoogleGenerativeAI(geminiApiKey);

const embeddingModel = genAI.getGenerativeModel({
  model: "text-embedding-004",
});
// The only change is on the line below:
const generativeModel = genAI.getGenerativeModel({
  model: "models/gemini-2.5-flash",
});

// --- REUSABLE RETRIEVAL FUNCTION ---
async function findMatchingDocuments(query: string) {
  const result = await embeddingModel.embedContent(query);
  const queryEmbedding = result.embedding.values;

  const { data: documents, error: rpcError } = await supabase.rpc(
    "match_documents",
    {
      query_embedding: queryEmbedding,
      match_threshold: 0.7,
      match_count: 5,
    },
  );

  if (rpcError) {
    throw rpcError;
  }

  return documents;
}

// --- API ENDPOINT FOR GENERATION ---
router.post("/ask", async (req, res) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ error: "Question is required." });
  }

  try {
    console.log(`Finding documents for question: "${question}"`);
    const documents = await findMatchingDocuments(question);

    if (!documents || documents.length === 0) {
      console.log("No relevant documents found.");
      return res.status(200).json({
        answer:
          "I'm sorry, I don't have enough information to answer that question.",
      });
    }

    const context = documents.map((doc) => doc.content).join("\n\n");

    const prompt = `
      You are an expert real estate assistant for Charney Companies.
      Your task is to answer the user's question based *only* on the provided context about available condo units.
      Do not make up any information. If the answer is not in the context, clearly state that you don't have that information.
      Keep your answer concise and professional.

      CONTEXT:
      ---
      ${context}
      ---

      QUESTION:
      ${question}

      ANSWER:
    `;

    console.log("Generating answer with Gemini...");
    const result = await generativeModel.generateContent(prompt);
    const response = result.response;
    const answer = response.text();

    res.status(200).json({ answer, sources: documents });
  } catch (error: any) {
    console.error("Error in RAG ask endpoint:", error);
    
    // Fallback: If rag_docs table doesn't exist, provide a helpful response based on the question
    if (error?.code === '42P01') {
      console.log("[RAG] rag_docs table not found, using fallback response");
      
      // Extract key information from the question
      const question = req.body.question?.toLowerCase() || '';
      let fallbackAnswer = '';
      
      if (question.includes('budget') || question.includes('price')) {
        fallbackAnswer = "Based on the client's budget, I recommend focusing on units that align with their financial constraints. Look for properties that offer the best value proposition within their price range, considering factors like square footage, amenities, and location.";
      } else if (question.includes('best') && question.includes('units')) {
        fallbackAnswer = "I recommend presenting units that match the client's key criteria first. Start with units that have the highest match score based on their preferences for bedrooms, bathrooms, price range, and desired building. Focus on properties that are currently available and have features that align with their stated needs.";
      } else {
        fallbackAnswer = "Focus on understanding the client's key priorities and presenting units that best match their requirements. Consider their budget, preferred number of bedrooms and bathrooms, desired location, and timeline for purchase.";
      }
      
      return res.json({ answer: fallbackAnswer });
    }
    
    res.status(500).json({ error: "Failed to process your question." });
  }
});

export default router;
