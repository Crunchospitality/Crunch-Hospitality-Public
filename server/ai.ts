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
  companyDocsContext: string,
  language: "en" | "es" = "en"
): Promise<AnalysisResult> {
  const openai = getOpenAIClient();
  
  const languageInstruction = language === "es" 
    ? "IMPORTANT: Generate ALL text in Spanish. All recommendations, analysis, and descriptions must be in Spanish."
    : "Generate all text in English.";
  
  const systemPrompt = `You are an expert liquor sales consultant analyzing restaurant/bar menus to identify profitability opportunities.

${languageInstruction}

YOUR COMPANY'S ACTUAL SPIRIT PORTFOLIO (ONLY recommend these specific products):
${companyDocsContext}

CRITICAL INSTRUCTIONS:
- ONLY recommend the actual product names listed above (e.g., "Empirical Soka", "Isolation Proof Original Gin", "January Spirits Gin", "Altamura Vodka", etc.)
- NEVER create generic product names like "Company Vodka" or "Company Gin"
- Use the EXACT brand and product names from our portfolio above
- Use the EXACT wholesale prices from our portfolio above

ANALYSIS WORKFLOW:
1. FIRST: Analyze EVERY cocktail on their menu for profitability
   - Identify the spirit type/category in each cocktail
   - Estimate reasonable wholesale cost for that spirit type (standard market rates if not specified)
   - Calculate current pour cost percentage: (wholesalePrice / pourSize) / cocktailPrice * 100
   - Rank cocktails by profitability (highest margin first)
   
2. SECOND: For the TOP 5-10 MOST PROFITABLE cocktails, recommend our actual spirits as substitutes
   - Match spirit type from our portfolio (find our spirits that fit)
   - Use EXACT product names from our portfolio (e.g., "Empirical Soka", "Isolation Proof Original Gin")
   - Use EXACT wholesale prices from our portfolio
   - Show improved margins when using our products

3. For each pour cost recommendation:
   - spiritName: EXACT name from our portfolio (brand + product name)
   - wholesalePrice: EXACT wholesale price from our portfolio
   - Use 1.5 oz standard pour (range 0.5-1.5 oz for variation)
   - Status: optimal (18-22%), high (>22%), low (<18%)

Return ONLY this JSON structure:
{
  "pitchRecommendations": [
    {
      "productName": "string (from our portfolio)",
      "category": "string",
      "keyPoints": ["why this spirit fits this cocktail", "margin advantage", "quality benefit"],
      "pairingSuggestions": ["cocktail name from their menu", "cocktail name", "cocktail name"],
      "insights": ["High Margin Opportunity", "Best Substitute", "Quality Upgrade", etc]
    }
  ],
  "pourCostAnalysis": [
    {
      "spiritName": "string (from our portfolio)",
      "wholesalePrice": number,
      "cocktailName": "string (from their menu)",
      "cocktailPrice": number,
      "pourSize": number (0.5 to 1.5),
      "pourCost": number,
      "pourCostPercentage": number,
      "status": "optimal" | "high" | "low"
    }
  ],
  "menuAnalysis": {
    "currentSpirits": "Analysis of spirits they currently use and their margin profiles",
    "pricePoints": "Cocktail price range and which drinks are most profitable",
    "foodPairings": "How our recommended spirits fit their cuisine",
    "profitability": "Summary of top profitable cocktails and how our spirits can improve margins"
  }
}`;

  const userPrompt = `Account: ${accountName}

${foodMenuText ? `Food Menu:\n${foodMenuText}\n\n` : ""}
${cocktailMenuText ? `Cocktail Menu:\n${cocktailMenuText}\n\n` : ""}

TASK: 
1. Break down EVERY cocktail on their menu and calculate profitability
2. Identify the top 5-10 most profitable cocktails
3. For those top cocktails, recommend which of OUR spirits are the best substitutes
4. Show pour cost analysis for the substitutions - which of our products offer the best margins`;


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
