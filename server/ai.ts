import OpenAI from "openai";
import { PDFParse } from "pdf-parse";
import sharp from "sharp";
import type { Brand, PreferredBrandSetting, Incentive } from "@shared/schema";

/**
 * Preprocess image for better OCR in low-light conditions
 * Uses Sharp to enhance brightness, contrast, and sharpness
 */
async function preprocessImageForOCR(buffer: Buffer, filename: string): Promise<Buffer> {
  try {
    console.log(`[ImagePreprocess] Enhancing image for OCR: ${filename}`);
    
    // Get image metadata to understand what we're working with
    const metadata = await sharp(buffer).metadata();
    console.log(`[ImagePreprocess] Original: ${metadata.width}x${metadata.height}, format: ${metadata.format}`);
    
    // Apply low-light enhancement pipeline
    const enhanced = await sharp(buffer)
      // Normalize the image (stretch histogram for better contrast)
      .normalize()
      // Increase gamma for low-light compensation (1.5-2.0 brightens dark images)
      .gamma(1.6)
      // Modulate to boost brightness and saturation slightly
      .modulate({
        brightness: 1.15,  // 15% brighter
        saturation: 1.1,   // Slight saturation boost helps text pop
      })
      // Apply mild sharpening to improve text edges
      .sharpen({
        sigma: 1.2,
        m1: 0.8,
        m2: 0.3,
      })
      // Convert to PNG for lossless quality (better for OCR)
      .png({ quality: 100 })
      .toBuffer();
    
    const enhancedMetadata = await sharp(enhanced).metadata();
    console.log(`[ImagePreprocess] Enhanced: ${enhancedMetadata.width}x${enhancedMetadata.height}, size: ${enhanced.length} bytes`);
    
    return enhanced;
  } catch (error: any) {
    console.warn(`[ImagePreprocess] Enhancement failed, using original: ${error.message}`);
    return buffer;
  }
}

let openaiClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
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
  menuText?: string;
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
**No featured brands are currently configured for Brand Spotlight.**

For the brandSpotlightByCategory output, return this EXACT structure:
{
  "spirits": "NO BRAND SPONSORED",
  "wine": "NO BRAND SPONSORED",
  "beer": "NO BRAND SPONSORED",
  "rtd": "NO BRAND SPONSORED",
  "na": "NO BRAND SPONSORED",
  "blankMessage": "We're currently working with your company to bring brand spotlights here. We'll keep you updated!"
}

When no spotlight brands are configured, return the blank structure above.
`;
  } else if (brandSpotlightData) {
    // We have paid brands - use the detailed Brand Spotlight data
    brandSpotlightInstructions = `
BRAND SPOTLIGHT SECTION:
This section highlights featured brands from the company's portfolio.
Use the BRAND DATA below as your PRIMARY and ONLY source for Brand Spotlight content.

BRAND DATA FOR SPOTLIGHT (Source: Brands table and Brand Documents):
${brandSpotlightData}

BRAND SPOTLIGHT RULES:
1. ONLY include brands listed in the BRAND DATA above
2. Only include brands available in this zone: ${accountZone || 'current market'}
3. Organize by category: Spirits, Wine, Beer, RTD, N/A
4. Maximum of 5 brands per category
5. If a category has NO spotlight brands for this zone, output: "NO BRAND SPONSORED"

FOR EACH SPOTLIGHT ENTRY, USE BRAND DATA TO PROVIDE:
A. Brand Overview & Key Selling Points
   - Use information from Brand Documents and Training Docs
   - Highlight unique brand story, heritage, or positioning
B. Why this brand fits the venue
   - Match brand attributes to the account's style and clientele
   - Explain how it complements or enhances their current offerings
C. Product Details
   - Include relevant SKUs and pricing from Brand Documents
   - Mention any current promotions from Incentives data if available

IMPORTANT: All information must come from the provided Brand Data above. Do not fabricate brand details.
`;
  } else if (brandInformation) {
    // Fallback: use general brand information
    brandSpotlightInstructions = `
BRAND SPOTLIGHT SECTION:
This section highlights featured brands from the company's portfolio.

BRAND DATA PROVIDED (Source: Brands table):
${brandInformation}

BRAND SPOTLIGHT RULES:
1. ONLY include brands from the BRAND DATA above that are featured spotlight brands
2. Only include brands available in this zone: ${accountZone || 'current market'}
3. Organize by category: Spirits, Wine, Beer, RTD, N/A
4. Maximum of 5 brands per category
5. If a category has NO spotlight brands for this zone, output: "NO BRAND SPONSORED"
6. For each brand include:
   - Brand overview and key selling points from Brand Documents
   - Why this brand fits the venue's concept & clientele
   - How it complements their current menu
   - Relevant SKUs and pricing from Brand Documents

IMPORTANT: All information must come from the provided Brand Data. Do not fabricate brand details.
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
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }

  const analysis = JSON.parse(content) as AnalysisResult;
  
  // Store the combined menu text for later use in reports
  const combinedMenuText = [
    cocktailMenuText,
    wineListText,
    foodMenuText
  ].filter(Boolean).join('\n\n---\n\n');
  
  if (combinedMenuText.trim()) {
    analysis.menuText = combinedMenuText;
    console.log(`Stored ${combinedMenuText.length} chars of menu text in analysis`);
  }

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
        howToLeverage: brand.zone && brand.zone.length > 0 
          ? `This brand has active promotions in zones: ${brand.zone.join(', ')}. Check training docs for specific incentives and selling points.`
          : `Featured brand from your portfolio. Use brand training materials to craft your pitch.`
      }))
    };
  }

  return analysis;
}

