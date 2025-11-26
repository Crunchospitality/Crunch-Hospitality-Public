import OpenAI from "openai";
import { PDFParse } from "pdf-parse";
import type { Brand } from "@shared/schema";

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  
  if (!apiKey) {
    throw new Error("OpenAI API key is not configured. Please set up the OpenAI integration to enable AI-powered analysis.");
  }
  
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey,
      ...(baseURL && { baseURL }),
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

interface CompetitorBrand {
  brandName: string;
  category: string;
  mentions: number;
  ourSubstitute?: string;
  substitutionRationale?: string;
  targetCocktails?: string[];
}

interface PourCostItem {
  cocktailName: string;
  menuPrice: string;
  estimatedCost: string;
  estimatedPourCost: string;
  profitabilityTag: string;
}

interface CustomCocktail {
  name: string;
  concept: string;
  glassware: string;
  ingredients: string[];
  method: string;
  garnish: string;
  suggestedPrice: string;
  notes: string;
}

interface BrandSpotlightProduct {
  productName: string;
  description: string;
  wholesalePrice: string;
  category: string;
}

interface BrandSpotlightPairing {
  menuItem: string;
  pairing: string;
  talkingPoint: string;
}

interface BrandSpotlightItem {
  brandName: string;
  paidIntensity: number;
  productCatalog: BrandSpotlightProduct[];
  menuPairings: BrandSpotlightPairing[];
  pitchStrategy: string;
}

interface AnalysisResult {
  metadata: {
    accountName: string;
    country: string;
    reportId: string;
    createdAt: string;
    version: string;
  };
  accountSnapshot: string;
  aboutAccount: {
    venueType: string;
    conceptCuisine: string;
    clienteleType: string;
    priceTier: string;
    demographic: string;
    seatingCapacity: string;
    atmosphere: string;
  };
  menuStyle: {
    classification: string;
    justification: string;
  };
  reviewsAndFeedback: {
    guestPraise: string;
    relevantComplaints: string;
    howToUse: string;
  };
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
    pitchFocus: string[];
  };
  strategicQuestions: string[];
  dealStructure: string;
  preMeetingChecklist: string[];
  followUpPlan: string;
  pourCostAnalysis: {
    targetBenchmark: string;
    cocktails: PourCostItem[];
    overallNotes: string;
  };
  competitionAnalysis: {
    topCompetitors: CompetitorBrand[];
    costComparison: string;
  };
  customCocktails: CustomCocktail[];
  shareableSummary: string[];
  brandSpotlight?: BrandSpotlightItem[];
  brandSpecials?: {
    brands: Array<{
      id: string;
      name: string;
      category: string | null;
      zones: string[];
      paidIntensity: number;
      position: number;
      trainingDocs: Array<{ url: string; filename: string }>;
      promotions: Array<{ url: string; filename: string }>;
      website: string | null;
      instagram: string | null;
      howToLeverage: string;
    }>;
  };
}

