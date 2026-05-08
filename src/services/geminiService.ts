import { GoogleGenAI, Type } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

const getAI = () => {
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return aiInstance;
};

export const geminiService = {
  async predictRisk(shipmentData: any, disruptions: any[]) {
    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `As a Lead Supply Chain AI, analyze this shipment and recent disruptions. Predict risk score (0-100), identify specific failure points, and provide strategic optimization advice.
          Shipment info: ${JSON.stringify(shipmentData)}
          Current disruptions: ${JSON.stringify(disruptions)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              reasons: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              strategicAdvice: { type: Type.STRING },
              calculatedDelay: { type: Type.STRING }
            },
            required: ["score", "reasons", "suggestions", "strategicAdvice", "calculatedDelay"]
          }
        }
      });
      return JSON.parse(response.text);
    } catch (error) {
      console.error("Gemini risk prediction error:", error);
      return { 
        score: 50, 
        reasons: ["Real-time engine throttled"], 
        suggestions: ["Perform manual route verification"],
        strategicAdvice: "Connection to the predictive engine is currently unstable. Fallback to standard logistics protocols.",
        calculatedDelay: "Unknown"
      };
    }
  },

  async optimizeRoute(origin: string, destination: string, constraints: any = {}) {
    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Optimize route from ${origin} to ${destination} considering: ${JSON.stringify(constraints)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              optimizedPath: { type: Type.ARRAY, items: { type: Type.STRING } },
              estimatedTime: { type: Type.STRING },
              riskMitigation: { type: Type.STRING }
            },
            required: ["optimizedPath", "estimatedTime"]
          }
        }
      });
      return JSON.parse(response.text);
    } catch (error) {
      console.error("Gemini route optimization error:", error);
      return null;
    }
  },

  async generateNetworkReport(shipments: any[], disruptions: any[]) {
    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analyze the entire logistics network. 
          Shipments: ${JSON.stringify(shipments.map(s => ({ o: s.origin, d: s.destination, s: s.status })))}
          Disruptions: ${JSON.stringify(disruptions)}
          Provide a summary of overall health, key bottlenecks, and 3 strategic optimization recommendations.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              healthScore: { type: Type.NUMBER },
              summary: { type: Type.STRING },
              bottlenecks: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendations: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["healthScore", "summary", "bottlenecks", "recommendations"]
          }
        }
      });
      return JSON.parse(response.text);
    } catch (error) {
      console.error("Gemini network report error:", error);
      return {
        healthScore: 50,
        summary: "Analysis engine offline. Visual inspection recommended.",
        bottlenecks: ["Data stream congestion"],
        recommendations: ["Monitor active routes manually"]
      };
    }
  },

  async consultLogistician(query: string, shipments: any[], disruptions: any[]) {
    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `You are a Senior Logistics Expert. Use this data to answer accurately and concisely.
          Data: ${JSON.stringify({
            shipmentCount: shipments.length,
            disruptions: disruptions,
            activeRoutes: shipments.map(s => `${s.origin}->${s.destination} (${s.status})`)
          })}
          User Query: "${query}"`,
        config: {
          responseMimeType: "text/plain"
        }
      });
      return response.text;
    } catch (error) {
      console.error("Consultation error:", error);
      return "I'm having trouble accessing the neural link. Please try manual analysis.";
    }
  }
};
