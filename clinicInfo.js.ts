import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getClinicInfo() {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "Find detailed information about Aashia Clinic in Karachi, Pakistan. Include services offered, doctors, and any other relevant professional details for a website.",
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  return response.text;
}