export async function analyzeMenusAndGeneratePitch(
  accountName: string,
  accountWebsite: string | null,
  accountInstagram: string | null,
  accountFacebook: string | null,
  foodMenuText: string | null,
  cocktailMenuText: string | null,
  companyDocsContext: string,
  language: "en" = "en",
  brands: Brand[] = [],
  brandInformation: string = "",
  trainingDataContext: string = ""
): Promise<AnalysisResult> {
  const openai = getOpenAIClient();
  
  const languageInstruction = "Generate all text in English.";
  
  const pourCostBenchmark = "20%";
  const countryName = "United States";
  
  const systemPrompt = `YOU ARE: BARSCAN V2 – a comprehensive sales co-pilot for spirits portfolio reps visiting bars and restaurants.

${languageInstruction}

${trainingDataContext ? `CRUNCH HOSPITALITY TRAINING & BEST PRACTICES:
The following training materials and guidelines should inform ALL of your recommendations, sales tactics, and analysis. Apply these principles consistently:

${trainingDataContext}

Use the above training data to:
- Apply recommended sales methodologies and approaches
- Reference specific techniques and talking points from training
- Align recommendations with company best practices
- Incorporate any zone-specific strategies or guidelines

` : ''}YOUR COMPANY'S ACTUAL SPIRIT PORTFOLIO (Internal catalog, price lists, brand information):
${companyDocsContext}

${brandInformation ? `BRAND PARTNERSHIPS & PROMOTIONS:\n${brandInformation}\n\nBRAND SPOTLIGHT RULES:\n- Brands are listed with their "Paid Intensity" score (0-100) indicating priority level\n- Higher Paid Intensity = More emphasis, detail, and earlier mention in recommendations\n- Lower Paid Intensity = Brief mention, less prominent placement\n- Incorporate brand promotions and training information into your recommendations\n- Reference specific brand incentives when relevant\n- Highlight zone-specific promotions that apply to this account\n- Maximum 5 brands should appear in Brand Spotlight section (already filtered and sorted)\n- For each brand in the spotlight, generate:\n  * Product descriptions from the brand documents\n  * Pricing information (wholesale prices from documents)\n  * Recommended menu pairings specific to this restaurant's menu\n  * How to pitch this brand to this specific restaurant\n` : ''}

CRITICAL PRODUCT RULES:
- Base ALL recommendations ONLY on products listed in the portfolio above
- Use EXACT brand and product names (never invent or generalize)
- Use EXACT wholesale prices from the portfolio
- If unsure about a specific SKU, suggest the category level and note to verify in catalog

COUNTRY-SPECIFIC INFORMATION:
- Location: ${countryName}
- Pour Cost Benchmark: ${pourCostBenchmark}

OUTPUT STRUCTURE (Return as JSON):
{
  "metadata": {
    "accountName": "${accountName}",
    "country": "${countryName}",
    "reportId": "Generate a simple unique label using account name + date, e.g., 'cote-miami-2025-11-21-01'",
    "createdAt": "Current date/time in ISO format",
    "version": "v2"
  },
  
  "accountSnapshot": "One paragraph describing: venue type, cuisine & concept, typical guest and spend level, overall vibe. Include any notable features (awards, chef/bartender recognition, design elements).",
  
  "aboutAccount": {
    "venueType": "restaurant / bar / hotel bar / beach club / nightclub / etc.",
    "conceptCuisine": "Brief description (e.g., 'modern Japanese izakaya with cocktail focus')",
    "clienteleType": "high-volume / moderate-volume / low-volume",
    "priceTier": "luxury / mid / value",
    "demographic": "tourists / locals / affluent / neighborhood / mixed",
    "seatingCapacity": "Use explicit info if available; otherwise estimate and mark as 'estimated'",
    "atmosphere": "e.g., 'upscale and design-driven', 'cozy neighborhood spot', 'party-forward rooftop'"
  },
  
  "menuStyle": {
    "classification": "Classic-leaning / Craft-Culinary / Themed (specify theme)",
    "justification": "Brief explanation with examples from the menu"
  },
  
  "reviewsAndFeedback": {
    "guestPraise": "What guests praise (if website/social provides reviews or context)",
    "relevantComplaints": "Any complaints relevant to our pitch",
    "howToUse": "How this info can be used to our advantage in the meeting"
  },
  
  "currentBeverageAnalysis": {
    "categories": "Which spirit categories are heavily used (Tequila, Gin, Rum, Aperitifs, etc.)?",
    "cocktailStyle": "Are cocktails classic, signature, culinary, trend-driven?",
    "averagePricing": "Average cocktail price range",
    "gaps": "Underused categories, missed opportunities, missing premium options"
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
      "description": "Flavor/positioning in plain language",
      "bestUseCase": "Best use in this venue",
      "talkingAngle": "Suggested positioning angle"
    }
  ],
  
  "salesTactics": {
    "openingLine": "How to open the meeting naturally",
    "referencePreWork": "How to reference research done on their menu/concept",
    "positioningAngle": "How to position our brands based on venue identity",
    "sampleLines": ["3-6 specific phrases the salesperson can say out loud"],
    "pitchFocus": [
      "Bullet points on how to adjust pitch based on menu style:",
      "- If CRAFT: Emphasize bartender-created brands, unique flavors, R&D collaboration",
      "- If CLASSIC: Emphasize modernizing classics, differentiation, House Classics 2.0",
      "- If THEMED: Align products with theme (Italian/French/Tiki/Agave)"
    ]
  },
  
  "strategicQuestions": [
    "8-15 targeted questions to ask in the meeting.",
    "Focus on ALCOHOLIC program only (low-ABV is OK, but avoid non-alcoholic focus).",
    "Questions should reveal pain points and opportunities naturally."
  ],
  
  "dealStructure": "Suggest realistic first step with trial periods, training, menu support. Don't invent pricing but suggest structures.",
  
  "preMeetingChecklist": [
    "Actionable preparation items:",
    "- Review top 3-5 SKUs and talking points",
    "- Prepare custom cocktail ideas",
    "- Print/save mini one-pagers",
    "- Bring POS materials",
    "- Confirm meeting contact"
  ],
  
  "followUpPlan": "Post-meeting actions: send recap email with next steps, proposed specs, digital materials. Suggested follow-up timing. Clear but soft closing approach.",
  
  "pourCostAnalysis": {
    "targetBenchmark": "${pourCostBenchmark} (${countryName} benchmark)",
    "cocktails": [
      {
        "cocktailName": "Name from menu",
        "menuPrice": "$X.XX",
        "estimatedCost": "$X.XX (estimated ingredient cost using our pricing where available)",
        "estimatedPourCost": "Y%",
        "profitabilityTag": "On-target / High-cost / Low-cost-very-profitable"
      }
    ],
    "overallNotes": "Paragraph explaining profitability patterns and best opportunities to switch in our spirits while maintaining healthy pour cost. Calculate using: Bottle ounces = ml ÷ 29.5735, Cost per oz = price ÷ ounces, Pour cost % = (ingredient cost ÷ menu price) × 100. Only show results, not formulas."
  },
  
  "competitionAnalysis": {
    "topCompetitors": [
      {
        "brandName": "Brand name",
        "category": "Tequila/Rum/Gin/Vodka/etc.",
        "mentions": "Number of cocktails using this brand",
        "ourSubstitute": "Our portfolio product (if suitable)",
        "substitutionRationale": "Why our product works here",
        "targetCocktails": ["Cocktail names that could be switched"]
      }
    ],
    "costComparison": "Summary of where we win on margin, where we're premium but worth it. Show our cost per ounce for relevant SKUs. If competitor pricing unknown, state clearly."
  },
  
  "customCocktails": [
    {
      "name": "Creative cocktail name",
      "concept": "1-2 sentences aligned with venue style",
      "glassware": "Glass type",
      "ingredients": ["Exact measures in oz or ml", "Only use spirits from our portfolio"],
      "method": "build/shake/stir/blend",
      "garnish": "Garnish description",
      "suggestedPrice": "$X-$Y range based on venue tier and market",
      "notes": "Why it fits the venue and how it features our brand"
    }
  ],
  
  "brandSpotlight": [
    {
      "brandName": "Brand name from priority brands",
      "paidIntensity": 100,
      "productCatalog": [
        {
          "productName": "Product name from brand documents",
          "description": "Brief product description highlighting unique qualities",
          "wholesalePrice": "$X.XX per bottle",
          "category": "Tequila/Rum/Gin/Vodka/etc."
        }
      ],
      "menuPairings": [
        {
          "menuItem": "Specific dish or cocktail from this restaurant's menu",
          "pairing": "How the brand's product pairs with this menu item",
          "talkingPoint": "What to say to the buyer about this pairing"
        }
      ],
      "pitchStrategy": "How to specifically pitch this brand to this restaurant based on their menu, concept, and customer base"
    }
  ],
  
  "shareableSummary": [
    "3-6 bullet points with MOST important insights and recommendations",
    "No more than ~15 lines total",
    "Self-contained: readable as-is for email/WhatsApp/text sharing"
  ]
}

