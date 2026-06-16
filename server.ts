import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// support larger base64 file uploads
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ limit: "25mb", extended: true }));

// Lazy initializer for Google GenAI client to avoid crash if env is missing at startup
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set. Please set it in Settings > Secrets in AI Studio.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API endpoint to analyze clothing items inside base64 style image
app.post("/api/analyze", async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      res.status(400).json({ error: "Missing uploaded image property 'image' in base64 format." });
      return;
    }

    // Attempt to initialize and acquire safe Gemini client
    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (apiErr: any) {
      res.status(500).json({
        error: "Configuration Error",
        message: apiErr.message || "Gemini API key is not configured.",
      });
      return;
    }

    // Handle extraction of base64 format and mime-type
    let mimeType = "image/jpeg";
    let base64Data = image;

    if (image.startsWith("data:")) {
      const parts = image.split(";base64,");
      if (parts.length === 2) {
        mimeType = parts[0].replace("data:", "");
        base64Data = parts[1];
      }
    }

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    };

    const promptText = `
      You are a highly stylish Fashion Specialist, stylist expert, and clothing recognition engine.
      Analyze the fashion choices, garments, and accessories visible in the uploaded photo.
      Identify distinct clothing items worn, give style ratings, suggest approximate brands or notable designers, provide realistic price estimations, and output structured details about the look.
      
      For each item:
      - Create a precise list of standard styling features (category, probable brand, price estimations, materials/colors, and styling tips).
      - Provide highly descriptive search keywords optimized for Google Shopping/Search so the user can easily find and purchase a similar item online.

      Be accurate, professional, and sophisticated in your aesthetic taxonomy. If certain details are obscure, suggest high-quality brands known for that exact style aesthetic (e.g. streetwear brand like Supreme/Stussy, quiet luxury like Loro Piana/Brunello Cucinelli, fast-fashion like Zara/H&M, athletic like Nike/Adidas).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [imagePart, promptText],
      config: {
        systemInstruction: "You are a professional fashion stylist and clothing identification API.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            styleAesthetic: {
              type: Type.STRING,
              description: "The primary style theme / genre of the outfit (e.g. Streetwear, Quiet Luxury, Minimalist, Business Casual, Y2K Grit, Parisian Chic)."
            },
            aestheticDetails: {
              type: Type.STRING,
              description: "A summary explaining why this style coordinates well, its key color palette, silhouette notes, and overall style vibe."
            },
            overallRating: {
              type: Type.STRING,
              description: "A friendly rating or grade of the outfit cohesion (e.g., 'A+', 'S-tier', '9.2/10') with a 1-phrase chic tagline."
            },
            items: {
              type: Type.ARRAY,
              description: "List of individual clothing items, garments, footwear, and visible accessories identified.",
              items: {
                type: Type.OBJECT,
                properties: {
                  category: {
                    type: Type.STRING,
                    description: "Specific item type (e.g., Oversized Blazer, Tailored Wool Trouser, Retro Leather Sneaker)."
                  },
                  probableBrand: {
                    type: Type.STRING,
                    description: "Likely original brand OR highly representative designer brand equivalent (e.g. Celine, Carhartt WIP, Arc'teryx, Uniqlo)."
                  },
                  estimatedPrice: {
                    type: Type.STRING,
                    description: "Realistic price estimations (e.g. '$60 - $90' or '$350+')."
                  },
                  colorAndMaterial: {
                    type: Type.STRING,
                    description: "Colors, texturing, or fabric details pattern (e.g., Cream structured linen, washed charcoal cotton denim, matte black metal hardware)."
                  },
                  stylingTips: {
                    type: Type.STRING,
                    description: "Brief professional advice on matches or alterations to style this specific piece beautifully."
                  },
                  shoppingKeywords: {
                    type: Type.STRING,
                    description: "Descriptive terms to paste into search engines to buy similar clothing online (e.g., 'womens linen white blazer double breasted tailored')."
                  }
                },
                required: ["category", "probableBrand", "estimatedPrice", "colorAndMaterial", "stylingTips", "shoppingKeywords"]
              }
            }
          },
          required: ["styleAesthetic", "aestheticDetails", "overallRating", "items"]
        }
      }
    });

    const textOutput = response.text;
    if (!textOutput) {
      res.status(500).json({ error: "No response text generated from fashion analysis model." });
      return;
    }

    // Try to parse JSON output cleanly
    try {
      const parsedData = JSON.parse(textOutput.trim());
      res.json(parsedData);
    } catch (parseError) {
      console.error("Failed to parse Gemini output as JSON. Raw text:", textOutput);
      res.status(500).json({
        error: "Parse Error",
        message: "Failed parsing clothing response format. Please try again with a clearer image.",
        rawOutput: textOutput,
      });
    }
  } catch (error: any) {
    console.error("Error in style analyzer handler:", error);
    res.status(500).json({
      error: "Analysis Error",
      message: error.message || "An error occurred during fashion analysis. Please try again.",
    });
  }
});

// Configure Vite or Static Files depending on environment
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Express to run with Vite development middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving pre-built production static assets...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    
    // Fallback for single-page routing
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Style Finder full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error("Critical error setting up Style Finder server:", err);
});