export async function extractTextFromFile(buffer: Buffer, filename: string): Promise<string> {
  try {
    const lowerFilename = filename.toLowerCase();
    
    // Handle PDF files
    if (lowerFilename.endsWith('.pdf')) {
      const uint8Array = new Uint8Array(buffer);
      const parser = new PDFParse(uint8Array);
      const result = await parser.getText();
      
      if (!result.text || result.text.trim().length === 0) {
        throw new Error("PDF parsing resulted in empty text");
      }
      
      console.log(`Extracted ${result.text.length} characters from PDF: ${filename}`);
      return result.text.slice(0, 15000);
    }
    
    // Handle image files (JPEG, PNG, GIF, WEBP) using OpenAI Vision API
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const isImage = imageExtensions.some(ext => lowerFilename.endsWith(ext));
    
    if (isImage) {
      console.log(`Processing image file with OpenAI Vision: ${filename}`);
      
      // Preprocess image for low-light enhancement before OCR
      const enhancedBuffer = await preprocessImageForOCR(buffer, filename);
      
      // After preprocessing, output is always PNG
      const mimeType = 'image/png';
      
      // Convert enhanced buffer to base64
      const base64Image = enhancedBuffer.toString('base64');
      const dataUrl = `data:${mimeType};base64,${base64Image}`;
      
      // Use OpenAI Vision API to extract text from image
      // Enhanced prompt for handling low-light/poor quality images
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const client = getOpenAIClient();
      const response = await client.chat.completions.create({
        model: "gpt-5",
        max_completion_tokens: 4096,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Extract ALL text from this menu image. This photo may have been taken in a dimly lit restaurant or bar environment, so look carefully for any text that might be partially obscured, faded, or in stylized fonts.

INSTRUCTIONS:
- Include every item name, description, price, and any other text visible
- Pay special attention to prices (look for $ signs, numbers near items)
- If text is partially visible or unclear, make your best reasonable interpretation
- Format as a clean, organized list preserving section structure
- Sections might include: Appetizers, Cocktails, Wine, Beer, Spirits, Desserts, etc.
- Don't skip items even if they're harder to read
- Be thorough - miss nothing that's legible

Output the extracted text in a structured format.`
              },
              {
                type: "image_url",
                image_url: {
                  url: dataUrl,
                  detail: "high"
                }
              }
            ]
          }
        ]
      });
      
      const extractedText = response.choices[0]?.message?.content || '';
      
      if (!extractedText || extractedText.trim().length === 0) {
        throw new Error("Could not extract text from image");
      }
      
      console.log(`Extracted ${extractedText.length} characters from image: ${filename}`);
      return extractedText.slice(0, 15000);
    }
    
    // Handle plain text files
    const text = buffer.toString("utf-8");
    if (!text || text.trim().length === 0) {
      throw new Error("File is empty or contains no readable text");
    }
    return text.slice(0, 15000);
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
      max_completion_tokens: 2000,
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
      max_completion_tokens: 1500,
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
      max_completion_tokens: 100,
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

// Generate Brand Feedback Description for Brand Feedback Bank
// Creates an AI summary of how a brand was presented in a BARSCAN report
export async function generateBrandFeedbackDescription(
  brandName: string,
  accountName: string,
  positionInReport: number,
  analysisContext: {
    recommendedProducts?: any[];
    brandSpotlight?: any[];
    pitchFocus?: string;
    openingLines?: string[];
    opportunityMap?: any;
    salesTactics?: any;
  }
): Promise<string> {
  const openai = getOpenAIClient();
  
  try {
    // Build context about how the brand appeared in the report
    let brandContext = "";
    
    // Check if brand is in recommended products
    if (analysisContext.recommendedProducts) {
      const brandProducts = analysisContext.recommendedProducts.filter(
        (p: any) => p.skuName?.toLowerCase().includes(brandName.toLowerCase()) ||
                    p.brandName?.toLowerCase().includes(brandName.toLowerCase())
      );
      if (brandProducts.length > 0) {
        brandContext += `RECOMMENDED PRODUCTS: ${brandProducts.map((p: any) => p.skuName || p.productName).join(', ')}\n`;
        const pitches = brandProducts.map((p: any) => p.pitch || p.menuPitch).filter(Boolean);
        if (pitches.length > 0) {
          brandContext += `PITCH POINTS: ${pitches.join('; ')}\n`;
        }
      }
    }
    
    // Check if brand is in spotlight
    if (analysisContext.brandSpotlight) {
      const spotlightEntry = analysisContext.brandSpotlight.find(
        (s: any) => s.brandName?.toLowerCase().includes(brandName.toLowerCase())
      );
      if (spotlightEntry) {
        brandContext += `BRAND SPOTLIGHT: ${spotlightEntry.overview || spotlightEntry.pitchStrategy || ''}\n`;
        if (spotlightEntry.venueFit) brandContext += `VENUE FIT: ${spotlightEntry.venueFit}\n`;
      }
    }
    
    // Include general sales context
    if (analysisContext.pitchFocus) {
      brandContext += `PITCH FOCUS: ${analysisContext.pitchFocus}\n`;
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a brand analytics specialist. Generate a concise, factual summary of how a brand was presented in a sales BARSCAN report.

RULES:
- Write 2-3 sentences maximum
- Be specific about HOW the brand was presented
- Include the position ranking (#${positionInReport}) and what that means
- Mention specific products, pitches, or talking points if available
- Focus on VALUE to the brand partner (prove the brand is being actively promoted)
- Be professional and data-focused
- DO NOT use generic phrases like "the brand was mentioned"
- DO NOT fabricate information not in the context`
        },
        {
          role: "user",
          content: `Generate a brand feedback summary for:
BRAND: ${brandName}
ACCOUNT: ${accountName}
POSITION IN REPORT: #${positionInReport} (out of top brands shown)

REPORT CONTEXT:
${brandContext || "Brand was included as a top recommended brand for this account based on menu analysis and account fit."}

Write a 2-3 sentence summary of how ${brandName} was presented to prove value to the brand partner.`
        }
      ],
      max_completion_tokens: 200,
    });

    return response.choices[0]?.message?.content?.trim() || 
      `${brandName} was featured as the #${positionInReport} recommended brand for ${accountName}, demonstrating strong account fit and promotional activity.`;
  } catch (error: any) {
    console.error("Error generating brand feedback description:", error.message);
    // Return a basic description if AI fails
    return `${brandName} was featured as the #${positionInReport} recommended brand for ${accountName}, included in the BARSCAN report based on menu analysis and account-brand fit evaluation.`;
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
      max_completion_tokens: 1500,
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

// =====================================================
// PROGRESSIVE BARSCAN GENERATION - STAGED AI FUNCTIONS
// =====================================================
// These functions generate the BARSCAN report in stages,
// allowing deeper analysis and better rule adherence.

export interface StageOptions {
  accountName: string;
  accountWebsite: string | null;
  accountInstagram: string | null;
  accountFacebook: string | null;
  cocktailMenuText: string | null;
  wineListText: string | null;
  foodMenuText: string | null;
  companyDocsContext: string;
  brandInformation: string;
  trainingDataContext: string;
  accountZone: string | null;
  approvedBrandsList: ApprovedBrand[];
  preferredBrandMode?: "simple" | "advanced" | null;
  preferredBrandSettings?: PreferredBrandSetting[];
  incentives?: Incentive[];
  hasPaidBrands?: boolean;
  brandSpotlightInfo?: string;
  priorStages?: Partial<AnalysisResult>; // Results from previous stages
  brands?: Brand[];
  accountHistoryContext?: string; // Prior visit history for this account
}

// Shared context builder for all stages
function buildBaseContext(options: StageOptions): string {
  const pourCostBenchmark = "20%";
  const countryName = "United States";
  
  // Build Preferred Brand section
  let preferredBrandSection = "";
  if (options.preferredBrandMode === "simple") {
    preferredBrandSection = `
PREFERRED BRAND MODE: SIMPLE
- Preferred Brands receive a basic bias in recommendations
- Show them first when they are relevant to the venue
- Do NOT force them if they are a poor fit for this account
`;
  } else if (options.preferredBrandMode === "advanced" && options.preferredBrandSettings && options.preferredBrandSettings.length > 0) {
    const settingsInfo = options.preferredBrandSettings.map(s => 
      `  - ${s.brandName}: Score ${s.priorityScore}${s.seasonOrProgram ? `, Program: ${s.seasonOrProgram}` : ''}`
    ).join('\n');
    preferredBrandSection = `
PREFERRED BRAND MODE: ADVANCED
Active Settings:
${settingsInfo}
`;
  }

  return `# CRUNCH HOSPITALITY — BARSCAN V2 ANALYSIS

You are the AI engine for Crunch Hospitality's field sales application.
Your analysis MUST be deep, specific, and actionable.

## APPROVED BRANDS LIST (MANDATORY - ONLY USE THESE)
${options.approvedBrandsList.length > 0 ? JSON.stringify(options.approvedBrandsList, null, 2) : 'No approved brands list provided.'}

CRITICAL RULES:
1. You may ONLY recommend brands that appear in this list above
2. If a brand is not in this list, you MUST NOT recommend it
3. NEVER fabricate brand names, SKUs, or prices
4. When in doubt, say "No suitable product from our portfolio"

## COMPANY PORTFOLIO & PRICING
${options.companyDocsContext}

## TRAINING DATA & METHODOLOGIES
${options.trainingDataContext || 'Use general hospitality best practices.'}

${preferredBrandSection}

## ACCOUNT INFORMATION
Account: ${options.accountName}
${options.accountWebsite ? `Website: ${options.accountWebsite}` : ''}
${options.accountInstagram ? `Instagram: ${options.accountInstagram}` : ''}
${options.accountFacebook ? `Facebook: ${options.accountFacebook}` : ''}
Zone: ${options.accountZone || 'Not specified'}
Country: ${countryName}
Pour Cost Benchmark: ${pourCostBenchmark}

${options.accountHistoryContext ? `## PRIOR VISIT HISTORY
${options.accountHistoryContext}

IMPORTANT: Use this history to:
- Reference what was discussed/recommended in prior visits
- Identify menu changes since last visit
- Note what products were previously recommended
- Track progress on opportunities identified before
- Avoid repeating the same recommendations without acknowledging prior context
` : ''}

## MENU DATA
${options.cocktailMenuText ? `=== COCKTAIL/BEVERAGE MENU ===\n${options.cocktailMenuText}\n` : 'No cocktail menu provided.'}
${options.wineListText ? `=== WINE LIST ===\n${options.wineListText}\n` : ''}
${options.foodMenuText ? `=== FOOD MENU ===\n${options.foodMenuText}\n` : ''}
`;
}

// STAGE 1: Overview - Account Profiling & Menu Understanding
export interface Stage1Result {
  metadata: AnalysisResult['metadata'];
  accountSnapshot: string;
  aboutAccount: AnalysisResult['aboutAccount'];
  menuStyle: AnalysisResult['menuStyle'];
  reviewsAndFeedback: AnalysisResult['reviewsAndFeedback'];
  currentBeverageAnalysis: AnalysisResult['currentBeverageAnalysis'];
}

export async function generateStage1Overview(options: StageOptions): Promise<Stage1Result> {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);

  const systemPrompt = `${baseContext}

## YOUR TASK: STAGE 1 - DEEP VENUE ANALYSIS

You are generating the OVERVIEW section of a sales report. This is the foundation for all subsequent analysis.

FOCUS ON:
1. **Deep Account Profiling** - Go beyond surface-level observations
2. **Menu Style Classification** - Understand their beverage philosophy
3. **Guest Experience Analysis** - What do reviews and social media tell us?
4. **Current Beverage Program Assessment** - What categories are strong/weak?

BE THOROUGH:
- Analyze EVERY detail from the menu
- Consider pricing psychology
- Identify the venue's unique selling proposition
- Note any seasonal or trend-based patterns
- Consider the competitive landscape in their market

OUTPUT JSON:
{
  "metadata": {
    "accountName": "${options.accountName}",
    "country": "United States",
    "reportId": "Generate unique ID like 'account-name-date'",
    "createdAt": "ISO date string",
    "version": "v2"
  },
  "accountSnapshot": "2-3 paragraph deep dive into this venue. Include: venue type, cuisine focus, target demographic, price positioning, unique differentiators, notable features, awards/recognition, chef/bartender credentials if known. This should read like an insider briefing.",
  "aboutAccount": {
    "venueType": "Be specific: upscale steakhouse, neighborhood bistro, craft cocktail bar, beach club, etc.",
    "conceptCuisine": "Detailed description of their culinary identity and beverage philosophy",
    "clienteleType": "high-volume / moderate-volume / low-volume with context",
    "priceTier": "luxury / upscale / mid-market / value - with price point references",
    "demographic": "Specific guest profile: age range, income level, occasion type",
    "seatingCapacity": "Estimate with reasoning",
    "atmosphere": "Detailed vibe description with specific elements observed"
  },
  "menuStyle": {
    "classification": "Classic-leaning / Craft-Culinary / Themed / Experiential / Volume-focused",
    "justification": "3-4 sentences explaining WHY this classification, with specific menu examples"
  },
  "reviewsAndFeedback": {
    "guestPraise": "What guests love (infer from menu/social/website positioning)",
    "relevantComplaints": "Potential pain points or opportunities based on analysis",
    "howToUse": "Specific tactics to leverage this intel in the sales meeting"
  },
  "currentBeverageAnalysis": {
    "categories": "Detailed breakdown of spirit categories on menu with counts/emphasis",
    "cocktailStyle": "Detailed style analysis: are they doing modern classics, chef-driven, low-intervention, high-volume crowd pleasers?",
    "averagePricing": "Price range analysis with positioning commentary",
    "gaps": "Specific category gaps and missed opportunities - be detailed and actionable"
  }
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "Generate the Stage 1 Overview analysis. Be thorough and specific - this is the foundation for all sales recommendations." },
    ],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 1");

  console.log(`[BARSCAN Stage 1] Generated overview for ${options.accountName}`);
  
  // Debug: Log raw response to verify data structure
  const parsed = JSON.parse(content) as Stage1Result;
  console.log(`[STAGE 1 AI DEBUG] Raw response length: ${content.length} chars`);
  console.log(`[STAGE 1 AI DEBUG] accountSnapshot: ${parsed.accountSnapshot?.substring(0, 100)}...`);
  
  return parsed;
}

// STAGE 2: Tactics - Sales Strategy & Questions
export interface Stage2Result {
  salesTactics: AnalysisResult['salesTactics'];
  strategicQuestions: string[];
}

export async function generateStage2Tactics(options: StageOptions): Promise<Stage2Result> {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);

  // Include prior stage results for context
  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS (from Stage 1):
Account Snapshot: ${options.priorStages.accountSnapshot}
Venue Type: ${options.priorStages.aboutAccount?.venueType}
Concept: ${options.priorStages.aboutAccount?.conceptCuisine}
Price Tier: ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Current Gaps: ${options.priorStages.currentBeverageAnalysis?.gaps}
` : '';

  const systemPrompt = `${baseContext}
${priorContext}

## YOUR TASK: STAGE 2 - SALES TACTICS & DISCOVERY QUESTIONS

You are generating the TACTICS section. This is about HOW the sales rep should approach this specific account.

FOCUS ON:
1. **Opening Strategy** - How to start the conversation naturally
2. **Positioning Angles** - How to frame our brands for THIS venue
3. **Sample Talk Tracks** - Actual phrases the rep can use
4. **Discovery Questions** - Questions that reveal opportunities and pain points

BE SPECIFIC TO THIS ACCOUNT:
- Reference their specific menu items
- Tailor questions to their venue type
- Use language appropriate for their price tier
- Consider their likely pain points based on analysis

OUTPUT JSON:
{
  "salesTactics": {
    "openingLine": "Specific, natural opening that references something about their venue. Not generic.",
    "referencePreWork": "How to demonstrate you've done homework on their menu/concept",
    "positioningAngle": "The key angle to position our portfolio - be specific to their style",
    "sampleLines": [
      "5-8 specific phrases the rep can say. These should sound natural and reference their actual menu/concept.",
      "Include objection handlers",
      "Include value propositions tailored to their price tier"
    ],
    "pitchFocus": [
      "3-5 bullet points on specific pitch adjustments for this venue style",
      "Reference their menu classification and concept"
    ]
  },
  "strategicQuestions": [
    "12-18 targeted discovery questions",
    "Focus on: bar program challenges, inventory pain points, seasonal needs, event opportunities, staff training, supplier relationships",
    "Questions should reveal opportunities naturally",
    "Include questions about their decision-making process",
    "Include questions about their current supplier relationships"
  ]
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "Generate Stage 2 Tactics analysis. Create specific, actionable sales strategies for this exact account." },
    ],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 2");

  console.log(`[BARSCAN Stage 2] Generated tactics for ${options.accountName}`);
  return JSON.parse(content) as Stage2Result;
}

// STAGE 3: Analysis - Products, Competition, Pour Cost
export interface Stage3Result {
  opportunityMap: OpportunityItem[];
  recommendedProducts: ProductFocus[];
  competitionAnalysis: AnalysisResult['competitionAnalysis'];
  pourCostAnalysis: AnalysisResult['pourCostAnalysis'];
}

export async function generateStage3Analysis(options: StageOptions): Promise<Stage3Result> {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);

  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS:
Account: ${options.priorStages.accountSnapshot?.substring(0, 500)}
Venue Type: ${options.priorStages.aboutAccount?.venueType}
Price Tier: ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Current Categories: ${options.priorStages.currentBeverageAnalysis?.categories}
Gaps Identified: ${options.priorStages.currentBeverageAnalysis?.gaps}
` : '';

  const systemPrompt = `${baseContext}
${priorContext}

## BRAND INFORMATION (for product recommendations):
${options.brandInformation}

## YOUR TASK: STAGE 3 - DEEP PRODUCT & COMPETITIVE ANALYSIS

You are generating the ANALYSIS section. This is the data-driven heart of the report.

FOCUS ON:
1. **Opportunity Mapping** - Specific cocktails where our products can replace/upgrade
2. **Product Recommendations** - The best 5-10 products from our portfolio for THIS account
3. **Competition Analysis** - What competitor brands are on their menu and how to displace
4. **Pour Cost Analysis** - Calculate pour costs for key cocktails

CRITICAL RULES:
- ONLY recommend products from the APPROVED BRANDS LIST
- Use EXACT brand names - no paraphrasing
- If you don't have a suitable product, say "No portfolio match"
- Base pour cost calculations on menu prices and wholesale estimates

OUTPUT JSON:
{
  "opportunityMap": [
    {
      "cocktailName": "Existing cocktail from their menu",
      "currentSpirit": "What they're currently using (if identifiable)",
      "suggestedProduct": "EXACT product name from our portfolio",
      "rationale": "Detailed explanation: flavor profile match, price positioning, story fit, differentiation opportunity"
    }
    // Include 5-10 specific opportunities
  ],
  "recommendedProducts": [
    {
      "skuName": "EXACT product name from approved list",
      "description": "What it is and its positioning",
      "bestUseCase": "Specific use case for THIS venue",
      "talkingAngle": "How to present it to THIS buyer"
    }
    // Include 5-10 priority products
  ],
  "competitionAnalysis": {
    "topCompetitors": [
      {
        "brandName": "Competitor brand seen on menu",
        "category": "Spirit category",
        "mentions": 3,
        "ourSubstitute": "Our product that could replace it",
        "substitutionRationale": "Why ours is a better fit",
        "targetCocktails": ["Specific cocktails to target"]
      }
    ],
    "costComparison": "Analysis of where we win on price/value"
  },
  "pourCostAnalysis": {
    "targetBenchmark": "20% (industry standard)",
    "cocktails": [
      {
        "cocktailName": "Cocktail from menu",
        "menuPrice": "$XX.XX",
        "estimatedCost": "$X.XX (estimated ingredient cost)",
        "estimatedPourCost": "X%",
        "profitabilityTag": "On-target / High-cost / Very profitable"
      }
    ],
    "overallNotes": "Analysis of profitability patterns and switching opportunities"
  }
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "Generate Stage 3 Analysis. Be extremely specific with product recommendations - use exact names from the approved list only." },
    ],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 3");

  console.log(`[BARSCAN Stage 3] Generated analysis for ${options.accountName}`);
  
  // Debug: Log raw response to verify data structure
  const parsed = JSON.parse(content) as Stage3Result;
  console.log(`[STAGE 3 AI DEBUG] Raw response length: ${content.length} chars`);
  console.log(`[STAGE 3 AI DEBUG] recommendedProducts: ${JSON.stringify(parsed.recommendedProducts?.slice(0, 2))}`);
  
  return parsed;
}

// STAGE 4: Wine Deep Dive - Comprehensive wine analysis
export interface Stage4WineResult {
  wineDeepDive: import('@shared/schema').WineDeepDiveReport;
}

// STAGE 5: Prep - Meeting Prep, Custom Cocktails (was Stage 4)
export interface Stage5PrepResult {
  preMeetingChecklist: string[];
  dealStructure: string;
  followUpPlan: string;
  customCocktails: CustomCocktail[];
  shareableSummary: string[];
}

// STAGE 6: Brand Spotlight - Brand content only (final stage, was Stage 5)
export interface Stage6BrandSpotlightResult {
  brandSpotlightByCategory?: CategoryBrandSpotlight;
  incentivesSection?: IncentiveItem[];
  brandSpecials?: AnalysisResult['brandSpecials'];
}

// Legacy type aliases for backwards compatibility
export type Stage4Result = Stage5PrepResult;
export type Stage5Result = Stage6BrandSpotlightResult;

// Generate Stage 4 - Wine Deep Dive (NEW)
export async function generateStage4WineDeepDive(options: StageOptions): Promise<Stage4WineResult> {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);

  // Build wine portfolio context from brands
  const winePortfolio = options.brands?.filter(b => 
    b.category?.toLowerCase().includes('wine') || 
    b.name?.toLowerCase().includes('wine') ||
    b.category?.toLowerCase() === 'wine'
  ) || [];

  const winePortfolioContext = winePortfolio.length > 0 ? `
## YOUR COMPANY'S WINE PORTFOLIO (Use for recommendations):
${winePortfolio.map(w => `- ${w.name} (${w.category || 'Wine'})`).join('\n')}
` : '';

  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS SUMMARY:
Account: ${options.priorStages.metadata?.accountName}
Venue: ${options.priorStages.aboutAccount?.venueType}, ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Neighborhood: ${(options.priorStages.aboutAccount as any)?.neighborhood || 'Unknown'}
` : '';

  const systemPrompt = `${baseContext}
${priorContext}
${winePortfolioContext}

## YOUR TASK: STAGE 4 - WINE DEEP DIVE

You are a Master Sommelier analyzing this venue's wine program. Provide an extremely detailed, actionable analysis.

ANALYZE THE WINE LIST FOR:

1. **WINE PROGRAM SUMMARY**
   - Count total wines listed
   - Break down by category: Red, White, Rosé, Sparkling, Orange, Fortified
   - Calculate By-the-Glass vs By-the-Bottle ratio
   - Identify most represented regions and grape varietals
   - Note category imbalances (red-heavy, no aromatic whites, limited sparkling, etc.)
   - Identify top 3 quick opportunities

2. **GAP ANALYSIS**
   What the list is missing compared to similar venues, buyer preferences, and current trends:
   - Missing varietals (e.g., Grüner, Gamay, Albariño)
   - Missing regions (e.g., Loire, Spain, Southern Italy, Chile)
   - Missing price points (no value whites, no mid-tier Champagne, no premium glass pours)
   - Missing wine styles (organic/natural wines, chilled reds, pét-nat, seasonal rosé, reserve selections)
   - BTG gaps where competitors have entries
   - Over-reliance on specific distributors or competitors

3. **LIST ARCHITECTURE & PRICING INSIGHTS**
   - Average glass price vs market benchmark
   - Average bottle markup multiplier
   - Price ladder clarity (clean progression from entry → mid → premium?)
   - Underpriced or overpriced SKUs compared to regional standards
   - Vintage inconsistencies or outdated vintages signaling replacement opportunities
   - "Dead zones" on the list where customers rarely order due to poor price positioning

4. **COMPETITOR PRESENCE**
   - Dominant distributors on the wine list
   - Competitor brands with strong placements
   - Categories where competitors are overserving the venue
   - Where YOUR portfolio has a clear alternative or advantage
   - Competitive SKUs that could be replaced with better-positioned options

5. **TACTICAL SALES RECOMMENDATIONS**
   Actionable, meeting-ready moves:
   
   **Fill-the-Gap Plays:**
   - Introduce varietals or regions missing from the list
   - Recommend BTG replacements to strengthen the lineup
   - Add trend-forward categories (chilled reds, natural wines, grower Champagne, crisp aromatics)
   
   **Trade-Up & Margin Opportunities:**
   - Existing list items where you can offer a better margin product, more recognized brand, stronger vintage, or more story-driven offering
   
   **Portfolio Fit Suggestions:**
   - Exact SKUs from your catalog that best fit identified gaps
   - Why each SKU makes sense (price, style, story, margin, demand)
   - Where they should be placed (BTG, bottle list, reserve section)
   
   **Seasonal Strategy:**
   - Summertime white + rosé refresh
   - OND Champagne uplift
   - Fall red program balance
   - Holiday premium bottle strategy

6. **MEETING PREPARATION NOTES**
   Create a sommelier-style cheat sheet:
   - Buyer profile summary (preferences, past orders, tone/style of program)
   - Key questions to guide the conversation
   - Menu mapping: items that appear on the back bar but not on the printed list
   - Supporting materials needed (sell sheets, tasting notes, margin breakdowns, pairing suggestions)
   - Quick talking points tailored to the venue's concept and clientele

OUTPUT JSON:
{
  "wineDeepDive": {
    "wineProgramSummary": {
      "totalWinesListed": <number>,
      "categoryBreakdown": { "red": <n>, "white": <n>, "rose": <n>, "sparkling": <n>, "orange": <n>, "fortified": <n> },
      "btgVsBottleRatio": "X BTG / Y Bottle",
      "topRegions": ["region1", "region2", "region3"],
      "topVarietals": ["varietal1", "varietal2", "varietal3"],
      "categoryImbalances": ["issue1", "issue2"],
      "topOpportunities": ["opportunity1", "opportunity2", "opportunity3"]
    },
    "gapAnalysis": {
      "missingVarietals": ["varietal1", "varietal2"],
      "missingRegions": ["region1", "region2"],
      "missingPricePoints": ["point1", "point2"],
      "missingWineStyles": ["style1", "style2"],
      "btgGaps": ["gap1", "gap2"],
      "distributorOverReliance": ["issue1"]
    },
    "listArchitecture": {
      "averageGlassPrice": "$XX",
      "averageBottleMarkup": "X.Xx",
      "priceLadderClarity": "Assessment of price progression",
      "underpricedSkus": [{ "sku": "name", "issue": "why underpriced", "suggestion": "action" }],
      "overpricedSkus": [{ "sku": "name", "issue": "why overpriced", "suggestion": "action" }],
      "vintageIssues": ["issue1"],
      "deadZones": ["zone1"]
    },
    "competitorPresence": {
      "dominantDistributors": ["distributor1", "distributor2"],
      "competitorBrands": [{ "brand": "name", "placement": "where", "strength": "high/medium/low" }],
      "overservedCategories": ["category1"],
      "crunchAdvantages": ["advantage1", "advantage2"],
      "replacementOpportunities": [{ "currentSku": "theirs", "suggestedSku": "ours", "reason": "why" }]
    },
    "tacticalRecommendations": {
      "fillTheGapPlays": [{ "opportunity": "gap", "suggestedSku": "sku", "placement": "where", "pitch": "how to sell" }],
      "tradeUpOpportunities": [{ "currentSku": "theirs", "upgradeSku": "ours", "benefit": "why better", "marginImprovement": "X%" }],
      "portfolioFitSuggestions": [{ "sku": "name", "whyItFits": "reason", "placement": "where", "pricePoint": "$XX" }],
      "seasonalStrategy": { "summer": "strategy", "fall": "strategy", "holiday": "strategy", "spring": "strategy" }
    },
    "meetingPrep": {
      "buyerProfile": "Summary of buyer preferences and style",
      "keyQuestions": ["question1", "question2", "question3"],
      "menuMappingNotes": ["note1", "note2"],
      "supportingMaterials": ["material1", "material2"],
      "talkingPoints": ["point1", "point2", "point3"]
    }
  }
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "Generate Stage 4 Wine Deep Dive. Analyze the wine program comprehensively and provide actionable recommendations using our wine portfolio." },
    ],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 4 Wine Deep Dive");

  const result = JSON.parse(content) as Stage4WineResult;
  console.log(`[BARSCAN Stage 4] Generated wine deep dive for ${options.accountName}`);
  return result;
}

// Generate Stage 5 - Prep content only (was Stage 4)
export async function generateStage5Prep(options: StageOptions): Promise<Stage5PrepResult> {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);

  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS SUMMARY:
Account: ${options.priorStages.metadata?.accountName}
Venue: ${options.priorStages.aboutAccount?.venueType}, ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Top Products Recommended: ${options.priorStages.recommendedProducts?.slice(0, 5).map(p => p.skuName).join(', ')}
Key Opportunities: ${options.priorStages.opportunityMap?.slice(0, 3).map(o => o.cocktailName).join(', ')}
` : '';

  const systemPrompt = `${baseContext}
${priorContext}

## YOUR TASK: STAGE 5 - MEETING PREP & CUSTOM COCKTAILS

You are generating the PREP section. This is the action-ready content for the sales meeting.

FOCUS ON:
1. **Pre-Meeting Checklist** - Specific preparation tasks
2. **Deal Structure** - Realistic first-step proposal
3. **Follow-Up Plan** - Post-meeting actions
4. **Custom Cocktails** - 2-4 signature cocktails designed for THIS venue using OUR products
5. **Shareable Summary** - Key takeaways for quick sharing

CUSTOM COCKTAILS RULES:
- Use ONLY products from the approved brands list
- Design cocktails that fit their menu style and price tier
- Include exact measurements
- Price suggestions should match their current menu pricing

OUTPUT JSON:
{
  "preMeetingChecklist": [
    "8-12 specific preparation items",
    "Include: products to review, materials to bring, people to contact, research to complete"
  ],
  "dealStructure": "Suggest a realistic first step: trial program, menu feature, staff training, etc. Don't invent pricing.",
  "followUpPlan": "Detailed post-meeting actions with timing",
  "customCocktails": [
    {
      "name": "Creative name that fits their concept",
      "concept": "How it fits their style and menu",
      "glassware": "Glass type",
      "ingredients": ["1.5 oz OUR PRODUCT NAME", "0.75 oz modifier", "etc."],
      "method": "build/shake/stir",
      "garnish": "Garnish description",
      "suggestedPrice": "$XX-$XX based on their pricing",
      "notes": "Why this works for their venue and how it features our brand"
    }
  ],
  "shareableSummary": [
    "5-7 bullet points with the MOST important insights",
    "Self-contained: readable as-is for email/text sharing",
    "Include: key opportunities, top products, main angle"
  ]
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "Generate Stage 5 Prep. Create actionable meeting prep content and custom cocktails using only approved products." },
    ],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 5 Prep");

  const result = JSON.parse(content) as Stage5PrepResult;
  console.log(`[BARSCAN Stage 5] Generated prep for ${options.accountName}`);
  return result;
}

// Generate Stage 6 - Brand Spotlight (final stage, was Stage 5)
export async function generateStage6BrandSpotlight(options: StageOptions): Promise<Stage6BrandSpotlightResult> {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);

  // Build Brand Spotlight instructions
  const hasPaidBrands = options.hasPaidBrands ?? false;
  let brandSpotlightInstructions = '';
  
  if (!hasPaidBrands) {
    brandSpotlightInstructions = `
BRAND SPOTLIGHT: No featured brands configured.
Return this structure for brandSpotlightByCategory:
{
  "spirits": "NO BRAND SPONSORED",
  "wine": "NO BRAND SPONSORED",
  "beer": "NO BRAND SPONSORED",
  "rtd": "NO BRAND SPONSORED",
  "na": "NO BRAND SPONSORED",
  "blankMessage": "We're currently working with your company to bring brand spotlights here. We'll keep you updated!"
}`;
  } else if (options.brandSpotlightInfo) {
    brandSpotlightInstructions = `
BRAND SPOTLIGHT DATA (Use this for Brand Spotlight section):
${options.brandSpotlightInfo}

For each spotlight brand, include:
- Overview from brand documents
- Why it fits THIS specific venue
- Product catalog with SKUs
- Menu pairings specific to their cocktails
- Pitch strategy for this account`;
  }

  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS SUMMARY:
Account: ${options.priorStages.metadata?.accountName}
Venue: ${options.priorStages.aboutAccount?.venueType}, ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Top Products Recommended: ${options.priorStages.recommendedProducts?.slice(0, 5).map(p => p.skuName).join(', ')}
Key Opportunities: ${options.priorStages.opportunityMap?.slice(0, 3).map(o => o.cocktailName).join(', ')}
` : '';

  // Build incentives context
  const incentivesContext = options.incentives && options.incentives.length > 0 ? `
ACTIVE INCENTIVES:
${options.incentives.map(inc => `- ${inc.brandName || 'General'}: ${inc.name}${inc.description ? ` - ${inc.description}` : ''}`).join('\n')}
` : '';

  const systemPrompt = `${baseContext}
${priorContext}
${brandSpotlightInstructions}
${incentivesContext}

## YOUR TASK: STAGE 6 - BRAND SPOTLIGHT

You are generating the BRAND SPOTLIGHT section. This is the final stage with featured brand content.

FOCUS ON:
1. **Brand Spotlight by Category** - Featured brand content organized by category
2. **Incentives Section** - Active incentives relevant to this account

OUTPUT JSON:
{
  "brandSpotlightByCategory": {
    "spirits": [/* spotlight items or "NO BRAND SPONSORED" */],
    "wine": [/* spotlight items or "NO BRAND SPONSORED" */],
    "beer": [/* spotlight items or "NO BRAND SPONSORED" */],
    "rtd": [/* spotlight items or "NO BRAND SPONSORED" */],
    "na": [/* spotlight items or "NO BRAND SPONSORED" */]
  },
  "incentivesSection": [
    {
      "brandName": "Brand name",
      "incentiveName": "Incentive name",
      "description": "Brief description",
      "validUntil": "Date or null",
      "relevanceToAccount": "Why this matters for THIS account"
    }
  ]
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "Generate Stage 6 Brand Spotlight. Provide featured brand content and relevant incentives for this account." },
    ],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 6 Brand Spotlight");

  const result = JSON.parse(content) as Stage6BrandSpotlightResult;

  // Construct brandSpecials from brands data for backwards compatibility
  if (options.brands && options.brands.length > 0) {
    result.brandSpecials = {
      brands: options.brands.map((brand, index) => ({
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
        howToLeverage: brand.zone && brand.zone.length > 0 
          ? `This brand has active promotions in zones: ${brand.zone.join(', ')}. Check training docs for specific selling points.`
          : `Featured brand from your portfolio. Use brand training materials to craft your pitch.`
      }))
    };
  }

  console.log(`[BARSCAN Stage 6] Generated brand spotlight for ${options.accountName}`);
  return result;
}

// Legacy function alias for backwards compatibility
export const generateStage5BrandSpotlight = generateStage6BrandSpotlight;

// Legacy function alias for backwards compatibility - generateStage4Prep is now generateStage5Prep
export const generateStage4Prep = generateStage5Prep;

// LEGACY: Combined Stage 4 function (for backwards compatibility during transition)
export async function generateStage4PrepAndBrands(options: StageOptions): Promise<Stage4Result & Stage5Result> {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);

  // Build Brand Spotlight instructions
  const hasPaidBrands = options.hasPaidBrands ?? false;
  let brandSpotlightInstructions = '';
  
  if (!hasPaidBrands) {
    brandSpotlightInstructions = `
BRAND SPOTLIGHT: No featured brands configured.
Return this structure for brandSpotlightByCategory:
{
  "spirits": "NO BRAND SPONSORED",
  "wine": "NO BRAND SPONSORED",
  "beer": "NO BRAND SPONSORED",
  "rtd": "NO BRAND SPONSORED",
  "na": "NO BRAND SPONSORED",
  "blankMessage": "We're currently working with your company to bring brand spotlights here. We'll keep you updated!"
}`;
  } else if (options.brandSpotlightInfo) {
    brandSpotlightInstructions = `
BRAND SPOTLIGHT DATA (Use this for Brand Spotlight section):
${options.brandSpotlightInfo}

For each spotlight brand, include:
- Overview from brand documents
- Why it fits THIS specific venue
- Product catalog with SKUs
- Menu pairings specific to their cocktails
- Pitch strategy for this account`;
  }

  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS SUMMARY:
Account: ${options.priorStages.metadata?.accountName}
Venue: ${options.priorStages.aboutAccount?.venueType}, ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Top Products Recommended: ${options.priorStages.recommendedProducts?.slice(0, 5).map(p => p.skuName).join(', ')}
Key Opportunities: ${options.priorStages.opportunityMap?.slice(0, 3).map(o => o.cocktailName).join(', ')}
` : '';

  // Build incentives context
  const incentivesContext = options.incentives && options.incentives.length > 0 ? `
ACTIVE INCENTIVES:
${options.incentives.map(inc => `- ${inc.brandName || 'General'}: ${inc.name}${inc.description ? ` - ${inc.description}` : ''}`).join('\n')}
` : '';

  const systemPrompt = `${baseContext}
${priorContext}
${brandSpotlightInstructions}
${incentivesContext}

## YOUR TASK: STAGE 4 - MEETING PREP, CUSTOM COCKTAILS & BRAND SPOTLIGHT

You are generating the PREP section. This is the action-ready content for the sales meeting.

FOCUS ON:
1. **Pre-Meeting Checklist** - Specific preparation tasks
2. **Deal Structure** - Realistic first-step proposal
3. **Follow-Up Plan** - Post-meeting actions
4. **Custom Cocktails** - 2-4 signature cocktails designed for THIS venue using OUR products
5. **Brand Spotlight** - Featured brand content by category
6. **Shareable Summary** - Key takeaways for quick sharing

CUSTOM COCKTAILS RULES:
- Use ONLY products from the approved brands list
- Design cocktails that fit their menu style and price tier
- Include exact measurements
- Price suggestions should match their current menu pricing

OUTPUT JSON:
{
  "preMeetingChecklist": [
    "8-12 specific preparation items",
    "Include: products to review, materials to bring, people to contact, research to complete"
  ],
  "dealStructure": "Suggest a realistic first step: trial program, menu feature, staff training, etc. Don't invent pricing.",
  "followUpPlan": "Detailed post-meeting actions with timing",
  "customCocktails": [
    {
      "name": "Creative name that fits their concept",
      "concept": "How it fits their style and menu",
      "glassware": "Glass type",
      "ingredients": ["1.5 oz OUR PRODUCT NAME", "0.75 oz modifier", "etc."],
      "method": "build/shake/stir",
      "garnish": "Garnish description",
      "suggestedPrice": "$XX-$XX based on their pricing",
      "notes": "Why this works for their venue and how it features our brand"
    }
  ],
  "shareableSummary": [
    "5-7 bullet points with the MOST important insights",
    "Self-contained: readable as-is for email/text sharing",
    "Include: key opportunities, top products, main angle"
  ],
  "brandSpotlightByCategory": {
    "spirits": [/* spotlight items or "NO BRAND SPONSORED" */],
    "wine": [/* spotlight items or "NO BRAND SPONSORED" */],
    "beer": [/* spotlight items or "NO BRAND SPONSORED" */],
    "rtd": [/* spotlight items or "NO BRAND SPONSORED" */],
    "na": [/* spotlight items or "NO BRAND SPONSORED" */]
  },
  "incentivesSection": [
    {
      "brandName": "Brand name",
      "incentiveName": "Incentive name",
      "description": "Brief description",
      "validUntil": "Date or null",
      "relevanceToAccount": "Why this matters for THIS account"
    }
  ]
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "Generate Stage 4 Prep & Brands. Create actionable meeting prep content and custom cocktails using only approved products." },
    ],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 4");

  const result = JSON.parse(content) as Stage4Result & Stage5Result;

  // Construct brandSpecials from brands data for backwards compatibility
  if (options.brands && options.brands.length > 0) {
    result.brandSpecials = {
      brands: options.brands.map((brand, index) => ({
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
        howToLeverage: brand.zone && brand.zone.length > 0 
          ? `This brand has active promotions in zones: ${brand.zone.join(', ')}. Check training docs for specific selling points.`
          : `Featured brand from your portfolio. Use brand training materials to craft your pitch.`
      }))
    };
  }

  console.log(`[BARSCAN Stage 4] Generated prep & brands for ${options.accountName}`);
  return result;
}

// Combine all stages into a complete AnalysisResult (5 stages)
export function combineStageResults(
  stage1: Stage1Result,
  stage2: Stage2Result,
  stage3: Stage3Result,
  stage4: Stage4WineResult | Stage5PrepResult,
  stage5?: Stage5PrepResult | Stage6BrandSpotlightResult,
  stage6?: Stage6BrandSpotlightResult
): AnalysisResult {
  return {
    ...stage1,
    ...stage2,
    ...stage3,
    ...stage4,
    ...(stage5 || {}),
    ...(stage6 || {}),
  } as AnalysisResult;
}

// Legacy 5-stage combineStageResults for backwards compatibility
export function combineStageResults5(
  stage1: Stage1Result,
  stage2: Stage2Result,
  stage3: Stage3Result,
  stage4: Stage5PrepResult,
  stage5?: Stage6BrandSpotlightResult
): AnalysisResult {
  return {
    ...stage1,
    ...stage2,
    ...stage3,
    ...stage4,
    ...(stage5 || {}),
  };
}

// =====================================================
// INTELLIGENCE REPORT - PROGRESS ASSESSMENT GENERATION
// =====================================================

export interface IntelligenceReportInput {
  reportId: string;
  reportName: string;
  companyName: string;
  accounts: Array<{
    id: string;
    name: string;
    type: string;
    zone: string | null;
  }>;
  users: Array<{
    id: string;
    name: string;
    email: string;
  }>;
  visitData: Array<{
    accountId: string;
    accountName: string;
    visitId: string;
    visitDate: string;
    userName: string | null;
    hasMenuAnalysis: boolean;
    hasBarscanAnalysis: boolean;
  }>;
  brandMentions: Array<{
    brandName: string;
    category: string;
    accountId: string;
    accountName: string;
  }>;
  cocktailPrices: Array<{
    name: string;
    price: number;
    accountName: string;
  }>;
  menuStats: Array<{
    accountName: string;
    cocktailCount: number;
    wineCount: number;
    beerCount: number;
    avgCocktailPrice: number | null;
  }>;
}

export interface IntelligenceReportResult {
  executiveSummary: string;
  accountProgress: Array<{
    accountId: string;
    accountName: string;
    accountType: string;
    zone: string | null;
    visitCount: number;
    lastVisitDate: string | null;
    visitingReps: string[];
    keyFindings: string[];
    performanceTrend: 'improving' | 'stable' | 'declining' | 'new';
  }>;
  brandPerformance: {
    topBrands: Array<{
      brandName: string;
      category: string;
      mentionCount: number;
      accountsPresent: number;
      insights: string;
    }>;
    placementWins: string[];
    opportunities: string[];
  };
  cocktailPricingInsights: {
    averagePrice: number | null;
    medianPrice: number | null;
    priceRange: { min: number; max: number } | null;
    priceTrends: string;
    highPerformers: Array<{
      name: string;
      price: number;
      accountName: string;
    }>;
  };
  distributorInsights: string[];
  risksAndGaps: string[];
  recommendations: string[];
}

export async function generateIntelligenceReport(
  input: IntelligenceReportInput
): Promise<IntelligenceReportResult> {
  const openai = getOpenAIClient();

  const systemPrompt = `You are a senior beverage industry analyst generating a comprehensive progress assessment report for a liquor distributor.

Your task is to analyze visit data, brand mentions, and pricing information for multiple accounts to provide strategic insights.

CRITICAL RULES:
1. ONLY use data that is explicitly provided - NEVER fabricate or assume information
2. Be specific and cite the actual data when making observations
3. Focus on actionable insights for distributors and brand partners
4. If data is limited for any section, acknowledge it honestly
5. Use professional, concise language suitable for executive review

ANALYSIS FOCUS:
- Account visit frequency and coverage patterns
- Brand placement trends across accounts
- Cocktail pricing dynamics and opportunities
- Territory-level performance insights
- Gaps and risks in account coverage
- Strategic recommendations for growth

OUTPUT FORMAT: Return a valid JSON object matching the IntelligenceReportResult structure.`;

  const userPrompt = `Generate a progress assessment report for:

REPORT: "${input.reportName}"
COMPANY: ${input.companyName}
DATE: ${new Date().toISOString().split('T')[0]}

ACCOUNTS INCLUDED (${input.accounts.length}):
${input.accounts.map(a => `- ${a.name} (${a.type}${a.zone ? `, Zone: ${a.zone}` : ''})`).join('\n')}

SALES REPS:
${input.users.map(u => `- ${u.name} (${u.email})`).join('\n')}

VISIT HISTORY (${input.visitData.length} visits):
${input.visitData.length > 0 ? input.visitData.map(v => 
  `- ${v.accountName}: ${v.visitDate}${v.userName ? ` by ${v.userName}` : ''}${v.hasBarscanAnalysis ? ' [Has BARSCAN]' : ''}`
).join('\n') : 'No visit data available'}

BRAND MENTIONS (${input.brandMentions.length}):
${input.brandMentions.length > 0 ? input.brandMentions.slice(0, 50).map(b => 
  `- ${b.brandName} (${b.category}) at ${b.accountName}`
).join('\n') : 'No brand mentions found'}

COCKTAIL PRICES (${input.cocktailPrices.length} items):
${input.cocktailPrices.length > 0 ? input.cocktailPrices.slice(0, 30).map(c => 
  `- ${c.name}: $${c.price.toFixed(2)} (${c.accountName})`
).join('\n') : 'No cocktail price data'}

MENU STATS BY ACCOUNT:
${input.menuStats.length > 0 ? input.menuStats.map(m => 
  `- ${m.accountName}: ${m.cocktailCount} cocktails, ${m.wineCount} wines, ${m.beerCount} beers${m.avgCocktailPrice ? `, avg cocktail $${m.avgCocktailPrice.toFixed(2)}` : ''}`
).join('\n') : 'No menu statistics available'}

Generate the complete IntelligenceReportResult with:
1. executiveSummary - 2-3 paragraph overview
2. accountProgress - Array with entry for each account
3. brandPerformance - Top brands, wins, opportunities
4. cocktailPricingInsights - Price analysis
5. distributorInsights - Array of key insights
6. risksAndGaps - Array of concerns
7. recommendations - Array of action items`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 4000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI for Intelligence Report");
    }

    const result = JSON.parse(content) as IntelligenceReportResult;
    console.log(`[AI] Generated Intelligence Report for ${input.reportName}`);
    
    return result;
  } catch (error: any) {
    console.error("Error generating Intelligence Report:", error.message);
    
    // Return a minimal valid result on error
    return {
      executiveSummary: `Unable to generate full analysis. Error: ${error.message}`,
      accountProgress: input.accounts.map(a => ({
        accountId: a.id,
        accountName: a.name,
        accountType: a.type,
        zone: a.zone,
        visitCount: input.visitData.filter(v => v.accountId === a.id).length,
        lastVisitDate: null,
        visitingReps: [],
        keyFindings: ["Analysis unavailable due to error"],
        performanceTrend: 'stable' as const,
      })),
      brandPerformance: {
        topBrands: [],
        placementWins: [],
        opportunities: ["Analysis unavailable due to error"],
      },
      cocktailPricingInsights: {
        averagePrice: null,
        medianPrice: null,
        priceRange: null,
        priceTrends: "Analysis unavailable",
        highPerformers: [],
      },
      distributorInsights: ["Report generation encountered an error. Please try again."],
      risksAndGaps: [],
      recommendations: ["Retry report generation"],
    };
  }
}

// Wine Intelligence Report types
export interface WineIntelligenceInput {
  accountName: string;
  menuText: string;
  wineSkus: string[];
  existingAnalysis: any;
}

export interface WineIntelligenceResult {
  wineOverview: {
    programStyle: string;
    priceTiers: string;
    guestBehavior: string;
    neighborhoodPositioning?: string;
  };
  wineAnalysis: {
    btgMarginMap: {
      strongMargin: Array<{ sku: string; reason: string }>;
      weakMargin: Array<{ sku: string; reason: string; upgradeOption?: string }>;
    };
    categoryGaps: string[];
    foodPairingAlignment: Array<{
      dish: string;
      wineStyle: string;
      distributorSku?: string;
    }>;
    seasonalStrategy: string;
  };
  wineTactics: {
    dropInSuggestions: Array<{
      sku: string;
      placement: string;
      replaces?: string;
      marginNote: string;
    }>;
    tradeUpOpportunities: Array<{
      from: string;
      to: string;
      pitch: string;
    }>;
    sellingScripts: string[];
  };
  winePrep: {
    topOpportunities: string[];
    prioritySkus: string[];
    heroBottle?: string;
    keyPairings: string[];
    painPoints: string[];
  };
  wineBrandSpotlight?: {
    priorityBrands: Array<{
      name: string;
      skus: string[];
      incentives?: string[];
    }>;
  };
}

export async function generateWineIntelligenceReport(
  input: WineIntelligenceInput
): Promise<WineIntelligenceResult> {
  const openai = getOpenAIClient();

  const systemPrompt = `You are a senior wine sales consultant generating an AI-powered Wine Intelligence Report for a beverage sales representative.

Your task is to analyze the venue's wine program and provide actionable insights for wine sales optimization.

CRITICAL RULES:
1. ONLY use data explicitly provided - NEVER fabricate wine names, prices, or venues
2. Focus on practical, actionable wine sales tactics
3. Consider the venue's food menu for pairing opportunities
4. If wine list data is limited, infer from menu style and price points
5. Use professional wine industry terminology appropriately

ANALYSIS FOCUS:
- BTG (by-the-glass) margin optimization opportunities
- Category gaps in the wine program
- Food and wine pairing alignment with the menu
- Seasonal rotation opportunities
- Trade-up opportunities from house wines to premium selections
- Staff selling script recommendations

OUTPUT: Return a valid JSON object matching WineIntelligenceResult structure.`;

  const userPrompt = `Generate a Wine Intelligence Report for:

VENUE: ${input.accountName}

${input.existingAnalysis.aboutAccount ? `VENUE PROFILE:
- Type: ${input.existingAnalysis.aboutAccount.venueType || 'Unknown'}
- Price Tier: ${input.existingAnalysis.aboutAccount.priceTier || 'Unknown'}
- Clientele: ${input.existingAnalysis.aboutAccount.clientele || 'Unknown'}
- Style: ${input.existingAnalysis.aboutAccount.menuStyle || 'Unknown'}` : ''}

MENU/WINE LIST TEXT:
${input.menuText ? input.menuText.substring(0, 4000) : 'No menu text available - infer from venue type'}

${input.wineSkus.length > 0 ? `OUR WINE PORTFOLIO (Priority SKUs to recommend):
${input.wineSkus.slice(0, 30).join('\n')}` : 'No specific wine portfolio provided - focus on general wine program optimization'}

${input.existingAnalysis.beverageAnalysis ? `CURRENT BEVERAGE ANALYSIS:
${JSON.stringify(input.existingAnalysis.beverageAnalysis).substring(0, 1000)}` : ''}

Generate the complete Wine Intelligence Report with:
1. wineOverview - Program style, price tiers, guest behavior, positioning
2. wineAnalysis - BTG margin map, category gaps, food pairings, seasonal strategy
3. wineTactics - Drop-in suggestions, trade-ups, selling scripts
4. winePrep - Top 3 opportunities, priority SKUs, hero bottle, key pairings, pain points
5. wineBrandSpotlight - Priority brands with SKUs and incentives (if applicable)

Return ONLY valid JSON matching the WineIntelligenceResult structure.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4.1",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      max_tokens: 3000,
      temperature: 0.7,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    const result = JSON.parse(content) as WineIntelligenceResult;
    console.log(`[AI] Generated Wine Intelligence Report for ${input.accountName}`);
    
    return result;
  } catch (error: any) {
    console.error("Error generating Wine Intelligence Report:", error.message);
    
    // Return a minimal valid result on error
    return {
      wineOverview: {
        programStyle: "Unable to analyze - please check venue data",
        priceTiers: "N/A",
        guestBehavior: "N/A",
      },
      wineAnalysis: {
        btgMarginMap: { strongMargin: [], weakMargin: [] },
        categoryGaps: ["Analysis unavailable due to error"],
        foodPairingAlignment: [],
        seasonalStrategy: "Unable to generate seasonal recommendations",
      },
      wineTactics: {
        dropInSuggestions: [],
        tradeUpOpportunities: [],
        sellingScripts: ["Please retry wine intelligence generation"],
      },
      winePrep: {
        topOpportunities: ["Retry wine analysis for actionable opportunities"],
        prioritySkus: [],
        keyPairings: [],
        painPoints: ["Unable to analyze pain points - retry generation"],
      },
    };
  }
}
