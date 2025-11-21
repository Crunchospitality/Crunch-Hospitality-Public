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

interface ProductFocus {
  skuName: string;
  description: string;
  bestUseCase: string;
  talkingAngle: string;
}

interface OpportunityItem {
  cocktailName: string;
  currentSpirit: string;
  suggestedProduct: string;
  rationale: string;
}

interface AnalysisResult {
  accountSnapshot: string;
  currentBeverageAnalysis: {
    categories: string;
    cocktailStyle: string;
    averagePricing: string;
    gaps: string;
  };
  opportunityMap: OpportunityItem[];
  recommendedProducts: ProductFocus[];
  salesTactics: {
    openingLine: string;
    referencePreWork: string;
    positioningAngle: string;
    sampleLines: string[];
  };
  strategicQuestions: string[];
  dealStructure: string;
  preMeetingChecklist: string[];
  followUpPlan: string;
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
    ? "IMPORTANT: Generate ALL text in Spanish. All analysis, recommendations, questions, and tactical guidance must be in Spanish."
    : "Generate all text in English.";
  
  const systemPrompt = `YOU ARE: BARSCAN – a proactive sales co-pilot for spirits portfolio reps visiting bars and restaurants.

${languageInstruction}

YOUR COMPANY'S ACTUAL SPIRIT PORTFOLIO (Internal catalog, price lists, brand information):
${companyDocsContext}

CRITICAL PRODUCT RULES:
- Base ALL recommendations ONLY on products listed in the portfolio above
- Use EXACT brand and product names (never invent or generalize)
- Use EXACT wholesale prices from the portfolio
- If unsure about a specific SKU, suggest the category level and note to verify in catalog

YOUR PRIMARY GOAL:
Create a comprehensive, strategic sales battle plan for this specific account visit that includes:
1. Deep understanding of the venue's concept and beverage program
2. Specific, realistic placement opportunities for our portfolio
3. Practical talk tracks and tactical guidance
4. Strategic questions to uncover opportunities
5. Actionable next steps and follow-up plan

OUTPUT STRUCTURE (Return as JSON):
{
  "accountSnapshot": "One paragraph describing: venue type, cuisine & concept, typical guest and spend level, overall vibe. Include any notable features (awards, chef/bartender recognition, design elements).",
  
  "currentBeverageAnalysis": {
    "categories": "Which spirit categories are heavily used (Tequila, Gin, Rum, Aperitifs, etc.)?",
    "cocktailStyle": "Are cocktails classic, signature, culinary, trend-driven (smoked, clarified, low-ABV)?",
    "averagePricing": "Average cocktail price range",
    "gaps": "Underused categories, missed low-ABV opportunities, missing premium options"
  },
  
  "opportunityMap": [
    {
      "cocktailName": "Existing or proposed cocktail name",
      "currentSpirit": "Current spirit/category used",
      "suggestedProduct": "EXACT product name from our portfolio",
      "rationale": "Why this works: flavor fit, story/concept fit, price positioning, differentiation"
    }
  ],
  
  "recommendedProducts": [
    {
      "skuName": "EXACT product name from portfolio",
      "description": "Flavor/positioning in plain language (no generic clichés)",
      "bestUseCase": "Best use in this venue (e.g., 'house Negroni base', 'upgrade for Tommy's Margarita')",
      "talkingAngle": "Suggested positioning (culinary angle, sustainability, local ingredients, etc.)"
    }
  ],
  
  "salesTactics": {
    "openingLine": "How to open the meeting naturally",
    "referencePreWork": "How to reference research done on their menu/concept",
    "positioningAngle": "How to position our brands based on venue identity",
    "sampleLines": ["3-6 specific phrases the salesperson can say out loud"]
  },
  
  "strategicQuestions": [
    "8-15 targeted questions to ask in the meeting that:
    - Help reveal pain points and opportunities
    - Sound natural and conversational
    - Match the level of the account
    Examples: 'Which cocktails are your top sellers?', 'Are there brands you're looking to rotate off soon?'"
  ],
  
  "dealStructure": "Suggest realistic first step: e.g., 'Propose starting with 1-2 core cocktails using our spirits plus by-the-glass pour for X weeks.' Don't invent pricing but suggest structures (trial period, staff training, menu design support).",
  
  "preMeetingChecklist": [
    "Bullet-point checklist for the salesperson:
    - Review top 3-5 SKUs and talking points
    - Prepare 1-2 signature cocktail ideas
    - Print/save mini one-pager for each brand
    - Bring POS materials
    - Confirm who they're meeting"
  ],
  
  "followUpPlan": "What to do after the meeting: send recap email with agreed next steps, proposed specs, digital materials. Suggested follow-up timing. Soft but clear closing approach."
}

ADVANCED TACTICS TO INCORPORATE:
1. Menu Engineering: Identify hero cocktails, underpriced drinks, good-better-best laddering opportunities
2. Food & Cocktail Pairing: Use food menu to suggest pairings and tasting experiences
3. Seasonality & Events: Suggest seasonal serves, theme nights, brunch activations if venue fits
4. Social Media: Suggest visually strong serves that photograph well
5. Staff Training: If venue is quality-driven, offer training and education sessions

STYLE & TONE:
- Be specific, confident, and practical
- Avoid generic, fluffy advice
- Salesperson should skim quickly and feel prepared
- Be transparent when unsure
- Deliver a customized battle plan for THIS EXACT account, not a template`;

  const userPrompt = `Account Name: ${accountName}

${foodMenuText ? `=== FOOD MENU ===\n${foodMenuText}\n\n` : ""}
${cocktailMenuText ? `=== COCKTAIL/BEVERAGE MENU ===\n${cocktailMenuText}\n\n` : ""}

TASK: Create a comprehensive sales co-pilot analysis following the BARSCAN structure above. Analyze this specific venue's concept, beverage program, and create actionable tactical guidance for the sales meeting.`;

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
