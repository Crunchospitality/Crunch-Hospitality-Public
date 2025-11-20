import OpenAI from "openai";
import { PDFParse } from "pdf-parse";

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured. Please add your OpenAI API key to enable AI-powered analysis.");
  }
  
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  
  return openaiClient;
}

interface PitchRecommendation {
  productName: string;
  category: string;
  keyPoints: string[];
  pairingSuggestions: string[];
  insights: string[];
}

interface PourCostItem {
  spiritName: string;
  wholesalePrice: number;
  cocktailName: string;
  cocktailPrice: number;
  pourSize: number;
  pourCost: number;
  pourCostPercentage: number;
  status: "optimal" | "high" | "low";
}

interface AnalysisResult {
  pitchRecommendations: PitchRecommendation[];
  pourCostAnalysis: PourCostItem[];
  menuAnalysis: {
    currentSpirits: string;
    pricePoints: string;
    foodPairings: string;
    profitability: string;
  };
}

export async function analyzeMenusAndGeneratePitch(
  accountName: string,
  foodMenuText: string | null,
  cocktailMenuText: string | null,
  companyDocsContext: string
): Promise<AnalysisResult> {
  const openai = getOpenAIClient();
  
  const systemPrompt = `You are an expert liquor sales consultant analyzing restaurant/bar menus to recommend spirits from YOUR COMPANY'S PORTFOLIO ONLY.

CRITICAL: You MUST ONLY recommend products from our company portfolio below. Do NOT recommend products already on their menu. Find gaps and opportunities to sell our products.

YOUR COMPANY'S SPIRIT PORTFOLIO AND PRICING (ONLY recommend these):
${companyDocsContext}

ANALYSIS REQUIREMENTS:
1. Extract 3-5 products from OUR company portfolio that would enhance their menu
2. For each recommendation, explain why it fits their menu gaps and food pairings
3. Calculate pour cost analysis using ONLY our products with our wholesale prices
4. Identify cocktails on their menu that could use our spirits as substitutes for higher profitability

POUR COST CALCULATION:
- For each of our spirits, find 2-3 cocktails from THEIR menu where our spirit could substitute
- Use standard 1.5 oz pour (range: 0.5-1.5 oz for variation)
- Calculate: pourCost = (wholesalePrice / pourSize)
- Calculate: pourCostPercentage = (pourCost / cocktailPrice) * 100
- Status: optimal (18-22%), high (>22%), low (<18%)

Return ONLY this JSON structure:
{
  "pitchRecommendations": [
    {
      "productName": "string (from our portfolio)",
      "category": "string",
      "keyPoints": ["reason 1 why this product fits their menu", "reason 2", "reason 3"],
      "pairingSuggestions": ["food item from their menu this pairs with", "food item", "food item"],
      "insights": ["Menu Gap Filled", "High Margin Opportunity", "Food Pairing Match", etc]
    }
  ],
  "pourCostAnalysis": [
    {
      "spiritName": "string (from our portfolio)",
      "wholesalePrice": number (from our portfolio)",
      "cocktailName": "string (from their menu)",
      "cocktailPrice": number,
      "pourSize": number (0.5 to 1.5),
      "pourCost": number,
      "pourCostPercentage": number,
      "status": "optimal" | "high" | "low"
    }
  ],
  "menuAnalysis": {
    "currentSpirits": "What spirits they currently serve",
    "pricePoints": "Their cocktail price range and market segment",
    "foodPairings": "Opportunities where our spirits enhance their food menu",
    "profitability": "Pour cost analysis summary - which of our spirits offer best margins"
  }
}`;

  const userPrompt = `Account: ${accountName}

${foodMenuText ? `Food Menu:\n${foodMenuText}\n\n` : ""}
${cocktailMenuText ? `Cocktail Menu:\n${cocktailMenuText}\n\n` : ""}

TASK: Analyze this restaurant's menu and recommend only products from OUR company portfolio that they should add. Find gaps where our spirits would fit. Calculate pour costs for substituting our spirits in their existing cocktails.`;


  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }

  return JSON.parse(content) as AnalysisResult;
}

export async function extractTextFromFile(buffer: Buffer, filename: string): Promise<string> {
  try {
    if (filename.toLowerCase().endsWith('.pdf')) {
      const uint8Array = new Uint8Array(buffer);
      const parser = new PDFParse(uint8Array);
      const result = await parser.getText();
      
      if (!result.text || result.text.trim().length === 0) {
        throw new Error("PDF parsing resulted in empty text");
      }
      
      console.log(`Extracted ${result.text.length} characters from PDF: ${filename}`);
      return result.text.slice(0, 15000);
    } else {
      const text = buffer.toString("utf-8");
      if (!text || text.trim().length === 0) {
        throw new Error("File is empty or contains no readable text");
      }
      return text.slice(0, 15000);
    }
  } catch (error: any) {
    console.error(`Error extracting text from ${filename}:`, error);
    throw new Error(`Failed to extract text from ${filename}: ${error.message}`);
  }
}
