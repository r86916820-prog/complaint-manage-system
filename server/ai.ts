import { GoogleGenAI, Type } from "@google/genai";
import { db } from "./db.js"; // Note: we'll use local import paths

let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set. Please add it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

export interface AISuggestion {
  categoryId: string;
  priority: "low" | "medium" | "high" | "urgent";
  reasoning: string;
}

/**
 * Analyzes the title and description of a complaint, suggesting the best category and priority level.
 */
export async function suggestComplaintClassification(title: string, description: string): Promise<AISuggestion> {
  // Graceful fallback if GEMINI_API_KEY is not available
  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY is missing. Falling back to rule-based suggestion.");
    return fallbackClassification(title, description);
  }

  try {
    const client = getAIClient();
    const categories = db.categories.getAll();
    const categoriesListStr = categories
      .map(c => `- ID: "${c.id}", Name: "${c.name}", Description: "${c.description}"`)
      .join("\n");

    const prompt = `You are an AI system for a city/organization Complaint Management System.
Analyze the following complaint and classify it.

COMPLAINT DETAILS:
Title: "${title}"
Description: "${description}"

AVAILABLE CATEGORIES:
${categoriesListStr}

SUGGESTED PRIORITIES:
- "low": Minor inconveniences, regular maintenance (e.g. minor trash, non-hazardous sidewalk repairs).
- "medium": Standard service interruptions, local issues (e.g. slow internet, trash pileup, streetlight out).
- "high": Major disruptions, safety hazards, large blockages (e.g. main pipe water leak, buzzing transformer/power outage, active illegal dumping).
- "urgent": Extreme hazards, immediate danger to life or infrastructure (e.g. sparks flying from live wires, major toxic spill, flooding in homes).

Your task:
1. Match the complaint to the single best Category ID from the list. If it does not fit, use "cat-10" (Others).
2. Determine the priority level ("low", "medium", "high", or "urgent").
3. Provide a brief 1-2 sentence reasoning in friendly, professional language explaining the classification.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert citizen grievance classifier. You are accurate, objective, and provide clear reasoning.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categoryId: {
              type: Type.STRING,
              description: "The exact matching category ID (e.g. 'cat-1')",
            },
            priority: {
              type: Type.STRING,
              description: "The suggested priority: low, medium, high, or urgent",
            },
            reasoning: {
              type: Type.STRING,
              description: "A short, professional 1-2 sentence explanation of your decision",
            },
          },
          required: ["categoryId", "priority", "reasoning"],
        },
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new Error("Received empty response from Gemini");
    }

    const suggestion: AISuggestion = JSON.parse(text);
    
    // Validate category exists, fallback to others if invalid
    const exists = categories.some(c => c.id === suggestion.categoryId);
    if (!exists) {
      suggestion.categoryId = "cat-10"; // Others
    }

    return suggestion;
  } catch (error) {
    console.error("Gemini API suggestion failed, using fallback:", error);
    return fallbackClassification(title, description);
  }
}

/**
 * Robust rule-based fallback classification when Gemini is unavailable.
 */
function fallbackClassification(title: string, description: string): AISuggestion {
  const text = (title + " " + description).toLowerCase();
  let categoryId = "cat-10"; // Others
  let priority: "low" | "medium" | "high" | "urgent" = "medium";
  let reasoning = "Rule-based analyzer: ";

  // Category detection
  if (text.includes("pothole") || text.includes("road") || text.includes("street") || text.includes("sidewalk") || text.includes("bridge") || text.includes("sign")) {
    categoryId = "cat-1"; // Road
    reasoning += "Identified road/infrastructure keywords. ";
  } else if (text.includes("water") || text.includes("leak") || text.includes("drain") || text.includes("sewer") || text.includes("pipe")) {
    categoryId = "cat-2"; // Water
    reasoning += "Detected plumbing/water leakage terms. ";
  } else if (text.includes("power") || text.includes("electricity") || text.includes("electric") || text.includes("light") || text.includes("wire") || text.includes("blackout") || text.includes("outage") || text.includes("transformer")) {
    categoryId = "cat-3"; // Electricity
    reasoning += "Spotted grid power or electricity indicators. ";
  } else if (text.includes("internet") || text.includes("wifi") || text.includes("broadband") || text.includes("telecom") || text.includes("fiber") || text.includes("network")) {
    categoryId = "cat-4"; // Internet
    reasoning += "Linked with connectivity and network issues. ";
  } else if (text.includes("garbage") || text.includes("waste") || text.includes("trash") || text.includes("rubbish") || text.includes("dump") || text.includes("bin")) {
    categoryId = "cat-5"; // Garbage
    reasoning += "Matched with waste or sanitation concerns. ";
  } else if (text.includes("school") || text.includes("education") || text.includes("teacher") || text.includes("college") || text.includes("class")) {
    categoryId = "cat-6"; // Education
    reasoning += "Categorized under academic institution queries. ";
  } else if (text.includes("bus") || text.includes("train") || text.includes("metro") || text.includes("transport") || text.includes("fare") || text.includes("ticket")) {
    categoryId = "cat-7"; // Transport
    reasoning += "Associated with public transportation infrastructure. ";
  } else if (text.includes("doctor") || text.includes("hospital") || text.includes("medical") || text.includes("health") || text.includes("ambulance") || text.includes("clinic")) {
    categoryId = "cat-8"; // Medical
    reasoning += "Correlated with medical or local healthcare services. ";
  } else if (text.includes("police") || text.includes("crime") || text.includes("rob") || text.includes("thief") || text.includes("scam") || text.includes("assault") || text.includes("security")) {
    categoryId = "cat-9"; // Police
    reasoning += "Referred to civic security or law enforcement. ";
  } else {
    reasoning += "Set to default category due to general grievance text. ";
  }

  // Priority detection
  if (text.includes("spark") || text.includes("fire") || text.includes("explosion") || text.includes("danger") || text.includes("immediate") || text.includes("hazard") || text.includes("flood") || text.includes("toxic")) {
    priority = "urgent";
    reasoning += "Determined high danger level based on hazard signals.";
  } else if (text.includes("leak") || text.includes("massive") || text.includes("accident") || text.includes("urgent") || text.includes("broken")) {
    priority = "high";
    reasoning += "Upgraded priority to high owing to structural or leakage terminology.";
  } else if (text.includes("slow") || text.includes("minor") || text.includes("request") || text.includes("routine")) {
    priority = "low";
    reasoning += "Assigned low priority for routine/minor upkeep request.";
  } else {
    priority = "medium";
    reasoning += "Assigned medium priority for standard service interruptions.";
  }

  return { categoryId, priority, reasoning };
}
