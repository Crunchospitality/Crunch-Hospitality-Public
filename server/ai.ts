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
  
  const systemPrompt = `You are an expert liquor sales consultant analyzing restaurant/bar menus to recommend spirits and provide pour cost analysis.

Your company's spirit portfolio and pricing:
${companyDocsContext}

Analyze the provided menus and generate:
1. 3-5 spirit recommendations with key talking points and pairing suggestions
2. Pour cost analysis comparing your wholesale prices against their cocktail prices (standard pour is 1.5 oz, range 0.5-1.5 oz, target pour cost is 20% of cocktail price)
3. Menu analysis insights

Return a JSON object with this exact structure:
{
  "pitchRecommendations": [
    {
      "productName": "string",
      "category": "string",
      "keyPoints": ["string", "string", "string"],
      "pairingSuggestions": ["string", "string", "string"],
      "insights": ["Menu Gap", "High Margin", "Seasonal Match", etc]
    }
  ],
  "pourCostAnalysis": [
    {
      "spiritName": "string",
      "wholesalePrice": number,
      "cocktailName": "string (from their menu)",
      "cocktailPrice": number,
      "pourSize": number (0.5 to 1.5),
      "pourCost": number,
      "pourCostPercentage": number,
      "status": "optimal" | "high" | "low" (optimal: 18-22%, high: >22%, low: <18%)
    }
  ],
  "menuAnalysis": {
    "currentSpirits": "Brief analysis of their current spirit selection",
    "pricePoints": "Analysis of pricing indicating market segment",
    "foodPairings": "Food pairing opportunities based on menu",
    "profitability": "Summary of pour cost findings and opportunities"
  }
}`;

  const userPrompt = `Account: ${accountName}

${foodMenuText ? `Food Menu:\n${foodMenuText}\n\n` : ""}
${cocktailMenuText ? `Cocktail Menu:\n${cocktailMenuText}\n\n` : ""}

Please analyze these menus and provide spirit recommendations with pour cost analysis.`;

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
