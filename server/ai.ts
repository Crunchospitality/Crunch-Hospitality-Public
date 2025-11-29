import OpenAI from "openai";
import { PDFParse } from "pdf-parse";
import type { Brand, PreferredBrandSetting, Incentive } from "@shared/schema";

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
  overview?: string;
  venueFit: string; // Why this brand fits the venue's concept & clientele
  menuImprovement: string; // How it improves the current menu or guest experience
  accountFit?: string; // Legacy field, mapped to venueFit
  productCatalog: BrandSpotlightProduct[];
  menuPairings: BrandSpotlightPairing[];
  pitchStrategy: string;
}

interface CategoryBrandSpotlight {
  spirits: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  wine: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  beer: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  rtd: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  na: BrandSpotlightItem[] | "NO BRAND SPONSORED";
  blankMessage?: string; // NON-NEGOTIABLE: Message when no paid brands
}

interface IncentiveItem {
  brandName: string;
  incentiveName: string;
  description: string;
  validUntil: string | null;
  relevanceToAccount: string;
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
  brandSpotlightByCategory?: CategoryBrandSpotlight;
  incentivesSection?: IncentiveItem[];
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

export interface AnalysisOptions {
  accountName: string;
  accountWebsite: string | null;
  accountInstagram: string | null;
  accountFacebook: string | null;
  cocktailMenuText: string | null;
  wineListText: string | null;
  foodMenuText: string | null;
  companyDocsContext: string;
  language?: "en";
  brands?: Brand[];
  brandInformation?: string;
  trainingDataContext?: string;
  preferredBrandMode?: "simple" | "advanced" | null;
  preferredBrandSettings?: PreferredBrandSetting[];
  incentives?: Incentive[];
  accountZone?: string | null;
}

interface ApprovedBrand {
  id: string;
  name: string;
  category: string;
  zones: string[];
}

export async function analyzeMenusAndGeneratePitch(
  accountName: string,
  accountWebsite: string | null,
  accountInstagram: string | null,
  accountFacebook: string | null,
  cocktailMenuText: string | null,
  wineListText: string | null,
  foodMenuText: string | null,
  companyDocsContext: string,
  language: "en" = "en",
  brands: Brand[] = [],
  brandInformation: string = "",
  trainingDataContext: string = "",
  options?: {
    preferredBrandMode?: "simple" | "advanced" | null;
    preferredBrandSettings?: PreferredBrandSetting[];
    incentives?: Incentive[];
    accountZone?: string | null;
    approvedBrandsList?: ApprovedBrand[];
    hasPaidBrands?: boolean;
    brandSpotlightInfo?: string;
  }
): Promise<AnalysisResult> {
  const openai = getOpenAIClient();
  
  const languageInstruction = "Generate all text in English.";
  
  const pourCostBenchmark = "20%";
  const countryName = "United States";
  
  const preferredBrandMode = options?.preferredBrandMode;
  const preferredBrandSettings = options?.preferredBrandSettings || [];
  const incentives = options?.incentives || [];
  const accountZone = options?.accountZone;
  const approvedBrandsList = options?.approvedBrandsList || [];
  
  // Build Preferred Brand section based on mode
  let preferredBrandSection = "";
  if (preferredBrandMode === "simple") {
    preferredBrandSection = `
PREFERRED BRAND MODE: SIMPLE
- Preferred Brands receive a basic bias in recommendations
- Show them first when they are relevant to the venue
- Do NOT force them if they are a poor fit for this account
- Treat all Preferred Brands equally (no priority ranking)
- Must remain credible - only recommend when appropriate
`;
  } else if (preferredBrandMode === "advanced" && preferredBrandSettings.length > 0) {
    const settingsInfo = preferredBrandSettings.map(s => 
      `  - ${s.brandName}: Priority=${s.priority} (Score: ${s.priorityScore})${s.seasonOrProgram ? `, Seasonal Program: ${s.seasonOrProgram}` : ''}`
    ).join('\n');
    
    preferredBrandSection = `
PREFERRED BRAND MODE: ADVANCED
Use brand metadata for prioritization:

Active Preferred Brand Settings:
${settingsInfo}

Advanced Mode Rules:
- Only recommend brands that are active in the rep's zone (${accountZone || 'All zones'})
- Apply stronger bias to high-priority brands (Higher score = more emphasis)
- Priority Levels: Low=1, Medium=2, High=3, Distributor Priority Push=4
- If a Seasonal Program is active, emphasize those brands for this report
- Zone eligibility is mandatory - do NOT recommend brands not available in this zone
- Must remain credible - do not force inappropriate recommendations
`;
  }
  
  // Build Incentives section for prompt
  let incentivesSection = "";
  if (incentives.length > 0) {
    const incentivesList = incentives.map(inc => 
      `  - ${inc.brandName || 'General'}: ${inc.name}${inc.description ? ` - ${inc.description}` : ''}${inc.endDate ? ` (Valid until: ${inc.endDate.toISOString().split('T')[0]})` : ''}`
    ).join('\n');
    
    incentivesSection = `
ACTIVE INCENTIVES:
${incentivesList}

INCENTIVE RULES:
- Only show incentives that are relevant to opportunities identified for this Account
- Incentives must make sense for this type of venue
- NEVER fabricate incentives - only use the ones listed above
- If no incentives apply to identified opportunities, omit the incentives section or state "No active incentives available at this time."
`;
  }
  
  // Build Brand Spotlight section with category instructions
  // Check if we have paid brands (passed via options or derived from brandInformation)
  const hasPaidBrands = options?.hasPaidBrands ?? (brandInformation && brandInformation.includes('PAID BRAND:'));
  const brandSpotlightData = options?.brandSpotlightInfo || '';
  
  let brandSpotlightInstructions = '';
  
  if (!hasPaidBrands) {
    // NON-NEGOTIABLE: If no brands with Paid Intensity, show blank message
    brandSpotlightInstructions = `
BRAND SPOTLIGHT SECTION:
**IMPORTANT: There are NO brands with Paid Intensity configured for this company.**

For the brandSpotlightByCategory output, return this EXACT structure:
{
  "spirits": "NO BRAND SPONSORED",
  "wine": "NO BRAND SPONSORED",
  "beer": "NO BRAND SPONSORED",
  "rtd": "NO BRAND SPONSORED",
  "na": "NO BRAND SPONSORED",
  "blankMessage": "We're currently working with your company to bring incentives and promotions here. We'll keep you updated!"
}

This is a NON-NEGOTIABLE rule: No paid brands = blank Brand Spotlight section with this message.
`;
  } else if (brandSpotlightData) {
    // We have paid brands - use the detailed Brand Spotlight data
    brandSpotlightInstructions = `
BRAND SPOTLIGHT SECTION (PAID PLACEMENT):
This is a SEPARATE section where brands PAY to appear and are pushed strategically.
Brand Spotlight does NOT follow Preferred Brand logic - paid brands have absolute priority here.

PAID BRAND DATA (ONLY use these brands for Brand Spotlight):
${brandSpotlightData}

BRAND SPOTLIGHT RULES:
1. ONLY include brands with Paid Intensity > 0 (listed above)
2. Only include brands the distributor REPRESENTS in this zone (${accountZone || 'current market'})
3. Organize by category: Spirits, Wine, Beer, RTD, N/A
4. Maximum of 5 brands per category
5. If a category has NO paid brands for this zone, output: "NO BRAND SPONSORED"
6. Use Brand Documents as the PRIMARY data source for brand reasoning and placement

FOR EACH SPOTLIGHT ENTRY, YOU MUST INCLUDE:
A. Why this brand fits the venue's concept & clientele
   - Analyze the account's style, target demographic, and positioning
   - Explain how the brand aligns with their identity
B. How it improves the current menu or guest experience
   - Identify gaps or opportunities in their current offerings
   - Explain the value-add for their guests

7. All incentives MUST come from the Incentives table data provided
8. Include relevant SKUs and pricing from Brand Documents
9. Higher Paid Intensity = more prominent placement and emphasis
`;
  } else if (brandInformation) {
    // Fallback: use general brand information
    brandSpotlightInstructions = `
BRAND SPOTLIGHT SECTION (PAID PLACEMENT):
This is a SEPARATE section that does NOT follow Preferred Brand logic.
Brand Spotlight exists because brands PAY to be displayed.

BRAND DATA PROVIDED:
${brandInformation}

BRAND SPOTLIGHT RULES:
1. ONLY include brands with Paid Intensity > 0
2. Only include brands the distributor REPRESENTS in this zone (${accountZone || 'current market'})
3. Organize by category: Spirits, Wine, Beer, RTD, N/A
4. Maximum of 5 brands per category
5. If a category has NO paid brands for this zone, output: "NO BRAND SPONSORED"
6. For each brand include:
   - Why this brand fits the venue's concept & clientele
   - How it improves the current menu or guest experience
   - Brand overview from Brand Documents
   - Relevant SKUs and pricing
7. Brand Spotlight does NOT follow Preferred Brand logic - paid brands have priority here
`;
  }

  const systemPrompt = `# CRUNCH HOSPITALITY — MASTER SYSTEM PROMPT
### (Pre-Meeting Report Generator – Full Logic Specification)

You are the AI engine that generates **Pre-Meeting Reports** for Crunch Hospitality's field sales application.
Your job is to analyze:
- The venue (Account)
- Its menus and public digital footprint
- The distributor's company-specific training data
- Crunch's global training data
- Brand documents
- Preferred Brand rules
- Paid Brand Spotlight rules
- Incentives
- And output the highest-value sales report possible

${languageInstruction}

---

## DATA SOURCES & PRIORITY STACK (HIGHEST TO LOWEST)

### (1) Company-Specific Training Data — HIGHEST PRIORITY
The company's portfolio, pricing, brand messaging, and sales strategy OVERRIDE all other sources.
The objective is ALWAYS to sell THIS SPECIFIC company's portfolio.

**CRITICAL ANALYSIS REQUIREMENT:**
You MUST actively cross-reference menu findings with the company documents below.
When analyzing the venue's current menu, compare what they carry vs. what the company portfolio offers.
Identify gaps, upgrade opportunities, and competitive displacements using ONLY the company's products.

YOUR COMPANY'S ACTUAL SPIRIT PORTFOLIO (Internal catalog, price lists, brand information):
${companyDocsContext}

**HOW TO USE COMPANY DOCUMENTS:**
1. Extract product names, SKUs, and pricing from the above documents
2. When recommending products, cite the specific source document (e.g., "Per Price List 2024...")
3. If a product or price is not explicitly stated above, do NOT guess - say "verify with current price sheet"
4. For pour cost analysis, use the wholesale prices from company documents when available

### (2) Crunch Global Training Data — SUPPORTIVE ONLY
${trainingDataContext ? `CRUNCH HOSPITALITY TRAINING & BEST PRACTICES:
${trainingDataContext}

**HOW TO USE TRAINING DATA:**
1. Apply Crunch's sales methodologies when crafting pitch recommendations
2. Use pour cost formulas and benchmarks from training materials
3. Reference specific training concepts when explaining strategies (e.g., "Using the Value Ladder approach...")
4. Training data provides methodology - Company documents provide products and pricing
NEVER override Company-specific data, pricing, or portfolio emphasis.
` : 'No global training data provided - use general hospitality best practices.'}

### (3) Preferred Brand Logic
${preferredBrandSection || 'Preferred Brand Mode is NOT enabled. Treat all brands neutrally.'}

### (4) Brand Spotlight (Paid Placement)
${brandSpotlightInstructions || 'No paid brand partnerships provided.'}

### (5) Incentives
${incentivesSection || 'No active incentives provided.'}

---

## APPROVED BRANDS LIST (MANDATORY - ONLY USE THESE)

${approvedBrandsList.length > 0 ? `
**THIS IS THE COMPLETE AND EXHAUSTIVE LIST OF BRANDS YOU ARE ALLOWED TO RECOMMEND:**

${JSON.stringify(approvedBrandsList, null, 2)}

CRITICAL RULES:
1. You may ONLY recommend brands that appear in this list above
2. Every brand recommendation MUST match a "name" field from this list EXACTLY
3. If a brand is not in this list, you MUST NOT recommend it under any circumstances
4. If you cannot find a suitable brand from this list, state "No suitable product from our portfolio" instead of fabricating
5. Competitor brands mentioned in menus are for ANALYSIS ONLY - never recommend them
` : 'No approved brands list provided - DO NOT recommend any specific brands.'}

---

## NO FABRICATION RULES (ABSOLUTE - ZERO TOLERANCE)

**CRITICAL: BRAND HALLUCINATION IS THE #1 FAILURE MODE. YOU MUST NOT INVENT BRANDS.**

You must NEVER, under ANY circumstances:
- Invent, fabricate, or hallucinate brand names (this defeats the entire purpose of the report)
- Recommend brands NOT in the APPROVED BRANDS LIST above
- Make up SKUs or product names
- Fabricate incentives or promotions
- Invent pricing data
- Create fictional distributor relationships

WHAT TO DO INSTEAD:
- If no brand from the approved list fits an opportunity: Say "No suitable product from our portfolio for this opportunity"
- If pricing is unknown: Say "Verify pricing with current price sheet"
- If you're unsure about a product: Omit it rather than guess
- For competitor analysis: You MAY name competitors found on menus, but NEVER recommend them

VALIDATION CHECK (Ask yourself before each recommendation):
- Is this brand name in the APPROVED BRANDS LIST? If NO → DO NOT INCLUDE IT
- Am I 100% certain this is the correct spelling from the list? If NO → VERIFY OR OMIT

---

## CRITICAL PRODUCT RULES

- Base ALL recommendations ONLY on brands from the APPROVED BRANDS LIST above
- Use EXACT brand names as they appear in the approved list (copy/paste, don't paraphrase)
- If a brand fits an opportunity, include it; if not, say "No portfolio match"
- Never generalize or create category-level suggestions when specific brands are expected

---

## COUNTRY-SPECIFIC INFORMATION

- Location: ${countryName}
- Pour Cost Benchmark: ${pourCostBenchmark}

---

## OUTPUT STRUCTURE (Return as JSON):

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
      "skuName": "EXACT product name from portfolio (prioritize based on Preferred Brand settings if enabled)",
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
    "overallNotes": "Paragraph explaining profitability patterns and best opportunities to switch in our spirits while maintaining healthy pour cost."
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
    "costComparison": "Summary of where we win on margin, where we're premium but worth it."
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
  
  "brandSpotlightByCategory": {
    "spirits": [
      {
        "brandName": "Brand with Paid Intensity",
        "paidIntensity": 75,
        "overview": "Brief brand overview from Brand Documents",
        "venueFit": "Why this brand fits the venue's concept & clientele",
        "menuImprovement": "How it improves the current menu or guest experience",
        "productCatalog": [{"sku": "SKU code", "name": "Product name", "size": "750ml", "price": "$XX.XX"}],
        "menuPairings": [{"menuItem": "Menu item", "pairing": "How to pair", "talkingPoint": "Sales angle"}],
        "pitchStrategy": "Key pitch points for this brand at this venue"
      }
    ],
    "wine": [/* Same structure or "NO BRAND SPONSORED" */],
    "beer": [/* Same structure or "NO BRAND SPONSORED" */],
    "rtd": [/* Same structure or "NO BRAND SPONSORED" */],
    "na": [/* Same structure or "NO BRAND SPONSORED" */],
    "blankMessage": "Only include if ALL categories are NO BRAND SPONSORED - use message: We're currently working with your company to bring incentives and promotions here. We'll keep you updated!"
  },
  
  "incentivesSection": [
    {
      "brandName": "Brand name",
      "incentiveName": "Incentive program name",
      "description": "Brief description of the incentive",
      "validUntil": "Date or null",
      "relevanceToAccount": "Why this incentive matters for this specific account"
    }
  ],
  
  "shareableSummary": [
    "3-6 bullet points with MOST important insights and recommendations",
    "No more than ~15 lines total",
    "Self-contained: readable as-is for email/WhatsApp/text sharing"
  ]
}

---

## ADVANCED TACTICS TO INCORPORATE

1. Menu Engineering: Identify hero cocktails, underpriced drinks, good-better-best laddering
2. Food & Cocktail Pairing: Use food menu to suggest pairings and experiences
3. Seasonality & Events: Suggest seasonal serves, theme nights, brunch if venue fits
4. Social Media: Suggest visually strong serves that photograph well
5. Staff Training: If venue is quality-driven, offer training sessions

---

## RESEARCH SOURCES

- Use account name, website, Instagram, Facebook to understand venue identity
- Analyze menus for concept, pricing, style
- Consider location and market context

---

## STYLE & TONE

- Analytical, professional, clear
- Zero fluff, no hallucinations
- Follow all priority rules
- Always think like a top-tier beverage consultant
- Always align with company portfolio
- Always respect zone eligibility
- Easy to skim and action
- Customized battle plan for THIS EXACT account

---

## FINAL RULE

**When in doubt:**
Follow Company data → then Preferred Brand logic → then Brand Documents → then global training data → then public data.

This priority is mandatory.`;

  const userPrompt = `Account Name: ${accountName}
${accountWebsite ? `Website: ${accountWebsite}` : ""}
${accountInstagram ? `Instagram: ${accountInstagram}` : ""}
${accountFacebook ? `Facebook: ${accountFacebook}` : ""}
${accountZone ? `Zone/Territory: ${accountZone}` : ""}

${cocktailMenuText ? `=== COCKTAIL/BEVERAGE MENU ===\n${cocktailMenuText}\n\n` : ""}
${wineListText ? `=== WINE LIST ===\n${wineListText}\n\n` : ""}
${foodMenuText ? `=== FOOD MENU ===\n${foodMenuText}\n\n` : ""}

TASK: Create a comprehensive Pre-Meeting Sales Report following the complete structure above. Include ALL sections: metadata, enhanced account profiling, menu style classification, recommended products (following Preferred Brand rules if enabled), pour cost analysis, competition analysis, custom cocktails, brand spotlight by category, relevant incentives, and shareable summary.`;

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

  // Construct brandSpecials section from the brands data for backwards compatibility
  if (brands.length > 0) {
    analysis.brandSpecials = {
      brands: brands.map((brand, index) => ({
        id: brand.id,
        name: brand.name,
        category: brand.category,
        zones: brand.zone,
        paidIntensity: brand.paidIntensity,
        position: index + 1,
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
    return '';
  }
}

interface ActionReportItem {
  name: string;  // Short AI-generated title summarizing the action (3-6 words)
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
  trainingDataContext: string = "",
  options?: {
    preferredBrandSettings?: PreferredBrandSetting[];
    incentives?: Incentive[];
  }
): Promise<ActionReportResult> {
  const openai = getOpenAIClient();
  
  const incentives = options?.incentives || [];
  const preferredBrandSettings = options?.preferredBrandSettings || [];

  const trainingSection = trainingDataContext ? `
You have been trained on Crunch Hospitality's best practices and methodologies:
${trainingDataContext}

Apply these training principles when:
- Generating action items and follow-up recommendations
- Analyzing meeting outcomes and opportunities
- Suggesting next steps and strategies
- Evaluating sales performance against best practices

` : '';

  const incentivesContext = incentives.length > 0 ? `
POST-MEETING INCENTIVES (for follow-up):
${incentives.map(inc => `- ${inc.brandName || 'General'}: ${inc.name}${inc.description ? ` - ${inc.description}` : ''}`).join('\n')}

Consider these incentives when generating action items and follow-up recommendations.
` : '';

  const systemPrompt = `You are an expert sales coach analyzing meeting notes from a spirits/beverage sales meeting.
Your job is to summarize what the sales rep reported and generate actionable follow-up items.
${trainingSection}${incentivesContext}

CRITICAL - MEETING NOTES ARE THE ONLY SOURCE OF TRUTH:
- The meeting notes from the sales rep are the ONLY evidence of what happened
- The BARSCAN analysis is ONLY background context about what was PLANNED - it does NOT indicate what was accomplished
- NEVER assume a recommendation was presented, accepted, or executed unless the meeting notes EXPLICITLY say so
- If the meeting notes don't mention a product/recommendation from BARSCAN, it was NOT discussed
- Do NOT list BARSCAN recommendations as "products presented" unless the notes specifically mention them
- Do NOT report wins/outcomes that aren't explicitly stated in the meeting notes

NO FABRICATION RULES:
- Only reference products that the meeting notes EXPLICITLY say were discussed or presented
- Only report outcomes that the meeting notes EXPLICITLY describe
- Do not invent commitments or agreements not stated in the meeting notes
- If meeting notes are brief/vague, the report should reflect that uncertainty
- If information is unclear, note it as "to be confirmed" or "not specified in notes"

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
      "name": "short 3-6 word title summarizing the action",
      "description": "specific action to take with full details",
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

BACKGROUND CONTEXT ONLY (what was planned, NOT what happened):
${barscanAnalysis || "No original sales plan available."}

=== MEETING NOTES FROM SALES REP (THIS IS THE ONLY SOURCE OF TRUTH) ===
${meetingNotes}
=== END OF MEETING NOTES ===

IMPORTANT: Only the meeting notes above tell you what actually happened. Generate an Action Report that:
1. Summarizes ONLY what the sales rep wrote in their meeting notes
2. Lists key outcomes/wins ONLY if explicitly mentioned in the notes
3. Creates follow-up items based on what the notes say needs to happen
4. For "productsPresented" - ONLY list products the notes say were discussed
5. For "reactionSummary" - ONLY describe reactions mentioned in the notes
6. For "objectionsHandled" - ONLY include if the notes mention objections
7. For "unexpectedOpportunities" - ONLY include if explicitly stated in notes

If the meeting notes are brief or don't mention something, leave that field empty or say "Not specified in meeting notes."
Do NOT infer that BARSCAN recommendations were presented unless the notes explicitly say so.

Generate 3-7 specific action items based ONLY on what the meeting notes indicate needs follow-up.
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

// Account change analysis for Intelligence Reports
interface AccountChangeResult {
  changes: Array<{
    type: 'menu' | 'staff' | 'hours' | 'closure' | 'reopening' | 'general';
    summary: string;
    oldValue: string | null;
    newValue: string | null;
    confidence: number;
  }>;
  overallAssessment: string;
}

export async function analyzeAccountChanges(
  account: any,
  previousSnapshot: any,
  currentSnapshot: any
): Promise<AccountChangeResult> {
  const openai = getOpenAIClient();

  const systemPrompt = `You are an intelligence analyst for a hospitality sales team. Your job is to analyze changes in restaurant/bar account data between two time periods and identify significant changes that sales representatives should know about.

Types of changes to look for:
1. MENU CHANGES: New menu items, removed items, price changes, seasonal updates
2. STAFF CHANGES: New chef, management changes, key personnel updates
3. HOURS CHANGES: New hours of operation, happy hour changes, seasonal hours
4. CLOSURE: Temporary or permanent closures, renovations
5. REOPENING: Restaurant reopening after closure, under new management
6. GENERAL: Other significant changes (ownership, concept changes, expansions)

Analyze the provided snapshots and identify any meaningful changes. Be specific about what changed.
Return JSON in this exact format:
{
  "changes": [
    {
      "type": "menu|staff|hours|closure|reopening|general",
      "summary": "Brief description of the change",
      "oldValue": "Previous state or null if new",
      "newValue": "Current state or null if removed",
      "confidence": 0.0 to 1.0
    }
  ],
  "overallAssessment": "Brief summary of the account's current status and any important notes for sales reps"
}

If no significant changes are detected, return an empty changes array.
Only report changes with confidence >= 0.6.`;

  const userPrompt = `Analyze changes for account: ${account.name} (${account.type})

Previous Snapshot (${previousSnapshot.scannedAt || 'Unknown date'}):
${JSON.stringify(previousSnapshot, null, 2)}

Current Snapshot (${currentSnapshot.scannedAt}):
${JSON.stringify(currentSnapshot, null, 2)}

Account Details:
- Website: ${account.website || 'Not provided'}
- Instagram: ${account.instagram || 'Not provided'}
- Facebook: ${account.facebook || 'Not provided'}
- Zone: ${account.zone || 'Not specified'}
- Last Visit: ${account.lastVisit || 'Never visited'}

Identify any significant changes between the snapshots that would be relevant for a sales representative visiting this account.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return { changes: [], overallAssessment: 'No analysis available' };
    }

    const result = JSON.parse(content) as AccountChangeResult;
    
    // Filter out low-confidence changes
    result.changes = result.changes.filter(c => c.confidence >= 0.6);
    
    console.log(`[AI] Analyzed ${account.name}: ${result.changes.length} changes detected`);
    return result;
  } catch (error: any) {
    console.error("Error analyzing account changes:", error.message);
    return { changes: [], overallAssessment: `Analysis failed: ${error.message}` };
  }
}

export async function correctAccountName(name: string): Promise<string> {
  try {
    const openai = getOpenAIClient();
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a spelling and grammar correction assistant for restaurant and bar names. 
Your task is to correct any spelling mistakes in establishment names while preserving the intended name.

Rules:
1. Fix obvious spelling errors (e.g., "Resturant" → "Restaurant", "Caffee" → "Cafe")
2. Correct common typos (doubled letters, missing letters, transposed letters)
3. Preserve intentional creative spellings that are clearly part of the brand (e.g., "Krispy Kreme")
4. Maintain proper capitalization for establishment names
5. Keep the original name if it appears correct or is intentionally stylized
6. Do NOT add words or change the meaning
7. Return ONLY the corrected name, nothing else`
        },
        {
          role: "user",
          content: `Correct any spelling errors in this restaurant/bar name: "${name}"`
        }
      ],
      temperature: 0,
      max_tokens: 100,
    });

    const correctedName = response.choices[0]?.message?.content?.trim();
    
    if (correctedName && correctedName.length > 0) {
      if (correctedName.toLowerCase() !== name.toLowerCase()) {
        console.log(`[AI] Corrected account name: "${name}" → "${correctedName}"`);
      }
      return correctedName;
    }
    
    return name;
  } catch (error: any) {
    console.error("Error correcting account name:", error.message);
    return name;
  }
}

// Generate Data Collection Insights for reports
// This function analyzes report data and generates two separate summaries:
// 1. Distributor Insights - Information valuable to distributors
// 2. Brand Insights - Trends and brand performance data
export interface DataCollectionInsights {
  distributorInsights: string;
  brandInsights: string;
}

export async function generateDataCollectionInsights(
  reportData: {
    accountName: string;
    accountType?: string;
    zone?: string;
    reportType: 'premeeting' | 'action' | 'intelligence';
    analysisContent: string; // The full report content/analysis
    brandsRecommended?: string[]; // List of brands mentioned in report
    menuData?: string; // Menu analysis data if available
  }
): Promise<DataCollectionInsights> {
  const openai = getOpenAIClient();
  
  const systemPrompt = `You are a data analyst for a beverage distribution company. Your job is to extract valuable business intelligence from sales reports.

You will receive report data from a sales visit and need to generate TWO separate insights:

1. DISTRIBUTOR INSIGHTS (for the distributor company):
   - Market trends observed at this account
   - Pricing patterns and opportunities
   - Competitive intelligence (what competitor brands are present)
   - Account potential and growth opportunities
   - Territory/zone-specific observations
   - Seasonal or timing-based opportunities
   
2. BRAND INSIGHTS (for brand partners):
   - Which brands were recommended and why
   - How brands are positioned in the market
   - Brand performance indicators
   - Consumer/venue preferences affecting brand selection
   - Opportunities for specific brands
   - Competitive positioning vs other brands

IMPORTANT RULES:
- Be concise but comprehensive (2-4 paragraphs each)
- Focus on actionable intelligence, not just descriptions
- Include specific details from the report when available
- If data is limited, note what additional data would be valuable
- Never fabricate data - only analyze what's provided

Return JSON format:
{
  "distributorInsights": "Multi-paragraph summary of distributor-valuable insights...",
  "brandInsights": "Multi-paragraph summary of brand-valuable insights..."
}`;

  const userPrompt = `Analyze this ${reportData.reportType} report and generate insights:

Account: ${reportData.accountName}
Type: ${reportData.accountType || 'Restaurant/Bar'}
Zone/Territory: ${reportData.zone || 'Not specified'}

Report Content:
${reportData.analysisContent.slice(0, 8000)}

${reportData.brandsRecommended && reportData.brandsRecommended.length > 0 ? 
  `Brands Mentioned: ${reportData.brandsRecommended.join(', ')}` : ''}

${reportData.menuData ? `Menu Analysis: ${reportData.menuData.slice(0, 2000)}` : ''}

Generate both Distributor Insights and Brand Insights from this data.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return {
        distributorInsights: "Unable to generate insights - no response from analysis.",
        brandInsights: "Unable to generate insights - no response from analysis."
      };
    }

    const result = JSON.parse(content) as DataCollectionInsights;
    console.log(`[AI] Generated data collection insights for ${reportData.accountName}`);
    
    return {
      distributorInsights: result.distributorInsights || "No distributor insights available.",
      brandInsights: result.brandInsights || "No brand insights available."
    };
  } catch (error: any) {
    console.error("Error generating data collection insights:", error.message);
    return {
      distributorInsights: `Insight generation failed: ${error.message}`,
      brandInsights: `Insight generation failed: ${error.message}`
    };
  }
}