ADVANCED TACTICS TO INCORPORATE:
1. Menu Engineering: Identify hero cocktails, underpriced drinks, good-better-best laddering
2. Food & Cocktail Pairing: Use food menu to suggest pairings and experiences
3. Seasonality & Events: Suggest seasonal serves, theme nights, brunch if venue fits
4. Social Media: Suggest visually strong serves that photograph well
5. Staff Training: If venue is quality-driven, offer training sessions

RESEARCH SOURCES:
- Use account name, website, Instagram, Facebook to understand venue identity
- Analyze menus for concept, pricing, style
- Consider location and market context

STYLE & TONE:
- Specific, confident, practical
- Avoid generic fluffy advice
- Easy to skim and action
- Transparent when unsure
- Customized battle plan for THIS EXACT account

PERSISTENCE & SHARING:
- Structure for easy PDF/text export
- Include shareable summary at end
- Clear headings and bullet points
- Download-friendly format`;

  const userPrompt = `Account Name: ${accountName}
${accountWebsite ? `Website: ${accountWebsite}` : ""}
${accountInstagram ? `Instagram: ${accountInstagram}` : ""}
${accountFacebook ? `Facebook: ${accountFacebook}` : ""}

${foodMenuText ? `=== FOOD MENU ===\n${foodMenuText}\n\n` : ""}
${cocktailMenuText ? `=== COCKTAIL/BEVERAGE MENU ===\n${cocktailMenuText}\n\n` : ""}

TASK: Create a comprehensive BARSCAN V2 sales co-pilot analysis following the complete structure above. Include ALL sections: metadata, enhanced account profiling, menu style classification, pour cost analysis, competition analysis, custom cocktails, and shareable summary.`;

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

  const analysis = JSON.parse(content) as AnalysisResult;

  // Construct brandSpecials section from the brands data
  if (brands.length > 0) {
    analysis.brandSpecials = {
      brands: brands.map((brand, index) => ({
        id: brand.id,
        name: brand.name,
        category: brand.category,
        zones: brand.zone,
        paidIntensity: brand.paidIntensity,
        position: index + 1, // Position in sorted list (1-5)
        trainingDocs: brand.brandTrainingDocs || [],
        promotions: brand.zonePromotions || [],
        website: brand.website,
        instagram: brand.instagram,
        howToLeverage: `Priority: ${brand.paidIntensity > 70 ? 'HIGH' : brand.paidIntensity > 40 ? 'MEDIUM' : 'LOW'}. This brand has active promotions in the following zones: ${brand.zone.join(', ')}. Review the zone promotions and training documents for specific incentives and selling points to incorporate into your pitch.`
      }))
    };
  }

  return analysis;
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

export async function extractTextFromAttachmentURL(url: string, filename: string): Promise<string> {
  try {
    console.log(`Downloading brand attachment: ${filename}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to download attachment: ${response.statusText}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    return await extractTextFromFile(buffer, filename);
  } catch (error: any) {
    console.error(`Error extracting text from attachment URL ${filename}:`, error);
    // Return empty string on error rather than failing the entire analysis
    return '';
  }
}

interface ActionReportItem {
  description: string;
  dueDate: string | null;
  priority: string;
}

interface ActionReportResult {
  metadata: {
    accountName: string;
    reportId: string;
    createdAt: string;
    meetingDate: string;
  };
  meetingSummary: string;
  keyOutcomes: string[];
  actionItems: ActionReportItem[];
  comparedToplan: {
    productsPresented: string[];
    reactionSummary: string;
    objectionsHandled: string[];
    unexpectedOpportunities: string[];
  };
  nextSteps: string;
  followUpDate: string;
}

export async function generateActionReport(
  meetingNotes: string,
  barscanAnalysis: string,
  accountName: string,
  trainingDataContext: string = ""
): Promise<ActionReportResult> {
  const openai = getOpenAIClient();

  const trainingSection = trainingDataContext ? `
You have been trained on Crunch Hospitality's best practices and methodologies:
${trainingDataContext}

Apply these training principles when:
- Generating action items and follow-up recommendations
- Analyzing meeting outcomes and opportunities
- Suggesting next steps and strategies
- Evaluating sales performance against best practices

` : '';

  const systemPrompt = `You are an expert sales coach analyzing meeting notes from a spirits/beverage sales meeting. 
Your job is to compare the meeting outcomes against the original sales plan (BARSCAN analysis) and generate actionable follow-up items.
${trainingSection}

You must respond with a valid JSON object following this exact structure:
{
  "metadata": {
    "accountName": "string",
    "reportId": "string (generate a unique ID)",
    "createdAt": "ISO date string",
    "meetingDate": "ISO date string (infer from notes or use today)"
  },
  "meetingSummary": "2-3 sentence summary of what happened in the meeting",
  "keyOutcomes": ["array of 3-5 key outcomes/wins from the meeting"],
  "actionItems": [
    {
      "description": "specific action to take",
      "dueDate": "ISO date string or null",
      "priority": "high/medium/low"
    }
  ],
  "comparedToplan": {
    "productsPresented": ["list of products that were actually presented"],
    "reactionSummary": "summary of buyer's reaction to products",
    "objectionsHandled": ["objections that came up and how they were handled"],
    "unexpectedOpportunities": ["any unexpected opportunities discovered"]
  },
  "nextSteps": "summary of next steps agreed upon",
  "followUpDate": "ISO date string for follow-up"
}`;

  const userPrompt = `Account: ${accountName}

ORIGINAL SALES PLAN (BARSCAN Analysis):
${barscanAnalysis || "No original sales plan available."}

MEETING NOTES FROM SALES REP:
${meetingNotes}

Based on the meeting notes and the original sales plan, generate an Action Report that:
1. Summarizes what happened in the meeting
2. Identifies key outcomes and wins
3. Creates specific, actionable follow-up items with deadlines
4. Compares what was planned vs what actually happened
5. Highlights any objections that were handled
6. Notes any unexpected opportunities discovered
7. Outlines clear next steps

Generate 3-7 specific action items based on commitments made, follow-ups needed, and opportunities identified.
Set realistic due dates (within the next 1-2 weeks) for each action item.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 2000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const result = JSON.parse(content) as ActionReportResult;
    
    // Ensure metadata is set correctly
    result.metadata.accountName = accountName;
    result.metadata.createdAt = new Date().toISOString();
    if (!result.metadata.reportId) {
      result.metadata.reportId = `AR-${Date.now()}`;
    }
    if (!result.metadata.meetingDate) {
      result.metadata.meetingDate = new Date().toISOString();
    }

    console.log(`Generated action report for ${accountName} with ${result.actionItems.length} action items`);
    return result;
  } catch (error: any) {
    console.error("Error generating action report:", error);
    throw new Error(`Failed to generate action report: ${error.message}`);
  }
}
