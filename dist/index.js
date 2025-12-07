var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/ai.ts
var ai_exports = {};
__export(ai_exports, {
  analyzeAccountChanges: () => analyzeAccountChanges,
  analyzeMenusAndGeneratePitch: () => analyzeMenusAndGeneratePitch,
  combineStageResults: () => combineStageResults,
  combineStageResults5: () => combineStageResults5,
  correctAccountName: () => correctAccountName,
  extractTextFromAttachmentURL: () => extractTextFromAttachmentURL,
  extractTextFromFile: () => extractTextFromFile,
  generateActionReport: () => generateActionReport,
  generateBrandFeedbackDescription: () => generateBrandFeedbackDescription,
  generateDataCollectionInsights: () => generateDataCollectionInsights,
  generateIntelligenceReport: () => generateIntelligenceReport,
  generateStage1Overview: () => generateStage1Overview,
  generateStage2Tactics: () => generateStage2Tactics,
  generateStage3Analysis: () => generateStage3Analysis,
  generateStage4Prep: () => generateStage4Prep,
  generateStage4PrepAndBrands: () => generateStage4PrepAndBrands,
  generateStage4WineDeepDive: () => generateStage4WineDeepDive,
  generateStage5BrandSpotlight: () => generateStage5BrandSpotlight,
  generateStage5Prep: () => generateStage5Prep,
  generateStage6BrandSpotlight: () => generateStage6BrandSpotlight,
  generateWineIntelligenceReport: () => generateWineIntelligenceReport,
  getOpenAIClient: () => getOpenAIClient
});
import OpenAI from "openai";
import { PDFParse } from "pdf-parse";
function getOpenAIClient() {
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  if (!apiKey) {
    throw new Error("OpenAI API key is not configured. Please set up the OpenAI integration to enable AI-powered analysis.");
  }
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey,
      ...baseURL && { baseURL }
    });
  }
  return openaiClient;
}
async function analyzeMenusAndGeneratePitch(accountName, accountWebsite, accountInstagram, accountFacebook, cocktailMenuText, wineListText, foodMenuText, companyDocsContext, language = "en", brands = [], brandInformation = "", trainingDataContext = "", options) {
  const openai = getOpenAIClient();
  const languageInstruction = "Generate all text in English.";
  const pourCostBenchmark = "20%";
  const countryName = "United States";
  const preferredBrandMode = options?.preferredBrandMode;
  const preferredBrandSettings = options?.preferredBrandSettings || [];
  const incentives = options?.incentives || [];
  const accountZone = options?.accountZone;
  const approvedBrandsList = options?.approvedBrandsList || [];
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
    const settingsInfo = preferredBrandSettings.map(
      (s) => `  - ${s.brandName}: Priority=${s.priority} (Score: ${s.priorityScore})${s.seasonOrProgram ? `, Seasonal Program: ${s.seasonOrProgram}` : ""}`
    ).join("\n");
    preferredBrandSection = `
PREFERRED BRAND MODE: ADVANCED
Use brand metadata for prioritization:

Active Preferred Brand Settings:
${settingsInfo}

Advanced Mode Rules:
- Only recommend brands that are active in the rep's zone (${accountZone || "All zones"})
- Apply stronger bias to high-priority brands (Higher score = more emphasis)
- Priority Levels: Low=1, Medium=2, High=3, Distributor Priority Push=4
- If a Seasonal Program is active, emphasize those brands for this report
- Zone eligibility is mandatory - do NOT recommend brands not available in this zone
- Must remain credible - do not force inappropriate recommendations
`;
  }
  let incentivesSection = "";
  if (incentives.length > 0) {
    const incentivesList = incentives.map(
      (inc) => `  - ${inc.brandName || "General"}: ${inc.name}${inc.description ? ` - ${inc.description}` : ""}${inc.endDate ? ` (Valid until: ${inc.endDate.toISOString().split("T")[0]})` : ""}`
    ).join("\n");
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
  const hasPaidBrands = options?.hasPaidBrands ?? (brandInformation && brandInformation.includes("PAID BRAND:"));
  const brandSpotlightData = options?.brandSpotlightInfo || "";
  let brandSpotlightInstructions = "";
  if (!hasPaidBrands) {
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
    brandSpotlightInstructions = `
BRAND SPOTLIGHT SECTION:
This section highlights featured brands from the company's portfolio.
Use the BRAND DATA below as your PRIMARY and ONLY source for Brand Spotlight content.

BRAND DATA FOR SPOTLIGHT (Source: Brands table and Brand Documents):
${brandSpotlightData}

BRAND SPOTLIGHT RULES:
1. ONLY include brands listed in the BRAND DATA above
2. Only include brands available in this zone: ${accountZone || "current market"}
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
    brandSpotlightInstructions = `
BRAND SPOTLIGHT SECTION:
This section highlights featured brands from the company's portfolio.

BRAND DATA PROVIDED (Source: Brands table):
${brandInformation}

BRAND SPOTLIGHT RULES:
1. ONLY include brands from the BRAND DATA above that are featured spotlight brands
2. Only include brands available in this zone: ${accountZone || "current market"}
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
  const systemPrompt = `# CRUNCH HOSPITALITY \u2014 MASTER SYSTEM PROMPT
### (Pre-Meeting Report Generator \u2013 Full Logic Specification)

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

### (1) Company-Specific Training Data \u2014 HIGHEST PRIORITY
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

### (2) Crunch Global Training Data \u2014 SUPPORTIVE ONLY
${trainingDataContext ? `CRUNCH HOSPITALITY TRAINING & BEST PRACTICES:
${trainingDataContext}

**HOW TO USE TRAINING DATA:**
1. Apply Crunch's sales methodologies when crafting pitch recommendations
2. Use pour cost formulas and benchmarks from training materials
3. Reference specific training concepts when explaining strategies (e.g., "Using the Value Ladder approach...")
4. Training data provides methodology - Company documents provide products and pricing
NEVER override Company-specific data, pricing, or portfolio emphasis.
` : "No global training data provided - use general hospitality best practices."}

### (3) Preferred Brand Logic
${preferredBrandSection || "Preferred Brand Mode is NOT enabled. Treat all brands neutrally."}

### (4) Brand Spotlight (Paid Placement)
${brandSpotlightInstructions || "No paid brand partnerships provided."}

### (5) Incentives
${incentivesSection || "No active incentives provided."}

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
` : "No approved brands list provided - DO NOT recommend any specific brands."}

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
- Is this brand name in the APPROVED BRANDS LIST? If NO \u2192 DO NOT INCLUDE IT
- Am I 100% certain this is the correct spelling from the list? If NO \u2192 VERIFY OR OMIT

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
Follow Company data \u2192 then Preferred Brand logic \u2192 then Brand Documents \u2192 then global training data \u2192 then public data.

This priority is mandatory.`;
  const userPrompt = `Account Name: ${accountName}
${accountWebsite ? `Website: ${accountWebsite}` : ""}
${accountInstagram ? `Instagram: ${accountInstagram}` : ""}
${accountFacebook ? `Facebook: ${accountFacebook}` : ""}
${accountZone ? `Zone/Territory: ${accountZone}` : ""}

${cocktailMenuText ? `=== COCKTAIL/BEVERAGE MENU ===
${cocktailMenuText}

` : ""}
${wineListText ? `=== WINE LIST ===
${wineListText}

` : ""}
${foodMenuText ? `=== FOOD MENU ===
${foodMenuText}

` : ""}

TASK: Create a comprehensive Pre-Meeting Sales Report following the complete structure above. Include ALL sections: metadata, enhanced account profiling, menu style classification, recommended products (following Preferred Brand rules if enabled), pour cost analysis, competition analysis, custom cocktails, brand spotlight by category, relevant incentives, and shareable summary.`;
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }
  const analysis = JSON.parse(content);
  const combinedMenuText = [
    cocktailMenuText,
    wineListText,
    foodMenuText
  ].filter(Boolean).join("\n\n---\n\n");
  if (combinedMenuText.trim()) {
    analysis.menuText = combinedMenuText;
    console.log(`Stored ${combinedMenuText.length} chars of menu text in analysis`);
  }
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
        howToLeverage: brand.zone && brand.zone.length > 0 ? `This brand has active promotions in zones: ${brand.zone.join(", ")}. Check training docs for specific incentives and selling points.` : `Featured brand from your portfolio. Use brand training materials to craft your pitch.`
      }))
    };
  }
  return analysis;
}
async function extractTextFromFile(buffer, filename) {
  try {
    const lowerFilename = filename.toLowerCase();
    if (lowerFilename.endsWith(".pdf")) {
      const uint8Array = new Uint8Array(buffer);
      const parser = new PDFParse(uint8Array);
      const result = await parser.getText();
      if (!result.text || result.text.trim().length === 0) {
        throw new Error("PDF parsing resulted in empty text");
      }
      console.log(`Extracted ${result.text.length} characters from PDF: ${filename}`);
      return result.text.slice(0, 15e3);
    }
    const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
    const isImage = imageExtensions.some((ext) => lowerFilename.endsWith(ext));
    if (isImage) {
      console.log(`Processing image file with OpenAI Vision: ${filename}`);
      let mimeType = "image/jpeg";
      if (lowerFilename.endsWith(".png")) mimeType = "image/png";
      else if (lowerFilename.endsWith(".gif")) mimeType = "image/gif";
      else if (lowerFilename.endsWith(".webp")) mimeType = "image/webp";
      const base64Image = buffer.toString("base64");
      const dataUrl = `data:${mimeType};base64,${base64Image}`;
      const client = getOpenAIClient();
      const response = await client.chat.completions.create({
        model: "gpt-4o",
        max_completion_tokens: 4096,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Extract ALL text from this menu image. Include every item name, description, price, and any other text visible. Format as a clean, organized list. If there are sections (like "Appetizers", "Cocktails", "Wine"), preserve that structure. Be thorough - don't miss any items.`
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
      const extractedText = response.choices[0]?.message?.content || "";
      if (!extractedText || extractedText.trim().length === 0) {
        throw new Error("Could not extract text from image");
      }
      console.log(`Extracted ${extractedText.length} characters from image: ${filename}`);
      return extractedText.slice(0, 15e3);
    }
    const text2 = buffer.toString("utf-8");
    if (!text2 || text2.trim().length === 0) {
      throw new Error("File is empty or contains no readable text");
    }
    return text2.slice(0, 15e3);
  } catch (error) {
    console.error(`Error extracting text from ${filename}:`, error);
    throw new Error(`Failed to extract text from ${filename}: ${error.message}`);
  }
}
async function extractTextFromAttachmentURL(url, filename) {
  try {
    console.log(`Downloading brand attachment: ${filename}`);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download attachment: ${response.statusText}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return await extractTextFromFile(buffer, filename);
  } catch (error) {
    console.error(`Error extracting text from attachment URL ${filename}:`, error);
    return "";
  }
}
async function generateActionReport(meetingNotes, barscanAnalysis, accountName, trainingDataContext = "", options) {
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

` : "";
  const incentivesContext = incentives.length > 0 ? `
POST-MEETING INCENTIVES (for follow-up):
${incentives.map((inc) => `- ${inc.brandName || "General"}: ${inc.name}${inc.description ? ` - ${inc.description}` : ""}`).join("\n")}

Consider these incentives when generating action items and follow-up recommendations.
` : "";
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
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 2e3
    });
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }
    const result = JSON.parse(content);
    result.metadata.accountName = accountName;
    result.metadata.createdAt = (/* @__PURE__ */ new Date()).toISOString();
    if (!result.metadata.reportId) {
      result.metadata.reportId = `AR-${Date.now()}`;
    }
    if (!result.metadata.meetingDate) {
      result.metadata.meetingDate = (/* @__PURE__ */ new Date()).toISOString();
    }
    console.log(`Generated action report for ${accountName} with ${result.actionItems.length} action items`);
    return result;
  } catch (error) {
    console.error("Error generating action report:", error);
    throw new Error(`Failed to generate action report: ${error.message}`);
  }
}
async function analyzeAccountChanges(account, previousSnapshot, currentSnapshot) {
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

Previous Snapshot (${previousSnapshot.scannedAt || "Unknown date"}):
${JSON.stringify(previousSnapshot, null, 2)}

Current Snapshot (${currentSnapshot.scannedAt}):
${JSON.stringify(currentSnapshot, null, 2)}

Account Details:
- Website: ${account.website || "Not provided"}
- Instagram: ${account.instagram || "Not provided"}
- Facebook: ${account.facebook || "Not provided"}
- Zone: ${account.zone || "Not specified"}
- Last Visit: ${account.lastVisit || "Never visited"}

Identify any significant changes between the snapshots that would be relevant for a sales representative visiting this account.`;
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 1500
    });
    const content = response.choices[0]?.message?.content;
    if (!content) {
      return { changes: [], overallAssessment: "No analysis available" };
    }
    const result = JSON.parse(content);
    result.changes = result.changes.filter((c) => c.confidence >= 0.6);
    console.log(`[AI] Analyzed ${account.name}: ${result.changes.length} changes detected`);
    return result;
  } catch (error) {
    console.error("Error analyzing account changes:", error.message);
    return { changes: [], overallAssessment: `Analysis failed: ${error.message}` };
  }
}
async function correctAccountName(name) {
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
1. Fix obvious spelling errors (e.g., "Resturant" \u2192 "Restaurant", "Caffee" \u2192 "Cafe")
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
      max_completion_tokens: 100
    });
    const correctedName = response.choices[0]?.message?.content?.trim();
    if (correctedName && correctedName.length > 0) {
      if (correctedName.toLowerCase() !== name.toLowerCase()) {
        console.log(`[AI] Corrected account name: "${name}" \u2192 "${correctedName}"`);
      }
      return correctedName;
    }
    return name;
  } catch (error) {
    console.error("Error correcting account name:", error.message);
    return name;
  }
}
async function generateBrandFeedbackDescription(brandName, accountName, positionInReport, analysisContext) {
  const openai = getOpenAIClient();
  try {
    let brandContext = "";
    if (analysisContext.recommendedProducts) {
      const brandProducts = analysisContext.recommendedProducts.filter(
        (p) => p.skuName?.toLowerCase().includes(brandName.toLowerCase()) || p.brandName?.toLowerCase().includes(brandName.toLowerCase())
      );
      if (brandProducts.length > 0) {
        brandContext += `RECOMMENDED PRODUCTS: ${brandProducts.map((p) => p.skuName || p.productName).join(", ")}
`;
        const pitches = brandProducts.map((p) => p.pitch || p.menuPitch).filter(Boolean);
        if (pitches.length > 0) {
          brandContext += `PITCH POINTS: ${pitches.join("; ")}
`;
        }
      }
    }
    if (analysisContext.brandSpotlight) {
      const spotlightEntry = analysisContext.brandSpotlight.find(
        (s) => s.brandName?.toLowerCase().includes(brandName.toLowerCase())
      );
      if (spotlightEntry) {
        brandContext += `BRAND SPOTLIGHT: ${spotlightEntry.overview || spotlightEntry.pitchStrategy || ""}
`;
        if (spotlightEntry.venueFit) brandContext += `VENUE FIT: ${spotlightEntry.venueFit}
`;
      }
    }
    if (analysisContext.pitchFocus) {
      brandContext += `PITCH FOCUS: ${analysisContext.pitchFocus}
`;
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
      max_completion_tokens: 200
    });
    return response.choices[0]?.message?.content?.trim() || `${brandName} was featured as the #${positionInReport} recommended brand for ${accountName}, demonstrating strong account fit and promotional activity.`;
  } catch (error) {
    console.error("Error generating brand feedback description:", error.message);
    return `${brandName} was featured as the #${positionInReport} recommended brand for ${accountName}, included in the BARSCAN report based on menu analysis and account-brand fit evaluation.`;
  }
}
async function generateDataCollectionInsights(reportData) {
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
Type: ${reportData.accountType || "Restaurant/Bar"}
Zone/Territory: ${reportData.zone || "Not specified"}

Report Content:
${reportData.analysisContent.slice(0, 8e3)}

${reportData.brandsRecommended && reportData.brandsRecommended.length > 0 ? `Brands Mentioned: ${reportData.brandsRecommended.join(", ")}` : ""}

${reportData.menuData ? `Menu Analysis: ${reportData.menuData.slice(0, 2e3)}` : ""}

Generate both Distributor Insights and Brand Insights from this data.`;
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 1500
    });
    const content = response.choices[0]?.message?.content;
    if (!content) {
      return {
        distributorInsights: "Unable to generate insights - no response from analysis.",
        brandInsights: "Unable to generate insights - no response from analysis."
      };
    }
    const result = JSON.parse(content);
    console.log(`[AI] Generated data collection insights for ${reportData.accountName}`);
    return {
      distributorInsights: result.distributorInsights || "No distributor insights available.",
      brandInsights: result.brandInsights || "No brand insights available."
    };
  } catch (error) {
    console.error("Error generating data collection insights:", error.message);
    return {
      distributorInsights: `Insight generation failed: ${error.message}`,
      brandInsights: `Insight generation failed: ${error.message}`
    };
  }
}
function buildBaseContext(options) {
  const pourCostBenchmark = "20%";
  const countryName = "United States";
  let preferredBrandSection = "";
  if (options.preferredBrandMode === "simple") {
    preferredBrandSection = `
PREFERRED BRAND MODE: SIMPLE
- Preferred Brands receive a basic bias in recommendations
- Show them first when they are relevant to the venue
- Do NOT force them if they are a poor fit for this account
`;
  } else if (options.preferredBrandMode === "advanced" && options.preferredBrandSettings && options.preferredBrandSettings.length > 0) {
    const settingsInfo = options.preferredBrandSettings.map(
      (s) => `  - ${s.brandName}: Score ${s.priorityScore}${s.seasonOrProgram ? `, Program: ${s.seasonOrProgram}` : ""}`
    ).join("\n");
    preferredBrandSection = `
PREFERRED BRAND MODE: ADVANCED
Active Settings:
${settingsInfo}
`;
  }
  return `# CRUNCH HOSPITALITY \u2014 BARSCAN V2 ANALYSIS

You are the AI engine for Crunch Hospitality's field sales application.
Your analysis MUST be deep, specific, and actionable.

## APPROVED BRANDS LIST (MANDATORY - ONLY USE THESE)
${options.approvedBrandsList.length > 0 ? JSON.stringify(options.approvedBrandsList, null, 2) : "No approved brands list provided."}

CRITICAL RULES:
1. You may ONLY recommend brands that appear in this list above
2. If a brand is not in this list, you MUST NOT recommend it
3. NEVER fabricate brand names, SKUs, or prices
4. When in doubt, say "No suitable product from our portfolio"

## COMPANY PORTFOLIO & PRICING
${options.companyDocsContext}

## TRAINING DATA & METHODOLOGIES
${options.trainingDataContext || "Use general hospitality best practices."}

${preferredBrandSection}

## ACCOUNT INFORMATION
Account: ${options.accountName}
${options.accountWebsite ? `Website: ${options.accountWebsite}` : ""}
${options.accountInstagram ? `Instagram: ${options.accountInstagram}` : ""}
${options.accountFacebook ? `Facebook: ${options.accountFacebook}` : ""}
Zone: ${options.accountZone || "Not specified"}
Country: ${countryName}
Pour Cost Benchmark: ${pourCostBenchmark}

## MENU DATA
${options.cocktailMenuText ? `=== COCKTAIL/BEVERAGE MENU ===
${options.cocktailMenuText}
` : "No cocktail menu provided."}
${options.wineListText ? `=== WINE LIST ===
${options.wineListText}
` : ""}
${options.foodMenuText ? `=== FOOD MENU ===
${options.foodMenuText}
` : ""}
`;
}
async function generateStage1Overview(options) {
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
      { role: "user", content: "Generate the Stage 1 Overview analysis. Be thorough and specific - this is the foundation for all sales recommendations." }
    ],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 1");
  console.log(`[BARSCAN Stage 1] Generated overview for ${options.accountName}`);
  const parsed = JSON.parse(content);
  console.log(`[STAGE 1 AI DEBUG] Raw response length: ${content.length} chars`);
  console.log(`[STAGE 1 AI DEBUG] accountSnapshot: ${parsed.accountSnapshot?.substring(0, 100)}...`);
  return parsed;
}
async function generateStage2Tactics(options) {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);
  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS (from Stage 1):
Account Snapshot: ${options.priorStages.accountSnapshot}
Venue Type: ${options.priorStages.aboutAccount?.venueType}
Concept: ${options.priorStages.aboutAccount?.conceptCuisine}
Price Tier: ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Current Gaps: ${options.priorStages.currentBeverageAnalysis?.gaps}
` : "";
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
      { role: "user", content: "Generate Stage 2 Tactics analysis. Create specific, actionable sales strategies for this exact account." }
    ],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 2");
  console.log(`[BARSCAN Stage 2] Generated tactics for ${options.accountName}`);
  return JSON.parse(content);
}
async function generateStage3Analysis(options) {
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
` : "";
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
      { role: "user", content: "Generate Stage 3 Analysis. Be extremely specific with product recommendations - use exact names from the approved list only." }
    ],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 3");
  console.log(`[BARSCAN Stage 3] Generated analysis for ${options.accountName}`);
  const parsed = JSON.parse(content);
  console.log(`[STAGE 3 AI DEBUG] Raw response length: ${content.length} chars`);
  console.log(`[STAGE 3 AI DEBUG] recommendedProducts: ${JSON.stringify(parsed.recommendedProducts?.slice(0, 2))}`);
  return parsed;
}
async function generateStage4WineDeepDive(options) {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);
  const winePortfolio = options.brands?.filter(
    (b) => b.category?.toLowerCase().includes("wine") || b.name?.toLowerCase().includes("wine") || b.category?.toLowerCase() === "wine"
  ) || [];
  const winePortfolioContext = winePortfolio.length > 0 ? `
## YOUR COMPANY'S WINE PORTFOLIO (Use for recommendations):
${winePortfolio.map((w) => `- ${w.name} (${w.category || "Wine"})`).join("\n")}
` : "";
  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS SUMMARY:
Account: ${options.priorStages.metadata?.accountName}
Venue: ${options.priorStages.aboutAccount?.venueType}, ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Neighborhood: ${options.priorStages.aboutAccount?.neighborhood || "Unknown"}
` : "";
  const systemPrompt = `${baseContext}
${priorContext}
${winePortfolioContext}

## YOUR TASK: STAGE 4 - WINE DEEP DIVE

You are a Master Sommelier analyzing this venue's wine program. Provide an extremely detailed, actionable analysis.

ANALYZE THE WINE LIST FOR:

1. **WINE PROGRAM SUMMARY**
   - Count total wines listed
   - Break down by category: Red, White, Ros\xE9, Sparkling, Orange, Fortified
   - Calculate By-the-Glass vs By-the-Bottle ratio
   - Identify most represented regions and grape varietals
   - Note category imbalances (red-heavy, no aromatic whites, limited sparkling, etc.)
   - Identify top 3 quick opportunities

2. **GAP ANALYSIS**
   What the list is missing compared to similar venues, buyer preferences, and current trends:
   - Missing varietals (e.g., Gr\xFCner, Gamay, Albari\xF1o)
   - Missing regions (e.g., Loire, Spain, Southern Italy, Chile)
   - Missing price points (no value whites, no mid-tier Champagne, no premium glass pours)
   - Missing wine styles (organic/natural wines, chilled reds, p\xE9t-nat, seasonal ros\xE9, reserve selections)
   - BTG gaps where competitors have entries
   - Over-reliance on specific distributors or competitors

3. **LIST ARCHITECTURE & PRICING INSIGHTS**
   - Average glass price vs market benchmark
   - Average bottle markup multiplier
   - Price ladder clarity (clean progression from entry \u2192 mid \u2192 premium?)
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
   - Summertime white + ros\xE9 refresh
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
      { role: "user", content: "Generate Stage 4 Wine Deep Dive. Analyze the wine program comprehensively and provide actionable recommendations using our wine portfolio." }
    ],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 4 Wine Deep Dive");
  const result = JSON.parse(content);
  console.log(`[BARSCAN Stage 4] Generated wine deep dive for ${options.accountName}`);
  return result;
}
async function generateStage5Prep(options) {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);
  const priorContext = options.priorStages ? `
## PRIOR ANALYSIS SUMMARY:
Account: ${options.priorStages.metadata?.accountName}
Venue: ${options.priorStages.aboutAccount?.venueType}, ${options.priorStages.aboutAccount?.priceTier}
Menu Style: ${options.priorStages.menuStyle?.classification}
Top Products Recommended: ${options.priorStages.recommendedProducts?.slice(0, 5).map((p) => p.skuName).join(", ")}
Key Opportunities: ${options.priorStages.opportunityMap?.slice(0, 3).map((o) => o.cocktailName).join(", ")}
` : "";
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
      { role: "user", content: "Generate Stage 5 Prep. Create actionable meeting prep content and custom cocktails using only approved products." }
    ],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 5 Prep");
  const result = JSON.parse(content);
  console.log(`[BARSCAN Stage 5] Generated prep for ${options.accountName}`);
  return result;
}
async function generateStage6BrandSpotlight(options) {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);
  const hasPaidBrands = options.hasPaidBrands ?? false;
  let brandSpotlightInstructions = "";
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
Top Products Recommended: ${options.priorStages.recommendedProducts?.slice(0, 5).map((p) => p.skuName).join(", ")}
Key Opportunities: ${options.priorStages.opportunityMap?.slice(0, 3).map((o) => o.cocktailName).join(", ")}
` : "";
  const incentivesContext = options.incentives && options.incentives.length > 0 ? `
ACTIVE INCENTIVES:
${options.incentives.map((inc) => `- ${inc.brandName || "General"}: ${inc.name}${inc.description ? ` - ${inc.description}` : ""}`).join("\n")}
` : "";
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
      { role: "user", content: "Generate Stage 6 Brand Spotlight. Provide featured brand content and relevant incentives for this account." }
    ],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 6 Brand Spotlight");
  const result = JSON.parse(content);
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
        howToLeverage: brand.zone && brand.zone.length > 0 ? `This brand has active promotions in zones: ${brand.zone.join(", ")}. Check training docs for specific selling points.` : `Featured brand from your portfolio. Use brand training materials to craft your pitch.`
      }))
    };
  }
  console.log(`[BARSCAN Stage 6] Generated brand spotlight for ${options.accountName}`);
  return result;
}
async function generateStage4PrepAndBrands(options) {
  const openai = getOpenAIClient();
  const baseContext = buildBaseContext(options);
  const hasPaidBrands = options.hasPaidBrands ?? false;
  let brandSpotlightInstructions = "";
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
Top Products Recommended: ${options.priorStages.recommendedProducts?.slice(0, 5).map((p) => p.skuName).join(", ")}
Key Opportunities: ${options.priorStages.opportunityMap?.slice(0, 3).map((o) => o.cocktailName).join(", ")}
` : "";
  const incentivesContext = options.incentives && options.incentives.length > 0 ? `
ACTIVE INCENTIVES:
${options.incentives.map((inc) => `- ${inc.brandName || "General"}: ${inc.name}${inc.description ? ` - ${inc.description}` : ""}`).join("\n")}
` : "";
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
      { role: "user", content: "Generate Stage 4 Prep & Brands. Create actionable meeting prep content and custom cocktails using only approved products." }
    ],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  if (!content) throw new Error("No response from OpenAI for Stage 4");
  const result = JSON.parse(content);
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
        howToLeverage: brand.zone && brand.zone.length > 0 ? `This brand has active promotions in zones: ${brand.zone.join(", ")}. Check training docs for specific selling points.` : `Featured brand from your portfolio. Use brand training materials to craft your pitch.`
      }))
    };
  }
  console.log(`[BARSCAN Stage 4] Generated prep & brands for ${options.accountName}`);
  return result;
}
function combineStageResults(stage1, stage2, stage3, stage4, stage5, stage6) {
  return {
    ...stage1,
    ...stage2,
    ...stage3,
    ...stage4,
    ...stage5 || {},
    ...stage6 || {}
  };
}
function combineStageResults5(stage1, stage2, stage3, stage4, stage5) {
  return {
    ...stage1,
    ...stage2,
    ...stage3,
    ...stage4,
    ...stage5 || {}
  };
}
async function generateIntelligenceReport(input) {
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
DATE: ${(/* @__PURE__ */ new Date()).toISOString().split("T")[0]}

ACCOUNTS INCLUDED (${input.accounts.length}):
${input.accounts.map((a) => `- ${a.name} (${a.type}${a.zone ? `, Zone: ${a.zone}` : ""})`).join("\n")}

SALES REPS:
${input.users.map((u) => `- ${u.name} (${u.email})`).join("\n")}

VISIT HISTORY (${input.visitData.length} visits):
${input.visitData.length > 0 ? input.visitData.map(
    (v) => `- ${v.accountName}: ${v.visitDate}${v.userName ? ` by ${v.userName}` : ""}${v.hasBarscanAnalysis ? " [Has BARSCAN]" : ""}`
  ).join("\n") : "No visit data available"}

BRAND MENTIONS (${input.brandMentions.length}):
${input.brandMentions.length > 0 ? input.brandMentions.slice(0, 50).map(
    (b) => `- ${b.brandName} (${b.category}) at ${b.accountName}`
  ).join("\n") : "No brand mentions found"}

COCKTAIL PRICES (${input.cocktailPrices.length} items):
${input.cocktailPrices.length > 0 ? input.cocktailPrices.slice(0, 30).map(
    (c) => `- ${c.name}: $${c.price.toFixed(2)} (${c.accountName})`
  ).join("\n") : "No cocktail price data"}

MENU STATS BY ACCOUNT:
${input.menuStats.length > 0 ? input.menuStats.map(
    (m) => `- ${m.accountName}: ${m.cocktailCount} cocktails, ${m.wineCount} wines, ${m.beerCount} beers${m.avgCocktailPrice ? `, avg cocktail $${m.avgCocktailPrice.toFixed(2)}` : ""}`
  ).join("\n") : "No menu statistics available"}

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
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 4e3
    });
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI for Intelligence Report");
    }
    const result = JSON.parse(content);
    console.log(`[AI] Generated Intelligence Report for ${input.reportName}`);
    return result;
  } catch (error) {
    console.error("Error generating Intelligence Report:", error.message);
    return {
      executiveSummary: `Unable to generate full analysis. Error: ${error.message}`,
      accountProgress: input.accounts.map((a) => ({
        accountId: a.id,
        accountName: a.name,
        accountType: a.type,
        zone: a.zone,
        visitCount: input.visitData.filter((v) => v.accountId === a.id).length,
        lastVisitDate: null,
        visitingReps: [],
        keyFindings: ["Analysis unavailable due to error"],
        performanceTrend: "stable"
      })),
      brandPerformance: {
        topBrands: [],
        placementWins: [],
        opportunities: ["Analysis unavailable due to error"]
      },
      cocktailPricingInsights: {
        averagePrice: null,
        medianPrice: null,
        priceRange: null,
        priceTrends: "Analysis unavailable",
        highPerformers: []
      },
      distributorInsights: ["Report generation encountered an error. Please try again."],
      risksAndGaps: [],
      recommendations: ["Retry report generation"]
    };
  }
}
async function generateWineIntelligenceReport(input) {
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
- Type: ${input.existingAnalysis.aboutAccount.venueType || "Unknown"}
- Price Tier: ${input.existingAnalysis.aboutAccount.priceTier || "Unknown"}
- Clientele: ${input.existingAnalysis.aboutAccount.clientele || "Unknown"}
- Style: ${input.existingAnalysis.aboutAccount.menuStyle || "Unknown"}` : ""}

MENU/WINE LIST TEXT:
${input.menuText ? input.menuText.substring(0, 4e3) : "No menu text available - infer from venue type"}

${input.wineSkus.length > 0 ? `OUR WINE PORTFOLIO (Priority SKUs to recommend):
${input.wineSkus.slice(0, 30).join("\n")}` : "No specific wine portfolio provided - focus on general wine program optimization"}

${input.existingAnalysis.beverageAnalysis ? `CURRENT BEVERAGE ANALYSIS:
${JSON.stringify(input.existingAnalysis.beverageAnalysis).substring(0, 1e3)}` : ""}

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
      max_tokens: 3e3,
      temperature: 0.7,
      response_format: { type: "json_object" }
    });
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }
    const result = JSON.parse(content);
    console.log(`[AI] Generated Wine Intelligence Report for ${input.accountName}`);
    return result;
  } catch (error) {
    console.error("Error generating Wine Intelligence Report:", error.message);
    return {
      wineOverview: {
        programStyle: "Unable to analyze - please check venue data",
        priceTiers: "N/A",
        guestBehavior: "N/A"
      },
      wineAnalysis: {
        btgMarginMap: { strongMargin: [], weakMargin: [] },
        categoryGaps: ["Analysis unavailable due to error"],
        foodPairingAlignment: [],
        seasonalStrategy: "Unable to generate seasonal recommendations"
      },
      wineTactics: {
        dropInSuggestions: [],
        tradeUpOpportunities: [],
        sellingScripts: ["Please retry wine intelligence generation"]
      },
      winePrep: {
        topOpportunities: ["Retry wine analysis for actionable opportunities"],
        prioritySkus: [],
        keyPairings: [],
        painPoints: ["Unable to analyze pain points - retry generation"]
      }
    };
  }
}
var openaiClient, generateStage5BrandSpotlight, generateStage4Prep;
var init_ai = __esm({
  "server/ai.ts"() {
    "use strict";
    openaiClient = null;
    generateStage5BrandSpotlight = generateStage6BrandSpotlight;
    generateStage4Prep = generateStage5Prep;
  }
});

// server/objectStorage.ts
var objectStorage_exports = {};
__export(objectStorage_exports, {
  ObjectNotFoundError: () => ObjectNotFoundError,
  ObjectStorageService: () => ObjectStorageService,
  objectStorageClient: () => objectStorageClient
});
import { Storage } from "@google-cloud/storage";
import { randomUUID as randomUUID2 } from "crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
function getDefaultBucketName() {
  const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
  if (!bucketId) {
    throw new Error(
      "DEFAULT_OBJECT_STORAGE_BUCKET_ID not set. Create a bucket in 'Object Storage' tool."
    );
  }
  return bucketId;
}
function parseObjectPath(path4) {
  if (!path4.startsWith("/")) {
    path4 = `/${path4}`;
  }
  const pathParts = path4.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }
  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");
  return {
    bucketName,
    objectName
  };
}
var REPLIT_SIDECAR_ENDPOINT, objectStorageClient, ObjectNotFoundError, ObjectStorageService;
var init_objectStorage = __esm({
  "server/objectStorage.ts"() {
    "use strict";
    REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
    objectStorageClient = new Storage({
      credentials: {
        audience: "replit",
        subject_token_type: "access_token",
        token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
        type: "external_account",
        credential_source: {
          url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
          format: {
            type: "json",
            subject_token_field_name: "access_token"
          }
        },
        universe_domain: "googleapis.com"
      },
      projectId: ""
    });
    ObjectNotFoundError = class _ObjectNotFoundError extends Error {
      constructor() {
        super("Object not found");
        this.name = "ObjectNotFoundError";
        Object.setPrototypeOf(this, _ObjectNotFoundError.prototype);
      }
    };
    ObjectStorageService = class {
      constructor() {
      }
      getPublicObjectSearchPaths() {
        const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || "";
        const paths = Array.from(
          new Set(
            pathsStr.split(",").map((path4) => path4.trim()).filter((path4) => path4.length > 0)
          )
        );
        if (paths.length === 0) {
          throw new Error(
            "PUBLIC_OBJECT_SEARCH_PATHS not set. Create a bucket in 'Object Storage' tool and set PUBLIC_OBJECT_SEARCH_PATHS env var (comma-separated paths)."
          );
        }
        return paths;
      }
      getPrivateObjectDir() {
        const dir = process.env.PRIVATE_OBJECT_DIR || "";
        if (!dir) {
          throw new Error(
            "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' tool and set PRIVATE_OBJECT_DIR env var."
          );
        }
        return dir;
      }
      async uploadReportDocument(content, filename, contentType = "text/html") {
        const objectId = `${Date.now()}-${randomUUID2()}`;
        const sanitizedFilename = filename.replace(/[^a-zA-Z0-9-_\.]/g, "_");
        const objectName = `.private/reports/${objectId}-${sanitizedFilename}`;
        const bucketName = getDefaultBucketName();
        const bucket = objectStorageClient.bucket(bucketName);
        const file = bucket.file(objectName);
        await file.save(content, {
          contentType,
          resumable: false
        });
        return {
          publicUrl: `/objects/${objectName}`,
          objectPath: objectName
        };
      }
      async uploadFile(localPath, objectPath, contentType) {
        const fs3 = await import("fs");
        const content = fs3.readFileSync(localPath);
        const objectName = `.private/${objectPath}`;
        const bucketName = getDefaultBucketName();
        const bucket = objectStorageClient.bucket(bucketName);
        const file = bucket.file(objectName);
        await file.save(content, {
          contentType,
          resumable: false
        });
        return `/objects/${objectName}`;
      }
      async uploadBuffer(buffer, objectPath, contentType) {
        const objectName = `.private/${objectPath}`;
        const bucketName = getDefaultBucketName();
        const bucket = objectStorageClient.bucket(bucketName);
        const file = bucket.file(objectName);
        await file.save(buffer, {
          contentType,
          resumable: false
        });
        return `/objects/${objectName}`;
      }
      async generatePdfFromSections(sections, reportTitle, accountName) {
        console.log(`\u{1F4C4} [PDF-LIB] Generating PDF with ${sections.length} sections...`);
        const pdfDoc = await PDFDocument.create();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
        const margin = 50;
        const headerHeight = 40;
        const fontSizeTitle = 24;
        const fontSizeSubtitle = 14;
        const fontSizeSectionTitle = 12;
        const fontSizeBody = 10;
        const fontSizeBullet = 10;
        const lineHeight = fontSizeBody * 1.6;
        const bulletLineHeight = fontSizeBullet * 1.5;
        const pageWidth = 612;
        const pageHeight = 792;
        const textWidth = pageWidth - margin * 2;
        const primaryColor = rgb(0.13, 0.55, 0.47);
        const darkText = rgb(0.15, 0.15, 0.15);
        const grayText = rgb(0.4, 0.4, 0.4);
        const lightGray = rgb(0.85, 0.85, 0.85);
        const wrapText = (text2, maxWidth, fontSize, useFont = font) => {
          if (!text2) return [];
          const words = text2.split(/\s+/);
          const lines = [];
          let currentLine = "";
          for (const word of words) {
            const testLine = currentLine ? `${currentLine} ${word}` : word;
            const width = useFont.widthOfTextAtSize(testLine, fontSize);
            if (width > maxWidth && currentLine) {
              lines.push(currentLine);
              currentLine = word;
            } else {
              currentLine = testLine;
            }
          }
          if (currentLine) lines.push(currentLine);
          return lines;
        };
        const drawPageHeader = (page2, pageNum2) => {
          page2.drawRectangle({
            x: 0,
            y: pageHeight - headerHeight,
            width: pageWidth,
            height: headerHeight,
            color: primaryColor
          });
          page2.drawText("BARSCAN PRE-MEETING REPORT", {
            x: margin,
            y: pageHeight - 26,
            size: 11,
            font: boldFont,
            color: rgb(1, 1, 1)
          });
          page2.drawText(`Page ${pageNum2}`, {
            x: pageWidth - margin - 40,
            y: pageHeight - 26,
            size: 9,
            font,
            color: rgb(1, 1, 1)
          });
        };
        const drawSectionDivider = (page2, yPos) => {
          page2.drawLine({
            start: { x: margin, y: yPos },
            end: { x: pageWidth - margin, y: yPos },
            thickness: 1,
            color: lightGray
          });
        };
        let pageNum = 1;
        let page = pdfDoc.addPage([pageWidth, pageHeight]);
        page.drawRectangle({
          x: 0,
          y: pageHeight - 120,
          width: pageWidth,
          height: 120,
          color: primaryColor
        });
        page.drawText("BARSCAN", {
          x: margin,
          y: pageHeight - 55,
          size: 32,
          font: boldFont,
          color: rgb(1, 1, 1)
        });
        page.drawText("PRE-MEETING INTELLIGENCE REPORT", {
          x: margin,
          y: pageHeight - 85,
          size: 14,
          font,
          color: rgb(0.9, 0.9, 0.9)
        });
        let y = pageHeight - 160;
        if (accountName) {
          page.drawText(accountName, {
            x: margin,
            y,
            size: fontSizeTitle,
            font: boldFont,
            color: darkText
          });
          y -= fontSizeTitle + 15;
        }
        const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric"
        });
        page.drawText(dateStr, {
          x: margin,
          y,
          size: 11,
          font: italicFont,
          color: grayText
        });
        y -= 50;
        drawSectionDivider(page, y);
        y -= 30;
        for (const section of sections) {
          if (!section.body || section.body.trim().length === 0) continue;
          if (y < margin + 120) {
            pageNum++;
            page = pdfDoc.addPage([pageWidth, pageHeight]);
            drawPageHeader(page, pageNum);
            y = pageHeight - headerHeight - 30;
          }
          page.drawRectangle({
            x: margin,
            y: y - 2,
            width: 4,
            height: fontSizeSectionTitle + 4,
            color: primaryColor
          });
          page.drawText(section.title.toUpperCase(), {
            x: margin + 12,
            y,
            size: fontSizeSectionTitle,
            font: boldFont,
            color: darkText
          });
          y -= fontSizeSectionTitle + 18;
          const bodyLines = section.body.split("\n");
          for (const rawLine of bodyLines) {
            const line = rawLine.trim();
            if (!line) {
              y -= 8;
              continue;
            }
            if (y < margin + lineHeight) {
              pageNum++;
              page = pdfDoc.addPage([pageWidth, pageHeight]);
              drawPageHeader(page, pageNum);
              y = pageHeight - headerHeight - 30;
            }
            if (line.startsWith("\u2022") || line.startsWith("-") || line.startsWith("*")) {
              const bulletText = line.replace(/^[•\-\*]\s*/, "");
              const wrappedLines = wrapText(bulletText, textWidth - 20, fontSizeBullet);
              for (let i = 0; i < wrappedLines.length; i++) {
                if (y < margin + bulletLineHeight) {
                  pageNum++;
                  page = pdfDoc.addPage([pageWidth, pageHeight]);
                  drawPageHeader(page, pageNum);
                  y = pageHeight - headerHeight - 30;
                }
                if (i === 0) {
                  page.drawCircle({
                    x: margin + 6,
                    y: y + 3,
                    size: 2,
                    color: primaryColor
                  });
                }
                page.drawText(wrappedLines[i], {
                  x: margin + 18,
                  y,
                  size: fontSizeBullet,
                  font,
                  color: darkText
                });
                y -= bulletLineHeight;
              }
            } else if (line.includes(":") && line.indexOf(":") < 30) {
              const colonIndex = line.indexOf(":");
              const label = line.substring(0, colonIndex + 1);
              const value = line.substring(colonIndex + 1).trim();
              const labelWidth = boldFont.widthOfTextAtSize(label, fontSizeBody);
              const valueIndent = 15;
              page.drawText(label, {
                x: margin,
                y,
                size: fontSizeBody,
                font: boldFont,
                color: darkText
              });
              const firstLineWidth = textWidth - labelWidth - 5;
              const continuationWidth = textWidth - valueIndent;
              const allValueWords = value.split(/\s+/);
              const valueLines = [];
              let currentLine = "";
              let isFirstLine = true;
              for (const word of allValueWords) {
                const testLine = currentLine ? `${currentLine} ${word}` : word;
                const maxWidth = isFirstLine ? firstLineWidth : continuationWidth;
                const width = font.widthOfTextAtSize(testLine, fontSizeBody);
                if (width > maxWidth && currentLine) {
                  valueLines.push(currentLine);
                  currentLine = word;
                  isFirstLine = false;
                } else {
                  currentLine = testLine;
                }
              }
              if (currentLine) valueLines.push(currentLine);
              for (let i = 0; i < valueLines.length; i++) {
                if (i > 0 && y < margin + lineHeight) {
                  pageNum++;
                  page = pdfDoc.addPage([pageWidth, pageHeight]);
                  drawPageHeader(page, pageNum);
                  y = pageHeight - headerHeight - 30;
                }
                page.drawText(valueLines[i], {
                  x: i === 0 ? margin + labelWidth + 5 : margin + valueIndent,
                  y: i === 0 ? y : y,
                  // Same y, but we decrement AFTER drawing
                  size: fontSizeBody,
                  font,
                  color: grayText
                });
                y -= lineHeight;
              }
              if (valueLines.length === 0) {
                y -= lineHeight;
              }
            } else {
              const wrappedLines = wrapText(line, textWidth, fontSizeBody);
              for (const wrappedLine of wrappedLines) {
                if (y < margin + lineHeight) {
                  pageNum++;
                  page = pdfDoc.addPage([pageWidth, pageHeight]);
                  drawPageHeader(page, pageNum);
                  y = pageHeight - headerHeight - 30;
                }
                page.drawText(wrappedLine, {
                  x: margin,
                  y,
                  size: fontSizeBody,
                  font,
                  color: darkText
                });
                y -= lineHeight;
              }
            }
          }
          y -= 25;
          if (y > margin + 50) {
            drawSectionDivider(page, y + 10);
          }
        }
        page.drawText("Generated by CRUNCH Hospitality", {
          x: margin,
          y: margin - 20,
          size: 8,
          font: italicFont,
          color: grayText
        });
        const pdfBytes = await pdfDoc.save();
        console.log(`\u2705 [PDF-LIB] PDF generated (${pdfBytes.length} bytes, ${pageNum} pages)`);
        return Buffer.from(pdfBytes);
      }
      async uploadReportAsPdf(htmlContent, filename) {
        console.log(`\u{1F4C4} [PDF] uploadReportAsPdf called - converting to sections-based PDF...`);
        const textContent = htmlContent.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, "\n").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\n{3,}/g, "\n\n").trim();
        const sections = [{ title: "BARSCAN Report", body: textContent }];
        const pdfBuffer = await this.generatePdfFromSections(sections, "Premeeting Report");
        return this.uploadPdfBuffer(pdfBuffer, filename);
      }
      async uploadCombinedReportPdf(reportContent, accountName, filename) {
        console.log(`\u{1F4C4} [PDF-LIB] Generating combined report PDF for ${accountName}...`);
        const sections = [];
        const sectionMatches = reportContent.split(/===\s*([^=]+)\s*===/);
        for (let i = 1; i < sectionMatches.length; i += 2) {
          const title = sectionMatches[i]?.trim() || "Section";
          const body = sectionMatches[i + 1]?.trim() || "";
          if (body) {
            sections.push({ title, body });
          }
        }
        if (sections.length === 0 && reportContent) {
          sections.push({ title: "Report", body: reportContent });
        }
        const pdfBuffer = await this.generatePdfFromSections(sections, `BARSCAN Report`, accountName);
        return this.uploadPdfBuffer(pdfBuffer, filename);
      }
      async uploadPdfBuffer(pdfBuffer, filename) {
        const objectId = `${Date.now()}-${randomUUID2()}`;
        const sanitizedFilename = filename.replace(/[^a-zA-Z0-9-_\.]/g, "_").replace(/\.html$/, ".pdf");
        const objectName = `public/reports/${objectId}-${sanitizedFilename}`;
        const bucketName = getDefaultBucketName();
        const bucket = objectStorageClient.bucket(bucketName);
        const file = bucket.file(objectName);
        await file.save(pdfBuffer, {
          contentType: "application/pdf",
          resumable: false
        });
        console.log(`\u2705 [PDF] PDF uploaded to ${objectName} (${pdfBuffer.length} bytes)`);
        let baseUrl = process.env.APP_URL;
        if (!baseUrl) {
          const replitDomains = process.env.REPLIT_DOMAINS;
          if (replitDomains) {
            const primaryDomain = replitDomains.split(",")[0].trim();
            if (primaryDomain) {
              baseUrl = `https://${primaryDomain}`;
            }
          }
        }
        if (!baseUrl && process.env.REPLIT_DEV_DOMAIN) {
          baseUrl = `https://${process.env.REPLIT_DEV_DOMAIN}`;
        }
        const relativePath = `/objects/${objectName}`;
        const publicUrl = baseUrl ? `${baseUrl}${relativePath}` : relativePath;
        console.log(`\u2705 [PDF] Base URL source: ${process.env.APP_URL ? "APP_URL" : process.env.REPLIT_DOMAINS ? "REPLIT_DOMAINS" : "REPLIT_DEV_DOMAIN"}`);
        console.log(`\u2705 [PDF] Public URL: ${publicUrl}`);
        return {
          publicUrl,
          objectPath: objectName
        };
      }
      async searchPublicObject(filePath) {
        for (const searchPath of this.getPublicObjectSearchPaths()) {
          const fullPath = `${searchPath}/${filePath}`;
          const { bucketName, objectName } = parseObjectPath(fullPath);
          const bucket = objectStorageClient.bucket(bucketName);
          const file = bucket.file(objectName);
          const [exists] = await file.exists();
          if (exists) {
            return file;
          }
        }
        return null;
      }
      async getObjectEntityFile(objectPath) {
        if (!objectPath.startsWith("/objects/")) {
          throw new ObjectNotFoundError();
        }
        const parts = objectPath.slice(1).split("/");
        if (parts.length < 2) {
          throw new ObjectNotFoundError();
        }
        const entityId = parts.slice(1).join("/");
        let entityDir = this.getPrivateObjectDir();
        if (!entityDir.endsWith("/")) {
          entityDir = `${entityDir}/`;
        }
        const objectEntityPath = `${entityDir}${entityId}`;
        const { bucketName, objectName } = parseObjectPath(objectEntityPath);
        const bucket = objectStorageClient.bucket(bucketName);
        const objectFile = bucket.file(objectName);
        const [exists] = await objectFile.exists();
        if (!exists) {
          throw new ObjectNotFoundError();
        }
        return objectFile;
      }
      async downloadAsBytes(objectPath) {
        try {
          const bucketName = getDefaultBucketName();
          const bucket = objectStorageClient.bucket(bucketName);
          const file = bucket.file(objectPath);
          const [exists] = await file.exists();
          if (!exists) {
            return null;
          }
          const [content] = await file.download();
          return content;
        } catch (error) {
          console.error("Error downloading object:", error);
          return null;
        }
      }
    };
  }
});

// server/social-scraper.ts
var social_scraper_exports = {};
__export(social_scraper_exports, {
  extractSocialLinksFromWebsite: () => extractSocialLinksFromWebsite,
  gatherSocialIntelligence: () => gatherSocialIntelligence,
  scrapeInstagramProfile: () => scrapeInstagramProfile,
  shutdownSocialScraper: () => shutdownSocialScraper
});
import { parse as parseHTML } from "node-html-parser";
async function extractSocialLinksFromWebsite(websiteUrl) {
  const links = {
    instagram: null,
    facebook: null,
    tiktok: null,
    twitter: null,
    youtube: null,
    yelp: null
  };
  if (!websiteUrl) {
    console.log(`[SOCIAL SCRAPER] No website URL provided`);
    return links;
  }
  try {
    const normalizedUrl = websiteUrl.startsWith("http") ? websiteUrl : `https://${websiteUrl}`;
    console.log(`[SOCIAL SCRAPER] Fetching website: ${normalizedUrl}`);
    const response = await fetch(normalizedUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5"
      },
      redirect: "follow"
    });
    if (!response.ok) {
      console.log(`[SOCIAL SCRAPER] Failed to fetch ${normalizedUrl}: ${response.status}`);
      return links;
    }
    const html = await response.text();
    console.log(`[SOCIAL SCRAPER] Got ${html.length} bytes of HTML`);
    const root = parseHTML(html);
    const allLinks = root.querySelectorAll("a[href]");
    console.log(`[SOCIAL SCRAPER] Found ${allLinks.length} links on page`);
    for (const link of allLinks) {
      const href = link.getAttribute("href") || "";
      const hrefLower = href.toLowerCase();
      if (hrefLower.includes("instagram.com/") && !links.instagram) {
        const match = href.match(/instagram\.com\/([^/?#]+)/i);
        if (match && match[1] && !["p", "reel", "stories", "explore"].includes(match[1])) {
          const username = match[1].replace(/\/$/, "");
          links.instagram = `https://instagram.com/${username}`;
          console.log(`[SOCIAL SCRAPER] Found Instagram: ${links.instagram}`);
        }
      }
      if ((hrefLower.includes("facebook.com/") || hrefLower.includes("fb.com/")) && !links.facebook) {
        const match = href.match(/(?:facebook|fb)\.com\/([^/?#]+)/i);
        if (match && match[1] && !["sharer", "share", "dialog", "plugins"].includes(match[1])) {
          const pageName = match[1].replace(/\/$/, "");
          links.facebook = `https://facebook.com/${pageName}`;
          console.log(`[SOCIAL SCRAPER] Found Facebook: ${links.facebook}`);
        }
      }
      if (hrefLower.includes("tiktok.com/@") && !links.tiktok) {
        const match = href.match(/tiktok\.com\/@([^/?#]+)/i);
        if (match && match[1]) {
          const username = match[1].replace(/\/$/, "");
          links.tiktok = `https://tiktok.com/@${username}`;
          console.log(`[SOCIAL SCRAPER] Found TikTok: ${links.tiktok}`);
        }
      }
      if ((hrefLower.includes("twitter.com/") || hrefLower.includes("x.com/")) && !links.twitter) {
        const match = href.match(/(?:twitter|x)\.com\/([^/?#]+)/i);
        if (match && match[1] && !["intent", "share", "home"].includes(match[1])) {
          const username = match[1].replace(/\/$/, "");
          links.twitter = `https://x.com/${username}`;
          console.log(`[SOCIAL SCRAPER] Found Twitter: ${links.twitter}`);
        }
      }
      if (hrefLower.includes("youtube.com/") && !links.youtube) {
        const match = href.match(/youtube\.com\/(?:@|channel\/|c\/|user\/)?([^/?#]+)/i);
        if (match && match[1] && !["watch", "embed", "playlist"].includes(match[1])) {
          const channel = match[1].replace(/\/$/, "");
          links.youtube = `https://youtube.com/@${channel}`;
          console.log(`[SOCIAL SCRAPER] Found YouTube: ${links.youtube}`);
        }
      }
      if (hrefLower.includes("yelp.com/biz/") && !links.yelp) {
        const match = href.match(/yelp\.com\/biz\/([^/?#]+)/i);
        if (match && match[1]) {
          const bizId = match[1].replace(/\/$/, "");
          links.yelp = `https://yelp.com/biz/${bizId}`;
          console.log(`[SOCIAL SCRAPER] Found Yelp: ${links.yelp}`);
        }
      }
    }
    console.log(`[SOCIAL SCRAPER] Final extracted links:`, links);
    return links;
  } catch (error) {
    console.error(`[SOCIAL SCRAPER] Error extracting social links from ${websiteUrl}:`, error.message);
    return links;
  }
}
async function scrapeInstagramProfile(handle) {
  if (!handle) {
    return null;
  }
  const cleanHandle = handle.replace(/^@/, "").replace(/\/$/, "").replace(/https?:\/\/instagram\.com\//i, "");
  console.log(`[SOCIAL SCRAPER] Instagram profile scraping for @${cleanHandle} - returning basic profile`);
  return {
    handle: cleanHandle,
    bio: null,
    followerCount: null,
    followingCount: null,
    postCount: null,
    isVerified: false,
    profilePicUrl: null,
    recentPosts: [],
    scrapedAt: /* @__PURE__ */ new Date()
  };
}
async function gatherSocialIntelligence(websiteUrl, existingInstagram) {
  const result = {
    links: {
      instagram: existingInstagram,
      facebook: null,
      tiktok: null,
      twitter: null,
      youtube: null,
      yelp: null
    },
    instagram: null,
    aestheticAnalysis: null,
    contentThemes: [],
    postingFrequency: null,
    lastScraped: /* @__PURE__ */ new Date()
  };
  try {
    if (websiteUrl) {
      console.log(`Extracting social links from website: ${websiteUrl}`);
      const extractedLinks = await extractSocialLinksFromWebsite(websiteUrl);
      result.links.instagram = extractedLinks.instagram || existingInstagram;
      result.links.facebook = extractedLinks.facebook;
      result.links.tiktok = extractedLinks.tiktok;
      result.links.twitter = extractedLinks.twitter;
      result.links.youtube = extractedLinks.youtube;
      result.links.yelp = extractedLinks.yelp;
      console.log("Extracted social links:", result.links);
    }
    const instagramHandle = result.links.instagram;
    if (instagramHandle) {
      console.log(`Scraping Instagram profile: @${instagramHandle}`);
      result.instagram = await scrapeInstagramProfile(instagramHandle);
      if (result.instagram && result.instagram.recentPosts.length > 0) {
        const allHashtags = [];
        result.instagram.recentPosts.forEach((post) => {
          allHashtags.push(...post.hashtags);
        });
        const hashtagCounts = allHashtags.reduce((acc, tag) => {
          acc[tag] = (acc[tag] || 0) + 1;
          return acc;
        }, {});
        result.contentThemes = Object.entries(hashtagCounts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([tag]) => tag);
        if (result.instagram.postCount && result.instagram.postCount > 0) {
          if (result.instagram.postCount < 50) {
            result.postingFrequency = "Low (less than 50 posts total)";
          } else if (result.instagram.postCount < 200) {
            result.postingFrequency = "Moderate (50-200 posts)";
          } else if (result.instagram.postCount < 500) {
            result.postingFrequency = "Active (200-500 posts)";
          } else {
            result.postingFrequency = "Very Active (500+ posts)";
          }
        }
        const captions = result.instagram.recentPosts.map((p) => p.caption).filter(Boolean).join(" ");
        if (captions.toLowerCase().includes("cocktail") || captions.toLowerCase().includes("drink") || captions.toLowerCase().includes("bar")) {
          result.aestheticAnalysis = "Beverage-focused content";
        } else if (captions.toLowerCase().includes("food") || captions.toLowerCase().includes("dish") || captions.toLowerCase().includes("chef")) {
          result.aestheticAnalysis = "Food-focused content";
        } else {
          result.aestheticAnalysis = "Mixed content";
        }
      }
    }
  } catch (error) {
    console.error("Error gathering social intelligence:", error);
  }
  return result;
}
async function shutdownSocialScraper() {
}
var init_social_scraper = __esm({
  "server/social-scraper.ts"() {
    "use strict";
  }
});

// server/index.ts
import express5 from "express";
import session from "express-session";
import memorystore from "memorystore";

// server/routes.ts
import { createServer } from "http";

// server/airtable-storage.ts
import Airtable from "airtable";

// server/storage.ts
import { randomUUID } from "crypto";
var MemStorage = class {
  accounts;
  companyDocuments;
  visits;
  pitchRecommendations;
  pourCostAnalyses;
  actionItems;
  constructor() {
    this.accounts = /* @__PURE__ */ new Map();
    this.companyDocuments = /* @__PURE__ */ new Map();
    this.visits = /* @__PURE__ */ new Map();
    this.pitchRecommendations = /* @__PURE__ */ new Map();
    this.pourCostAnalyses = /* @__PURE__ */ new Map();
    this.actionItems = /* @__PURE__ */ new Map();
  }
  async getAccounts(companyId) {
    let accounts2 = Array.from(this.accounts.values());
    if (companyId) {
      accounts2 = accounts2.filter((a) => a.companyId === companyId);
    }
    return accounts2.sort((a, b) => {
      if (!a.lastVisit) return 1;
      if (!b.lastVisit) return -1;
      return new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime();
    });
  }
  async getAccount(id) {
    return this.accounts.get(id);
  }
  async getAccountByPlaceId(placeId) {
    const accounts2 = Array.from(this.accounts.values());
    for (const account of accounts2) {
      if (account.googlePlaceId === placeId) {
        return account;
      }
    }
    return void 0;
  }
  async createAccount(insertAccount) {
    const id = randomUUID();
    const now = /* @__PURE__ */ new Date();
    const account = {
      id,
      name: insertAccount.name,
      type: insertAccount.type,
      lastVisit: null,
      createdAt: now,
      updatedAt: now,
      website: insertAccount.website || null,
      instagram: insertAccount.instagram || null,
      facebook: insertAccount.facebook || null,
      zone: insertAccount.zone || null,
      companyId: insertAccount.companyId || null,
      userId: insertAccount.userId || null,
      // Google Places API Data
      googlePlaceId: insertAccount.googlePlaceId || null,
      googleMapsUrl: insertAccount.googleMapsUrl || null,
      formattedAddress: insertAccount.formattedAddress || null,
      streetAddress: insertAccount.streetAddress || null,
      city: insertAccount.city || null,
      state: insertAccount.state || null,
      zipCode: insertAccount.zipCode || null,
      country: insertAccount.country || null,
      latitude: insertAccount.latitude || null,
      longitude: insertAccount.longitude || null,
      phone: insertAccount.phone || null,
      businessHours: insertAccount.businessHours || null,
      googleRating: insertAccount.googleRating || null,
      googleReviewCount: insertAccount.googleReviewCount || null,
      priceLevel: insertAccount.priceLevel || null,
      businessStatus: insertAccount.businessStatus || null,
      googleTypes: insertAccount.googleTypes || null,
      googlePhotos: insertAccount.googlePhotos || null,
      mediaUrls: insertAccount.mediaUrls || null,
      // Social Media Intelligence
      tiktok: insertAccount.tiktok || null,
      twitter: insertAccount.twitter || null,
      youtube: insertAccount.youtube || null,
      yelp: insertAccount.yelp || null,
      socialIntelligence: insertAccount.socialIntelligence || null,
      socialScrapedAt: insertAccount.socialScrapedAt || null
    };
    this.accounts.set(id, account);
    return account;
  }
  async updateAccount(id, updates) {
    const account = this.accounts.get(id);
    if (account) {
      const updatedAccount = { ...account, ...updates };
      this.accounts.set(id, updatedAccount);
    }
  }
  async updateAccountLastVisit(id) {
    const account = this.accounts.get(id);
    if (account) {
      account.lastVisit = /* @__PURE__ */ new Date();
      this.accounts.set(id, account);
    }
  }
  async updateAccountMedia(id, mediaUrls) {
    const account = this.accounts.get(id);
    if (account) {
      account.mediaUrls = JSON.stringify(mediaUrls);
      this.accounts.set(id, account);
    }
  }
  async updateAccountSocialIntelligence(id, socialData) {
    const account = this.accounts.get(id);
    if (account) {
      if (socialData.instagram !== void 0) account.instagram = socialData.instagram;
      if (socialData.facebook !== void 0) account.facebook = socialData.facebook;
      if (socialData.tiktok !== void 0) account.tiktok = socialData.tiktok;
      if (socialData.twitter !== void 0) account.twitter = socialData.twitter;
      if (socialData.youtube !== void 0) account.youtube = socialData.youtube;
      if (socialData.yelp !== void 0) account.yelp = socialData.yelp;
      if (socialData.socialIntelligence !== void 0) account.socialIntelligence = socialData.socialIntelligence;
      account.socialScrapedAt = /* @__PURE__ */ new Date();
      this.accounts.set(id, account);
    }
  }
  async getCompanyDocuments(companyId, includeSecret = false) {
    let docs = Array.from(this.companyDocuments.values());
    if (companyId) {
      docs = docs.filter((doc) => doc.companyId === companyId);
    }
    if (!includeSecret) {
      docs = docs.filter((doc) => doc.isSecret !== 1);
    }
    return docs.sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }
  async getCompanyDocument(id) {
    return this.companyDocuments.get(id);
  }
  async getCompanyDocumentsByCategory(category, companyId, includeSecret = false) {
    const allDocs = await this.getCompanyDocuments(companyId, includeSecret);
    return allDocs.filter((doc) => doc.category === category);
  }
  async createCompanyDocument(insertDoc) {
    const id = randomUUID();
    const doc = {
      ...insertDoc,
      companyId: insertDoc.companyId ?? null,
      id,
      uploadedAt: /* @__PURE__ */ new Date(),
      isSecret: 0,
      visibleToReps: insertDoc.visibleToReps ?? 0,
      documentUrl: null
    };
    this.companyDocuments.set(id, doc);
    return doc;
  }
  async deleteCompanyDocument(id) {
    this.companyDocuments.delete(id);
  }
  async getVisits() {
    return Array.from(this.visits.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  async getVisitsByAccount(accountId) {
    return Array.from(this.visits.values()).filter((visit) => visit.accountId === accountId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  async getVisit(id) {
    return this.visits.get(id);
  }
  async createVisit(insertVisit, userId, companyId) {
    const id = randomUUID();
    const visit = {
      ...insertVisit,
      id,
      createdAt: /* @__PURE__ */ new Date(),
      updatedAt: null,
      companyId: companyId ?? insertVisit.companyId ?? null,
      userId: userId ?? insertVisit.userId ?? null,
      foodMenuFilename: insertVisit.foodMenuFilename ?? null,
      cocktailMenuFilename: insertVisit.cocktailMenuFilename ?? null,
      additionalDocsFilename: insertVisit.additionalDocsFilename ?? null,
      pitchSummary: insertVisit.pitchSummary ?? null,
      barscanAnalysis: insertVisit.barscanAnalysis ?? null,
      meetingNotes: insertVisit.meetingNotes ?? null,
      actionReport: insertVisit.actionReport ?? null,
      isCompleted: insertVisit.isCompleted ?? 0,
      menuUrls: insertVisit.menuUrls ?? null
    };
    this.visits.set(id, visit);
    return visit;
  }
  async deleteVisit(id) {
    for (const [itemId, item] of Array.from(this.actionItems.entries())) {
      if (item.visitId === id) {
        this.actionItems.delete(itemId);
      }
    }
    for (const [recId, rec] of Array.from(this.pitchRecommendations.entries())) {
      if (rec.visitId === id) {
        this.pitchRecommendations.delete(recId);
      }
    }
    for (const [analysisId, analysis] of Array.from(this.pourCostAnalyses.entries())) {
      if (analysis.visitId === id) {
        this.pourCostAnalyses.delete(analysisId);
      }
    }
    this.visits.delete(id);
  }
  async getPitchRecommendationsByVisit(visitId) {
    return Array.from(this.pitchRecommendations.values()).filter(
      (rec) => rec.visitId === visitId
    );
  }
  async createPitchRecommendation(insertRec) {
    const id = randomUUID();
    const recommendation = {
      ...insertRec,
      id,
      insights: insertRec.insights ?? null
    };
    this.pitchRecommendations.set(id, recommendation);
    return recommendation;
  }
  async getPourCostAnalysisByVisit(visitId) {
    return Array.from(this.pourCostAnalyses.values()).filter(
      (analysis) => analysis.visitId === visitId
    );
  }
  async createPourCostAnalysis(insertAnalysis) {
    const id = randomUUID();
    const analysis = { ...insertAnalysis, id };
    this.pourCostAnalyses.set(id, analysis);
    return analysis;
  }
  async getBrandsByCompany(companyId, zone) {
    return [];
  }
  async getAllBrandsByCompany(companyId, zone) {
    return [];
  }
  async getBrandDocumentsForBrands(brandIds) {
    const result = /* @__PURE__ */ new Map();
    for (const id of brandIds) {
      result.set(id, []);
    }
    return result;
  }
  async createBrandFeedbackRecord(record) {
    const id = randomUUID();
    return { ...record, id };
  }
  async getActionItemsByUser(userId) {
    return Array.from(this.actionItems.values()).filter((item) => item.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  async getActionItemsByVisit(visitId) {
    return Array.from(this.actionItems.values()).filter((item) => item.visitId === visitId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  async createActionItem(insertItem) {
    const id = randomUUID();
    const item = {
      ...insertItem,
      id,
      createdAt: /* @__PURE__ */ new Date(),
      userId: insertItem.userId ?? null,
      companyId: insertItem.companyId ?? null,
      name: insertItem.name ?? null,
      dueDate: insertItem.dueDate ?? null,
      status: insertItem.status ?? "open"
    };
    this.actionItems.set(id, item);
    return item;
  }
  async updateActionItem(id, updates) {
    const item = this.actionItems.get(id);
    if (item) {
      const updatedItem = { ...item, ...updates };
      this.actionItems.set(id, updatedItem);
    }
  }
  async updateVisitMeetingNotes(visitId, meetingNotes) {
    const visit = this.visits.get(visitId);
    if (visit) {
      visit.meetingNotes = meetingNotes;
      this.visits.set(visitId, visit);
    }
  }
  async updateVisitActionReport(visitId, actionReport) {
    const visit = this.visits.get(visitId);
    if (visit) {
      visit.actionReport = actionReport;
      this.visits.set(visitId, visit);
    }
  }
  async updateVisitBarscanAnalysis(visitId, barscanAnalysis, reportContent) {
    const visit = this.visits.get(visitId);
    if (visit) {
      visit.barscanAnalysis = barscanAnalysis;
      this.visits.set(visitId, visit);
    }
  }
  async completeVisit(visitId) {
    const visit = this.visits.get(visitId);
    if (visit) {
      visit.isCompleted = 1;
      this.visits.set(visitId, visit);
    }
  }
  async attachInitialReportToVisit(visitId, reportUrl) {
    console.log(`MemStorage: attachInitialReportToVisit called for ${visitId} (no-op)`);
  }
  async attachPremeetingReportToVisit(visitId, reportUrl, reportContent) {
    console.log(`MemStorage: attachPremeetingReportToVisit called for ${visitId} (no-op)`);
  }
  async attachActionReportToVisit(visitId, reportUrl) {
    console.log(`MemStorage: attachActionReportToVisit called for ${visitId} (no-op)`);
  }
  async attachActionReportToActionItem(actionItemId, reportUrl) {
    console.log(`MemStorage: attachActionReportToActionItem called for ${actionItemId} (no-op)`);
  }
  async attachUploadedContentToVisit(visitId, menuUrls) {
    console.log(`MemStorage: attachUploadedContentToVisit called for ${visitId} with ${menuUrls.length} URLs (no-op)`);
  }
  async getTrainingData(zone, country) {
    return [];
  }
  async getCompanyById(companyId) {
    return null;
  }
  async getPreferredBrandSettings(companyId) {
    return [];
  }
  async getIncentives(options) {
    return [];
  }
  async computeBrandPriorities(options) {
    return [];
  }
  async getWorkflowDocuments(options) {
    return {
      preMeetingDocuments: [],
      pitchDocuments: [],
      followUpDocuments: []
    };
  }
  async getIncentiveDocuments(incentiveId) {
    return [];
  }
  async getAdminMessages(options) {
    return [];
  }
  async getUserMessages(userId) {
    return [];
  }
  async getMessagesForUser(userId, companyId) {
    if (!companyId) {
      throw new Error("SECURITY: companyId is required for getMessagesForUser");
    }
    if (!userId) {
      throw new Error("SECURITY: userId is required for getMessagesForUser");
    }
    return [];
  }
  async createUserMessage(message) {
    return {
      id: randomUUID(),
      ...message,
      createdAt: /* @__PURE__ */ new Date(),
      isRead: false
    };
  }
  async getTeammates(companyId, excludeUserId) {
    return [];
  }
};
var storage = new MemStorage();

// server/airtable-storage.ts
var AirtableStorage = class {
  base;
  memStorage;
  // For company documents (local files)
  constructor() {
    if (!process.env.AIRTABLE_PAT) {
      throw new Error("AIRTABLE_PAT environment variable is not set");
    }
    if (!process.env.AIRTABLE_BASE_ID) {
      throw new Error("AIRTABLE_BASE_ID environment variable is not set");
    }
    Airtable.configure({
      apiKey: process.env.AIRTABLE_PAT
    });
    this.base = Airtable.base(process.env.AIRTABLE_BASE_ID);
    this.memStorage = new MemStorage();
    this.validateAirtableSetup();
  }
  async validateAirtableSetup() {
    try {
      await this.base("Accounts").select({ maxRecords: 1 }).firstPage();
      console.log("\u2713 Airtable connection successful - Accounts table accessible");
      await this.base("Reports").select({ maxRecords: 1 }).firstPage();
      console.log("\u2713 Reports table accessible");
      console.log("\nIMPORTANT: Before creating visits, ensure your Airtable Reports table has:");
      console.log('  \u2022 "Account" field (Link to Accounts table)');
      console.log('  \u2022 "Report Data" field (Long text)');
      console.log('  \u2022 "Company" field (Link to Companies table) - if required');
      console.log('  \u2022 "Sales Rep" field (Link to Users table) - if required');
      console.log("\nSee AIRTABLE_SETUP.md for complete setup guide.\n");
    } catch (error) {
      console.error("\n\u26A0\uFE0F  Airtable Connection Error:");
      console.error(error.message);
      console.error("\nPlease check:");
      console.error("1. AIRTABLE_PAT has access to the base");
      console.error("2. Accounts and Reports tables exist");
      console.error("3. See AIRTABLE_SETUP.md for complete setup guide\n");
    }
  }
  // Accounts
  async getAccounts(companyId) {
    const accounts2 = [];
    await this.base("Accounts").select({
      view: "Grid view"
    }).eachPage((records, fetchNextPage) => {
      records.forEach((record) => {
        const account = this.mapAirtableRecordToAccount(record);
        accounts2.push(account);
      });
      fetchNextPage();
    });
    let filteredAccounts = accounts2;
    if (companyId) {
      console.log(`[getAccounts] Filtering accounts by companyId: ${companyId}`);
      filteredAccounts = accounts2.filter((a) => a.companyId === companyId);
      console.log(`[getAccounts] Found ${filteredAccounts.length} accounts for company (out of ${accounts2.length} total)`);
    }
    return filteredAccounts.sort((a, b) => {
      if (!a.lastVisit) return 1;
      if (!b.lastVisit) return -1;
      return new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime();
    });
  }
  async getAccount(id) {
    try {
      const record = await this.base("Accounts").find(id);
      return this.mapAirtableRecordToAccount(record);
    } catch (error) {
      return void 0;
    }
  }
  async createAccount(account) {
    const fields = {
      "Name": account.name,
      "Type of Est": account.type,
      "Website": account.website || "",
      "Instagram": account.instagram || "",
      "Facebook": account.facebook || ""
    };
    if (account.companyId) {
      fields["Company"] = [account.companyId];
    }
    if (account.userId) {
      fields["User"] = [account.userId];
    }
    if (account.zone) {
      fields["Zone"] = account.zone;
    }
    if (account.googlePlaceId) fields["Google Place ID"] = account.googlePlaceId;
    if (account.googleMapsUrl) fields["Google Maps URL"] = account.googleMapsUrl;
    if (account.formattedAddress) fields["Formatted Address"] = account.formattedAddress;
    if (account.streetAddress) fields["Street Address"] = account.streetAddress;
    if (account.city) fields["City"] = account.city;
    if (account.state) fields["State"] = account.state;
    if (account.zipCode) fields["Zip Code"] = account.zipCode;
    if (account.country) fields["Country"] = account.country;
    if (account.latitude) fields["Latitude"] = parseFloat(String(account.latitude));
    if (account.longitude) fields["Longitude"] = parseFloat(String(account.longitude));
    if (account.phone) fields["Phone"] = account.phone;
    if (account.businessHours) fields["Business Hours"] = account.businessHours;
    if (account.googleRating) fields["Google Rating"] = parseFloat(String(account.googleRating));
    if (account.googleReviewCount) fields["Google Review Count"] = account.googleReviewCount;
    if (account.priceLevel) fields["Price Level"] = account.priceLevel;
    if (account.businessStatus) fields["Business Status"] = account.businessStatus;
    if (account.googleTypes) fields["Google Types"] = account.googleTypes;
    if (account.googlePhotos) fields["Google Photos"] = account.googlePhotos;
    if (account.mediaUrls) fields["Media URLs"] = account.mediaUrls;
    try {
      const record = await this.base("Accounts").create(fields);
      console.log(`\u2705 Created account with Google data: ${account.name} (Place ID: ${account.googlePlaceId || "none"})`);
      return this.mapAirtableRecordToAccount(record);
    } catch (error) {
      if (error.message?.includes("Unknown field name")) {
        let currentFields = { ...fields };
        let lastError = error;
        const removedFields = [];
        for (let attempts = 0; attempts < 20; attempts++) {
          const unknownFieldMatch = lastError.message?.match(/"([^"]+)"/);
          const unknownField = unknownFieldMatch ? unknownFieldMatch[1] : null;
          if (!unknownField) break;
          console.warn(`\u26A0\uFE0F Unknown field "${unknownField}" in Accounts table, removing...`);
          removedFields.push(unknownField);
          delete currentFields[unknownField];
          try {
            const record2 = await this.base("Accounts").create(currentFields);
            if (removedFields.length > 0) {
              console.log(`\u2705 Account created after removing fields: ${removedFields.join(", ")}`);
              console.log(`   To enable these fields, add them to your Airtable Accounts table.`);
            }
            return this.mapAirtableRecordToAccount(record2);
          } catch (retryError) {
            if (retryError.message?.includes("Unknown field name")) {
              lastError = retryError;
              continue;
            }
            throw retryError;
          }
        }
        console.warn("Retrying with minimal fields only after removing:", removedFields);
        const minimalFields = {
          "Name": account.name,
          "Type of Est": account.type
        };
        if (account.companyId) minimalFields["Company"] = [account.companyId];
        if (account.userId) minimalFields["User"] = [account.userId];
        const record = await this.base("Accounts").create(minimalFields);
        return this.mapAirtableRecordToAccount(record);
      }
      throw error;
    }
  }
  async updateAccount(id, updates) {
    const fields = {};
    if (updates.name !== void 0) fields["Name"] = updates.name;
    if (updates.type !== void 0) fields["Type of Est"] = updates.type;
    if (updates.website !== void 0) fields["Website"] = updates.website || "";
    if (updates.instagram !== void 0) fields["Instagram"] = updates.instagram || "";
    if (updates.facebook !== void 0) fields["Facebook"] = updates.facebook || "";
    if (updates.zone !== void 0) {
      fields["Zone"] = updates.zone || "";
    }
    try {
      await this.base("Accounts").update(id, fields);
    } catch (error) {
      if (error.message?.includes("Zone") && fields["Zone"] !== void 0) {
        console.warn("Zone field not found in Accounts table, updating without it");
        delete fields["Zone"];
        await this.base("Accounts").update(id, fields);
      } else {
        throw error;
      }
    }
  }
  async updateAccountLastVisit(id) {
    try {
      await this.base("Accounts").update(id, {
        "Last Visit": (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (error) {
      console.warn("Could not update Last Visit field:", error.message);
    }
  }
  async getAccountByPlaceId(placeId) {
    try {
      const records = await this.base("Accounts").select({
        filterByFormula: `{Google Place ID} = "${placeId}"`,
        maxRecords: 1
      }).firstPage();
      if (records.length > 0) {
        return this.mapAirtableRecordToAccount(records[0]);
      }
      return void 0;
    } catch (error) {
      console.warn("Error checking for duplicate account by Place ID:", error.message);
      return void 0;
    }
  }
  async updateAccountMedia(id, mediaUrls) {
    try {
      await this.base("Accounts").update(id, {
        "Media URLs": JSON.stringify(mediaUrls)
      });
      console.log(`\u2705 Updated media URLs for account ${id}`);
    } catch (error) {
      if (error.message?.includes("Unknown field name")) {
        console.warn('\u26A0\uFE0F "Media URLs" field not found in Accounts table. Skipping media update.');
      } else {
        console.error("Error updating account media:", error.message);
        throw error;
      }
    }
  }
  async updateAccountSocialIntelligence(id, socialData) {
    console.log(`\u{1F4F1} [SOCIAL UPDATE] Starting social intelligence update for account ${id}`);
    console.log(`\u{1F4F1} [SOCIAL UPDATE] Input data:`, JSON.stringify(socialData, null, 2));
    const fields = {};
    if (socialData.instagram) {
      fields["Instagram"] = socialData.instagram;
      console.log(`\u{1F4F1} [SOCIAL UPDATE] Will save Instagram: ${socialData.instagram}`);
    }
    if (socialData.facebook) {
      fields["Facebook"] = socialData.facebook;
      console.log(`\u{1F4F1} [SOCIAL UPDATE] Will save Facebook: ${socialData.facebook}`);
    }
    if (socialData.tiktok) {
      fields["TikTok"] = socialData.tiktok;
      console.log(`\u{1F4F1} [SOCIAL UPDATE] Will save TikTok: ${socialData.tiktok}`);
    }
    if (socialData.twitter) {
      fields["Twitter"] = socialData.twitter;
      console.log(`\u{1F4F1} [SOCIAL UPDATE] Will save Twitter: ${socialData.twitter}`);
    }
    if (socialData.youtube) {
      fields["YouTube"] = socialData.youtube;
      console.log(`\u{1F4F1} [SOCIAL UPDATE] Will save YouTube: ${socialData.youtube}`);
    }
    if (socialData.yelp) {
      fields["Yelp"] = socialData.yelp;
      console.log(`\u{1F4F1} [SOCIAL UPDATE] Will save Yelp: ${socialData.yelp}`);
    }
    if (socialData.socialIntelligence) {
      fields["Social Intelligence"] = socialData.socialIntelligence;
    }
    fields["Social Scraped At"] = (/* @__PURE__ */ new Date()).toISOString();
    console.log(`\u{1F4F1} [SOCIAL UPDATE] Fields to update:`, Object.keys(fields).join(", "));
    let attemptsLeft = 5;
    while (attemptsLeft > 0 && Object.keys(fields).length > 0) {
      try {
        await this.base("Accounts").update(id, fields);
        console.log(`\u2705 [SOCIAL UPDATE] Successfully saved social intelligence for account ${id}`);
        return;
      } catch (error) {
        if (error.message?.includes("Unknown field name")) {
          const unknownFieldMatch = error.message?.match(/"([^"]+)"/);
          const unknownField = unknownFieldMatch ? unknownFieldMatch[1] : null;
          if (unknownField) {
            console.warn(`\u26A0\uFE0F [SOCIAL UPDATE] Field "${unknownField}" not found in Airtable Accounts table. Removing and retrying.`);
            delete fields[unknownField];
            attemptsLeft--;
          } else {
            console.error(`\u274C [SOCIAL UPDATE] Unknown field error but couldn't parse field name:`, error.message);
            break;
          }
        } else {
          console.error(`\u274C [SOCIAL UPDATE] Error saving social intelligence:`, error.message);
          break;
        }
      }
    }
  }
  // Company Documents - Persist to Airtable
  // includeSecret: if false (default), filters out secret documents; if true, includes all
  async getCompanyDocuments(companyId, includeSecret = false) {
    const documents = [];
    let totalRecords = 0;
    let filteredOut = 0;
    let matchedCompany = 0;
    console.log(`
========================================`);
    console.log(`[COMPANY DOCS] Fetching documents`);
    console.log(`[COMPANY DOCS] Expected companyId: "${companyId}"`);
    console.log(`[COMPANY DOCS] Type: ${typeof companyId}`);
    console.log(`========================================`);
    await this.base("Company Documents").select({
      view: "Grid view"
    }).eachPage((records, fetchNextPage) => {
      totalRecords += records.length;
      records.forEach((record) => {
        const doc = this.mapAirtableRecordToCompanyDocument(record);
        if (companyId && doc.companyId !== companyId) {
          filteredOut++;
          if (filteredOut <= 5) {
            console.log(`[COMPANY DOCS] FILTERED OUT: "${doc.title}"`);
            console.log(`  - doc.companyId: "${doc.companyId}" (type: ${typeof doc.companyId})`);
            console.log(`  - expected: "${companyId}" (type: ${typeof companyId})`);
            console.log(`  - match: ${doc.companyId === companyId}`);
          }
          return;
        }
        if (companyId && doc.companyId === companyId) {
          matchedCompany++;
          console.log(`[COMPANY DOCS] MATCHED: "${doc.title}" - companyId="${doc.companyId}"`);
        }
        if (doc.visibleToReps !== 1) {
          filteredOut++;
          console.log(`[COMPANY DOCS] Filtered out (visibleToReps=false): ${doc.title}`);
          return;
        }
        if (!includeSecret && doc.isSecret === 1) {
          filteredOut++;
          console.log(`[COMPANY DOCS] Filtered out secret doc: ${doc.title}`);
          return;
        }
        documents.push(doc);
      });
      fetchNextPage();
    });
    console.log(`[COMPANY DOCS] SUMMARY: ${totalRecords} total, ${documents.length} returned, ${filteredOut} filtered out, ${matchedCompany} matched company`);
    console.log(`========================================
`);
    return documents.sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }
  async getCompanyDocument(id) {
    try {
      const record = await this.base("Company Documents").find(id);
      return this.mapAirtableRecordToCompanyDocument(record);
    } catch (error) {
      return void 0;
    }
  }
  async getCompanyDocumentsByCategory(category, companyId, includeSecret = false) {
    const allDocs = await this.getCompanyDocuments(companyId, includeSecret);
    return allDocs.filter((doc) => doc.category === category);
  }
  async createCompanyDocument(doc) {
    const fields = {
      "Title": doc.title,
      "Category": doc.category,
      "Filename": doc.filename,
      "Uploaded At": (/* @__PURE__ */ new Date()).toISOString()
    };
    if (doc.companyId) {
      fields["Company"] = [doc.companyId];
    }
    const record = await this.base("Company Documents").create(fields);
    return this.mapAirtableRecordToCompanyDocument(record);
  }
  async deleteCompanyDocument(id) {
    await this.base("Company Documents").destroy(id);
  }
  // Visits (mapped to Reports table)
  async getVisits() {
    const visitRecords = [];
    await new Promise((resolve, reject) => {
      this.base("Reports").select({
        view: "Grid view"
      }).eachPage(
        (records, fetchNextPage) => {
          visitRecords.push(...records);
          fetchNextPage();
        },
        (err) => {
          if (err) {
            console.error("[getVisits] Error fetching pages:", err);
            reject(err);
          } else {
            console.log(`[getVisits] Fetched all ${visitRecords.length} records from Reports table`);
            resolve();
          }
        }
      );
    });
    const visits2 = await Promise.all(
      visitRecords.map((record) => this.mapAirtableRecordToVisit(record))
    );
    return visits2.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  async getVisitsByAccount(accountId) {
    if (!accountId) {
      console.log(`[getVisitsByAccount] No accountId provided, returning empty`);
      return [];
    }
    console.log(`[getVisitsByAccount] Fetching visits for account: ${accountId}`);
    try {
      const visitRecords = [];
      let totalRecordsChecked = 0;
      await new Promise((resolve, reject) => {
        this.base("Reports").select({
          view: "Grid view"
        }).eachPage(
          (records, fetchNextPage) => {
            records.forEach((record) => {
              totalRecordsChecked++;
              const accountIds = record.fields["Account"];
              if (Array.isArray(accountIds) && accountIds.includes(accountId)) {
                visitRecords.push(record);
              }
            });
            fetchNextPage();
          },
          (err) => {
            if (err) {
              console.error("[getVisitsByAccount] Error fetching pages:", err);
              reject(err);
            } else {
              resolve();
            }
          }
        );
      });
      console.log(`[getVisitsByAccount] Checked ${totalRecordsChecked} records, found ${visitRecords.length} matching visits`);
      const visits2 = await Promise.all(
        visitRecords.map((record) => this.mapAirtableRecordToVisit(record))
      );
      const deduplicatedVisits = this.deduplicateVisits(visits2);
      return deduplicatedVisits.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (error) {
      console.error("Error fetching visits by account:", error);
      return [];
    }
  }
  getVisitTimestamp(visit) {
    if (!visit.createdAt) return 0;
    const timestamp2 = new Date(visit.createdAt).getTime();
    return isNaN(timestamp2) ? 0 : timestamp2;
  }
  deduplicateVisits(visits2) {
    if (visits2.length <= 1) return visits2;
    const withTimestamp = [];
    const withoutTimestamp = [];
    for (const visit of visits2) {
      const timestamp2 = this.getVisitTimestamp(visit);
      if (timestamp2 > 0) {
        withTimestamp.push(visit);
      } else {
        withoutTimestamp.push(visit);
      }
    }
    const sorted = [...withTimestamp].sort(
      (a, b) => this.getVisitTimestamp(a) - this.getVisitTimestamp(b)
    );
    const groups = [];
    let currentGroup = [];
    for (const visit of sorted) {
      if (currentGroup.length === 0) {
        currentGroup.push(visit);
      } else {
        const lastVisit = currentGroup[currentGroup.length - 1];
        const timeDiff = this.getVisitTimestamp(visit) - this.getVisitTimestamp(lastVisit);
        if (timeDiff < 3e5) {
          currentGroup.push(visit);
        } else {
          groups.push(currentGroup);
          currentGroup = [visit];
        }
      }
    }
    if (currentGroup.length > 0) {
      groups.push(currentGroup);
    }
    const deduped = [];
    for (const group of groups) {
      if (group.length === 1) {
        deduped.push(group[0]);
      } else {
        const best = group.reduce((best2, current) => {
          const bestScore = this.getVisitCompletenessScore(best2);
          const currentScore = this.getVisitCompletenessScore(current);
          return currentScore > bestScore ? current : best2;
        });
        deduped.push(best);
      }
    }
    for (const visit of withoutTimestamp) {
      deduped.push(visit);
    }
    return deduped;
  }
  getVisitCompletenessScore(visit) {
    let score = 0;
    if (visit.barscanAnalysis) {
      try {
        const analysis = JSON.parse(visit.barscanAnalysis);
        if (analysis && typeof analysis === "object") {
          score += 10;
          if (analysis.accountSnapshot) score += 5;
          if (analysis.aboutAccount) score += 3;
          if (analysis.menuStyle) score += 2;
          if (analysis.opportunityMap) score += 3;
          if (analysis.recommendedProducts) score += 3;
          if (analysis.pourCostAnalysis) score += 3;
          if (analysis._currentStage) score += analysis._currentStage;
        }
      } catch {
      }
    }
    if (visit.pitchSummary) score += 2;
    if (visit.menuUrls) score += 1;
    if (visit.isCompleted) score += 5;
    return score;
  }
  async getVisit(id) {
    try {
      const record = await this.base("Reports").find(id);
      return await this.mapAirtableRecordToVisit(record);
    } catch (error) {
      return void 0;
    }
  }
  async createVisit(visit, userId, companyId) {
    if (!visit.accountId) {
      throw new Error("Cannot create visit: accountId is required");
    }
    const account = await this.getAccount(visit.accountId);
    if (!account) {
      throw new Error(
        `Cannot create visit: Account with ID "${visit.accountId}" not found in Airtable. Please ensure the account exists first.`
      );
    }
    const canonicalAccountName = account.name;
    const fields = {
      "Account": [visit.accountId]
      // Linked record to Accounts table
    };
    const finalCompanyId = companyId || account.companyId;
    const finalUserId = userId || account.userId;
    if (finalCompanyId) {
      fields["Company"] = [finalCompanyId];
    }
    if (finalUserId) {
      fields["Sales Rep"] = [finalUserId];
    }
    try {
      fields["Report Data"] = JSON.stringify({
        accountName: canonicalAccountName,
        // Store canonical account name from Airtable
        foodMenuFilename: visit.foodMenuFilename,
        cocktailMenuFilename: visit.cocktailMenuFilename,
        additionalDocsFilename: visit.additionalDocsFilename,
        pitchSummary: visit.pitchSummary,
        barscanAnalysis: visit.barscanAnalysis
      });
    } catch (e) {
      console.warn("Could not stringify report data:", e);
    }
    try {
      const record = await this.base("Reports").create(fields);
      return await this.mapAirtableRecordToVisit(record);
    } catch (error) {
      console.error("Airtable create visit error:", error);
      if (error.message) {
        if (error.message.includes("Unknown field name") || error.message.includes("Report Data")) {
          throw new Error(
            'Airtable Setup Required: Please add a "Report Data" long text field to your Reports table. See AIRTABLE_SETUP.md for setup instructions.'
          );
        }
        if (error.message.includes("INVALID_VALUE_FOR_COLUMN")) {
          throw new Error(
            `Invalid linked record. Verify that account "${visit.accountId}" exists in the Accounts table.`
          );
        }
      }
      throw new Error(`Failed to create report in Airtable: ${error.message || "Unknown error"}`);
    }
  }
  async deleteVisit(id) {
    try {
      try {
        const actionItemRecords = [];
        await this.base("Action Items").select({
          filterByFormula: `FIND('${id}', ARRAYJOIN({Reports}))`
        }).eachPage((records, fetchNextPage) => {
          actionItemRecords.push(...records);
          fetchNextPage();
        });
        for (let i = 0; i < actionItemRecords.length; i += 10) {
          const batch = actionItemRecords.slice(i, i + 10).map((r) => r.id);
          if (batch.length > 0) {
            await this.base("Action Items").destroy(batch);
          }
        }
        console.log(`Deleted ${actionItemRecords.length} action items for visit ${id}`);
      } catch (error) {
        console.warn("Could not delete action items (table may not exist):", error);
      }
      await this.base("Reports").destroy(id);
      console.log(`Deleted visit/report ${id}`);
    } catch (error) {
      console.error("Error deleting visit:", error);
      throw new Error(`Failed to delete report: ${error.message || "Unknown error"}`);
    }
  }
  // Pitch Recommendations - Extract from visit's barscanAnalysis JSON
  async getPitchRecommendationsByVisit(visitId) {
    const visit = await this.getVisit(visitId);
    if (!visit || !visit.barscanAnalysis) {
      return [];
    }
    try {
      const analysis = JSON.parse(visit.barscanAnalysis);
      const recommendations = [];
      if (analysis.recommendedProducts && Array.isArray(analysis.recommendedProducts)) {
        analysis.recommendedProducts.forEach((product, index) => {
          recommendations.push({
            id: `${visitId}-rec-${index}`,
            visitId,
            productName: product.skuName || "",
            category: product.category || "General",
            keyPoints: Array.isArray(product.keyPoints) ? product.keyPoints : [product.bestUseCase || ""],
            pairingSuggestions: Array.isArray(product.pairingSuggestions) ? product.pairingSuggestions : [],
            insights: product.insights || null
          });
        });
      }
      return recommendations;
    } catch (error) {
      console.error("Error parsing barscanAnalysis for recommendations:", error);
      return [];
    }
  }
  async createPitchRecommendation(recommendation) {
    return {
      id: `temp-${Date.now()}`,
      ...recommendation,
      insights: recommendation.insights || null
    };
  }
  // Pour Cost Analysis - Extract from visit's barscanAnalysis JSON
  async getPourCostAnalysisByVisit(visitId) {
    const visit = await this.getVisit(visitId);
    if (!visit || !visit.barscanAnalysis) {
      return [];
    }
    try {
      const analysis = JSON.parse(visit.barscanAnalysis);
      const pourCostItems = [];
      if (analysis.pourCostOpportunities && Array.isArray(analysis.pourCostOpportunities)) {
        analysis.pourCostOpportunities.forEach((item, index) => {
          pourCostItems.push({
            id: `${visitId}-pour-${index}`,
            visitId,
            spiritName: item.spiritName || "",
            wholesalePrice: item.wholesalePrice || "0",
            cocktailName: item.cocktailName || "",
            cocktailPrice: item.cocktailPrice || "0",
            pourSize: item.pourSize || "0",
            pourCost: item.pourCost || "0",
            pourCostPercentage: item.pourCostPercentage || "0",
            status: item.profitabilityTag || item.status || "Unknown"
          });
        });
      }
      return pourCostItems;
    } catch (error) {
      console.error("Error parsing barscanAnalysis for pour cost:", error);
      return [];
    }
  }
  async createPourCostAnalysis(analysis) {
    return {
      id: `temp-${Date.now()}`,
      ...analysis
    };
  }
  // Visit Reports - individual deep-analysis reports stored in memory (backed by Airtable Reports table)
  visitReportsCache = /* @__PURE__ */ new Map();
  async getVisitReports(visitId) {
    const cached = this.visitReportsCache.get(visitId);
    if (cached) return cached;
    try {
      const visit = await this.getVisit(visitId);
      if (visit?.barscanAnalysis) {
        const analysis = JSON.parse(visit.barscanAnalysis);
        if (analysis._visitReports) {
          this.visitReportsCache.set(visitId, analysis._visitReports);
          return analysis._visitReports;
        }
      }
    } catch (e) {
      console.warn("Could not load visit reports from barscan:", e);
    }
    return [];
  }
  async saveVisitReport(report) {
    const visitId = report.visitId;
    const existing = await this.getVisitReports(visitId);
    const index = existing.findIndex((r) => r.reportType === report.reportType);
    if (index >= 0) {
      existing[index] = report;
    } else {
      existing.push(report);
    }
    this.visitReportsCache.set(visitId, existing);
    try {
      const visit = await this.getVisit(visitId);
      if (visit) {
        let analysis = {};
        if (visit.barscanAnalysis) {
          try {
            analysis = JSON.parse(visit.barscanAnalysis);
          } catch (e) {
          }
        }
        analysis._visitReports = existing;
        await this.updateVisitBarscanAnalysis(visitId, JSON.stringify(analysis));
      }
    } catch (e) {
      console.warn("Could not persist visit reports to Airtable:", e);
    }
  }
  async getVisitReport(visitId, reportType) {
    const reports = await this.getVisitReports(visitId);
    return reports.find((r) => r.reportType === reportType) || null;
  }
  async getReportById(reportId) {
    for (const [visitId, reports] of Array.from(this.visitReportsCache.entries())) {
      const report = reports.find((r) => r.id === reportId);
      if (report) {
        return report;
      }
    }
    try {
      const allVisits = await this.getVisits();
      for (const visit of allVisits) {
        if (visit.barscanAnalysis) {
          try {
            const analysis = JSON.parse(visit.barscanAnalysis);
            if (analysis._visitReports) {
              const report = analysis._visitReports.find((r) => r.id === reportId);
              if (report) {
                this.visitReportsCache.set(visit.id, analysis._visitReports);
                return report;
              }
            }
          } catch (e) {
          }
        }
      }
    } catch (e) {
      console.warn("Could not search visits for report:", e);
    }
    return null;
  }
  // Brands - returns top 5 brands for AI analysis
  async getBrandsByCompany(companyId, zone) {
    const brands = await this.getAllBrandsByCompany(companyId, zone);
    const sortedBrands = brands.sort((a, b) => b.paidIntensity - a.paidIntensity);
    return sortedBrands.slice(0, 5);
  }
  // Get ALL brands for a company (used by Brand Library)
  async getAllBrandsByCompany(companyId, zone) {
    const allBrands = [];
    console.log(`[getAllBrandsByCompany] Looking for brands with companyId=${companyId}, zone=${zone}`);
    await this.base("Brands").select({
      view: "Grid view",
      filterByFormula: `{Active?} = TRUE()`
      // Only filter by active
    }).eachPage((records, fetchNextPage) => {
      records.forEach((record) => {
        const companyLinks = record.fields["Companies"];
        const isLinkedToCompany = Array.isArray(companyLinks) && companyLinks.includes(companyId);
        if (isLinkedToCompany) {
          if (zone) {
            const brandZones = record.fields["Zone"];
            const matchesZone = !brandZones || brandZones.length === 0 || Array.isArray(brandZones) && brandZones.some(
              (z3) => z3.toLowerCase().includes(zone.toLowerCase()) || zone.toLowerCase().includes(z3.toLowerCase())
            );
            if (!matchesZone) {
              return;
            }
          }
          const brand = this.mapAirtableRecordToBrand(record);
          allBrands.push(brand);
        }
      });
      fetchNextPage();
    });
    console.log(`[getAllBrandsByCompany] Found ${allBrands.length} brands for company ${companyId}`);
    if (allBrands.length > 0) {
      console.log(`[getAllBrandsByCompany] Brand names: ${allBrands.map((b) => b.name).join(", ")}`);
    }
    return allBrands.sort((a, b) => b.paidIntensity - a.paidIntensity);
  }
  // Brand Feedback Bank
  async createBrandFeedbackRecord(record) {
    const fields = {
      "Name": record.name,
      // "Brand Name - Account Name - Date"
      "Brands": [record.brandId],
      // Link to Brands table
      "Paid Intensity": record.paidIntensity,
      "Reports": [record.reportId],
      // Link to Reports table
      "Accounts": [record.accountId],
      // Link to Accounts table
      "Zone": record.zone,
      "Country": record.country,
      "Was Shown in Report": record.wasShownInReport,
      "# Position in the Report": record.positionInReport,
      "Description of the Feedback": record.descriptionOfFeedback
      // AI summary - MOST IMPORTANT
    };
    const airtableRecord = await this.base("Brand Feedback Bank").create(fields);
    return {
      id: airtableRecord.id,
      ...record
    };
  }
  // Brand Documents - product catalogs, price lists, marketing materials
  async getBrandDocuments() {
    const documents = [];
    await this.base("Brand Documents").select({
      view: "Grid view"
    }).eachPage((records, fetchNextPage) => {
      records.forEach((record) => {
        const doc = this.mapAirtableRecordToBrandDocument(record);
        documents.push(doc);
      });
      fetchNextPage();
    });
    return documents;
  }
  async getBrandDocumentsByBrandId(brandId) {
    const documents = [];
    const filterFormula = `FIND("${brandId}", ARRAYJOIN({Brands}))`;
    await this.base("Brand Documents").select({
      view: "Grid view",
      filterByFormula: filterFormula
    }).eachPage((records, fetchNextPage) => {
      records.forEach((record) => {
        const doc = this.mapAirtableRecordToBrandDocument(record);
        documents.push(doc);
      });
      fetchNextPage();
    });
    return documents;
  }
  async getBrandDocumentsForBrands(brandIds) {
    const documentsByBrand = /* @__PURE__ */ new Map();
    for (const brandId of brandIds) {
      documentsByBrand.set(brandId, []);
    }
    const allDocuments = [];
    await this.base("Brand Documents").select({
      view: "Grid view"
    }).eachPage((records, fetchNextPage) => {
      records.forEach((record) => {
        const doc = this.mapAirtableRecordToBrandDocument(record);
        allDocuments.push(doc);
      });
      fetchNextPage();
    });
    for (const doc of allDocuments) {
      if (brandIds.includes(doc.brandId)) {
        const existing = documentsByBrand.get(doc.brandId) || [];
        existing.push(doc);
        documentsByBrand.set(doc.brandId, existing);
      }
    }
    return documentsByBrand;
  }
  // Brand Library - unified document library with smart filtering
  async getBrandLibrary(options) {
    const { companyBrandIds, companyId, territory, intendedUseFilter } = options;
    console.log(`[getBrandLibrary] Starting with ${companyBrandIds.length} company brand IDs, companyId=${companyId}, territory=${territory}`);
    console.log(`[getBrandLibrary] Company brand IDs: ${companyBrandIds.join(", ")}`);
    const brandMap = /* @__PURE__ */ new Map();
    await this.base("Brands").select({ view: "Grid view" }).eachPage((records, fetchNextPage) => {
      records.forEach((record) => {
        brandMap.set(record.id, record.fields["Name"] || "Unknown Brand");
      });
      fetchNextPage();
    });
    console.log(`[getBrandLibrary] Loaded ${brandMap.size} brands into lookup map`);
    const allDocuments = [];
    await this.base("Brand Documents").select({
      view: "Grid view"
    }).eachPage((records, fetchNextPage) => {
      records.forEach((record) => {
        const doc = this.mapAirtableRecordToBrandDocument(record);
        allDocuments.push(doc);
      });
      fetchNextPage();
    });
    console.log(`[getBrandLibrary] Fetched ${allDocuments.length} total brand documents from Airtable`);
    if (allDocuments.length > 0) {
      console.log(`[getBrandLibrary] Sample document: name="${allDocuments[0].name}", brandId="${allDocuments[0].brandId}", companyIds=[${allDocuments[0].companyIds.join(", ")}], visibleToReps=${allDocuments[0].visibleToReps}, category="${allDocuments[0].category}"`);
    }
    let filteredOutByBrandAndCompany = 0;
    let filteredOutByVisibility = 0;
    let filteredOutByTerritory = 0;
    let filteredOutByIntendedUse = 0;
    let includedByCompanyDirect = 0;
    const filteredDocs = allDocuments.filter((doc) => {
      const belongsToCompanyBrand = companyBrandIds.includes(doc.brandId);
      const directlyAssignedToCompany = companyId && doc.companyIds.includes(companyId);
      if (!belongsToCompanyBrand && !directlyAssignedToCompany) {
        filteredOutByBrandAndCompany++;
        if (filteredOutByBrandAndCompany <= 3) {
          console.log(`[getBrandLibrary] Doc "${doc.name}" filtered out: brandId "${doc.brandId}" not in company brands and not directly assigned to company`);
        }
        return false;
      }
      if (directlyAssignedToCompany && !belongsToCompanyBrand) {
        includedByCompanyDirect++;
        console.log(`[getBrandLibrary] Doc "${doc.name}" included via direct company assignment (companyIds=[${doc.companyIds.join(", ")}])`);
      }
      if (!doc.visibleToReps) {
        filteredOutByVisibility++;
        console.log(`[getBrandLibrary] Doc "${doc.name}" filtered out: visibleToReps=false`);
        return false;
      }
      if (doc.territoryVisibility.length > 0 && territory) {
        if (!doc.territoryVisibility.some(
          (t) => t.toLowerCase() === territory.toLowerCase() || territory.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(territory.toLowerCase())
        )) {
          filteredOutByTerritory++;
          console.log(`[getBrandLibrary] Doc "${doc.name}" filtered out: territory "${territory}" not in visibility list [${doc.territoryVisibility.join(", ")}]`);
          return false;
        }
      }
      if (intendedUseFilter && intendedUseFilter.length > 0) {
        if (!doc.intendedUse.some((use) => intendedUseFilter.includes(use))) {
          filteredOutByIntendedUse++;
          return false;
        }
      }
      return true;
    });
    console.log(`[getBrandLibrary] Filtering results: ${filteredDocs.length} passed (${includedByCompanyDirect} via direct company assignment), filtered out: brand/company=${filteredOutByBrandAndCompany}, visibility=${filteredOutByVisibility}, territory=${filteredOutByTerritory}, intendedUse=${filteredOutByIntendedUse}`);
    filteredDocs.forEach((doc) => {
      doc.brandName = brandMap.get(doc.brandId) || null;
    });
    const categoryOrder = [
      "Brand Presentation",
      "Sell Sheet",
      "Pricing Sheet",
      "Brand Playbook",
      "Recipe / Cocktail Menu",
      "Training Video",
      "Training PDF",
      "Incentive Flyer",
      "POS Material",
      "Seasonal Push",
      "Other"
    ];
    const groupedByBrand = /* @__PURE__ */ new Map();
    for (const doc of filteredDocs) {
      const groupKey = doc.brandId || "company-direct";
      const existing = groupedByBrand.get(groupKey) || [];
      existing.push(doc);
      groupedByBrand.set(groupKey, existing);
    }
    groupedByBrand.forEach((docs, brandId) => {
      docs.sort((a, b) => {
        const catA = categoryOrder.indexOf(a.category);
        const catB = categoryOrder.indexOf(b.category);
        const priorityA = catA === -1 ? categoryOrder.length : catA;
        const priorityB = catB === -1 ? categoryOrder.length : catB;
        if (priorityA !== priorityB) return priorityA - priorityB;
        return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
      });
    });
    const result = [];
    groupedByBrand.forEach((docs, groupKey) => {
      const brandName = groupKey === "company-direct" ? "Company Documents" : brandMap.get(groupKey) || "Unknown Brand";
      result.push({
        brandName,
        brandId: groupKey,
        documents: docs
      });
    });
    result.sort((a, b) => a.brandName.localeCompare(b.brandName));
    return result;
  }
  // Get workflow-specific documents (pre-meeting, pitch, follow-up)
  async getWorkflowDocuments(options) {
    const { companyBrandIds, companyId, territory, relevantBrandIds } = options;
    const targetBrandIds = relevantBrandIds && relevantBrandIds.length > 0 ? relevantBrandIds : companyBrandIds;
    const preMeetingLibrary = await this.getBrandLibrary({
      companyBrandIds: targetBrandIds,
      companyId,
      territory,
      intendedUseFilter: ["Pre-Meeting Prep", "Product Knowledge", "Brand Story"]
    });
    const pitchLibrary = await this.getBrandLibrary({
      companyBrandIds: targetBrandIds,
      companyId,
      territory,
      intendedUseFilter: ["Pitch Support", "Sales Activation Tools"]
    });
    const followUpLibrary = await this.getBrandLibrary({
      companyBrandIds: targetBrandIds,
      companyId,
      territory,
      intendedUseFilter: ["Follow-Up Material", "Incentive Education"]
    });
    const preMeetingDocuments = preMeetingLibrary.flatMap((b) => b.documents);
    const pitchDocuments = pitchLibrary.flatMap((b) => b.documents);
    const followUpDocuments = followUpLibrary.flatMap((b) => b.documents);
    return {
      preMeetingDocuments,
      pitchDocuments,
      followUpDocuments
    };
  }
  // Get documents linked to a specific incentive
  async getIncentiveDocuments(incentiveId) {
    const documents = [];
    const filterFormula = `FIND("${incentiveId}", ARRAYJOIN({Incentives}))`;
    await this.base("Brand Documents").select({
      view: "Grid view",
      filterByFormula: filterFormula
    }).eachPage((records, fetchNextPage) => {
      records.forEach((record) => {
        const doc = this.mapAirtableRecordToBrandDocument(record);
        if (doc.visibleToReps) {
          documents.push(doc);
        }
      });
      fetchNextPage();
    });
    return documents;
  }
  mapAirtableRecordToBrandDocument(record) {
    let uploadedAt = /* @__PURE__ */ new Date();
    if (record.fields["Uploaded Date"]) {
      try {
        uploadedAt = new Date(record.fields["Uploaded Date"]);
      } catch (e) {
        console.warn(`Invalid Uploaded Date for brand document ${record.id}`);
      }
    }
    const brandIds = record.fields["Brands"];
    const brandId = Array.isArray(brandIds) && brandIds.length > 0 ? brandIds[0] : "";
    const companyIdsField = record.fields["Companies"];
    const companyIds = Array.isArray(companyIdsField) ? companyIdsField : [];
    console.log(`[mapBrandDoc] ${record.id}: name="${record.fields["Name"]}", brandId="${brandId}", Companies field=${JSON.stringify(companyIdsField)}, companyIds=[${companyIds.join(", ")}]`);
    let fileUrl = null;
    const fileAttachments = record.fields["File / Link"] || record.fields["File"] || record.fields["Training Document"] || record.fields["Document"] || record.fields["Attachment"];
    if (Array.isArray(fileAttachments) && fileAttachments.length > 0) {
      fileUrl = fileAttachments[0].url || null;
    }
    const intendedUse = record.fields["Intended Use"];
    const intendedUseArray = Array.isArray(intendedUse) ? intendedUse : [];
    const territoryVisibility = record.fields["Territory Visibility"];
    const territoryVisibilityArray = Array.isArray(territoryVisibility) ? territoryVisibility : [];
    const incentiveLinks = record.fields["Incentives"];
    const incentiveId = Array.isArray(incentiveLinks) && incentiveLinks.length > 0 ? incentiveLinks[0] : null;
    return {
      id: record.id,
      name: record.fields["Name"] || "Untitled Document",
      brandId,
      brandName: null,
      // Will be resolved when needed
      companyIds,
      category: record.fields["Document Category"] || record.fields["Type of Document"] || "Other",
      intendedUse: intendedUseArray,
      territoryVisibility: territoryVisibilityArray,
      visibleToReps: record.fields["Visible to Reps?"] === true,
      incentiveId,
      notes: record.fields["Notes"] || null,
      uploadedAt,
      fileUrl
    };
  }
  // =============================================================================
  // NEW: Preferred Brand Settings & Company Methods
  // =============================================================================
  // Fetch company with new preferred brand mode fields
  async getCompanyById(companyId) {
    try {
      const record = await this.base("Companies").find(companyId);
      return this.mapAirtableRecordToCompany(record);
    } catch (error) {
      console.error(`Error fetching company ${companyId}:`, error);
      return null;
    }
  }
  mapAirtableRecordToCompany(record) {
    const preferredBrandConfigEnabled = record.fields["Preferred Brand Config Enabled"] === true;
    const preferredBrandMode = preferredBrandConfigEnabled ? "Advanced" : "Simple";
    const preferredBrandsSimple = record.fields["Preferred Brands"] || record.fields["Preferred Brands (Simple)"] || [];
    const preferredBrandsSimpleNames = record.fields["Preferred Brands Names"] || record.fields["Preferred Brands (Simple) Names"] || [];
    return {
      id: record.id,
      name: record.fields["Company Name"] || record.fields["Name"] || "Unknown Company",
      preferredBrandConfigEnabled,
      preferredBrandMode,
      preferredBrandsSimple: Array.isArray(preferredBrandsSimple) ? preferredBrandsSimple : [],
      preferredBrandsSimpleNames: Array.isArray(preferredBrandsSimpleNames) ? preferredBrandsSimpleNames : [],
      active: record.fields["Active?"] !== false,
      country: record.fields["Country"] || null
    };
  }
  // Preferred Brand Settings - for Advanced mode priority configuration
  async getPreferredBrandSettings(companyId) {
    const settings = [];
    const now = /* @__PURE__ */ new Date();
    try {
      const filterFormula = `AND(
        FIND("${companyId}", ARRAYJOIN({Company})),
        {Active} = TRUE()
      )`;
      await this.base("Preferred Brand Settings").select({
        view: "Grid view",
        filterByFormula: filterFormula
      }).eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const setting = this.mapAirtableRecordToPreferredBrandSetting(record);
          if (setting.active && this.isPreferredBrandSettingActive(setting, now)) {
            settings.push(setting);
          }
        });
        fetchNextPage();
      });
    } catch (error) {
      console.log("Preferred Brand Settings table not configured or fields missing:", error.message);
    }
    return settings;
  }
  isPreferredBrandSettingActive(setting, now) {
    if (setting.startDate && now < setting.startDate) return false;
    if (setting.endDate && now > setting.endDate) return false;
    if (setting.seasonOrProgram && setting.seasonOrProgram.toLowerCase() !== "not enabled" && setting.seasonOrProgram.toLowerCase() !== "none" && setting.seasonOrProgram.trim() !== "") {
      const currentSeason = this.getCurrentSeasonOrQuarter(now);
      const settingSeason = setting.seasonOrProgram.toUpperCase().trim();
      if (!this.seasonMatches(currentSeason, settingSeason)) {
        return false;
      }
    }
    return true;
  }
  getCurrentSeasonOrQuarter(date) {
    const month = date.getMonth();
    if (month >= 0 && month <= 2) return "Q1";
    if (month >= 3 && month <= 5) return "Q2";
    if (month >= 6 && month <= 8) return "Q3";
    return "Q4";
  }
  seasonMatches(currentSeason, settingSeason) {
    if (currentSeason === settingSeason) return true;
    if (settingSeason === "OND" && currentSeason === "Q4") return true;
    if (settingSeason === "Q4" && currentSeason === "Q4") return true;
    const settingParts = settingSeason.split(/[-,\s]+/).map((s) => s.trim().toUpperCase());
    if (settingParts.includes(currentSeason)) return true;
    if (currentSeason === "Q4" && settingParts.includes("OND")) return true;
    return false;
  }
  mapAirtableRecordToPreferredBrandSetting(record) {
    const priority = record.fields["Priority"] || "Medium";
    const priorityScoreMap = {
      "Low": 1,
      "Medium": 2,
      "High": 3,
      "Distributor Priority Push": 4
    };
    const companyIds = record.fields["Company"];
    const companyId = Array.isArray(companyIds) && companyIds.length > 0 ? companyIds[0] : "";
    const brandIds = record.fields["Brand"];
    const brandId = Array.isArray(brandIds) && brandIds.length > 0 ? brandIds[0] : "";
    const brandNames = record.fields["Brand Name"] || record.fields["Brand (Name)"];
    const brandName = Array.isArray(brandNames) && brandNames.length > 0 ? brandNames[0] : null;
    let startDate = null;
    let endDate = null;
    if (record.fields["Start Date"]) {
      try {
        startDate = new Date(record.fields["Start Date"]);
      } catch (e) {
      }
    }
    if (record.fields["End Date"]) {
      try {
        endDate = new Date(record.fields["End Date"]);
      } catch (e) {
      }
    }
    return {
      id: record.id,
      companyId,
      brandId,
      brandName,
      priority,
      priorityScore: priorityScoreMap[priority] || 2,
      seasonOrProgram: record.fields["Seasonal Program"] || record.fields["Season / Program"] || null,
      startDate,
      endDate,
      active: record.fields["Active"] === true || record.fields["Active?"] === true
    };
  }
  // =============================================================================
  // NEW: Incentives with Visibility Mode & Priority Boost
  // =============================================================================
  async getIncentives(options) {
    const { companyId, companyName, territory, userId, visibilityMode, companyBrandIds } = options;
    const incentives = [];
    const now = /* @__PURE__ */ new Date();
    try {
      await this.base("Incentives").select({
        view: "Grid view"
      }).eachPage((records, fetchNextPage) => {
        if (records.length > 0) {
          console.log("[getIncentives] First record field names:", Object.keys(records[0].fields));
          console.log("[getIncentives] Filtering for companyId:", companyId, "companyName:", companyName);
        }
        records.forEach((record) => {
          const isActive = record.fields["Active"] === true || record.fields["Active?"] === true;
          if (!isActive) {
            console.log(`[getIncentives] Skipping inactive incentive: ${record.fields["Name"]}`);
            return;
          }
          const directCompanyIds = record.fields["Company"] || record.fields["Companies"] || [];
          const lookupCompanyValues = record.fields["Companies (from Brands)"] || [];
          const brandLinks = record.fields["Brands"] || [];
          const directIdList = Array.isArray(directCompanyIds) ? directCompanyIds : [directCompanyIds];
          const lookupList = Array.isArray(lookupCompanyValues) ? lookupCompanyValues : [lookupCompanyValues];
          const hasBrandLinks = Array.isArray(brandLinks) && brandLinks.length > 0 || brandLinks && !Array.isArray(brandLinks);
          const hasDirectMatch = directIdList.length > 0 && directIdList.includes(companyId);
          const hasLookupIdMatch = lookupList.length > 0 && lookupList.includes(companyId);
          const hasLookupNameMatch = lookupList.length > 0 && companyName && lookupList.some(
            (val) => val.toLowerCase() === companyName.toLowerCase()
          );
          const incentiveBrandIds = Array.isArray(brandLinks) ? brandLinks : brandLinks ? [brandLinks] : [];
          if (directIdList.length > 0) {
            if (!hasDirectMatch) {
              console.log(`[getIncentives] Direct company mismatch for ${record.fields["Name"]}: expected ${companyId}, got: ${directIdList.join(",")}`);
              return;
            }
          } else if (lookupList.length > 0) {
            if (!hasLookupIdMatch && !hasLookupNameMatch) {
              if (hasBrandLinks && companyBrandIds && companyBrandIds.length > 0) {
                const hasValidBrand = incentiveBrandIds.some((brandId) => companyBrandIds.includes(brandId));
                if (hasValidBrand) {
                  console.log(`[getIncentives] Including brand-linked incentive: ${record.fields["Name"]} (brand validated against company)`);
                } else {
                  console.log(`[getIncentives] Brand not in company portfolio for ${record.fields["Name"]}, skipping`);
                  return;
                }
              } else if (hasBrandLinks && !companyBrandIds) {
                console.log(`[getIncentives] Including brand-linked incentive: ${record.fields["Name"]} (no brand list for validation)`);
              } else {
                console.log(`[getIncentives] Lookup mismatch for ${record.fields["Name"]}: expected ${companyId}/${companyName}, got: ${lookupList.join(",")}`);
                return;
              }
            }
          } else if (!hasBrandLinks) {
            console.log(`[getIncentives] No company/brand association found for ${record.fields["Name"]}, skipping`);
            return;
          }
          const incentive = this.mapAirtableRecordToIncentive(record);
          if (!this.isIncentiveActive(incentive, now)) {
            console.log(`[getIncentives] Date range inactive for ${incentive.name}`);
            return;
          }
          if (territory && !this.incentiveMatchesTerritory(incentive, territory)) {
            console.log(`[getIncentives] Territory mismatch for ${incentive.name}`);
            return;
          }
          if (userId && !this.incentiveMatchesRep(incentive, userId)) {
            console.log(`[getIncentives] Rep mismatch for ${incentive.name}`);
            return;
          }
          if (visibilityMode && !incentive.visibilityMode.includes(visibilityMode)) {
            console.log(`[getIncentives] Visibility mode mismatch for ${incentive.name}`);
            return;
          }
          console.log(`[getIncentives] Including incentive: ${incentive.name}`);
          incentives.push(incentive);
        });
        fetchNextPage();
      });
      console.log(`[getIncentives] Returning ${incentives.length} incentives for company ${companyId}`);
    } catch (error) {
      console.log("Incentives table not configured or fields missing:", error.message);
    }
    return incentives;
  }
  isIncentiveActive(incentive, now) {
    if (!incentive.active) return false;
    if (incentive.startDate && now < incentive.startDate) return false;
    if (incentive.endDate && now > incentive.endDate) return false;
    return true;
  }
  incentiveMatchesTerritory(incentive, territory) {
    if (incentive.territories.length === 0) return true;
    return incentive.territories.some(
      (t) => t.toLowerCase() === territory.toLowerCase() || t.toLowerCase().includes(territory.toLowerCase()) || territory.toLowerCase().includes(t.toLowerCase())
    );
  }
  incentiveMatchesRep(incentive, userId) {
    if (incentive.eligibleReps.length === 0) return true;
    return incentive.eligibleReps.includes(userId);
  }
  mapAirtableRecordToIncentive(record) {
    const companyIds = record.fields["Company"];
    const companyId = Array.isArray(companyIds) && companyIds.length > 0 ? companyIds[0] : "";
    const brandIds = record.fields["Brands"] || record.fields["Brand"];
    const brandId = Array.isArray(brandIds) && brandIds.length > 0 ? brandIds[0] : null;
    const brandNames = record.fields["Brand Name"] || record.fields["Brand (Name)"];
    const brandName = Array.isArray(brandNames) && brandNames.length > 0 ? brandNames[0] : null;
    const visibilityMode = record.fields["Visibility Mode"] || [];
    const territories = record.fields["Territories"] || record.fields["Territory"] || [];
    const eligibleReps = record.fields["Eligible Reps"] || [];
    const documentIds = record.fields["Brand Documents"] || record.fields["Documents"] || [];
    let startDate = null;
    let endDate = null;
    if (record.fields["Start Date"]) {
      try {
        startDate = new Date(record.fields["Start Date"]);
      } catch (e) {
      }
    }
    if (record.fields["End Date"]) {
      try {
        endDate = new Date(record.fields["End Date"]);
      } catch (e) {
      }
    }
    return {
      id: record.id,
      name: record.fields["Name"] || "Untitled Incentive",
      description: record.fields["Description"] || null,
      brandId,
      brandName,
      companyId,
      startDate,
      endDate,
      active: record.fields["Active?"] !== false,
      visibilityMode: Array.isArray(visibilityMode) ? visibilityMode : [],
      requiredPriorityBoost: record.fields["Required Priority Boost"] === true,
      territories: Array.isArray(territories) ? territories : [],
      eligibleReps: Array.isArray(eligibleReps) ? eligibleReps : [],
      documentIds: Array.isArray(documentIds) ? documentIds : []
    };
  }
  // =============================================================================
  // NEW: Brand Priority Scoring Helper
  // =============================================================================
  async computeBrandPriorities(options) {
    const { companyId, zone, userId } = options;
    const company = await this.getCompanyById(companyId);
    if (!company) {
      console.error(`Company ${companyId} not found`);
      return [];
    }
    const priorityMap = /* @__PURE__ */ new Map();
    if (company.preferredBrandMode === "Simple") {
      const brands = await this.getBrandsByCompany(companyId, zone || void 0);
      const preferredSet = new Set(company.preferredBrandsSimple);
      for (const brand of brands) {
        const isPreferred = preferredSet.has(brand.id);
        priorityMap.set(brand.id, {
          brandId: brand.id,
          brandName: brand.name,
          baseScore: isPreferred ? 1 : 0,
          incentiveBoost: 0,
          totalScore: isPreferred ? 1 : 0,
          activeIncentiveIds: [],
          paidIntensity: brand.paidIntensity
        });
      }
    } else {
      const brands = await this.getBrandsByCompany(companyId, zone || void 0);
      const settings = await this.getPreferredBrandSettings(companyId);
      const settingsMap = /* @__PURE__ */ new Map();
      for (const setting of settings) {
        settingsMap.set(setting.brandId, setting);
      }
      for (const brand of brands) {
        const setting = settingsMap.get(brand.id);
        const baseScore = setting ? setting.priorityScore : 0;
        priorityMap.set(brand.id, {
          brandId: brand.id,
          brandName: brand.name,
          baseScore,
          incentiveBoost: 0,
          totalScore: baseScore,
          activeIncentiveIds: [],
          paidIntensity: brand.paidIntensity
        });
      }
    }
    const incentives = await this.getIncentives({
      companyId,
      territory: zone,
      userId
    });
    for (const incentive of incentives) {
      if (!incentive.brandId || !incentive.requiredPriorityBoost) continue;
      const existing = priorityMap.get(incentive.brandId);
      if (existing) {
        existing.incentiveBoost += 1;
        existing.totalScore = existing.baseScore + existing.incentiveBoost;
        existing.activeIncentiveIds.push(incentive.id);
      }
    }
    const priorities = Array.from(priorityMap.values());
    priorities.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return b.paidIntensity - a.paidIntensity;
    });
    return priorities;
  }
  // Helper methods to map Airtable records to our types
  mapAirtableRecordToAccount(record) {
    let lastVisit = null;
    if (record.fields["Last Visit"]) {
      try {
        lastVisit = new Date(record.fields["Last Visit"]);
      } catch (e) {
        console.warn(`Invalid Last Visit date for account ${record.id}`);
      }
    }
    let createdAt = null;
    if (record.fields["Created"]) {
      try {
        createdAt = new Date(record.fields["Created"]);
      } catch (e) {
        console.warn(`Invalid Created date for account ${record.id}`);
      }
    }
    let updatedAt = null;
    if (record.fields["Last Modified"]) {
      try {
        updatedAt = new Date(record.fields["Last Modified"]);
      } catch (e) {
        console.warn(`Invalid Last Modified date for account ${record.id}`);
      }
    }
    const companyIds = record.fields["Company"];
    const companyId = Array.isArray(companyIds) && companyIds.length > 0 ? companyIds[0] : null;
    const userIds = record.fields["User"];
    const userId = Array.isArray(userIds) && userIds.length > 0 ? userIds[0] : null;
    return {
      id: record.id,
      name: record.fields["Name"] || "",
      type: record.fields["Type of Est"] || "Restaurant",
      website: record.fields["Website"] || null,
      instagram: record.fields["Instagram"] || null,
      facebook: record.fields["Facebook"] || null,
      zone: record.fields["Zone"] || null,
      lastVisit,
      createdAt,
      updatedAt,
      companyId,
      userId,
      // Google Places API Data
      googlePlaceId: record.fields["Google Place ID"] || null,
      googleMapsUrl: record.fields["Google Maps URL"] || null,
      // Address Components
      formattedAddress: record.fields["Formatted Address"] || null,
      streetAddress: record.fields["Street Address"] || null,
      city: record.fields["City"] || null,
      state: record.fields["State"] || null,
      zipCode: record.fields["Zip Code"] || null,
      country: record.fields["Country"] || null,
      latitude: record.fields["Latitude"] || null,
      longitude: record.fields["Longitude"] || null,
      // Contact & Hours
      phone: record.fields["Phone"] || null,
      businessHours: record.fields["Business Hours"] || null,
      // Business Info
      googleRating: record.fields["Google Rating"] || null,
      googleReviewCount: record.fields["Google Review Count"] || null,
      priceLevel: record.fields["Price Level"] || null,
      businessStatus: record.fields["Business Status"] || null,
      // Categories & Photos
      googleTypes: record.fields["Google Types"] || null,
      googlePhotos: record.fields["Google Photos"] || null,
      // Account Media
      mediaUrls: record.fields["Media URLs"] || null,
      // Social Media Intelligence
      tiktok: record.fields["TikTok"] || null,
      twitter: record.fields["Twitter"] || null,
      youtube: record.fields["YouTube"] || null,
      yelp: record.fields["Yelp"] || null,
      socialIntelligence: record.fields["Social Intelligence"] || null,
      socialScrapedAt: record.fields["Social Scraped At"] ? new Date(record.fields["Social Scraped At"]) : null
    };
  }
  mapAirtableRecordToCompanyDocument(record) {
    console.log(`mapAirtableRecordToCompanyDocument: Record ${record.id} fields:`, Object.keys(record.fields));
    let uploadedAt = /* @__PURE__ */ new Date();
    if (record.fields["Uploaded Date"]) {
      try {
        uploadedAt = new Date(record.fields["Uploaded Date"]);
      } catch (e) {
        console.warn(`Invalid Uploaded Date for document ${record.id}`);
      }
    }
    const companyIds = record.fields["Companies"] || record.fields["Company"];
    const companyId = Array.isArray(companyIds) && companyIds.length > 0 ? companyIds[0] : null;
    console.log(`  Companies field: ${JSON.stringify(companyIds)} \u2192 companyId: ${companyId}`);
    const documentAttachments = record.fields["Company Document"] || record.fields["Document"] || record.fields["Documents"] || record.fields["File"];
    let documentUrl = null;
    if (Array.isArray(documentAttachments) && documentAttachments.length > 0) {
      documentUrl = documentAttachments[0].url || null;
      console.log(`  Company Document attachment found: ${documentUrl?.substring(0, 80)}...`);
    } else {
      console.log(`  No document attachment found. Tried: Company Document, Document, Documents, File. Raw value:`, record.fields["Company Document"]);
    }
    const secretValue = record.fields["Secret?"] ?? record.fields["Secret"] ?? false;
    const isSecret = secretValue === true ? 1 : 0;
    console.log(`  Secret?: ${secretValue} \u2192 isSecret: ${isSecret}`);
    const visibleValue = record.fields["Visible to Reps?"] ?? record.fields["Visible to Reps"] ?? true;
    const visibleToReps = visibleValue === true ? 1 : 0;
    console.log(`  Visible to Reps?: ${visibleValue} \u2192 visibleToReps: ${visibleToReps}`);
    const filename = record.fields["Filename"] || record.fields["File Name"] || "";
    const title = filename || record.fields["Title"] || record.fields["Name"] || "Untitled Document";
    console.log(`  Title: ${title}, Filename: ${filename}`);
    return {
      id: record.id,
      title,
      category: record.fields["Type"] || record.fields["Category"] || "",
      // Try both field names
      filename,
      companyId,
      uploadedAt,
      isSecret,
      visibleToReps,
      documentUrl
    };
  }
  async mapAirtableRecordToVisit(record) {
    let reportData = {};
    if (record.fields["Report Data"]) {
      try {
        const parsed = JSON.parse(record.fields["Report Data"]);
        if (parsed && typeof parsed === "object") {
          reportData = parsed;
        }
      } catch (e) {
        console.warn(`Invalid JSON in Report Data for record ${record.id}:`, e);
      }
    }
    const accountIds = record.fields["Account"];
    const accountId = Array.isArray(accountIds) && accountIds.length > 0 ? accountIds[0] : "";
    const companyIds = record.fields["Company"];
    const companyId = Array.isArray(companyIds) && companyIds.length > 0 ? companyIds[0] : null;
    const userIds = record.fields["Sales Rep"];
    const userId = Array.isArray(userIds) && userIds.length > 0 ? userIds[0] : null;
    let accountName = reportData.accountName || "";
    if (!accountName && accountId) {
      try {
        const account = await this.getAccount(accountId);
        if (account) {
          accountName = account.name;
        }
      } catch (e) {
        console.warn(`Could not fetch account name for visit ${record.id}:`, e);
      }
    }
    let createdAt;
    if (record._rawJson?.createdTime) {
      createdAt = new Date(record._rawJson.createdTime);
    } else if (record.fields["Created At"]) {
      createdAt = new Date(record.fields["Created At"]);
    } else {
      createdAt = /* @__PURE__ */ new Date();
    }
    return {
      id: record.id,
      accountId,
      accountName,
      companyId,
      userId,
      foodMenuFilename: reportData.foodMenuFilename || null,
      cocktailMenuFilename: reportData.cocktailMenuFilename || null,
      additionalDocsFilename: reportData.additionalDocsFilename || null,
      menuUrls: reportData.menuUrls || null,
      pitchSummary: reportData.pitchSummary || null,
      barscanAnalysis: reportData.barscanAnalysis || null,
      meetingNotes: reportData.meetingNotes || record.fields["Meeting Notes"] || null,
      actionReport: reportData.actionReport || null,
      isCompleted: reportData.isCompleted === true || record.fields["Visit Completed"] === true ? 1 : 0,
      createdAt,
      updatedAt: record.fields["Last Modified Time"] ? new Date(record.fields["Last Modified Time"]) : null
    };
  }
  mapAirtableRecordToBrand(record) {
    const brandTrainingDocs = record.fields["Brand Training Docs"];
    const zonePromotions = record.fields["Zone Promotions"];
    const companies = record.fields["Companies"] || [];
    const users2 = record.fields["Users"] || [];
    const reports = record.fields["Reports"] || [];
    const zone = record.fields["Zone"] || [];
    return {
      id: record.id,
      name: record.fields["Name"] || "",
      active: record.fields["Active?"] === true,
      category: record.fields["Category"] || null,
      zone: Array.isArray(zone) ? zone : [],
      paidIntensity: record.fields["Paid Intensity"] || 0,
      brandTrainingDocs: Array.isArray(brandTrainingDocs) ? brandTrainingDocs.map((att) => ({ url: att.url, filename: att.filename })) : null,
      zonePromotions: Array.isArray(zonePromotions) ? zonePromotions.map((att) => ({ url: att.url, filename: att.filename })) : null,
      companies: Array.isArray(companies) ? companies : [],
      users: Array.isArray(users2) ? users2 : [],
      reports: Array.isArray(reports) ? reports : [],
      website: record.fields["Website"] || null,
      instagram: record.fields["Instagram"] || null
    };
  }
  // Action Items
  async getActionItemsByUser(userId) {
    const items = [];
    try {
      await this.base("Action Items").select({
        filterByFormula: `FIND('${userId}', ARRAYJOIN({Sales Rep}))`
      }).eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          items.push(this.mapAirtableRecordToActionItem(record));
        });
        fetchNextPage();
      });
    } catch (error) {
      console.error("Error fetching action items by user:", error);
    }
    return items;
  }
  async getActionItemsByVisit(visitId) {
    const items = [];
    try {
      await this.base("Action Items").select({
        filterByFormula: `FIND('${visitId}', ARRAYJOIN({Reports}))`
      }).eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          items.push(this.mapAirtableRecordToActionItem(record));
        });
        fetchNextPage();
      });
    } catch (error) {
      console.error("Error fetching action items by visit:", error);
    }
    return items;
  }
  async createActionItem(item) {
    const status = item.status?.toLowerCase() === "complete" ? "Complete" : "Open";
    const fields = {
      "Description": item.description,
      "Status": status
    };
    if (item.name) {
      fields["Action Name"] = item.name;
    }
    if (item.visitId) {
      fields["Reports"] = [item.visitId];
    }
    if (item.userId) {
      fields["Sales Rep"] = [item.userId];
    }
    if (item.dueDate) {
      const date = item.dueDate instanceof Date ? item.dueDate : new Date(item.dueDate);
      if (!isNaN(date.getTime())) {
        fields["Due Date"] = date.toISOString().split("T")[0];
      }
    }
    if (item.companyId) {
      fields["Company"] = [item.companyId];
    }
    try {
      const record = await this.base("Action Items").create(fields);
      return this.mapAirtableRecordToActionItem(record);
    } catch (error) {
      if (error.message?.includes("Unknown field name") && error.message?.includes("Company")) {
        console.warn('\u26A0\uFE0F "Company" field not found in Action Items table, creating without it');
        delete fields["Company"];
        const record = await this.base("Action Items").create(fields);
        return this.mapAirtableRecordToActionItem(record);
      }
      throw error;
    }
  }
  async updateActionItem(id, updates) {
    const fields = {};
    if (updates.status !== void 0) {
      fields["Status"] = updates.status === "complete" ? "Complete" : "Open";
    }
    if (updates.description !== void 0) {
      fields["Description"] = updates.description;
    }
    if (updates.dueDate !== void 0) {
      fields["Due Date"] = updates.dueDate;
    }
    await this.base("Action Items").update(id, fields);
  }
  async updateVisitMeetingNotes(visitId, meetingNotes) {
    try {
      const record = await this.base("Reports").find(visitId);
      let reportData = {};
      if (record.fields["Report Data"]) {
        try {
          reportData = JSON.parse(record.fields["Report Data"]);
        } catch (e) {
          console.warn("Failed to parse existing Report Data");
        }
      }
      reportData.meetingNotes = meetingNotes;
      await this.base("Reports").update(visitId, {
        "Report Data": JSON.stringify(reportData),
        "Meeting Notes": meetingNotes
        // Also store in dedicated field if exists
      });
    } catch (error) {
      console.error("Error updating meeting notes:", error);
      throw error;
    }
  }
  async updateVisitActionReport(visitId, actionReport) {
    try {
      const record = await this.base("Reports").find(visitId);
      let reportData = {};
      if (record.fields["Report Data"]) {
        try {
          reportData = JSON.parse(record.fields["Report Data"]);
        } catch (e) {
          console.warn("Failed to parse existing Report Data");
        }
      }
      reportData.actionReport = actionReport;
      await this.base("Reports").update(visitId, {
        "Report Data": JSON.stringify(reportData)
      });
    } catch (error) {
      console.error("Error updating action report:", error);
      throw error;
    }
  }
  async updateVisitBarscanAnalysis(visitId, barscanAnalysis, reportContent) {
    console.log(`\u{1F4DD} [AIRTABLE] updateVisitBarscanAnalysis called for ${visitId}`);
    console.log(`\u{1F4DD} [AIRTABLE] reportContent provided: ${reportContent ? "YES (" + reportContent.length + " chars)" : "NO"}`);
    try {
      const record = await this.base("Reports").find(visitId);
      let reportData = {};
      if (record.fields["Report Data"]) {
        try {
          reportData = JSON.parse(record.fields["Report Data"]);
        } catch (e) {
          console.warn("Failed to parse existing Report Data");
        }
      }
      let strippedAnalysis = barscanAnalysis;
      try {
        const analysisObj = JSON.parse(barscanAnalysis);
        if (analysisObj._stageContext?.stageOptions) {
          const opts = analysisObj._stageContext.stageOptions;
          delete opts.companyDocsContext;
          delete opts.brandInformation;
          delete opts.trainingDataContext;
          delete opts.cocktailMenuText;
          delete opts.wineListText;
          delete opts.foodMenuText;
        }
        if (analysisObj.menuText && analysisObj.menuText.length > 1e4) {
          analysisObj.menuText = analysisObj.menuText.substring(0, 1e4) + "... [truncated]";
        }
        if (analysisObj._stageContext?.menuText && analysisObj._stageContext.menuText.length > 1e4) {
          analysisObj._stageContext.menuText = analysisObj._stageContext.menuText.substring(0, 1e4) + "... [truncated]";
        }
        strippedAnalysis = JSON.stringify(analysisObj);
        console.log(`\u{1F4DD} [AIRTABLE] Stripped analysis size: ${strippedAnalysis.length} chars (was ${barscanAnalysis.length})`);
      } catch (e) {
        console.warn("Could not strip stageContext from analysis:", e);
      }
      reportData.barscanAnalysis = strippedAnalysis;
      const fields = {
        "Report Data": JSON.stringify(reportData)
      };
      if (reportContent) {
        fields["Report Content"] = reportContent;
        console.log(`\u{1F4DD} [AIRTABLE] Adding Report Content field to update`);
      }
      console.log(`\u{1F4DD} [AIRTABLE] Updating Airtable with fields: ${Object.keys(fields).join(", ")}`);
      await this.base("Reports").update(visitId, fields);
      console.log(`\u2705 Updated BARSCAN analysis for visit ${visitId}`);
    } catch (error) {
      if (error.message?.includes("Unknown field name") && error.message?.includes("Report Content")) {
        console.warn('\u26A0\uFE0F "Report Content" field not found in Reports table. Skipping full text storage.');
        const record = await this.base("Reports").find(visitId);
        let reportData = {};
        if (record.fields["Report Data"]) {
          try {
            reportData = JSON.parse(record.fields["Report Data"]);
          } catch (e) {
          }
        }
        reportData.barscanAnalysis = barscanAnalysis;
        await this.base("Reports").update(visitId, { "Report Data": JSON.stringify(reportData) });
      } else {
        console.error("Error updating BARSCAN analysis:", error);
        throw error;
      }
    }
  }
  async completeVisit(visitId) {
    try {
      const record = await this.base("Reports").find(visitId);
      let reportData = {};
      if (record.fields["Report Data"]) {
        try {
          reportData = JSON.parse(record.fields["Report Data"]);
        } catch (e) {
          console.warn("Failed to parse existing Report Data");
        }
      }
      reportData.isCompleted = true;
      const fields = {
        "Report Data": JSON.stringify(reportData)
      };
      try {
        fields["Visit Completed"] = true;
      } catch (e) {
      }
      await this.base("Reports").update(visitId, fields);
      console.log(`\u2705 Visit ${visitId} marked as completed`);
    } catch (error) {
      console.error("Error completing visit:", error);
      throw error;
    }
  }
  async attachInitialReportToVisit(visitId, reportUrl) {
    try {
      const fields = {
        "Initial Report": [{ url: reportUrl }]
      };
      await this.base("Reports").update(visitId, fields);
      console.log(`\u2705 Attached Initial Report to visit ${visitId}`);
    } catch (error) {
      if (error.message?.includes("Unknown field name")) {
        console.warn('\u26A0\uFE0F "Initial Report" attachment field not found in Reports table. Skipping attachment upload.');
      } else {
        console.error("Error attaching Initial Report to visit:", error);
      }
    }
  }
  async attachPremeetingReportToVisit(visitId, reportUrl, reportContent) {
    console.log(`
--- Airtable: attachPremeetingReportToVisit ---`);
    console.log(`\u{1F4CB} Visit ID: ${visitId}`);
    console.log(`\u{1F4CB} Report URL: ${reportUrl}`);
    console.log(`\u{1F4CB} Report Content length: ${reportContent.length} chars`);
    const maxContentLength = 95e3;
    let truncatedContent = reportContent;
    if (reportContent.length > maxContentLength) {
      truncatedContent = reportContent.substring(0, maxContentLength) + "\n\n[Content truncated due to length limits]";
      console.log(`\u26A0\uFE0F Report content truncated from ${reportContent.length} to ${truncatedContent.length} chars`);
    }
    try {
      const fields = {
        "Premeeting Report": [{ url: reportUrl }],
        "Premeeting Report (URL)": reportUrl,
        "Report Content": truncatedContent
      };
      console.log(`\u{1F4CB} Calling Airtable update for Reports table...`);
      console.log(`\u{1F4CB} Fields: Premeeting Report = [attachment], Premeeting Report (URL) = "${reportUrl}", Report Content = [${truncatedContent.length} chars]`);
      await this.base("Reports").update(visitId, fields);
      console.log(`\u2705 SUCCESS: Saved Premeeting Report (attachment + URL) to visit ${visitId}`);
    } catch (error) {
      console.error(`\u274C Airtable update failed:`, error.message);
      console.error(`\u274C Error details:`, error);
      if (error.message?.includes("Unknown field name")) {
        console.warn("\u26A0\uFE0F Some fields not found. Attempting fallback updates...");
        if (error.message?.includes("Premeeting Report (URL)")) {
          console.warn('\u26A0\uFE0F "Premeeting Report (URL)" field not found. Saving attachment and content only.');
          try {
            await this.base("Reports").update(visitId, {
              "Premeeting Report": [{ url: reportUrl }],
              "Report Content": truncatedContent
            });
            console.log(`\u2705 Saved Premeeting Report (attachment + content) to visit ${visitId}`);
            return;
          } catch (fallbackErr) {
            console.warn("\u26A0\uFE0F Fallback without URL field also failed:", fallbackErr.message);
          }
        }
        if (error.message?.includes("Premeeting Report") && !error.message?.includes("Premeeting Report (URL)")) {
          console.warn('\u26A0\uFE0F "Premeeting Report" attachment field not found. Saving URL and content only.');
          try {
            await this.base("Reports").update(visitId, {
              "Premeeting Report (URL)": reportUrl,
              "Report Content": truncatedContent
            });
            console.log(`\u2705 Saved Premeeting Report (URL + content) to visit ${visitId}`);
            return;
          } catch (fallbackErr) {
            console.warn("\u26A0\uFE0F Fallback without attachment also failed:", fallbackErr.message);
          }
        }
        if (error.message?.includes("Report Content")) {
          console.warn('\u26A0\uFE0F "Report Content" field not found. Saving attachment and URL only.');
          try {
            await this.base("Reports").update(visitId, {
              "Premeeting Report": [{ url: reportUrl }],
              "Premeeting Report (URL)": reportUrl
            });
            console.log(`\u2705 Saved Premeeting Report (attachment + URL) to visit ${visitId}`);
            return;
          } catch (fallbackErr) {
            console.warn("\u26A0\uFE0F Fallback without content also failed:", fallbackErr.message);
          }
        }
        try {
          await this.base("Reports").update(visitId, {
            "Premeeting Report (URL)": reportUrl
          });
          console.log(`\u2705 Saved Premeeting Report (URL only) to visit ${visitId}`);
        } catch (urlErr) {
          try {
            await this.base("Reports").update(visitId, {
              "Premeeting Report": [{ url: reportUrl }]
            });
            console.log(`\u2705 Saved Premeeting Report (attachment only) to visit ${visitId}`);
          } catch (attachErr) {
            console.error("\u274C Could not save report in any format:", attachErr.message);
          }
        }
      } else {
        console.error("Error saving Premeeting Report to visit:", error);
      }
    }
  }
  async getPremeetingReportUrl(visitId) {
    try {
      const record = await this.base("Reports").find(visitId);
      const urlField = record.fields["Premeeting Report (URL)"];
      if (urlField) {
        return urlField;
      }
      const attachments = record.fields["Premeeting Report"];
      if (Array.isArray(attachments) && attachments.length > 0) {
        const attachment = attachments[0];
        return attachment.url || null;
      }
      return null;
    } catch (error) {
      console.warn(`\u26A0\uFE0F Could not fetch Premeeting Report for visit ${visitId}:`, error.message);
      return null;
    }
  }
  async attachActionReportToActionItem(actionItemId, reportUrl) {
    try {
      const fields = {
        "Action Report": [{ url: reportUrl }]
      };
      await this.base("Action Items").update(actionItemId, fields);
      console.log(`\u2705 Attached Action Report to action item ${actionItemId}`);
    } catch (error) {
      if (error.message?.includes("Unknown field name")) {
        console.warn('\u26A0\uFE0F "Action Report" attachment field not found in Action Items table. Skipping attachment upload.');
      } else {
        console.error("Error attaching Action Report to action item:", error);
      }
    }
  }
  async attachUploadedContentToVisit(visitId, menuUrls) {
    if (!menuUrls || menuUrls.length === 0) {
      return;
    }
    try {
      const attachments = menuUrls.map((url) => ({ url }));
      const fields = {
        "Uploaded Content": attachments
      };
      await this.base("Reports").update(visitId, fields);
      console.log(`\u2705 Attached ${menuUrls.length} menu files to Uploaded Content for visit ${visitId}`);
    } catch (error) {
      if (error.message?.includes("Unknown field name")) {
        console.warn('\u26A0\uFE0F "Uploaded Content" attachment field not found in Reports table. Skipping menu file attachment.');
      } else {
        console.error("Error attaching Uploaded Content to visit:", error);
      }
    }
  }
  async attachActionReportToVisit(visitId, reportUrl) {
    try {
      const fields = {
        "Action Report": [{ url: reportUrl }]
      };
      await this.base("Reports").update(visitId, fields);
      console.log(`\u2705 Attached Action Report to visit/report ${visitId}`);
    } catch (error) {
      if (error.message?.includes("Unknown field name")) {
        console.warn('\u26A0\uFE0F "Action Report" attachment field not found in Reports table. Skipping attachment upload.');
      } else {
        console.error("Error attaching Action Report to visit:", error);
      }
    }
  }
  mapAirtableRecordToActionItem(record) {
    const reportIds = record.fields["Reports"] || record.fields["Report"];
    const visitId = Array.isArray(reportIds) && reportIds.length > 0 ? reportIds[0] : "";
    const accountId = "";
    const userIds = record.fields["Sales Rep"];
    const userId = Array.isArray(userIds) && userIds.length > 0 ? userIds[0] : null;
    const companyIds = record.fields["Company"];
    const companyId = Array.isArray(companyIds) && companyIds.length > 0 ? companyIds[0] : null;
    let dueDate = null;
    if (record.fields["Due Date"]) {
      try {
        dueDate = new Date(record.fields["Due Date"]);
      } catch (e) {
        console.warn(`Invalid Due Date for action item ${record.id}`);
      }
    }
    let createdAt = /* @__PURE__ */ new Date();
    if (record.fields["Created At"]) {
      try {
        createdAt = new Date(record.fields["Created At"]);
      } catch (e) {
        console.warn(`Invalid Created At for action item ${record.id}`);
      }
    }
    const airtableStatus = record.fields["Status"] || "Open";
    const status = airtableStatus.toLowerCase() === "complete" ? "complete" : "open";
    return {
      id: record.id,
      visitId,
      accountId,
      userId,
      companyId,
      name: record.fields["Action Name"] || null,
      description: record.fields["Description"] || "",
      status,
      dueDate,
      createdAt
    };
  }
  // Training Data - Crunch Training Data from Airtable
  // Cache for training data to avoid fetching on every AI call
  trainingDataCache = /* @__PURE__ */ new Map();
  TRAINING_DATA_CACHE_TTL = 5 * 60 * 1e3;
  // 5 minutes
  async getTrainingData(zone, country) {
    const cacheKey = `${zone || "all"}-${country || "all"}`;
    const cached = this.trainingDataCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.TRAINING_DATA_CACHE_TTL) {
      console.log(`Using cached training data for zone=${zone}, country=${country}`);
      return cached.data;
    }
    console.log(`Fetching fresh training data for zone=${zone}, country=${country}`);
    const trainingData = [];
    try {
      await this.base("Crunch Training Data").select({
        view: "Grid view"
      }).eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const data = this.mapAirtableRecordToTrainingData(record);
          if (zone && data.zones.length > 0 && !data.zones.includes(zone)) {
            return;
          }
          if (country && data.country && data.country !== country) {
            return;
          }
          trainingData.push(data);
        });
        fetchNextPage();
      });
      this.trainingDataCache.set(cacheKey, { data: trainingData, timestamp: Date.now() });
      console.log(`Cached ${trainingData.length} training data records for zone=${zone}, country=${country}`);
      return trainingData;
    } catch (error) {
      console.error("Error fetching training data:", error.message);
      return [];
    }
  }
  mapAirtableRecordToTrainingData(record) {
    let documentUrl = null;
    const attachments = record.fields["Filename"];
    if (Array.isArray(attachments) && attachments.length > 0) {
      documentUrl = attachments[0].url || null;
    }
    const zoneField = record.fields["Zone"];
    const zones = Array.isArray(zoneField) ? zoneField : zoneField ? [zoneField] : [];
    return {
      id: record.id,
      name: record.fields["Name"] || "",
      filename: Array.isArray(attachments) && attachments.length > 0 ? attachments[0].filename || "" : "",
      country: record.fields["Country"] || null,
      zones,
      typeOfDocument: record.fields["Type of Document"] || null,
      documentUrl,
      content: null
      // Will be populated when document is fetched and parsed
    };
  }
  // Clear training data cache (useful for admin refresh)
  clearTrainingDataCache() {
    this.trainingDataCache.clear();
    console.log("Training data cache cleared");
  }
  // Bug Reports
  async createBugReport(bugReport, user) {
    try {
      const fields = {
        "Name": bugReport.title,
        "Bug Description": bugReport.description,
        "Feature Area": bugReport.category || "Other",
        "Status": "New",
        "Severity": bugReport.priority || "Medium",
        "Platform": "Web App"
      };
      if (user.id) {
        fields["Reported By"] = [user.id];
      }
      if (user.companyId) {
        fields["Companies"] = [user.companyId];
      }
      const record = await this.base("Bug Reports").create(fields);
      console.log(`Bug report created: ${record.id} by ${user.email}`);
      return this.mapAirtableRecordToBugReport(record);
    } catch (error) {
      console.error("Error creating bug report:", error.message);
      throw new Error(`Failed to create bug report: ${error.message}`);
    }
  }
  mapAirtableRecordToBugReport(record) {
    const userLinks = record.fields["Reported By"];
    const userId = Array.isArray(userLinks) && userLinks.length > 0 ? userLinks[0] : null;
    const companyLinks = record.fields["Companies"];
    const companyId = Array.isArray(companyLinks) && companyLinks.length > 0 ? companyLinks[0] : null;
    return {
      id: record.id,
      title: record.fields["Name"] || "",
      description: record.fields["Bug Description"] || "",
      category: record.fields["Feature Area"] || "General",
      status: record.fields["Status"] || "Open",
      priority: record.fields["Severity"] || "Medium",
      submittedBy: "",
      // Will be resolved from linked record
      submittedByEmail: "",
      userId,
      companyId,
      createdAt: record.fields["Date Reported"] ? new Date(record.fields["Date Reported"]) : /* @__PURE__ */ new Date()
    };
  }
  // Data Collection & Trend Insights - Create record for every report generated
  async createDataCollectionInsight(data) {
    try {
      const reportTypeDisplay = {
        "premeeting": "Premeeting",
        "action": "Action"
      }[data.reportType] || data.reportType;
      const fields = {
        "Report Type": reportTypeDisplay,
        "Report ID": data.reportId,
        "Distributor Insights": data.distributorInsights,
        "Brand Insights": data.brandInsights
      };
      if (data.reportType === "premeeting" && data.reportId) {
        fields["Premeeting Report"] = [data.reportId];
      } else if (data.reportType === "action" && data.reportId) {
        fields["Action Report"] = [data.reportId];
      }
      if (data.accountId) {
        fields["Account Link"] = [data.accountId];
      }
      if (data.companyId) {
        fields["Company Link"] = [data.companyId];
      }
      const record = await this.base("Data Collection & Trend Insights").create(fields);
      console.log(`\u2705 Created Data Collection & Trend Insights record: ${record.id}`);
      return { id: record.id };
    } catch (error) {
      if (error.message?.includes("Could not find table") || error.message?.includes("NOT_FOUND")) {
        console.warn("\u26A0\uFE0F Data Collection & Trend Insights table not found in Airtable. Skipping insight creation.");
        return null;
      }
      console.error(`\u274C Failed to create Data Collection insight: ${error.message}`);
      return null;
    }
  }
  // =====================================================
  // USER LOOKUP METHODS
  // =====================================================
  async getUserById(userId) {
    try {
      const record = await this.base("Users").find(userId);
      return {
        id: record.id,
        name: record.fields["Name"] || null,
        email: record.fields["Email"] || ""
      };
    } catch (error) {
      if (error.statusCode === 404) {
        return null;
      }
      console.error(`Error fetching user ${userId}:`, error.message);
      return null;
    }
  }
  // =====================================================
  // INTELLIGENCE REPORT METHODS
  // Progress assessment reports for selected accounts
  // =====================================================
  async getIntelligenceReportById(reportId) {
    try {
      const record = await this.base("Intelligence Reports").find(reportId);
      return this.mapAirtableRecordToIntelligenceReport(record);
    } catch (error) {
      if (error.statusCode === 404 || error.message?.includes("NOT_FOUND")) {
        return null;
      }
      console.error(`Error fetching Intelligence Report ${reportId}:`, error.message);
      throw error;
    }
  }
  async getIntelligenceReportsPendingGeneration() {
    try {
      const records = await this.base("Intelligence Reports").select({
        filterByFormula: "{Produce Report} = TRUE()",
        maxRecords: 10
      }).firstPage();
      return records.map((record) => this.mapAirtableRecordToIntelligenceReport(record));
    } catch (error) {
      if (error.message?.includes("Could not find table") || error.message?.includes("NOT_FOUND")) {
        console.warn("\u26A0\uFE0F Intelligence Reports table not found in Airtable.");
        return [];
      }
      console.error("Error fetching pending Intelligence Reports:", error.message);
      return [];
    }
  }
  async updateIntelligenceReport(reportId, updates) {
    try {
      const fields = {};
      if (updates.summary !== void 0) {
        fields["Summary"] = updates.summary;
      }
      if (updates.rawSystemData !== void 0) {
        fields["Raw System Data"] = updates.rawSystemData;
      }
      if (updates.produceReport !== void 0) {
        fields["Produce Report"] = updates.produceReport;
      }
      const record = await this.base("Intelligence Reports").update(reportId, fields);
      console.log(`\u2705 Updated Intelligence Report: ${reportId}`);
      return this.mapAirtableRecordToIntelligenceReport(record);
    } catch (error) {
      console.error(`Error updating Intelligence Report ${reportId}:`, error.message);
      throw error;
    }
  }
  async attachIntelligenceReportFile(reportId, fileUrl) {
    try {
      await this.base("Intelligence Reports").update(reportId, {
        "Intelligence Report": [{ url: fileUrl }]
      });
      console.log(`\u2705 Attached report file to Intelligence Report: ${reportId}`);
    } catch (error) {
      console.error(`Error attaching file to Intelligence Report ${reportId}:`, error.message);
      throw error;
    }
  }
  async getVisitsForAccounts(accountIds) {
    if (!accountIds || accountIds.length === 0) {
      return [];
    }
    try {
      const allVisits = [];
      const accountFormulas = accountIds.map((id) => `FIND('${id}', ARRAYJOIN({Account}))`);
      const filterFormula = `OR(${accountFormulas.join(", ")})`;
      const records = await this.base("Visits").select({
        filterByFormula: filterFormula,
        sort: [{ field: "Visit Date", direction: "desc" }]
      }).all();
      for (const record of records) {
        const visit = await this.mapAirtableRecordToVisit(record);
        allVisits.push(visit);
      }
      return allVisits;
    } catch (error) {
      console.error("Error fetching visits for accounts:", error.message);
      return [];
    }
  }
  async getRecommendationsForVisits(visitIds) {
    if (!visitIds || visitIds.length === 0) {
      return [];
    }
    try {
      const allRecs = [];
      for (const visitId of visitIds) {
        const recs = await this.getPitchRecommendationsByVisit(visitId);
        allRecs.push(...recs);
      }
      return allRecs;
    } catch (error) {
      console.error("Error fetching recommendations for visits:", error.message);
      return [];
    }
  }
  mapAirtableRecordToIntelligenceReport(record) {
    const fields = record.fields;
    const companyLinks = fields["Companies"];
    const companyId = Array.isArray(companyLinks) && companyLinks.length > 0 ? companyLinks[0] : null;
    const userLinks = fields["Users for Report"];
    const userIds = Array.isArray(userLinks) ? userLinks : [];
    const accountLinks = fields["Accounts"];
    const accountIds = Array.isArray(accountLinks) ? accountLinks : [];
    const usageLinks = fields["Usage"];
    const usageId = Array.isArray(usageLinks) && usageLinks.length > 0 ? usageLinks[0] : null;
    const attachments = fields["Intelligence Report"];
    const reportUrl = Array.isArray(attachments) && attachments.length > 0 ? attachments[0].url : null;
    return {
      id: record.id,
      name: fields["Name"] || "",
      companyId,
      userIds,
      accountIds,
      summary: fields["Summary"] || null,
      reportUrl,
      produced: fields["Produced"] ? new Date(fields["Produced"]) : null,
      rawSystemData: fields["Raw System Data"] || null,
      produceReport: fields["Produce Report"] === true,
      usageId
    };
  }
  // Admin Messages - fetches messages from "Messages" table in Airtable
  async getAdminMessages(options) {
    try {
      const messages = [];
      const now = /* @__PURE__ */ new Date();
      await this.base("Messages").select({
        view: "Grid view",
        filterByFormula: `OR({Target Type} = 'all', {Target Type} = '')`
      }).eachPage((records, fetchNextPage) => {
        for (const record of records) {
          const fields = record.fields;
          const expiresAt = fields["Expires At"] ? new Date(fields["Expires At"]) : null;
          if (expiresAt && expiresAt < now) {
            continue;
          }
          const targetType = (fields["Target Type"] || "all").toLowerCase();
          const targetCompanyLinks = fields["Target Company"];
          const targetCompanyId = Array.isArray(targetCompanyLinks) && targetCompanyLinks.length > 0 ? targetCompanyLinks[0] : null;
          const targetUserLinks = fields["Target User"];
          const targetUserId = Array.isArray(targetUserLinks) && targetUserLinks.length > 0 ? targetUserLinks[0] : null;
          if (targetType === "company" && options.companyId) {
            if (targetCompanyId !== options.companyId) {
              continue;
            }
          } else if (targetType === "user" && options.userId) {
            if (targetUserId !== options.userId) {
              continue;
            }
          } else if (targetType !== "all" && targetType !== "") {
            if (targetType === "company" && !options.companyId) continue;
            if (targetType === "user" && !options.userId) continue;
          }
          const message = {
            id: record.id,
            title: fields["Title"] || "Message",
            content: fields["Content"] || "",
            linkUrl: fields["Link URL"] || null,
            linkText: fields["Link Text"] || null,
            priority: (fields["Priority"] || "normal").toLowerCase(),
            targetType,
            targetCompanyId,
            targetUserId,
            expiresAt,
            createdAt: fields["Created"] ? new Date(fields["Created"]) : /* @__PURE__ */ new Date()
          };
          messages.push(message);
        }
        fetchNextPage();
      });
      const priorityOrder = { high: 0, normal: 1, low: 2 };
      messages.sort((a, b) => {
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return b.createdAt.getTime() - a.createdAt.getTime();
      });
      return messages;
    } catch (error) {
      if (error.message?.includes("Could not find table") || error.statusCode === 404) {
        console.log("Messages table not found in Airtable - admin messages feature not configured");
        return [];
      }
      console.error("Error fetching admin messages:", error.message);
      return [];
    }
  }
  // User Messages - fetch messages sent BY a specific user (outbox)
  async getUserMessages(userId) {
    try {
      const messages = [];
      await this.base("User Messages").select({
        view: "Grid view",
        filterByFormula: `FIND("${userId}", ARRAYJOIN({User}))`,
        sort: [{ field: "Created", direction: "desc" }]
      }).eachPage((records, fetchNextPage) => {
        for (const record of records) {
          const fields = record.fields;
          const userLinks = fields["User"];
          const msgUserId = Array.isArray(userLinks) && userLinks.length > 0 ? userLinks[0] : null;
          const companyLinks = fields["Company"];
          const companyId = Array.isArray(companyLinks) && companyLinks.length > 0 ? companyLinks[0] : null;
          const targetUserLinks = fields["Target User"];
          const targetUserId = Array.isArray(targetUserLinks) && targetUserLinks.length > 0 ? targetUserLinks[0] : null;
          const message = {
            id: record.id,
            content: fields["Message"] || "",
            userId: msgUserId || userId,
            userName: fields["User Name"] || null,
            companyId,
            companyName: fields["Company Name"] || null,
            targetUserId,
            targetUserName: fields["Target User Name"] || null,
            createdAt: fields["Created"] ? new Date(fields["Created"]) : /* @__PURE__ */ new Date(),
            isRead: fields["Read"] === true
          };
          messages.push(message);
        }
        fetchNextPage();
      });
      return messages;
    } catch (error) {
      if (error.message?.includes("Could not find table") || error.statusCode === 404) {
        console.log("User Messages table not found in Airtable - user messaging feature not configured");
        return [];
      }
      console.error("Error fetching user messages:", error.message);
      return [];
    }
  }
  // User Messages - fetch messages sent TO a specific user (inbox/notifications)
  // Airtable schema: Message (long text), Title (single line), Users (linked to Users table - target recipient),
  // User Name (single line - sender name), Company (linked), Read (checkbox), Created (date)
  async getMessagesForUser(userId, companyId) {
    if (!companyId) {
      const error = new Error("SECURITY: companyId is required for getMessagesForUser - multi-tenant isolation violation");
      console.error(`[User Messages]`, error.message);
      throw error;
    }
    if (!userId) {
      const error = new Error("SECURITY: userId is required for getMessagesForUser");
      console.error(`[User Messages]`, error.message);
      throw error;
    }
    try {
      const messages = [];
      console.log(`[User Messages] Fetching messages for user: ${userId}, company: ${companyId}`);
      const validateAirtableId = (value, fieldName) => {
        if (!value || typeof value !== "string") {
          throw new Error(`SECURITY: ${fieldName} is required`);
        }
        if (!/^rec[a-zA-Z0-9]{10,20}$/.test(value)) {
          console.error(`[User Messages] SECURITY: Invalid ${fieldName} format: ${value}`);
          throw new Error(`SECURITY: Invalid ${fieldName} format - must be valid Airtable record ID`);
        }
        return value;
      };
      const safeUserId = validateAirtableId(userId, "userId");
      const safeCompanyId = validateAirtableId(companyId, "companyId");
      const filterFormula = `AND(LEN(ARRAYJOIN({Company})) > 0, FIND("${safeCompanyId}", ARRAYJOIN({Company})), FIND("${safeUserId}", ARRAYJOIN({Users})))`;
      console.log(`[User Messages] Using filter formula: ${filterFormula}`);
      await this.base("User Messages").select({
        view: "Grid view",
        filterByFormula: filterFormula,
        sort: [{ field: "Created", direction: "desc" }]
      }).eachPage((records, fetchNextPage) => {
        console.log(`[User Messages] Found ${records.length} filtered records matching user and company`);
        for (const record of records) {
          const fields = record.fields;
          const userLinks = fields["Users"];
          const linkedUserIds = Array.isArray(userLinks) ? userLinks : [];
          if (messages.length === 0 && records.length > 0) {
            console.log(`[User Messages] Sample record fields:`, Object.keys(fields));
            console.log(`[User Messages] Users field value:`, userLinks);
            console.log(`[User Messages] Looking for userId:`, userId);
          }
          if (!linkedUserIds.includes(userId)) {
            continue;
          }
          const companyLinks = fields["Company"];
          const msgCompanyId = Array.isArray(companyLinks) && companyLinks.length > 0 ? companyLinks[0] : null;
          if (!msgCompanyId || msgCompanyId !== companyId) {
            if (!msgCompanyId) {
              console.log(`[User Messages] Skipping message ${record.id} - no company assigned`);
            } else {
              console.log(`[User Messages] Skipping message - company mismatch: ${msgCompanyId} !== ${companyId}`);
            }
            continue;
          }
          const message = {
            id: record.id,
            content: fields["Message"] || "",
            userId: "",
            // Sender ID not stored separately - admin sent via Softr
            userName: fields["Title"] || fields["User Name"] || "Admin",
            // Title field is the message title
            companyId: msgCompanyId,
            companyName: null,
            // Not stored separately
            targetUserId: userId,
            targetUserName: null,
            createdAt: fields["Created"] ? new Date(fields["Created"]) : /* @__PURE__ */ new Date(),
            isRead: fields["Read"] === true
          };
          messages.push(message);
        }
        fetchNextPage();
      });
      return messages;
    } catch (error) {
      if (error.message?.includes("Could not find table") || error.statusCode === 404) {
        console.log("User Messages table not found in Airtable - user messaging feature not configured");
        return [];
      }
      console.error("Error fetching messages for user:", error.message);
      return [];
    }
  }
  // Create a new user message in Airtable
  async createUserMessage(message) {
    try {
      const fields = {
        "Message": message.content,
        "User Name": message.userName || "",
        "Company Name": message.companyName || ""
      };
      if (message.userId) {
        fields["User"] = [message.userId];
      }
      if (message.companyId) {
        fields["Company"] = [message.companyId];
      }
      if (message.targetUserId) {
        fields["Target User"] = [message.targetUserId];
        fields["Target User Name"] = message.targetUserName || "";
      }
      const record = await this.base("User Messages").create(fields);
      return {
        id: record.id,
        content: message.content,
        userId: message.userId,
        userName: message.userName,
        companyId: message.companyId,
        companyName: message.companyName,
        targetUserId: message.targetUserId || null,
        targetUserName: message.targetUserName || null,
        createdAt: /* @__PURE__ */ new Date(),
        isRead: false
      };
    } catch (error) {
      console.error("Error creating user message:", error.message);
      throw new Error("Failed to send message");
    }
  }
  // Get teammates (users in the same company) for messaging
  async getTeammates(companyId, excludeUserId) {
    try {
      const teammates = [];
      await this.base("Users").select({
        view: "Grid view",
        filterByFormula: `FIND("${companyId}", ARRAYJOIN({Company}))`
      }).eachPage((records, fetchNextPage) => {
        for (const record of records) {
          if (excludeUserId && record.id === excludeUserId) {
            continue;
          }
          const fields = record.fields;
          teammates.push({
            id: record.id,
            name: fields["Name"] || fields["Email"] || "Unknown",
            email: fields["Email"] || ""
          });
        }
        fetchNextPage();
      });
      teammates.sort((a, b) => a.name.localeCompare(b.name));
      return teammates;
    } catch (error) {
      console.error("Error fetching teammates:", error.message);
      return [];
    }
  }
};
var storage2 = new AirtableStorage();

// server/routes.ts
init_ai();
import multer from "multer";
import path from "path";
import fs from "fs";

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(),
  companyId: text("company_id"),
  // Airtable linked record ID to Companies table
  active: integer("active").notNull().default(1),
  canAccessApp: integer("can_access_app").notNull().default(1)
  // Checkbox field from Airtable "Can Access App?"
});
var accounts = pgTable("accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(),
  website: text("website"),
  instagram: text("instagram"),
  facebook: text("facebook"),
  zone: text("zone"),
  // Geographic zone (e.g., "South FL", "Central FL")
  lastVisit: timestamp("last_visit"),
  createdAt: timestamp("created_at"),
  // Airtable "Created" automatic field
  updatedAt: timestamp("updated_at"),
  // Airtable "Last Modified" automatic field
  companyId: text("company_id"),
  // Airtable linked record ID to Companies table
  userId: text("user_id"),
  // Airtable linked record ID to Users table (sales rep)
  // Google Places API Data - captured on account creation for AI reports
  googlePlaceId: text("google_place_id"),
  // Unique Google Place ID for duplicate prevention
  googleMapsUrl: text("google_maps_url"),
  // Direct link to Google Maps
  // Address Components
  formattedAddress: text("formatted_address"),
  // Full address string
  streetAddress: text("street_address"),
  city: text("city"),
  state: text("state"),
  zipCode: text("zip_code"),
  country: text("country"),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  // Contact & Hours
  phone: text("phone"),
  businessHours: text("business_hours"),
  // JSON string of hours per day
  // Business Info
  googleRating: decimal("google_rating", { precision: 2, scale: 1 }),
  // e.g., 4.5
  googleReviewCount: integer("google_review_count"),
  priceLevel: integer("price_level"),
  // 1-4 scale from Google
  businessStatus: text("business_status"),
  // OPERATIONAL, CLOSED_TEMPORARILY, CLOSED_PERMANENTLY
  // Categories & Photos
  googleTypes: text("google_types"),
  // JSON array of Google place types (bar, restaurant, etc.)
  googlePhotos: text("google_photos"),
  // JSON array of photo references/URLs
  // Account Media (user uploads)
  mediaUrls: text("media_urls"),
  // JSON array of uploaded media URLs for reports
  // Social Media Intelligence (auto-scraped)
  tiktok: text("tiktok"),
  // TikTok handle
  twitter: text("twitter"),
  // Twitter/X handle
  youtube: text("youtube"),
  // YouTube channel
  yelp: text("yelp"),
  // Yelp business ID
  socialIntelligence: text("social_intelligence"),
  // JSON of scraped social data
  socialScrapedAt: timestamp("social_scraped_at")
  // When social data was last scraped
});
var companyDocuments = pgTable("company_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  category: text("category").notNull(),
  filename: text("filename").notNull(),
  companyId: text("company_id"),
  // Airtable linked record ID to Companies table
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  isSecret: integer("is_secret").notNull().default(0),
  // 1 if document is secret (admin only)
  visibleToReps: integer("visible_to_reps").notNull().default(0),
  // 1 if visible to reps (checkbox in Airtable)
  documentUrl: text("document_url")
  // URL to the document attachment in Airtable
});
var visits = pgTable("visits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  accountId: varchar("account_id").notNull().references(() => accounts.id),
  accountName: text("account_name").notNull(),
  companyId: text("company_id"),
  // Airtable linked record ID to Companies table
  userId: text("user_id"),
  // Airtable linked record ID to Users table (sales rep)
  foodMenuFilename: text("food_menu_filename"),
  cocktailMenuFilename: text("cocktail_menu_filename"),
  additionalDocsFilename: text("additional_docs_filename"),
  menuUrls: text("menu_urls"),
  // JSON array of uploaded menu file URLs
  pitchSummary: text("pitch_summary"),
  barscanAnalysis: text("barscan_analysis"),
  // Stores complete BARSCAN JSON analysis (legacy)
  meetingNotes: text("meeting_notes"),
  // Sales rep's notes from the meeting
  actionReport: text("action_report"),
  // AI-generated action report JSON
  isCompleted: integer("is_completed").notNull().default(0),
  // 1 if visit is completed (locked)
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
  // Airtable "Last Modified Time" field
});
var ReportType = {
  OVERVIEW: "overview",
  ANALYSIS: "analysis",
  TACTICS: "tactics",
  WINE: "wine",
  PREPARATION: "preparation",
  BRAND_SPOTLIGHT: "brand-spotlight"
};
var ReportStatus = {
  PENDING: "pending",
  GENERATING: "generating",
  COMPLETED: "completed",
  ERROR: "error"
};
var actionItems = pgTable("action_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitId: varchar("visit_id").notNull().references(() => visits.id),
  accountId: varchar("account_id").notNull().references(() => accounts.id),
  userId: text("user_id"),
  // Airtable linked record ID to Users table (sales rep)
  companyId: text("company_id"),
  // Airtable linked record ID to Companies table
  name: text("name"),
  // AI-generated short title (3-6 words)
  description: text("description").notNull(),
  status: text("status").notNull().default("open"),
  // 'open' or 'complete'
  dueDate: timestamp("due_date"),
  createdAt: timestamp("created_at").notNull().defaultNow()
});
var pitchRecommendations = pgTable("pitch_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitId: varchar("visit_id").notNull().references(() => visits.id),
  productName: text("product_name").notNull(),
  category: text("category").notNull(),
  keyPoints: text("key_points").array().notNull(),
  pairingSuggestions: text("pairing_suggestions").array().notNull(),
  insights: text("insights").array()
});
var pourCostAnalysis = pgTable("pour_cost_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitId: varchar("visit_id").notNull().references(() => visits.id),
  spiritName: text("spirit_name").notNull(),
  wholesalePrice: decimal("wholesale_price", { precision: 10, scale: 2 }).notNull(),
  cocktailName: text("cocktail_name").notNull(),
  cocktailPrice: decimal("cocktail_price", { precision: 10, scale: 2 }).notNull(),
  pourSize: decimal("pour_size", { precision: 4, scale: 2 }).notNull(),
  pourCost: decimal("pour_cost", { precision: 10, scale: 2 }).notNull(),
  pourCostPercentage: decimal("pour_cost_percentage", { precision: 5, scale: 2 }).notNull(),
  status: text("status").notNull()
});
var insertUserSchema = createInsertSchema(users).omit({ id: true });
var insertAccountSchema = createInsertSchema(accounts).omit({ id: true, lastVisit: true });
var insertCompanyDocumentSchema = createInsertSchema(companyDocuments).omit({ id: true, uploadedAt: true });
var insertVisitSchema = createInsertSchema(visits).omit({ id: true, createdAt: true });
var insertPitchRecommendationSchema = createInsertSchema(pitchRecommendations).omit({ id: true });
var insertPourCostAnalysisSchema = createInsertSchema(pourCostAnalysis).omit({ id: true });
var insertActionItemSchema = createInsertSchema(actionItems).omit({ id: true, createdAt: true });
var PriorityLevel = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  DISTRIBUTOR_PRIORITY_PUSH: "Distributor Priority Push"
};
var PriorityScore = {
  [PriorityLevel.LOW]: 1,
  [PriorityLevel.MEDIUM]: 2,
  [PriorityLevel.HIGH]: 3,
  [PriorityLevel.DISTRIBUTOR_PRIORITY_PUSH]: 4
};
var insertBugReportSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  description: z.string().min(1, "Description is required").max(5e3, "Description too long"),
  category: z.enum(["Login", "Menu Upload", "AI Analysis", "Report Generation", "Billing", "Users", "Brands", "Dashboard", "Other"]),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).optional().default("Medium")
});

// server/usage-tracking.ts
import Airtable2 from "airtable";
var AIRTABLE_PAT = process.env.AIRTABLE_PAT;
var AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID;
var airtable = new Airtable2({ apiKey: AIRTABLE_PAT });
var base = airtable.base(AIRTABLE_BASE_ID);
async function trackUsage(usage) {
  console.log(`\u{1F4CA} [USAGE] Attempting to track usage:`);
  console.log(`\u{1F4CA} [USAGE]   - companyId: ${usage.companyId}`);
  console.log(`\u{1F4CA} [USAGE]   - userId: ${usage.userId}`);
  console.log(`\u{1F4CA} [USAGE]   - actionType: ${usage.actionType}`);
  console.log(`\u{1F4CA} [USAGE]   - creditsUsed: ${usage.creditsUsed}`);
  if (!usage.companyId) {
    console.error("\u274C [USAGE] Missing companyId - cannot track usage");
    throw new Error("Missing companyId for usage tracking");
  }
  if (!usage.userId) {
    console.error("\u274C [USAGE] Missing userId - cannot track usage");
    throw new Error("Missing userId for usage tracking");
  }
  try {
    const fields = {
      "Companies": [usage.companyId],
      "Users": [usage.userId],
      "Action Type": usage.actionType,
      "Credits Used": usage.creditsUsed
    };
    console.log(`\u{1F4CA} [USAGE] Creating Airtable record with fields:`, JSON.stringify(fields, null, 2));
    const record = await base("Usage").create(fields);
    console.log(`\u2705 [USAGE] Record created successfully!`);
    console.log(`\u2705 [USAGE]   - Record ID: ${record.id}`);
    console.log(`\u2705 [USAGE]   - Action: ${usage.actionType}`);
    console.log(`\u2705 [USAGE]   - Credits: ${usage.creditsUsed}`);
  } catch (error) {
    console.error("\u274C [USAGE] Error creating usage record:");
    console.error("\u274C [USAGE]   - Message:", error.message);
    console.error("\u274C [USAGE]   - Status:", error.statusCode || "N/A");
    if (error.error) {
      console.error("\u274C [USAGE]   - Airtable error:", JSON.stringify(error.error, null, 2));
    }
    throw error;
  }
}
async function deductCredits(companyId, credits = 1) {
  try {
    const record = await base("Companies").find(companyId);
    const currentCredits = Number(record.fields["Credits Remaining"] || 0);
    if (currentCredits < credits) {
      return {
        success: false,
        remainingCredits: currentCredits,
        error: `Insufficient credits. You have ${currentCredits} credit(s) remaining but need ${credits}.`
      };
    }
    const newCredits = currentCredits - credits;
    await base("Companies").update(companyId, {
      "Credits Remaining": newCredits
    });
    console.log(`\u2705 Deducted ${credits} credit(s) from company ${companyId}. Remaining: ${newCredits}`);
    return {
      success: true,
      remainingCredits: newCredits
    };
  } catch (error) {
    console.error("\u274C Error deducting credits:", error.message);
    return {
      success: false,
      remainingCredits: 0,
      error: `Failed to deduct credits: ${error.message}`
    };
  }
}
async function checkCredits(companyId) {
  try {
    const record = await base("Companies").find(companyId);
    const currentCredits = Number(record.fields["Credits Remaining"] || 0);
    return {
      hasCredits: currentCredits > 0,
      remainingCredits: currentCredits
    };
  } catch (error) {
    console.error("\u274C Error checking credits:", error.message);
    return {
      hasCredits: false,
      remainingCredits: 0
    };
  }
}
async function trackReportGenerated(companyId, userId, accountName, reportId) {
  const creditResult = await deductCredits(companyId, 1);
  if (!creditResult.success) {
    return creditResult;
  }
  try {
    await trackUsage({
      companyId,
      userId,
      actionType: "Report Generated",
      creditsUsed: 1,
      accountName,
      reportId
    });
    return creditResult;
  } catch (error) {
    console.error("Usage tracking failed but credit was deducted:", error.message);
    return creditResult;
  }
}

// server/routes.ts
init_objectStorage();

// server/reportGenerator.ts
function escapeHtml(text2) {
  if (!text2) return "";
  if (typeof text2 === "object") {
    try {
      return escapeHtml(JSON.stringify(text2));
    } catch {
      return "";
    }
  }
  if (typeof text2 !== "string") {
    return escapeHtml(String(text2));
  }
  return text2.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function formatDate(dateString) {
  if (!dateString) return (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
  try {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  } catch {
    return dateString;
  }
}
var baseStyles = `
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #1a1a2e;
      background: #f8f9fa;
      padding: 20px;
    }
    .report-container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .report-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .report-header h1 {
      font-size: 28px;
      margin-bottom: 8px;
    }
    .report-header .subtitle {
      opacity: 0.9;
      font-size: 16px;
    }
    .report-header .date {
      margin-top: 12px;
      font-size: 14px;
      opacity: 0.8;
    }
    .section {
      padding: 24px 30px;
      border-bottom: 1px solid #eee;
    }
    .section:last-child {
      border-bottom: none;
    }
    .section-title {
      font-size: 18px;
      font-weight: 600;
      color: #667eea;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .section-title::before {
      content: '';
      width: 4px;
      height: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 2px;
    }
    .snapshot-box {
      background: #f0f4ff;
      border-left: 4px solid #667eea;
      padding: 16px;
      border-radius: 0 8px 8px 0;
      font-style: italic;
      color: #444;
    }
    .profile-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 16px;
    }
    .profile-item {
      background: #fafafa;
      padding: 12px;
      border-radius: 8px;
    }
    .profile-item label {
      font-size: 12px;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: block;
      margin-bottom: 4px;
    }
    .profile-item value {
      font-weight: 500;
      color: #333;
    }
    .product-card {
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
    }
    .product-card h4 {
      color: #667eea;
      margin-bottom: 8px;
    }
    .product-card .category {
      display: inline-block;
      background: #667eea;
      color: white;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 12px;
      margin-bottom: 8px;
    }
    .product-card p {
      color: #555;
      font-size: 14px;
      margin-bottom: 6px;
    }
    .cocktail-card {
      background: linear-gradient(135deg, #fff5f5 0%, #fff 100%);
      border: 1px solid #fed7d7;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
    }
    .cocktail-card h4 {
      color: #c53030;
      margin-bottom: 12px;
    }
    .cocktail-details {
      font-size: 14px;
      color: #555;
    }
    .cocktail-details strong {
      color: #333;
    }
    .brand-spotlight-item {
      background: #fffbeb;
      border: 1px solid #fbbf24;
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 12px;
    }
    .brand-spotlight-item h4 {
      color: #b45309;
      margin-bottom: 8px;
    }
    .incentive-badge {
      display: inline-block;
      background: #10b981;
      color: white;
      padding: 4px 12px;
      border-radius: 16px;
      font-size: 13px;
      margin: 4px 4px 4px 0;
    }
    .list-item {
      padding: 8px 0;
      border-bottom: 1px dashed #eee;
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }
    .list-item:last-child {
      border-bottom: none;
    }
    .list-item::before {
      content: '\u2022';
      color: #667eea;
      font-weight: bold;
    }
    .score-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      font-size: 24px;
      font-weight: bold;
    }
    .priority-high {
      color: #dc2626;
      font-weight: 600;
    }
    .priority-medium {
      color: #f59e0b;
      font-weight: 600;
    }
    .priority-low {
      color: #10b981;
      font-weight: 600;
    }
    .action-item {
      background: #f8fafc;
      border-left: 4px solid #667eea;
      padding: 12px;
      margin-bottom: 8px;
      border-radius: 0 8px 8px 0;
    }
    .action-item.high {
      border-left-color: #dc2626;
    }
    .action-item.medium {
      border-left-color: #f59e0b;
    }
    .action-item.low {
      border-left-color: #10b981;
    }
    .footer {
      background: #f8f9fa;
      padding: 20px 30px;
      text-align: center;
      font-size: 12px;
      color: #666;
    }
    .footer img {
      height: 24px;
      margin-bottom: 8px;
    }
    @media print {
      body {
        background: white;
        padding: 0;
      }
      .report-container {
        box-shadow: none;
      }
    }
  </style>
`;
function generateInitialReportHTML(analysis, accountName) {
  const reportDate = formatDate(analysis.metadata?.createdAt);
  const reportId = analysis.metadata?.reportId || `RPT-${Date.now()}`;
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>BARSCAN Report - ${escapeHtml(accountName)}</title>
  ${baseStyles}
</head>
<body>
  <div class="report-container">
    <div class="report-header">
      <h1>BARSCAN Initial Report</h1>
      <div class="subtitle">${escapeHtml(accountName)}</div>
      <div class="date">Generated: ${reportDate} | Report ID: ${escapeHtml(reportId)}</div>
    </div>
`;
  if (analysis.accountSnapshot) {
    html += `
    <div class="section">
      <h2 class="section-title">Account Snapshot</h2>
      <div class="snapshot-box">${escapeHtml(analysis.accountSnapshot)}</div>
    </div>
`;
  }
  if (analysis.accountProfile) {
    const profile = analysis.accountProfile;
    html += `
    <div class="section">
      <h2 class="section-title">Account Profile</h2>
      <div class="profile-grid">
        ${profile.conceptClassification ? `<div class="profile-item"><label>Concept</label><value>${escapeHtml(profile.conceptClassification)}</value></div>` : ""}
        ${profile.priceLevel ? `<div class="profile-item"><label>Price Level</label><value>${escapeHtml(profile.priceLevel)}</value></div>` : ""}
        ${profile.decisionMakers ? `<div class="profile-item"><label>Decision Makers</label><value>${escapeHtml(profile.decisionMakers)}</value></div>` : ""}
        ${profile.bestTimeToVisit ? `<div class="profile-item"><label>Best Time to Visit</label><value>${escapeHtml(profile.bestTimeToVisit)}</value></div>` : ""}
      </div>
      ${profile.beverageProgramStrengths && profile.beverageProgramStrengths.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Beverage Program Strengths:</strong>
          ${profile.beverageProgramStrengths.map((s) => `<div class="list-item">${escapeHtml(s)}</div>`).join("")}
        </div>
      ` : ""}
      ${profile.keyOpportunities && profile.keyOpportunities.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Key Opportunities:</strong>
          ${profile.keyOpportunities.map((o) => `<div class="list-item">${escapeHtml(o)}</div>`).join("")}
        </div>
      ` : ""}
    </div>
`;
  }
  if (analysis.recommendedProducts && analysis.recommendedProducts.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Recommended Products</h2>
      ${analysis.recommendedProducts.map((product) => `
        <div class="product-card">
          <span class="category">${escapeHtml(product.category)}</span>
          <h4>${escapeHtml(product.productName)}</h4>
          ${product.whyRecommend ? `<p><strong>Why:</strong> ${escapeHtml(product.whyRecommend)}</p>` : ""}
          ${product.suggestedPosition ? `<p><strong>Position:</strong> ${escapeHtml(product.suggestedPosition)}</p>` : ""}
          ${product.pricingGuidance ? `<p><strong>Pricing:</strong> ${escapeHtml(product.pricingGuidance)}</p>` : ""}
        </div>
      `).join("")}
    </div>
`;
  }
  if (analysis.pourCostAnalysis) {
    const pour = analysis.pourCostAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Pour Cost Analysis</h2>
      <div class="profile-grid">
        ${pour.spiritCategory ? `<div class="profile-item"><label>Category</label><value>${escapeHtml(pour.spiritCategory)}</value></div>` : ""}
        ${pour.currentBrand ? `<div class="profile-item"><label>Current Brand</label><value>${escapeHtml(pour.currentBrand)}</value></div>` : ""}
        ${pour.suggestedBrand ? `<div class="profile-item"><label>Suggested Brand</label><value>${escapeHtml(pour.suggestedBrand)}</value></div>` : ""}
        ${pour.pourCostPercentage ? `<div class="profile-item"><label>Pour Cost %</label><value>${pour.pourCostPercentage}%</value></div>` : ""}
      </div>
      ${pour.potentialSavings ? `<p style="margin-top: 12px;"><strong>Potential Savings:</strong> ${escapeHtml(pour.potentialSavings)}</p>` : ""}
      ${pour.recommendations && pour.recommendations.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Recommendations:</strong>
          ${pour.recommendations.map((r) => `<div class="list-item">${escapeHtml(r)}</div>`).join("")}
        </div>
      ` : ""}
    </div>
`;
  }
  if (analysis.customCocktails && analysis.customCocktails.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Custom Cocktail Suggestions</h2>
      ${analysis.customCocktails.map((cocktail) => `
        <div class="cocktail-card">
          <h4>${escapeHtml(cocktail.name)}</h4>
          <div class="cocktail-details">
            ${cocktail.ingredients && cocktail.ingredients.length > 0 ? `<p><strong>Ingredients:</strong> ${cocktail.ingredients.map((i) => escapeHtml(i)).join(", ")}</p>` : ""}
            ${cocktail.method ? `<p><strong>Method:</strong> ${escapeHtml(cocktail.method)}</p>` : ""}
            ${cocktail.glassware ? `<p><strong>Glassware:</strong> ${escapeHtml(cocktail.glassware)}</p>` : ""}
            ${cocktail.garnish ? `<p><strong>Garnish:</strong> ${escapeHtml(cocktail.garnish)}</p>` : ""}
            ${cocktail.suggestedPrice ? `<p><strong>Suggested Price:</strong> ${escapeHtml(cocktail.suggestedPrice)}</p>` : ""}
          </div>
        </div>
      `).join("")}
    </div>
`;
  }
  if (analysis.brandSpotlightByCategory || analysis.brandSpotlight) {
    const spotlight = analysis.brandSpotlightByCategory || analysis.brandSpotlight;
    const categories = ["spirits", "wine", "beer", "rtd", "na"];
    const categoryLabels = {
      spirits: "Spirits",
      wine: "Wine",
      beer: "Beer",
      rtd: "Ready-to-Drink",
      na: "Non-Alcoholic"
    };
    const blankMessage = spotlight?.blankMessage;
    const allEmpty = categories.every((cat) => {
      const items = spotlight?.[cat];
      return !items || items === "NO BRAND SPONSORED" || Array.isArray(items) && items.length === 0;
    });
    if (blankMessage || allEmpty) {
      html += `
    <div class="section">
      <h2 class="section-title">Brand Spotlight</h2>
      <div class="snapshot-box" style="text-align: center; padding: 30px; background: #f8f9fa; border-radius: 8px;">
        <p style="font-size: 16px; color: #666; margin: 0;">
          ${escapeHtml(blankMessage || "We're currently working with your company to bring incentives and promotions here. We'll keep you updated!")}
        </p>
      </div>
    </div>
`;
    } else {
      for (const cat of categories) {
        const items = spotlight?.[cat];
        if (items && items !== "NO BRAND SPONSORED" && Array.isArray(items) && items.length > 0) {
          html += `
    <div class="section">
      <h2 class="section-title">Brand Spotlight: ${categoryLabels[cat]}</h2>
      ${items.map((item) => `
        <div class="brand-spotlight-item" style="background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
          <h4 style="margin: 0 0 12px 0; color: #333;">${escapeHtml(item.brandName || "")}</h4>
          ${item.overview ? `<p style="margin: 8px 0;">${escapeHtml(item.overview)}</p>` : ""}
          ${item.venueFit || item.accountFit ? `
            <div style="background: #f0f7ff; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #1a73e8;">Why This Brand Fits:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.venueFit || item.accountFit)}</p>
            </div>
          ` : ""}
          ${item.menuImprovement ? `
            <div style="background: #f0fff4; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #0d8a4a;">How It Improves the Menu:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.menuImprovement)}</p>
            </div>
          ` : ""}
          ${item.productCatalog && item.productCatalog.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Recommended Products:</strong>
              <ul style="margin: 4px 0; padding-left: 20px;">
                ${item.productCatalog.map((p) => `<li>${escapeHtml(p.name || p)}${p.price ? ` - ${escapeHtml(p.price)}` : ""}</li>`).join("")}
              </ul>
            </div>
          ` : ""}
          ${item.menuPairings && item.menuPairings.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Menu Pairings:</strong>
              <p style="margin: 4px 0;">${item.menuPairings.map((p) => escapeHtml(typeof p === "string" ? p : p.menuItem || "")).join(", ")}</p>
            </div>
          ` : ""}
          ${item.pitchStrategy ? `
            <div style="background: #fff8e6; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #b8860b;">Pitch Strategy:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.pitchStrategy)}</p>
            </div>
          ` : ""}
        </div>
      `).join("")}
    </div>
`;
        }
      }
    }
  }
  if (analysis.incentives && analysis.incentives.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Active Incentives</h2>
      <div>
        ${analysis.incentives.map((inc) => `
          <span class="incentive-badge">${escapeHtml(inc.brandName || "")} - ${escapeHtml(inc.name)}</span>
        `).join("")}
      </div>
    </div>
`;
  }
  if (analysis.shareableSummary) {
    html += `
    <div class="section">
      <h2 class="section-title">Shareable Summary</h2>
      <div class="snapshot-box">${escapeHtml(analysis.shareableSummary)}</div>
    </div>
`;
  }
  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality App</p>
      <p>${reportDate}</p>
    </div>
  </div>
</body>
</html>`;
  return html;
}
function generateActionReportHTML(actionReport, accountName) {
  const reportDate = formatDate(actionReport.metadata?.createdAt);
  const meetingDate = formatDate(actionReport.metadata?.meetingDate);
  const reportId = actionReport.metadata?.reportId || `ACT-${Date.now()}`;
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Action Report - ${escapeHtml(accountName)}</title>
  ${baseStyles}
</head>
<body>
  <div class="report-container">
    <div class="report-header" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%);">
      <h1>Action Report</h1>
      <div class="subtitle">${escapeHtml(accountName)}</div>
      <div class="date">Meeting: ${meetingDate} | Report ID: ${escapeHtml(reportId)}</div>
    </div>
`;
  if (actionReport.overallMeetingScore !== void 0) {
    html += `
    <div class="section" style="text-align: center;">
      <div class="score-badge">${actionReport.overallMeetingScore}/10</div>
      <p style="margin-top: 8px; color: #666;">Meeting Score</p>
    </div>
`;
  }
  if (actionReport.meetingSummary) {
    html += `
    <div class="section">
      <h2 class="section-title">Meeting Summary</h2>
      <div class="snapshot-box">${escapeHtml(actionReport.meetingSummary)}</div>
    </div>
`;
  }
  if (actionReport.keyOutcomes && actionReport.keyOutcomes.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Key Outcomes</h2>
      ${actionReport.keyOutcomes.map((outcome) => `<div class="list-item">${escapeHtml(outcome)}</div>`).join("")}
    </div>
`;
  }
  if (actionReport.actionItems && actionReport.actionItems.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Action Items</h2>
      ${actionReport.actionItems.map((item) => `
        <div class="action-item ${item.priority?.toLowerCase() || ""}">
          <p><strong>${escapeHtml(item.description)}</strong></p>
          <p style="font-size: 13px; color: #666;">
            ${item.priority ? `<span class="priority-${item.priority.toLowerCase()}">${item.priority.toUpperCase()}</span>` : ""}
            ${item.dueDate ? ` | Due: ${formatDate(item.dueDate)}` : ""}
          </p>
        </div>
      `).join("")}
    </div>
`;
  }
  if (actionReport.comparedToPlan) {
    const plan = actionReport.comparedToPlan;
    html += `
    <div class="section">
      <h2 class="section-title">Compared to Plan</h2>
      ${plan.productsPresented && plan.productsPresented.length > 0 ? `
        <p><strong>Products Presented:</strong> ${plan.productsPresented.map((p) => escapeHtml(p)).join(", ")}</p>
      ` : ""}
      ${plan.reactionSummary ? `<p style="margin-top: 8px;"><strong>Buyer Reaction:</strong> ${escapeHtml(plan.reactionSummary)}</p>` : ""}
      ${plan.objectionsHandled && plan.objectionsHandled.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Objections Handled:</strong>
          ${plan.objectionsHandled.map((o) => `<div class="list-item">${escapeHtml(o)}</div>`).join("")}
        </div>
      ` : ""}
      ${plan.unexpectedOpportunities && plan.unexpectedOpportunities.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Unexpected Opportunities:</strong>
          ${plan.unexpectedOpportunities.map((o) => `<div class="list-item">${escapeHtml(o)}</div>`).join("")}
        </div>
      ` : ""}
    </div>
`;
  }
  if (actionReport.followUpRecommendations && actionReport.followUpRecommendations.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Follow-Up Recommendations</h2>
      ${actionReport.followUpRecommendations.map((rec) => `
        <div class="product-card">
          <h4>${escapeHtml(rec.action)}</h4>
          ${rec.rationale ? `<p><strong>Rationale:</strong> ${escapeHtml(rec.rationale)}</p>` : ""}
          ${rec.timeline ? `<p><strong>Timeline:</strong> ${escapeHtml(rec.timeline)}</p>` : ""}
        </div>
      `).join("")}
    </div>
`;
  }
  if (actionReport.relationshipNotes) {
    html += `
    <div class="section">
      <h2 class="section-title">Relationship Notes</h2>
      <div class="snapshot-box">${escapeHtml(actionReport.relationshipNotes)}</div>
    </div>
`;
  }
  if (actionReport.nextMeetingFocus && actionReport.nextMeetingFocus.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Next Meeting Focus</h2>
      ${actionReport.nextMeetingFocus.map((focus) => `<div class="list-item">${escapeHtml(focus)}</div>`).join("")}
    </div>
`;
  }
  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality App</p>
      <p>${reportDate}</p>
    </div>
  </div>
</body>
</html>`;
  return html;
}
function generateIntelligenceReportHTML(reportData) {
  const reportDate = formatDate(reportData.metadata.generatedAt);
  const getTrendIcon = (trend) => {
    switch (trend) {
      case "improving":
        return '<span style="color: #10b981;">&#8593;</span>';
      case "declining":
        return '<span style="color: #ef4444;">&#8595;</span>';
      case "new":
        return '<span style="color: #6366f1;">&#9733;</span>';
      default:
        return '<span style="color: #6b7280;">&#8594;</span>';
    }
  };
  const getTrendLabel = (trend) => {
    switch (trend) {
      case "improving":
        return "Improving";
      case "declining":
        return "Declining";
      case "new":
        return "New Account";
      default:
        return "Stable";
    }
  };
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Intelligence Report - ${escapeHtml(reportData.metadata.reportName)}</title>
  ${baseStyles}
  <style>
    .intel-header { background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); }
    .stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px; margin: 16px 0; }
    .stat-box { background: #f8fafc; border-radius: 8px; padding: 12px; text-align: center; }
    .stat-value { font-size: 24px; font-weight: 700; color: #1e293b; }
    .stat-label { font-size: 12px; color: #64748b; margin-top: 4px; }
    .trend-badge { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 16px; font-size: 12px; font-weight: 500; }
    .trend-improving { background: #d1fae5; color: #065f46; }
    .trend-declining { background: #fee2e2; color: #991b1b; }
    .trend-stable { background: #e5e7eb; color: #374151; }
    .trend-new { background: #e0e7ff; color: #3730a3; }
    .account-card { background: #f8fafc; border-left: 4px solid #6366f1; padding: 16px; margin: 12px 0; border-radius: 0 8px 8px 0; }
    .brand-row { display: flex; justify-content: space-between; align-items: center; padding: 10px; border-bottom: 1px solid #e5e7eb; }
    .brand-row:last-child { border-bottom: none; }
    .insight-card { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); padding: 16px; border-radius: 8px; margin: 8px 0; }
    .risk-card { background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%); padding: 16px; border-radius: 8px; margin: 8px 0; }
    .rec-card { background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); padding: 16px; border-radius: 8px; margin: 8px 0; }
    .price-table { width: 100%; border-collapse: collapse; margin: 12px 0; }
    .price-table th, .price-table td { padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    .price-table th { background: #f1f5f9; font-weight: 600; }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="report-header intel-header">
      <h1>Intelligence Report</h1>
      <div class="subtitle">${escapeHtml(reportData.metadata.reportName)}</div>
      <div class="date">${escapeHtml(reportData.metadata.companyName)} | Generated: ${reportDate}</div>
    </div>

    <div class="stat-grid">
      <div class="stat-box">
        <div class="stat-value">${reportData.metadata.accountCount}</div>
        <div class="stat-label">Accounts Analyzed</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${reportData.metadata.userCount}</div>
        <div class="stat-label">Sales Reps</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${reportData.brandPerformance.topBrands.length}</div>
        <div class="stat-label">Top Brands</div>
      </div>
      ${reportData.cocktailPricingInsights.averagePrice ? `
      <div class="stat-box">
        <div class="stat-value">$${reportData.cocktailPricingInsights.averagePrice.toFixed(2)}</div>
        <div class="stat-label">Avg Cocktail Price</div>
      </div>` : ""}
    </div>

    <div class="section">
      <h2 class="section-title">Executive Summary</h2>
      <div class="snapshot-box">${escapeHtml(reportData.executiveSummary)}</div>
    </div>
`;
  if (reportData.accountProgress && reportData.accountProgress.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Account Progress</h2>
      ${reportData.accountProgress.map((account) => `
        <div class="account-card">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
            <div>
              <h3 style="margin: 0; font-size: 16px;">${escapeHtml(account.accountName)}</h3>
              <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">${escapeHtml(account.accountType)}${account.zone ? ` | Zone: ${escapeHtml(account.zone)}` : ""}</p>
            </div>
            <div class="trend-badge trend-${account.performanceTrend}">
              ${getTrendIcon(account.performanceTrend)} ${getTrendLabel(account.performanceTrend)}
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px;">
            <div><strong>Visits:</strong> ${account.visitCount}</div>
            <div><strong>Last Visit:</strong> ${account.lastVisitDate ? formatDate(account.lastVisitDate) : "N/A"}</div>
          </div>
          ${account.visitingReps && account.visitingReps.length > 0 ? `<div style="margin-bottom: 8px;"><strong>Reps:</strong> ${account.visitingReps.map((r) => escapeHtml(r)).join(", ")}</div>` : ""}
          ${account.keyFindings && account.keyFindings.length > 0 ? `
            <div style="margin-top: 8px;">
              <strong>Key Findings:</strong>
              <ul style="margin: 4px 0 0; padding-left: 20px;">
                ${account.keyFindings.map((f) => `<li style="margin: 4px 0;">${escapeHtml(f)}</li>`).join("")}
              </ul>
            </div>
          ` : ""}
        </div>
      `).join("")}
    </div>
`;
  }
  if (reportData.brandPerformance) {
    html += `
    <div class="section">
      <h2 class="section-title">Brand Performance</h2>
      ${reportData.brandPerformance.topBrands && reportData.brandPerformance.topBrands.length > 0 ? `
        <h3 style="font-size: 14px; margin-bottom: 8px;">Top Performing Brands</h3>
        <div style="background: #f8fafc; border-radius: 8px; overflow: hidden;">
          ${reportData.brandPerformance.topBrands.map((brand) => `
            <div class="brand-row">
              <div>
                <strong>${escapeHtml(brand.brandName)}</strong>
                <span style="font-size: 12px; color: #64748b; margin-left: 8px;">${escapeHtml(brand.category)}</span>
              </div>
              <div style="text-align: right;">
                <span style="font-size: 14px;">${brand.mentionCount} mentions</span>
                <span style="font-size: 12px; color: #64748b; margin-left: 8px;">${brand.accountsPresent} accounts</span>
              </div>
            </div>
          `).join("")}
        </div>
      ` : '<p style="color: #64748b;">No brand performance data available.</p>'}
      
      ${reportData.brandPerformance.placementWins && reportData.brandPerformance.placementWins.length > 0 ? `
        <h3 style="font-size: 14px; margin: 16px 0 8px;">Placement Wins</h3>
        ${reportData.brandPerformance.placementWins.map((win) => `<div class="list-item">${escapeHtml(win)}</div>`).join("")}
      ` : ""}
      
      ${reportData.brandPerformance.opportunities && reportData.brandPerformance.opportunities.length > 0 ? `
        <h3 style="font-size: 14px; margin: 16px 0 8px;">Opportunities</h3>
        ${reportData.brandPerformance.opportunities.map((opp) => `<div class="list-item">${escapeHtml(opp)}</div>`).join("")}
      ` : ""}
    </div>
`;
  }
  if (reportData.cocktailPricingInsights) {
    const pricing = reportData.cocktailPricingInsights;
    html += `
    <div class="section">
      <h2 class="section-title">Cocktail Pricing Insights</h2>
      <div class="stat-grid">
        ${pricing.averagePrice ? `
        <div class="stat-box">
          <div class="stat-value">$${pricing.averagePrice.toFixed(2)}</div>
          <div class="stat-label">Average Price</div>
        </div>` : ""}
        ${pricing.medianPrice ? `
        <div class="stat-box">
          <div class="stat-value">$${pricing.medianPrice.toFixed(2)}</div>
          <div class="stat-label">Median Price</div>
        </div>` : ""}
        ${pricing.priceRange ? `
        <div class="stat-box">
          <div class="stat-value">$${pricing.priceRange.min.toFixed(0)} - $${pricing.priceRange.max.toFixed(0)}</div>
          <div class="stat-label">Price Range</div>
        </div>` : ""}
      </div>
      ${pricing.priceTrends ? `
        <div class="snapshot-box" style="margin-top: 12px;">${escapeHtml(pricing.priceTrends)}</div>
      ` : ""}
      ${pricing.highPerformers && pricing.highPerformers.length > 0 ? `
        <h3 style="font-size: 14px; margin: 16px 0 8px;">High Performing Cocktails</h3>
        <table class="price-table">
          <thead><tr><th>Cocktail</th><th>Price</th><th>Account</th></tr></thead>
          <tbody>
            ${pricing.highPerformers.slice(0, 10).map((c) => `
              <tr><td>${escapeHtml(c.name)}</td><td>$${c.price.toFixed(2)}</td><td>${escapeHtml(c.accountName)}</td></tr>
            `).join("")}
          </tbody>
        </table>
      ` : ""}
    </div>
`;
  }
  if (reportData.distributorInsights && reportData.distributorInsights.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Distributor Insights</h2>
      ${reportData.distributorInsights.map((insight) => `
        <div class="insight-card">${escapeHtml(insight)}</div>
      `).join("")}
    </div>
`;
  }
  if (reportData.risksAndGaps && reportData.risksAndGaps.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Risks & Gaps</h2>
      ${reportData.risksAndGaps.map((risk) => `
        <div class="risk-card">${escapeHtml(risk)}</div>
      `).join("")}
    </div>
`;
  }
  if (reportData.recommendations && reportData.recommendations.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Recommendations</h2>
      ${reportData.recommendations.map((rec, index) => `
        <div class="rec-card">
          <strong>${index + 1}.</strong> ${escapeHtml(rec)}
        </div>
      `).join("")}
    </div>
`;
  }
  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality App</p>
      <p>Report ID: ${escapeHtml(reportData.metadata.reportId)} | ${reportDate}</p>
    </div>
  </div>
</body>
</html>`;
  return html;
}
function generateCombinedBarscanReportHTML(analysis, accountName) {
  const normalized = {
    ...analysis,
    // Normalize opportunityMap - ensure it's always an array or has expected object properties
    opportunityMap: Array.isArray(analysis.opportunityMap) ? analysis.opportunityMap : analysis.opportunityMap || { immediateOpportunities: [], shortTermOpportunities: [], longTermOpportunities: [] },
    // Normalize recommendedProducts - ensure it's always an array
    recommendedProducts: Array.isArray(analysis.recommendedProducts) ? analysis.recommendedProducts : [],
    // Normalize competitionAnalysis
    competitionAnalysis: analysis.competitionAnalysis || { topCompetitors: [], costComparison: "" },
    // Normalize pourCostAnalysis
    pourCostAnalysis: analysis.pourCostAnalysis || { targetBenchmark: "", cocktails: [], overallNotes: "" },
    // Normalize strategicQuestions - ensure it's always an array
    strategicQuestions: Array.isArray(analysis.strategicQuestions) ? analysis.strategicQuestions : [],
    // Normalize preMeetingChecklist - ensure it's always an array
    preMeetingChecklist: Array.isArray(analysis.preMeetingChecklist) ? analysis.preMeetingChecklist : [],
    // Normalize customCocktails - ensure it's always an array
    customCocktails: Array.isArray(analysis.customCocktails) ? analysis.customCocktails : []
  };
  console.log(`[BARSCAN PDF] Generating HTML for ${accountName}`);
  console.log(`[BARSCAN PDF] currentBeverageAnalysis keys: ${analysis.currentBeverageAnalysis ? Object.keys(analysis.currentBeverageAnalysis).join(", ") : "null"}`);
  console.log(`[BARSCAN PDF] opportunityMap: ${Array.isArray(normalized.opportunityMap) ? normalized.opportunityMap.length + " items" : "object"}`);
  if (Array.isArray(normalized.opportunityMap) && normalized.opportunityMap.length > 0) {
    console.log(`[BARSCAN PDF] First opportunity item keys: ${Object.keys(normalized.opportunityMap[0]).join(", ")}`);
  }
  console.log(`[BARSCAN PDF] recommendedProducts: ${normalized.recommendedProducts.length} items`);
  if (normalized.recommendedProducts.length > 0) {
    console.log(`[BARSCAN PDF] First product item keys: ${Object.keys(normalized.recommendedProducts[0]).join(", ")}`);
  }
  console.log(`[BARSCAN PDF] strategicQuestions: ${normalized.strategicQuestions.length} items`);
  console.log(`[BARSCAN PDF] preMeetingChecklist: ${normalized.preMeetingChecklist.length} items`);
  console.log(`[BARSCAN PDF] competitionAnalysis.topCompetitors: ${normalized.competitionAnalysis.topCompetitors?.length || 0} items`);
  console.log(`[BARSCAN PDF] pourCostAnalysis.cocktails: ${normalized.pourCostAnalysis.cocktails?.length || 0} items`);
  const reportDate = formatDate(normalized.metadata?.createdAt);
  const reportId = normalized.metadata?.reportId || `BARSCAN-${Date.now()}`;
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Complete BARSCAN Report - ${escapeHtml(accountName)}</title>
  ${baseStyles}
  <style>
    .report-section-header {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      color: white;
      padding: 16px 30px;
      margin-top: 24px;
      font-size: 20px;
      font-weight: 600;
      border-radius: 8px 8px 0 0;
    }
    .report-section-header:first-of-type {
      margin-top: 0;
    }
    .stage-badge {
      display: inline-block;
      background: rgba(255,255,255,0.2);
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      margin-left: 12px;
      vertical-align: middle;
    }
    .page-break {
      page-break-before: always;
    }
    @media print {
      .report-section-header {
        page-break-before: always;
      }
      .report-section-header:first-of-type {
        page-break-before: avoid;
      }
    }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="report-header">
      <h1>BARSCAN Complete Report</h1>
      <div class="subtitle">${escapeHtml(accountName)}</div>
      <div class="date">Generated: ${reportDate} | Report ID: ${escapeHtml(reportId)}</div>
    </div>

    <!-- SECTION 1: OVERVIEW -->
    <div class="report-section-header">
      1. Overview <span class="stage-badge">Account Analysis</span>
    </div>
`;
  if (analysis.accountSnapshot) {
    html += `
    <div class="section">
      <h2 class="section-title">Account Snapshot</h2>
      <div class="snapshot-box">${escapeHtml(analysis.accountSnapshot)}</div>
    </div>
`;
  }
  const profile = analysis.accountProfile || analysis.aboutAccount;
  if (profile) {
    html += `
    <div class="section">
      <h2 class="section-title">Account Profile</h2>
      <div class="profile-grid">
        ${profile.conceptClassification || profile.conceptCuisine ? `<div class="profile-item"><label>Concept</label><value>${escapeHtml(profile.conceptClassification || profile.conceptCuisine)}</value></div>` : ""}
        ${profile.priceLevel || profile.priceTier ? `<div class="profile-item"><label>Price Level</label><value>${escapeHtml(profile.priceLevel || profile.priceTier)}</value></div>` : ""}
        ${profile.venueType ? `<div class="profile-item"><label>Venue Type</label><value>${escapeHtml(profile.venueType)}</value></div>` : ""}
        ${profile.clienteleType ? `<div class="profile-item"><label>Clientele</label><value>${escapeHtml(profile.clienteleType)}</value></div>` : ""}
        ${profile.decisionMakers ? `<div class="profile-item"><label>Decision Makers</label><value>${escapeHtml(profile.decisionMakers)}</value></div>` : ""}
        ${profile.bestTimeToVisit ? `<div class="profile-item"><label>Best Time to Visit</label><value>${escapeHtml(profile.bestTimeToVisit)}</value></div>` : ""}
      </div>
      ${profile.beverageProgramStrengths && profile.beverageProgramStrengths.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Beverage Program Strengths:</strong>
          ${profile.beverageProgramStrengths.map((s) => `<div class="list-item">${escapeHtml(s)}</div>`).join("")}
        </div>
      ` : ""}
      ${profile.keyOpportunities && profile.keyOpportunities.length > 0 ? `
        <div style="margin-top: 16px;">
          <strong>Key Opportunities:</strong>
          ${profile.keyOpportunities.map((o) => `<div class="list-item">${escapeHtml(o)}</div>`).join("")}
        </div>
      ` : ""}
    </div>
`;
  }
  const venue = analysis.venueDetails || analysis.aboutAccount;
  if (venue && (venue.cuisineType || venue.serviceStyle || venue.atmosphereVibe || venue.targetDemographic || venue.atmosphere || venue.demographic || venue.seatingCapacity)) {
    html += `
    <div class="section">
      <h2 class="section-title">Venue Details</h2>
      <div class="profile-grid">
        ${venue.cuisineType ? `<div class="profile-item"><label>Cuisine Type</label><value>${escapeHtml(venue.cuisineType)}</value></div>` : ""}
        ${venue.serviceStyle ? `<div class="profile-item"><label>Service Style</label><value>${escapeHtml(venue.serviceStyle)}</value></div>` : ""}
        ${venue.atmosphereVibe || venue.atmosphere ? `<div class="profile-item"><label>Atmosphere</label><value>${escapeHtml(venue.atmosphereVibe || venue.atmosphere)}</value></div>` : ""}
        ${venue.targetDemographic || venue.demographic ? `<div class="profile-item"><label>Target Demographic</label><value>${escapeHtml(venue.targetDemographic || venue.demographic)}</value></div>` : ""}
        ${venue.seatingCapacity ? `<div class="profile-item"><label>Seating Capacity</label><value>${escapeHtml(venue.seatingCapacity)}</value></div>` : ""}
      </div>
    </div>
`;
  }
  const menuStyleData = analysis.menuStyleAnalysis || analysis.menuStyle || analysis.menuAnalysis;
  if (menuStyleData) {
    html += `
    <div class="section">
      <h2 class="section-title">Menu Analysis</h2>`;
    if (typeof menuStyleData === "string" && menuStyleData.trim()) {
      html += `<div class="snapshot-box">${escapeHtml(menuStyleData)}</div>`;
    } else if (typeof menuStyleData === "object") {
      const classification = menuStyleData.classification || menuStyleData.classificationText || menuStyleData.menuType || "";
      const justification = menuStyleData.justification || menuStyleData.menuSummary || menuStyleData.analysis || menuStyleData.description || "";
      if (classification.trim() && justification.trim()) {
        html += `
        <div class="profile-grid">
          <div class="profile-item"><label>Classification</label><value>${escapeHtml(classification)}</value></div>
        </div>
        <div style="margin-top: 12px;"><strong>Analysis:</strong><p style="margin-top: 8px; color: #555;">${escapeHtml(justification)}</p></div>`;
      } else if (classification.trim()) {
        html += `<div class="snapshot-box"><strong>Classification:</strong> ${escapeHtml(classification)}</div>`;
      } else if (justification.trim()) {
        html += `<div class="snapshot-box">${escapeHtml(justification)}</div>`;
      } else {
        const jsonStr = JSON.stringify(menuStyleData);
        if (jsonStr !== "{}") {
          html += `<div class="snapshot-box">${escapeHtml(jsonStr)}</div>`;
        }
      }
    }
    html += `</div>`;
  }
  const feedback = analysis.reviewsAndFeedback || analysis.guestFeedback;
  if (feedback && (feedback.guestPraise || feedback.relevantComplaints || feedback.howToUse)) {
    html += `
    <div class="section">
      <h2 class="section-title">Guest Feedback</h2>
      ${feedback.guestPraise ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #10b981;">What Guests Love:</strong>
          <p style="margin-top: 8px; color: #555;">${escapeHtml(feedback.guestPraise)}</p>
        </div>
      ` : ""}
      ${feedback.relevantComplaints ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #f59e0b;">Areas for Improvement:</strong>
          <p style="margin-top: 8px; color: #555;">${escapeHtml(feedback.relevantComplaints)}</p>
        </div>
      ` : ""}
      ${feedback.howToUse ? `
        <div>
          <strong style="color: #667eea;">How to Leverage:</strong>
          <p style="margin-top: 8px; color: #555;">${escapeHtml(feedback.howToUse)}</p>
        </div>
      ` : ""}
    </div>
`;
  }
  const bev = analysis.beverageAnalysis || analysis.currentBeverageAnalysis;
  if (bev) {
    html += `
    <div class="section">
      <h2 class="section-title">Current Beverage Program</h2>
      <div class="profile-grid">
        ${bev.categories ? `<div class="profile-item"><label>Categories</label><value>${escapeHtml(bev.categories)}</value></div>` : ""}
        ${bev.cocktailStyle ? `<div class="profile-item"><label>Cocktail Style</label><value>${escapeHtml(bev.cocktailStyle)}</value></div>` : ""}
        ${bev.averagePricing ? `<div class="profile-item"><label>Pricing</label><value>${escapeHtml(bev.averagePricing)}</value></div>` : ""}
      </div>
      ${bev.gaps ? `
        <div style="margin-top: 16px;">
          <strong style="color: #f59e0b;">Gaps & Opportunities:</strong>
          <p style="margin-top: 8px; color: #555;">${escapeHtml(bev.gaps)}</p>
        </div>
      ` : ""}
      ${bev.spiritsAssessment || bev.spiritCategories ? `<p style="margin-top: 12px;"><strong>Spirits:</strong> ${escapeHtml(bev.spiritsAssessment || (Array.isArray(bev.spiritCategories) ? bev.spiritCategories.join(", ") : bev.spiritCategories))}</p>` : ""}
      ${bev.wineProgram ? `<p><strong>Wine:</strong> ${escapeHtml(bev.wineProgram)}</p>` : ""}
      ${bev.beerSelection ? `<p><strong>Beer:</strong> ${escapeHtml(bev.beerSelection)}</p>` : ""}
      ${bev.cocktailProgram ? `<p><strong>Cocktail Program:</strong> ${escapeHtml(bev.cocktailProgram)}</p>` : ""}
      ${bev.naOptions ? `<p><strong>Non-Alcoholic:</strong> ${escapeHtml(bev.naOptions)}</p>` : ""}
      ${bev.pricingTier ? `<p><strong>Pricing Tier:</strong> ${escapeHtml(bev.pricingTier)}</p>` : ""}
      ${bev.programStrength ? `<p><strong>Program Strength:</strong> ${escapeHtml(bev.programStrength)}</p>` : ""}
    </div>
`;
  }
  html += `
    <!-- SECTION 2: TACTICS -->
    <div class="report-section-header page-break">
      2. Tactics <span class="stage-badge">Sales Strategy</span>
    </div>
`;
  if (analysis.salesTactics) {
    const tactics = analysis.salesTactics;
    html += `
    <div class="section">
      <h2 class="section-title">Sales Tactics</h2>
      ${tactics.pitchFocus && tactics.pitchFocus.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong>Pitch Focus Areas:</strong>
          ${tactics.pitchFocus.map((p) => `<div class="list-item">${escapeHtml(p)}</div>`).join("")}
        </div>
      ` : ""}
      ${tactics.sampleLines && tactics.sampleLines.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong>Opening Lines:</strong>
          ${tactics.sampleLines.map((l) => `
            <div style="background: #f0f7ff; padding: 12px; border-radius: 6px; margin: 8px 0; font-style: italic;">
              "${escapeHtml(l)}"
            </div>
          `).join("")}
        </div>
      ` : ""}
      ${tactics.objectionHandlers && tactics.objectionHandlers.length > 0 ? `
        <div>
          <strong>Objection Handlers:</strong>
          ${tactics.objectionHandlers.map((h) => `
            <div class="product-card">
              <p><strong>If they say:</strong> "${escapeHtml(h.objection || h)}"</p>
              ${h.response ? `<p><strong>You respond:</strong> "${escapeHtml(h.response)}"</p>` : ""}
            </div>
          `).join("")}
        </div>
      ` : ""}
    </div>
`;
  }
  if (normalized.strategicQuestions.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Strategic Questions to Ask</h2>
      ${normalized.strategicQuestions.map((q, i) => `
        <div class="list-item"><strong>${i + 1}.</strong> ${escapeHtml(q)}</div>
      `).join("")}
    </div>
`;
  }
  html += `
    <!-- SECTION 3: ANALYSIS -->
    <div class="report-section-header page-break">
      3. Analysis <span class="stage-badge">Opportunities & Products</span>
    </div>
`;
  if (normalized.opportunityMap) {
    const opp = normalized.opportunityMap;
    html += `
    <div class="section">
      <h2 class="section-title">Opportunity Map</h2>`;
    if (Array.isArray(opp)) {
      html += opp.map((item) => `
        <div class="product-card">
          <h4>${escapeHtml(item.cocktailName || item.name || "Opportunity")}</h4>
          ${item.currentSpirit ? `<p><strong>Current:</strong> ${escapeHtml(item.currentSpirit)}</p>` : ""}
          ${item.suggestedProduct ? `<p><strong>Suggested:</strong> ${escapeHtml(item.suggestedProduct)}</p>` : ""}
          ${item.rationale ? `<p>${escapeHtml(item.rationale)}</p>` : ""}
        </div>
      `).join("");
    } else {
      html += `
      ${opp.immediateOpportunities && opp.immediateOpportunities.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #10b981;">Immediate Opportunities:</strong>
          ${opp.immediateOpportunities.map((o) => `<div class="list-item">${escapeHtml(o)}</div>`).join("")}
        </div>
      ` : ""}
      ${opp.shortTermOpportunities && opp.shortTermOpportunities.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <strong style="color: #f59e0b;">Short-Term Opportunities:</strong>
          ${opp.shortTermOpportunities.map((o) => `<div class="list-item">${escapeHtml(o)}</div>`).join("")}
        </div>
      ` : ""}
      ${opp.longTermOpportunities && opp.longTermOpportunities.length > 0 ? `
        <div>
          <strong style="color: #3b82f6;">Long-Term Opportunities:</strong>
          ${opp.longTermOpportunities.map((o) => `<div class="list-item">${escapeHtml(o)}</div>`).join("")}
        </div>
      ` : ""}`;
    }
    html += `
    </div>
`;
  }
  if (normalized.recommendedProducts.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Priority Product Focus</h2>
      ${normalized.recommendedProducts.map((product) => `
        <div class="product-card">
          ${product.category ? `<span class="category">${escapeHtml(product.category)}</span>` : ""}
          <h4>${escapeHtml(product.skuName || product.productName || product.name || "Product")}</h4>
          ${product.description ? `<p>${escapeHtml(product.description)}</p>` : ""}
          ${product.bestUseCase || product.whyRecommend ? `<p><strong>Best Use Case:</strong> ${escapeHtml(product.bestUseCase || product.whyRecommend)}</p>` : ""}
          ${product.talkingAngle ? `<p><strong>Talking Angle:</strong> ${escapeHtml(product.talkingAngle)}</p>` : ""}
          ${product.suggestedPosition ? `<p><strong>Position:</strong> ${escapeHtml(product.suggestedPosition)}</p>` : ""}
          ${product.pricingGuidance ? `<p><strong>Pricing:</strong> ${escapeHtml(product.pricingGuidance)}</p>` : ""}
          ${product.whyItFits ? `<p><strong>Why It Fits:</strong> ${escapeHtml(product.whyItFits)}</p>` : ""}
          ${product.menuPitch || product.pitch ? `<p><strong>Pitch:</strong> ${escapeHtml(product.menuPitch || product.pitch)}</p>` : ""}
          ${product.relevantCocktails && product.relevantCocktails.length > 0 ? `<p><strong>Relevant Cocktails:</strong> ${product.relevantCocktails.join(", ")}</p>` : ""}
          ${product.substitutionTarget ? `<p><strong>Substitution Target:</strong> ${escapeHtml(product.substitutionTarget)}</p>` : ""}
        </div>
      `).join("")}
    </div>
`;
  }
  if (normalized.competitionAnalysis) {
    const comp = normalized.competitionAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Competition Analysis</h2>`;
    if (comp.topCompetitors && comp.topCompetitors.length > 0) {
      html += `
        <div style="margin-bottom: 16px;">
          <strong>Competitor Brands on Menu:</strong>
          ${comp.topCompetitors.map((c) => `
            <div class="product-card">
              <h4>${escapeHtml(c.brandName || c.brand || c)}</h4>
              ${c.category ? `<p><strong>Category:</strong> ${escapeHtml(c.category)}</p>` : ""}
              ${c.mentions ? `<p><strong>Menu Mentions:</strong> ${c.mentions}</p>` : ""}
              ${c.ourSubstitute ? `<p><strong>Our Substitute:</strong> ${escapeHtml(c.ourSubstitute)}</p>` : ""}
              ${c.substitutionRationale ? `<p>${escapeHtml(c.substitutionRationale)}</p>` : ""}
              ${c.targetCocktails && c.targetCocktails.length > 0 ? `<p><strong>Target Cocktails:</strong> ${c.targetCocktails.join(", ")}</p>` : ""}
            </div>
          `).join("")}
        </div>`;
    }
    if (comp.currentBrands && comp.currentBrands.length > 0 && !comp.topCompetitors) {
      html += `
        <p><strong>Current Brands on Menu:</strong> ${comp.currentBrands.map((b) => escapeHtml(b)).join(", ")}</p>`;
    }
    if (comp.costComparison) {
      html += `
        <p style="margin-top: 12px;"><strong>Cost Comparison:</strong> ${escapeHtml(comp.costComparison)}</p>`;
    }
    if (comp.displacementTargets && comp.displacementTargets.length > 0) {
      html += `
        <div style="margin-top: 12px;">
          <strong>Displacement Targets:</strong>
          ${comp.displacementTargets.map((t) => `
            <div class="product-card">
              <h4>${escapeHtml(t.brand || t)}</h4>
              ${t.reason ? `<p>${escapeHtml(t.reason)}</p>` : ""}
              ${t.replacementSuggestion ? `<p><strong>Replace with:</strong> ${escapeHtml(t.replacementSuggestion)}</p>` : ""}
            </div>
          `).join("")}
        </div>`;
    }
    html += `
    </div>
`;
  }
  if (normalized.pourCostAnalysis) {
    const pour = normalized.pourCostAnalysis;
    html += `
    <div class="section">
      <h2 class="section-title">Pour Cost Analysis</h2>`;
    if (pour.targetBenchmark) {
      html += `
        <p><strong>Target Benchmark:</strong> ${escapeHtml(pour.targetBenchmark)}</p>`;
    }
    if (pour.cocktails && pour.cocktails.length > 0) {
      html += `
        <div style="margin-top: 16px;">
          <strong>Cocktail Pour Costs:</strong>
          ${pour.cocktails.map((c) => `
            <div class="product-card">
              <h4>${escapeHtml(c.cocktailName || c.name)}</h4>
              ${c.menuPrice ? `<p><strong>Menu Price:</strong> ${escapeHtml(c.menuPrice)}</p>` : ""}
              ${c.estimatedCost ? `<p><strong>Est. Cost:</strong> ${escapeHtml(c.estimatedCost)}</p>` : ""}
              ${c.estimatedPourCost || c.pourCost ? `<p><strong>Pour Cost:</strong> ${escapeHtml(c.estimatedPourCost || c.pourCost)}</p>` : ""}
              ${c.profitabilityTag ? `<p><strong>Status:</strong> ${escapeHtml(c.profitabilityTag)}</p>` : ""}
            </div>
          `).join("")}
        </div>`;
    }
    if (pour.overallNotes) {
      html += `
        <p style="margin-top: 12px;"><strong>Notes:</strong> ${escapeHtml(pour.overallNotes)}</p>`;
    }
    if (!pour.cocktails && !pour.targetBenchmark) {
      html += `
      <div class="profile-grid">
        ${pour.spiritCategory ? `<div class="profile-item"><label>Category</label><value>${escapeHtml(pour.spiritCategory)}</value></div>` : ""}
        ${pour.currentBrand ? `<div class="profile-item"><label>Current Brand</label><value>${escapeHtml(pour.currentBrand)}</value></div>` : ""}
        ${pour.suggestedBrand ? `<div class="profile-item"><label>Suggested Brand</label><value>${escapeHtml(pour.suggestedBrand)}</value></div>` : ""}
        ${pour.pourCostPercentage ? `<div class="profile-item"><label>Pour Cost %</label><value>${pour.pourCostPercentage}%</value></div>` : ""}
      </div>
      ${pour.potentialSavings ? `<p style="margin-top: 12px;"><strong>Potential Savings:</strong> ${escapeHtml(pour.potentialSavings)}</p>` : ""}
      ${pour.recommendations && pour.recommendations.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Recommendations:</strong>
          ${pour.recommendations.map((r) => `<div class="list-item">${escapeHtml(r)}</div>`).join("")}
        </div>
      ` : ""}`;
    }
    html += `
    </div>
`;
  }
  html += `
    <!-- SECTION 4: PREPARATION -->
    <div class="report-section-header page-break">
      4. Preparation <span class="stage-badge">Meeting Prep</span>
    </div>
`;
  if (normalized.preMeetingChecklist.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Pre-Meeting Checklist</h2>
      ${normalized.preMeetingChecklist.map((item, i) => `
        <div class="action-item">
          <p><strong>${i + 1}.</strong> ${escapeHtml(item)}</p>
        </div>
      `).join("")}
    </div>
`;
  }
  if (normalized.customCocktails.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Custom Cocktail Suggestions</h2>
      ${normalized.customCocktails.map((cocktail) => `
        <div class="cocktail-card">
          <h4>${escapeHtml(cocktail.name)}</h4>
          <div class="cocktail-details">
            ${cocktail.ingredients && cocktail.ingredients.length > 0 ? `<p><strong>Ingredients:</strong> ${cocktail.ingredients.map((i) => escapeHtml(i)).join(", ")}</p>` : ""}
            ${cocktail.method ? `<p><strong>Method:</strong> ${escapeHtml(cocktail.method)}</p>` : ""}
            ${cocktail.glassware ? `<p><strong>Glassware:</strong> ${escapeHtml(cocktail.glassware)}</p>` : ""}
            ${cocktail.garnish ? `<p><strong>Garnish:</strong> ${escapeHtml(cocktail.garnish)}</p>` : ""}
            ${cocktail.suggestedPrice ? `<p><strong>Suggested Price:</strong> ${escapeHtml(cocktail.suggestedPrice)}</p>` : ""}
          </div>
        </div>
      `).join("")}
    </div>
`;
  }
  if (analysis.dealStructure) {
    const deal = analysis.dealStructure;
    html += `
    <div class="section">
      <h2 class="section-title">Deal Structure</h2>
      ${deal.proposedTerms ? `<p><strong>Proposed Terms:</strong> ${escapeHtml(deal.proposedTerms)}</p>` : ""}
      ${deal.pricingStrategy ? `<p><strong>Pricing Strategy:</strong> ${escapeHtml(deal.pricingStrategy)}</p>` : ""}
      ${deal.volumeCommitments ? `<p><strong>Volume Commitments:</strong> ${escapeHtml(deal.volumeCommitments)}</p>` : ""}
      ${deal.incentivesToOffer && deal.incentivesToOffer.length > 0 ? `
        <div style="margin-top: 12px;">
          <strong>Incentives to Offer:</strong>
          ${deal.incentivesToOffer.map((i) => `<div class="list-item">${escapeHtml(i)}</div>`).join("")}
        </div>
      ` : ""}
    </div>
`;
  }
  if (analysis.followUpPlan) {
    let followUpContent = "";
    if (typeof analysis.followUpPlan === "string") {
      followUpContent = `<div class="snapshot-box" style="white-space: pre-line;">${escapeHtml(analysis.followUpPlan)}</div>`;
    } else if (Array.isArray(analysis.followUpPlan) && analysis.followUpPlan.length > 0) {
      followUpContent = analysis.followUpPlan.map((step, i) => `
        <div class="action-item">
          <p><strong>Step ${i + 1}:</strong> ${escapeHtml(typeof step === "string" ? step : step.action || step.description || "")}</p>
          ${step.timeline ? `<p style="font-size: 13px; color: #666;">Timeline: ${escapeHtml(step.timeline)}</p>` : ""}
        </div>
      `).join("");
    }
    if (followUpContent) {
      html += `
    <div class="section">
      <h2 class="section-title">Follow-Up Plan</h2>
      ${followUpContent}
    </div>
`;
    }
  }
  if (analysis.incentives && analysis.incentives.length > 0) {
    html += `
    <div class="section">
      <h2 class="section-title">Active Incentives</h2>
      <div>
        ${analysis.incentives.map((inc) => `
          <span class="incentive-badge">${escapeHtml(inc.brandName || "")} - ${escapeHtml(inc.name)}</span>
        `).join("")}
      </div>
    </div>
`;
  }
  html += `
    <!-- SECTION 5: BRAND SPOTLIGHT -->
    <div class="report-section-header page-break">
      5. Brand Spotlight <span class="stage-badge">Featured Brands</span>
    </div>
`;
  if (analysis.brandSpotlightByCategory || analysis.brandSpotlight) {
    const spotlight = analysis.brandSpotlightByCategory || analysis.brandSpotlight;
    const categories = ["spirits", "wine", "beer", "rtd", "na"];
    const categoryLabels = {
      spirits: "Spirits",
      wine: "Wine",
      beer: "Beer",
      rtd: "Ready-to-Drink",
      na: "Non-Alcoholic"
    };
    const blankMessage = spotlight?.blankMessage;
    const allEmpty = categories.every((cat) => {
      const items = spotlight?.[cat];
      return !items || items === "NO BRAND SPONSORED" || Array.isArray(items) && items.length === 0;
    });
    if (blankMessage || allEmpty) {
      html += `
    <div class="section">
      <div class="snapshot-box" style="text-align: center; padding: 30px; background: #f8f9fa; border-radius: 8px;">
        <p style="font-size: 16px; color: #666; margin: 0;">
          ${escapeHtml(blankMessage || "We're currently working with your company to bring incentives and promotions here. We'll keep you updated!")}
        </p>
      </div>
    </div>
`;
    } else {
      for (const cat of categories) {
        const items = spotlight?.[cat];
        if (items && items !== "NO BRAND SPONSORED" && Array.isArray(items) && items.length > 0) {
          html += `
    <div class="section">
      <h2 class="section-title">${categoryLabels[cat]}</h2>
      ${items.map((item) => `
        <div class="brand-spotlight-item" style="background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 16px; margin-bottom: 12px;">
          <h4 style="margin: 0 0 12px 0; color: #333;">${escapeHtml(item.brandName || "")}</h4>
          ${item.overview ? `<p style="margin: 8px 0;">${escapeHtml(item.overview)}</p>` : ""}
          ${item.venueFit || item.accountFit ? `
            <div style="background: #f0f7ff; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #1a73e8;">Why This Brand Fits:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.venueFit || item.accountFit)}</p>
            </div>
          ` : ""}
          ${item.menuImprovement ? `
            <div style="background: #f0fff4; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #0d8a4a;">How It Improves the Menu:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.menuImprovement)}</p>
            </div>
          ` : ""}
          ${item.productCatalog && item.productCatalog.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Recommended Products:</strong>
              <ul style="margin: 4px 0; padding-left: 20px;">
                ${item.productCatalog.map((p) => `<li>${escapeHtml(p.name || p)}${p.price ? ` - ${escapeHtml(p.price)}` : ""}</li>`).join("")}
              </ul>
            </div>
          ` : ""}
          ${item.menuPairings && item.menuPairings.length > 0 ? `
            <div style="margin: 8px 0;">
              <strong>Menu Pairings:</strong>
              <p style="margin: 4px 0;">${item.menuPairings.map((p) => escapeHtml(typeof p === "string" ? p : p.menuItem || "")).join(", ")}</p>
            </div>
          ` : ""}
          ${item.pitchStrategy ? `
            <div style="background: #fff8e6; padding: 12px; border-radius: 6px; margin: 8px 0;">
              <strong style="color: #b8860b;">Pitch Strategy:</strong>
              <p style="margin: 4px 0 0 0;">${escapeHtml(item.pitchStrategy)}</p>
            </div>
          ` : ""}
        </div>
      `).join("")}
    </div>
`;
        }
      }
    }
  } else {
    html += `
    <div class="section">
      <div class="snapshot-box" style="text-align: center; padding: 30px; background: #f8f9fa; border-radius: 8px;">
        <p style="font-size: 16px; color: #666; margin: 0;">
          No brand spotlight data available for this report.
        </p>
      </div>
    </div>
`;
  }
  if (analysis.shareableSummary) {
    html += `
    <div class="section">
      <h2 class="section-title">Shareable Summary</h2>
      <div class="snapshot-box">${escapeHtml(analysis.shareableSummary)}</div>
    </div>
`;
  }
  html += `
    <div class="footer">
      <p>Generated by Crunch Hospitality App</p>
      <p>Complete BARSCAN Report | ${reportDate}</p>
    </div>
  </div>
</body>
</html>`;
  return html;
}

// server/routes.ts
init_ai();

// server/menu-intelligence.ts
init_ai();
var BOTTLE_SIZES = {
  "50ml": 1.69,
  "100ml": 3.38,
  "200ml": 6.76,
  "375ml": 12.68,
  "500ml": 16.91,
  "700ml": 23.67,
  "750ml": 25.36,
  "1l": 33.81,
  "1L": 33.81,
  "1000ml": 33.81,
  "1.75l": 59.17,
  "1.75L": 59.17
};
function parsePriceListText(priceListText) {
  const entries = [];
  if (!priceListText || priceListText.length < 20) {
    return entries;
  }
  const lines = priceListText.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 5) continue;
    if (/^(brand|product|name|price|size|case|wholesale|description)/i.test(trimmed)) continue;
    if (/^(total|subtotal|notes|terms|contact)/i.test(trimmed)) continue;
    const priceMatch = trimmed.match(/\$?\s*(\d{1,4}(?:\.\d{2})?)/);
    if (!priceMatch) continue;
    const price = parseFloat(priceMatch[1]);
    if (isNaN(price) || price <= 0 || price > 5e3) continue;
    let sizeOz = 25.36;
    for (const [sizePattern, oz] of Object.entries(BOTTLE_SIZES)) {
      if (trimmed.toLowerCase().includes(sizePattern.toLowerCase())) {
        sizeOz = oz;
        break;
      }
    }
    const mlMatch = trimmed.match(/(\d+)\s*ml/i);
    if (mlMatch) {
      const ml = parseInt(mlMatch[1], 10);
      sizeOz = ml * 0.033814;
    }
    const priceIndex = trimmed.indexOf(priceMatch[0]);
    let brandPart = trimmed.substring(0, priceIndex).trim();
    brandPart = brandPart.replace(/^\d+\s*/, "").replace(/\s*-\s*$/, "").replace(/\s*\/\s*$/, "").replace(/\s{2,}/g, " ").trim();
    if (brandPart.length < 3 || brandPart.length > 60) continue;
    if (/^(case of|bottle|pack|box|each)/i.test(brandPart)) continue;
    const costPerOz = price / sizeOz;
    entries.push({
      brandName: brandPart,
      bottlePrice: price,
      bottleSizeOz: sizeOz,
      costPerOz: Math.round(costPerOz * 100) / 100
      // Round to 2 decimals
    });
  }
  console.log(`[PriceList] Parsed ${entries.length} price entries from text`);
  return entries;
}
function enrichBrandsWithPricing(brands, priceEntries) {
  if (priceEntries.length === 0) {
    console.log("[PriceList] No price entries to match, returning original brands");
    return brands;
  }
  const priceMap = /* @__PURE__ */ new Map();
  for (const entry of priceEntries) {
    priceMap.set(entry.brandName.toLowerCase(), entry);
  }
  let matchCount = 0;
  const enrichedBrands = brands.map((brand) => {
    const normalizedName = brand.name.toLowerCase();
    let priceEntry = priceMap.get(normalizedName);
    if (!priceEntry) {
      const priceMapEntries = Array.from(priceMap.entries());
      for (const [priceBrand, entry] of priceMapEntries) {
        if (priceBrand.includes(normalizedName) || normalizedName.includes(priceBrand)) {
          priceEntry = entry;
          break;
        }
        const brandWords = normalizedName.split(/\s+/).filter((w) => w.length > 3);
        for (const word of brandWords) {
          if (priceBrand.includes(word)) {
            priceEntry = entry;
            break;
          }
        }
        if (priceEntry) break;
      }
    }
    if (!priceEntry && brand.aliases) {
      for (const alias of brand.aliases) {
        priceEntry = priceMap.get(alias.toLowerCase());
        if (priceEntry) break;
      }
    }
    if (priceEntry) {
      matchCount++;
      return {
        ...brand,
        costPerOz: priceEntry.costPerOz
      };
    }
    return brand;
  });
  console.log(`[PriceList] Matched pricing for ${matchCount}/${brands.length} brands`);
  return enrichedBrands;
}
var menuExtractionFunction = {
  name: "extract_menu_items",
  description: "Extract and categorize all menu items from raw menu text",
  parameters: {
    type: "object",
    properties: {
      items: {
        type: "array",
        description: "Array of all menu items found",
        items: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Name of the menu item exactly as written"
            },
            description: {
              type: "string",
              description: "Description or ingredients listed for the item"
            },
            price: {
              type: "number",
              description: "Price as a number (e.g., 14.00). Null if not listed."
            },
            category: {
              type: "string",
              enum: ["cocktail", "wine", "beer", "spirits", "rtd", "non-alcoholic", "food", "other"],
              description: "Primary category of the item"
            },
            subcategory: {
              type: "string",
              description: "Subcategory like 'whiskey cocktails', 'red wine', 'appetizers'"
            },
            spiritIngredients: {
              type: "array",
              items: { type: "string" },
              description: "List of spirit/liquor ingredients (e.g., ['Tito\\'s Vodka', 'St. Germain'])"
            },
            allIngredients: {
              type: "array",
              items: { type: "string" },
              description: "All ingredients including mixers, garnishes (e.g., ['vodka', 'lime juice', 'simple syrup'])"
            }
          },
          required: ["name", "category"]
        }
      }
    },
    required: ["items"]
  }
};
async function parseMenuToStructured(rawMenuText, menuType) {
  if (!rawMenuText || rawMenuText.trim().length < 10) {
    console.log("[MenuIntel] Raw text too short, returning empty items");
    return [];
  }
  const openai = getOpenAIClient();
  const systemPrompt = `You are a menu parser that extracts structured data from restaurant/bar menus.
Your task is to identify and categorize every single item on the menu.

RULES:
- Extract EVERY item, don't skip any
- Parse prices as numbers (12.00, not "$12")
- For cocktails, identify ALL spirit ingredients by their specific brand names if mentioned
- Categorize accurately: cocktails include mixed drinks, wines include by-the-glass and bottles
- If an item's category is unclear, use "other"
- Confidence in extraction should be high - only include items you're confident about
- Don't fabricate items that aren't in the text

CATEGORY DEFINITIONS:
- cocktail: Mixed drinks, martinis, margaritas, mojitos, old fashioneds, etc.
- wine: All wines including by-glass, bottles, champagne, sparkling
- beer: All beers, ales, lagers, ciders, seltzers
- spirits: Neat pours, shots, spirit-forward drinks without mixers
- rtd: Ready-to-drink canned cocktails
- non-alcoholic: Mocktails, sodas, juices, coffee, tea
- food: Appetizers, entrees, desserts, sides
- other: Items that don't fit other categories`;
  const userPrompt = `Extract all menu items from this ${menuType} menu text:

${rawMenuText.slice(0, 25e3)}`;
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      tools: [{
        type: "function",
        function: menuExtractionFunction
      }],
      tool_choice: { type: "function", function: { name: "extract_menu_items" } }
    });
    const toolCall = response.choices[0]?.message?.tool_calls?.[0];
    if (!toolCall || !toolCall.function || toolCall.function.name !== "extract_menu_items") {
      console.error("[MenuIntel] No function call in response");
      return [];
    }
    const parsed = JSON.parse(toolCall.function.arguments);
    const items = parsed.items || [];
    const structuredItems = items.map((item, index) => ({
      id: `item-${Date.now()}-${index}`,
      name: item.name || "Unknown Item",
      description: item.description || null,
      price: typeof item.price === "number" ? item.price : null,
      priceFormatted: typeof item.price === "number" ? `$${item.price.toFixed(2)}` : null,
      category: item.category || "other",
      subcategory: item.subcategory || null,
      spiritIngredients: Array.isArray(item.spiritIngredients) ? item.spiritIngredients : [],
      allIngredients: Array.isArray(item.allIngredients) ? item.allIngredients : [],
      confidence: 0.9
      // High confidence from function calling
    }));
    console.log(`[MenuIntel] Extracted ${structuredItems.length} items from ${menuType} menu`);
    return structuredItems;
  } catch (error) {
    console.error("[MenuIntel] Parse error:", error.message);
    return [];
  }
}
function matchSpiritsToSkuCatalog(items, approvedBrands) {
  const matches = [];
  const processedIngredients = /* @__PURE__ */ new Set();
  const brandMap = /* @__PURE__ */ new Map();
  for (const brand of approvedBrands) {
    brandMap.set(brand.name.toLowerCase(), brand);
    if (brand.aliases) {
      for (const alias of brand.aliases) {
        brandMap.set(alias.toLowerCase(), brand);
      }
    }
  }
  for (const item of items) {
    for (const ingredient of item.spiritIngredients) {
      const normalized = ingredient.toLowerCase().trim();
      if (processedIngredients.has(normalized)) continue;
      processedIngredients.add(normalized);
      let matchedBrand = brandMap.get(normalized);
      let matchType = "no_match";
      let confidence = 0;
      if (matchedBrand) {
        matchType = "exact";
        confidence = 1;
      } else {
        const brandEntries = Array.from(brandMap.entries());
        for (const [brandKey, brand] of brandEntries) {
          if (normalized.includes(brandKey) || brandKey.includes(normalized)) {
            matchedBrand = brand;
            matchType = "fuzzy";
            confidence = 0.75;
            break;
          }
        }
        if (!matchedBrand) {
          const ingredientWords = normalized.split(/\s+/);
          for (const word of ingredientWords) {
            if (word.length < 3) continue;
            const found = brandMap.get(word);
            if (found) {
              matchedBrand = found;
              matchType = "fuzzy";
              confidence = 0.6;
              break;
            }
          }
        }
      }
      matches.push({
        ingredientName: ingredient,
        matchedSku: matchedBrand?.name || null,
        matchedBrandId: matchedBrand?.id || null,
        matchedBrandName: matchedBrand?.name || null,
        matchType,
        confidence,
        costPerOz: matchedBrand?.costPerOz || null
      });
    }
  }
  const matchedCount = matches.filter((m) => m.matchType !== "no_match").length;
  console.log(`[MenuIntel] SKU matching: ${matchedCount}/${matches.length} ingredients matched`);
  return matches;
}
var STANDARD_POURS = {
  "base_spirit": 1.5,
  // oz
  "modifier": 0.75,
  "liqueur": 0.5,
  "bitters": 0.05,
  "vermouth": 1,
  "wine": 5,
  "beer": 12,
  "champagne": 4
};
var DEFAULT_COSTS = {
  "vodka": 0.5,
  "gin": 0.55,
  "rum": 0.45,
  "tequila": 0.6,
  "whiskey": 0.7,
  "bourbon": 0.65,
  "scotch": 0.85,
  "liqueur": 0.4,
  "vermouth": 0.25,
  "juice": 0.1,
  "syrup": 0.08,
  "soda": 0.05,
  "garnish": 0.15,
  "default": 0.3
};
function calculatePourCosts(items, skuMatches) {
  const results = [];
  const skuMatchMap = new Map(skuMatches.map((m) => [m.ingredientName.toLowerCase(), m]));
  const cocktails = items.filter(
    (i) => i.category === "cocktail" && i.price && i.price > 0 && i.allIngredients.length > 0
  );
  for (const cocktail of cocktails) {
    const ingredientCosts = [];
    let totalIngredientCost = 0;
    for (const ingredient of cocktail.allIngredients) {
      const normalized = ingredient.toLowerCase();
      const match = skuMatchMap.get(normalized);
      let ozUsed = STANDARD_POURS.modifier;
      if (cocktail.spiritIngredients.some((s) => s.toLowerCase() === normalized)) {
        ozUsed = cocktail.spiritIngredients.indexOf(ingredient) === 0 ? STANDARD_POURS.base_spirit : STANDARD_POURS.modifier;
      }
      let costPerOz = match?.costPerOz || DEFAULT_COSTS.default;
      for (const [key, cost] of Object.entries(DEFAULT_COSTS)) {
        if (normalized.includes(key)) {
          costPerOz = match?.costPerOz || cost;
          break;
        }
      }
      const totalCost = ozUsed * costPerOz;
      totalIngredientCost += totalCost;
      ingredientCosts.push({
        ingredient,
        sku: match?.matchedSku || null,
        ozUsed,
        costPerOz,
        totalCost
      });
    }
    const menuPrice = cocktail.price;
    const pourCostPercent = totalIngredientCost / menuPrice * 100;
    const profitMargin = menuPrice - totalIngredientCost;
    let profitabilityTag = "unknown";
    if (pourCostPercent < 18) {
      profitabilityTag = "very-profitable";
    } else if (pourCostPercent <= 22) {
      profitabilityTag = "on-target";
    } else if (pourCostPercent > 22) {
      profitabilityTag = "high-cost";
    }
    results.push({
      cocktailName: cocktail.name,
      menuPrice,
      ingredientCosts,
      totalIngredientCost,
      pourCostPercent,
      profitMargin,
      profitabilityTag
    });
  }
  console.log(`[MenuIntel] Calculated pour costs for ${results.length} cocktails`);
  return results;
}
async function buildStructuredMenu(visitId, accountId, rawMenuText, approvedBrands) {
  const extractedAt = /* @__PURE__ */ new Date();
  const items = await parseMenuToStructured(rawMenuText, "combined");
  const itemsByCategory = {
    cocktails: items.filter((i) => i.category === "cocktail"),
    wines: items.filter((i) => i.category === "wine"),
    beers: items.filter((i) => i.category === "beer"),
    spirits: items.filter((i) => i.category === "spirits"),
    rtd: items.filter((i) => i.category === "rtd"),
    nonAlcoholic: items.filter((i) => i.category === "non-alcoholic"),
    food: items.filter((i) => i.category === "food"),
    other: items.filter((i) => i.category === "other")
  };
  const skuMatches = matchSpiritsToSkuCatalog(items, approvedBrands);
  const pourCostAnalysis2 = calculatePourCosts(items, skuMatches);
  const itemsWithPrices = items.filter((i) => i.price !== null);
  const cocktailPrices = itemsByCategory.cocktails.filter((i) => i.price).map((i) => i.price);
  const winePrices = itemsByCategory.wines.filter((i) => i.price).map((i) => i.price);
  const beerPrices = itemsByCategory.beers.filter((i) => i.price).map((i) => i.price);
  const allSpirits = /* @__PURE__ */ new Set();
  items.forEach((i) => i.spiritIngredients.forEach((s) => allSpirits.add(s.toLowerCase())));
  const matchedSkus = skuMatches.filter((m) => m.matchType !== "no_match");
  const avgConfidence = matchedSkus.length > 0 ? matchedSkus.reduce((sum, m) => sum + m.confidence, 0) / matchedSkus.length : 0;
  const stats = {
    totalItems: items.length,
    itemsWithPrices: itemsWithPrices.length,
    avgCocktailPrice: cocktailPrices.length > 0 ? cocktailPrices.reduce((a, b) => a + b, 0) / cocktailPrices.length : null,
    avgWinePrice: winePrices.length > 0 ? winePrices.reduce((a, b) => a + b, 0) / winePrices.length : null,
    avgBeerPrice: beerPrices.length > 0 ? beerPrices.reduce((a, b) => a + b, 0) / beerPrices.length : null,
    uniqueSpiritsDetected: allSpirits.size,
    matchedToSkuCatalog: matchedSkus.length,
    matchConfidenceAvg: Math.round(avgConfidence * 100) / 100
  };
  console.log(`[MenuIntel] Built structured menu: ${items.length} items, ${matchedSkus.length} SKU matches`);
  return {
    visitId,
    accountId,
    extractedAt,
    rawTextLength: rawMenuText.length,
    items,
    itemsByCategory,
    skuMatches,
    pourCostAnalysis: pourCostAnalysis2,
    stats
  };
}
function normalizeItemName(name) {
  return name.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[''`]/g, "'").replace(/[""]/g, '"').replace(/\s+/g, " ").replace(/[^\w\s'"-]/g, "");
}
function generateMenuDiff(current, previous) {
  const changes = [];
  const currentItems = new Map(current.items.map((i) => [normalizeItemName(i.name), i]));
  const previousItems = new Map(previous.items.map((i) => [normalizeItemName(i.name), i]));
  const currentEntries = Array.from(currentItems.entries());
  for (const [name, item] of currentEntries) {
    if (!previousItems.has(name)) {
      changes.push({
        itemName: item.name,
        changeType: "added",
        previousValue: null,
        newValue: item.priceFormatted || "No price",
        priceDelta: null,
        significance: item.category === "cocktail" ? "high" : "medium"
      });
    }
  }
  const previousEntries = Array.from(previousItems.entries());
  for (const [name, item] of previousEntries) {
    if (!currentItems.has(name)) {
      changes.push({
        itemName: item.name,
        changeType: "removed",
        previousValue: item.priceFormatted || "No price",
        newValue: null,
        priceDelta: null,
        significance: item.category === "cocktail" ? "high" : "medium"
      });
    }
  }
  for (const [name, currentItem] of currentEntries) {
    const previousItem = previousItems.get(name);
    if (previousItem && currentItem.price !== null && previousItem.price !== null) {
      if (currentItem.price !== previousItem.price) {
        const delta = currentItem.price - previousItem.price;
        changes.push({
          itemName: currentItem.name,
          changeType: "price_change",
          previousValue: previousItem.price,
          newValue: currentItem.price,
          priceDelta: delta,
          significance: Math.abs(delta) >= 2 ? "high" : "low"
        });
      }
    }
  }
  const priceChanges = changes.filter((c) => c.changeType === "price_change");
  const priceIncreases = priceChanges.filter((c) => (c.priceDelta || 0) > 0).length;
  const priceDecreases = priceChanges.filter((c) => (c.priceDelta || 0) < 0).length;
  const avgPriceChange = priceChanges.length > 0 ? priceChanges.reduce((sum, c) => sum + (c.priceDelta || 0), 0) / priceChanges.length : null;
  const currentSpirits = /* @__PURE__ */ new Set();
  const previousSpirits = /* @__PURE__ */ new Set();
  current.items.forEach((i) => i.spiritIngredients.forEach((s) => currentSpirits.add(s.toLowerCase())));
  previous.items.forEach((i) => i.spiritIngredients.forEach((s) => previousSpirits.add(s.toLowerCase())));
  const newSpiritsDetected = Array.from(currentSpirits).filter((s) => !previousSpirits.has(s));
  const removedSpirits = Array.from(previousSpirits).filter((s) => !currentSpirits.has(s));
  return {
    accountId: current.accountId,
    currentVisitId: current.visitId,
    previousVisitId: previous.visitId,
    previousVisitDate: previous.extractedAt,
    changes,
    summary: {
      itemsAdded: changes.filter((c) => c.changeType === "added").length,
      itemsRemoved: changes.filter((c) => c.changeType === "removed").length,
      priceIncreases,
      priceDecreases,
      avgPriceChange,
      newSpiritsDetected,
      removedSpirits
    },
    aiInsight: null
    // Will be populated by AI analysis
  };
}

// server/routes.ts
var objectStorage = new ObjectStorageService();
var uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
function extractProductsFromText(text2) {
  const lines = text2.split("\n");
  const priceLines = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.includes("$") || /\d+\s*mL/i.test(trimmed)) {
      if (!trimmed.includes("PRICE") && !trimmed.includes("SIZE") && !trimmed.includes("BRAND")) {
        priceLines.push(trimmed);
      }
    }
  }
  if (priceLines.length > 0) {
    return `COMPANY PRICING DATA:
${priceLines.slice(0, 100).join("\n")}`;
  }
  return "Note: Company documents are included for reference. The AI must only recommend brands from the APPROVED BRANDS LIST.";
}
function generateReportContentText(analysis, accountName) {
  const sections = [];
  const toArray = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === "string") return [val];
    return [];
  };
  sections.push(`BARSCAN REPORT: ${accountName}`);
  sections.push(`Generated: ${(/* @__PURE__ */ new Date()).toISOString()}`);
  sections.push("");
  if (analysis.accountSnapshot) {
    sections.push("=== ACCOUNT SNAPSHOT ===");
    sections.push(analysis.accountSnapshot);
    sections.push("");
  }
  if (analysis.aboutAccount) {
    sections.push("=== VENUE DETAILS ===");
    sections.push(`Type: ${analysis.aboutAccount.venueType || "N/A"}`);
    sections.push(`Concept: ${analysis.aboutAccount.conceptCuisine || "N/A"}`);
    sections.push(`Clientele: ${analysis.aboutAccount.clienteleType || "N/A"}`);
    sections.push(`Price Tier: ${analysis.aboutAccount.priceTier || "N/A"}`);
    sections.push("");
  }
  if (analysis.menuStyle) {
    sections.push("=== MENU STYLE ===");
    if (typeof analysis.menuStyle === "string") {
      sections.push(analysis.menuStyle);
    } else if (typeof analysis.menuStyle === "object") {
      if (analysis.menuStyle.classification) sections.push(`Classification: ${analysis.menuStyle.classification}`);
      if (analysis.menuStyle.justification) sections.push(`Justification: ${analysis.menuStyle.justification}`);
      if (analysis.menuStyle.description) sections.push(analysis.menuStyle.description);
    }
    sections.push("");
  }
  const ba = analysis.beverageAnalysis || analysis.currentBeverageAnalysis;
  if (ba) {
    sections.push("=== BEVERAGE ANALYSIS ===");
    if (ba.spiritCategories) {
      sections.push("Spirit Categories:");
      toArray(ba.spiritCategories).forEach((cat) => sections.push(`  - ${cat}`));
    }
    if (ba.spiritsAssessment) sections.push(`Spirits: ${ba.spiritsAssessment}`);
    if (ba.cocktailStyle || ba.cocktailProgram) sections.push(`Cocktail Style: ${ba.cocktailStyle || ba.cocktailProgram}`);
    if (ba.pricingTier) sections.push(`Pricing Tier: ${ba.pricingTier}`);
    if (ba.programStrength) sections.push(`Program Strength: ${ba.programStrength}`);
    if (ba.wineProgram) sections.push(`Wine: ${ba.wineProgram}`);
    if (ba.beerSelection) sections.push(`Beer: ${ba.beerSelection}`);
    sections.push("");
  }
  if (analysis.salesTactics) {
    sections.push("=== SALES TACTICS ===");
    if (analysis.salesTactics.openingLine) {
      sections.push(`Opening Line: ${analysis.salesTactics.openingLine}`);
    }
    if (toArray(analysis.salesTactics.pitchFocus).length) {
      sections.push("Pitch Focus:");
      toArray(analysis.salesTactics.pitchFocus).forEach((item) => sections.push(`  - ${item}`));
    }
    const sampleLines = analysis.salesTactics.sampleLines || analysis.salesTactics.openingLines;
    if (toArray(sampleLines).length) {
      sections.push("Sample Lines:");
      toArray(sampleLines).forEach((item) => sections.push(`  - ${item}`));
    }
    sections.push("");
  }
  if (analysis.strategicQuestions?.length) {
    sections.push("=== STRATEGIC QUESTIONS ===");
    toArray(analysis.strategicQuestions).forEach((q) => {
      if (typeof q === "string") sections.push(`  \u2022 ${q}`);
      else if (q.question) sections.push(`  \u2022 ${q.question}${q.rationale ? ` (${q.rationale})` : ""}`);
    });
    sections.push("");
  }
  if (analysis.opportunityMap) {
    sections.push("=== OPPORTUNITY MAP ===");
    if (Array.isArray(analysis.opportunityMap)) {
      analysis.opportunityMap.forEach((item) => {
        sections.push(`  ${item.cocktailName || item.name || "Opportunity"}:`);
        if (item.currentSpirit) sections.push(`    Current: ${item.currentSpirit}`);
        if (item.suggestedProduct) sections.push(`    Suggested: ${item.suggestedProduct}`);
        if (item.rationale) sections.push(`    ${item.rationale}`);
      });
    } else {
      if (toArray(analysis.opportunityMap.menuGaps).length) {
        sections.push("Menu Gaps:");
        toArray(analysis.opportunityMap.menuGaps).forEach((gap) => {
          if (typeof gap === "string") sections.push(`  - ${gap}`);
          else sections.push(`  - ${gap.gap || gap.category || "Gap"}: ${gap.opportunity || gap.description || ""}`);
        });
      }
      if (toArray(analysis.opportunityMap.whitespace).length) {
        sections.push("Whitespace Opportunities:");
        toArray(analysis.opportunityMap.whitespace).forEach((w) => sections.push(`  - ${w}`));
      }
    }
    sections.push("");
  }
  if (toArray(analysis.recommendedProducts).length) {
    sections.push("=== RECOMMENDED PRODUCTS ===");
    toArray(analysis.recommendedProducts).forEach((prod, idx) => {
      sections.push(`${idx + 1}. ${prod.skuName || prod.productName || prod.name || "Product"}`);
      if (prod.description) sections.push(`   Description: ${prod.description}`);
      if (prod.bestUseCase || prod.whyItFits) sections.push(`   Best Use: ${prod.bestUseCase || prod.whyItFits}`);
      if (prod.talkingAngle) sections.push(`   Talking Angle: ${prod.talkingAngle}`);
      if (prod.pitch || prod.menuPitch) sections.push(`   Pitch: ${prod.pitch || prod.menuPitch}`);
      if (prod.suggestedPrice) sections.push(`   Price: ${prod.suggestedPrice}`);
    });
    sections.push("");
  }
  if (analysis.competitionAnalysis) {
    sections.push("=== COMPETITION ANALYSIS ===");
    const ca = analysis.competitionAnalysis;
    if (ca.topCompetitors && ca.topCompetitors.length > 0) {
      sections.push("Top Competitors:");
      toArray(ca.topCompetitors).forEach((c) => {
        sections.push(`  - ${c.brandName || c.brand || c} (${c.category || "N/A"})`);
        if (c.ourSubstitute) sections.push(`    Our Substitute: ${c.ourSubstitute}`);
        if (c.substitutionRationale) sections.push(`    Rationale: ${c.substitutionRationale}`);
      });
    }
    if (ca.costComparison) {
      sections.push(`Cost Comparison: ${ca.costComparison}`);
    }
    if (ca.currentBrands && !ca.topCompetitors) {
      sections.push("Current Brands:");
      toArray(ca.currentBrands).forEach((b) => sections.push(`  - ${b}`));
    }
    if (ca.displacementTargets) {
      sections.push("Displacement Targets:");
      toArray(ca.displacementTargets).forEach((t) => {
        if (typeof t === "string") sections.push(`  - ${t}`);
        else sections.push(`  - ${t.brand || t.target}: ${t.strategy || ""}`);
      });
    }
    sections.push("");
  }
  if (analysis.pourCostAnalysis) {
    sections.push("=== POUR COST ANALYSIS ===");
    const pc = analysis.pourCostAnalysis;
    if (pc.targetBenchmark) sections.push(`Target Benchmark: ${pc.targetBenchmark}`);
    if (pc.cocktails?.length) {
      sections.push("Cocktail Pour Costs:");
      toArray(pc.cocktails).forEach((c) => {
        sections.push(`  ${c.cocktailName || c.name}: ${c.estimatedPourCost || c.pourCost || "N/A"}`);
        if (c.menuPrice) sections.push(`    Menu Price: ${c.menuPrice}`);
        if (c.estimatedCost) sections.push(`    Est. Cost: ${c.estimatedCost}`);
        if (c.profitabilityTag) sections.push(`    Status: ${c.profitabilityTag}`);
      });
    }
    if (pc.overallNotes) sections.push(`Notes: ${pc.overallNotes}`);
    if (pc.calculations?.length) {
      toArray(pc.calculations).forEach((calc) => {
        sections.push(`  ${calc.drink || calc.cocktail}: ${calc.pourCost || calc.cost || "N/A"}%`);
      });
    }
    if (pc.summary) sections.push(`Summary: ${pc.summary}`);
    sections.push("");
  }
  if (toArray(analysis.brandSpotlight).length) {
    sections.push("=== BRAND SPOTLIGHT ===");
    toArray(analysis.brandSpotlight).forEach((brand) => {
      sections.push(`Brand: ${brand.brandName || brand.name || "Brand"}`);
      if (brand.overview) sections.push(`  Overview: ${brand.overview}`);
      if (brand.venueFit) sections.push(`  Venue Fit: ${brand.venueFit}`);
      if (brand.pitchStrategy) sections.push(`  Pitch Strategy: ${brand.pitchStrategy}`);
      if (brand.keyProducts?.length) {
        sections.push("  Key Products:");
        toArray(brand.keyProducts).forEach((p) => {
          if (typeof p === "string") sections.push(`    - ${p}`);
          else sections.push(`    - ${p.name || p.sku}: ${p.price || ""}`);
        });
      }
      sections.push("");
    });
  }
  if (toArray(analysis.customCocktails).length) {
    sections.push("=== CUSTOM COCKTAIL SUGGESTIONS ===");
    toArray(analysis.customCocktails).forEach((cocktail) => {
      sections.push(`  ${cocktail.name || "Cocktail"}:`);
      if (cocktail.recipe) sections.push(`    Recipe: ${cocktail.recipe}`);
      if (cocktail.inspiration) sections.push(`    Inspiration: ${cocktail.inspiration}`);
    });
    sections.push("");
  }
  if (toArray(analysis.incentives).length) {
    sections.push("=== ACTIVE INCENTIVES ===");
    toArray(analysis.incentives).forEach((inc) => {
      if (typeof inc === "string") sections.push(`  - ${inc}`);
      else sections.push(`  - ${inc.name || inc.title}: ${inc.description || inc.details || ""}`);
    });
    sections.push("");
  }
  if (toArray(analysis.preMeetingChecklist).length) {
    sections.push("=== PRE-MEETING CHECKLIST ===");
    toArray(analysis.preMeetingChecklist).forEach((item) => sections.push(`  [ ] ${item}`));
    sections.push("");
  }
  if (analysis.dealStructure) {
    sections.push("=== DEAL STRUCTURE ===");
    const ds = analysis.dealStructure;
    if (ds.openingOffer) sections.push(`Opening Offer: ${ds.openingOffer}`);
    if (ds.targetVolume) sections.push(`Target Volume: ${ds.targetVolume}`);
    if (ds.discountTiers?.length) {
      sections.push("Discount Tiers:");
      toArray(ds.discountTiers).forEach((tier) => sections.push(`  - ${tier}`));
    }
    sections.push("");
  }
  if (analysis.followUpPlan) {
    sections.push("=== FOLLOW-UP PLAN ===");
    if (typeof analysis.followUpPlan === "string") {
      sections.push(analysis.followUpPlan);
    } else {
      if (analysis.followUpPlan.timeline) sections.push(`Timeline: ${analysis.followUpPlan.timeline}`);
      if (analysis.followUpPlan.actions?.length) {
        toArray(analysis.followUpPlan.actions).forEach((a) => sections.push(`  - ${a}`));
      }
    }
    sections.push("");
  }
  if (analysis.shareableSummary) {
    sections.push("=== SHAREABLE SUMMARY ===");
    toArray(analysis.shareableSummary).forEach((item) => sections.push(`\u2022 ${item}`));
    sections.push("");
  }
  return sections.join("\n");
}
var upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: { fileSize: 50 * 1024 * 1024 }
});
async function hydrateStageContext(stageOptions, companyId, accountZone) {
  const hydrated = { ...stageOptions };
  if (!hydrated.companyDocsContext) {
    console.log(`[BARSCAN HYDRATE] Re-fetching company docs context`);
    const companyDocs = await storage2.getCompanyDocuments(companyId);
    let fullCompanyText = "";
    for (const doc of companyDocs) {
      if (doc.documentUrl) {
        try {
          const response = await fetch(doc.documentUrl);
          if (response.ok) {
            const docBuffer = Buffer.from(await response.arrayBuffer());
            const docText = await extractTextFromFile(docBuffer, doc.filename || doc.title);
            fullCompanyText += `

[${doc.title}]
${docText}`;
          }
        } catch (err) {
          console.warn(`Failed to fetch company doc: ${doc.title}`);
        }
      }
    }
    hydrated.companyDocsContext = `COMPANY PORTFOLIO:
${fullCompanyText}`;
  }
  if (!hydrated.trainingDataContext) {
    console.log(`[BARSCAN HYDRATE] Re-fetching training data context`);
    let trainingDataContext = "";
    const trainingData = await storage2.getTrainingData(accountZone, "USA");
    for (const doc of trainingData) {
      trainingDataContext += `
${doc.name}: ${doc.typeOfDocument || ""}
`;
      if (doc.documentUrl) {
        const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
        if (docText) trainingDataContext += docText + "\n";
      }
    }
    hydrated.trainingDataContext = trainingDataContext;
  }
  if (!hydrated.brandInformation) {
    console.log(`[BARSCAN HYDRATE] Re-fetching brand information`);
    const brands = await storage2.getBrandsByCompany(companyId, accountZone || void 0);
    let brandInformation = "";
    for (const brand of brands.slice(0, 10)) {
      brandInformation += `

=== BRAND: ${brand.name} ===
`;
      brandInformation += `Category: ${brand.category || "Spirits"}
`;
      brandInformation += `Zones: ${brand.zone.join(", ")}
`;
    }
    hydrated.brandInformation = brandInformation;
    hydrated.brands = brands;
  }
  if (!hydrated.approvedBrandsList || hydrated.approvedBrandsList.length === 0) {
    console.log(`[BARSCAN HYDRATE] Re-fetching approved brands list`);
    const allBrands = await storage2.getAllBrandsByCompany(companyId);
    hydrated.approvedBrandsList = allBrands.map((b) => ({
      id: b.id,
      name: b.name,
      category: b.category || "Spirits",
      zones: b.zone
    }));
  }
  return hydrated;
}
async function registerRoutes(app2) {
  app2.get("/objects/*", async (req, res) => {
    try {
      const objectPath = req.path;
      console.log(`[OBJECTS] Serving file: ${objectPath}`);
      const filePath = objectPath.replace(/^\/objects\//, "");
      console.log(`[OBJECTS] Looking for file: ${filePath}`);
      const content = await objectStorage.downloadAsBytes(filePath);
      if (!content) {
        console.error(`[OBJECTS] File not found: ${filePath}`);
        return res.status(404).json({ error: "File not found" });
      }
      const ext = path.extname(filePath).toLowerCase();
      const contentTypes = {
        ".pdf": "application/pdf",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".gif": "image/gif",
        ".html": "text/html"
      };
      const contentType = contentTypes[ext] || "application/octet-stream";
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `inline; filename="${path.basename(objectPath)}"`);
      console.log(`[OBJECTS] Serving ${content.length} bytes as ${contentType}`);
      res.send(content);
    } catch (error) {
      console.error(`[OBJECTS] Error serving file: ${error.message}`);
      res.status(404).json({ error: "File not found" });
    }
  });
  app2.get("/api/accounts", async (req, res) => {
    try {
      const companyId = req.session.user?.companyId;
      const userName = req.session.user?.name;
      console.log(`[/api/accounts] User: ${userName}, CompanyId: ${companyId}`);
      const accounts2 = await storage2.getAccounts(companyId);
      res.json(accounts2);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch accounts" });
    }
  });
  app2.post("/api/accounts/check", async (req, res) => {
    try {
      const { placeId, accountName } = req.body;
      if (!placeId) {
        return res.status(400).json({ error: "placeId is required" });
      }
      const existingAccount = await storage2.getAccountByPlaceId(placeId);
      if (existingAccount) {
        console.log(`Duplicate account check: Found existing account "${existingAccount.name}" with Place ID ${placeId}`);
        return res.json({
          exists: true,
          recordId: existingAccount.id,
          accountName: existingAccount.name
        });
      }
      res.json({ exists: false });
    } catch (error) {
      console.error("Account duplicate check error:", error);
      res.status(500).json({ error: error.message || "Failed to check for duplicate" });
    }
  });
  app2.post("/api/accounts", async (req, res) => {
    try {
      const validatedData = insertAccountSchema.parse(req.body);
      if (validatedData.googlePlaceId) {
        const existingAccount = await storage2.getAccountByPlaceId(validatedData.googlePlaceId);
        if (existingAccount) {
          console.log(`Duplicate account prevented: "${validatedData.name}" already exists as "${existingAccount.name}"`);
          return res.status(409).json({
            error: "DUPLICATE_ACCOUNT",
            message: "An account with this location already exists",
            existingAccountId: existingAccount.id,
            existingAccountName: existingAccount.name
          });
        }
      }
      const correctedName = await correctAccountName(validatedData.name);
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      const accountData = { ...validatedData, name: correctedName };
      if (userId) accountData.userId = userId;
      if (companyId) accountData.companyId = companyId;
      const account = await storage2.createAccount(accountData);
      console.log(`\u2705 Created new account: ${account.name} (Place ID: ${account.googlePlaceId || "none"})`);
      if (account.website) {
        (async () => {
          try {
            const { gatherSocialIntelligence: gatherSocialIntelligence2 } = await Promise.resolve().then(() => (init_social_scraper(), social_scraper_exports));
            console.log(`\u{1F50D} Background: Gathering social intelligence for: ${account.name}`);
            const socialData = await gatherSocialIntelligence2(
              account.website,
              account.instagram
            );
            await storage2.updateAccountSocialIntelligence(account.id, {
              instagram: socialData.links.instagram || void 0,
              facebook: socialData.links.facebook || void 0,
              tiktok: socialData.links.tiktok || void 0,
              twitter: socialData.links.twitter || void 0,
              youtube: socialData.links.youtube || void 0,
              yelp: socialData.links.yelp || void 0,
              socialIntelligence: JSON.stringify(socialData)
            });
            console.log(`\u2705 Background: Updated social intelligence for: ${account.name}`);
          } catch (socialError) {
            console.error(`\u26A0\uFE0F Background social scraping failed for ${account.name}:`, socialError.message);
          }
        })();
      }
      res.json(account);
    } catch (error) {
      console.error("Account creation error:", error);
      res.status(400).json({ error: error.message || "Invalid account data" });
    }
  });
  app2.get("/api/accounts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const account = await storage2.getAccount(id);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      res.json(account);
    } catch (error) {
      console.error("Error fetching account:", error);
      res.status(500).json({ error: "Failed to fetch account" });
    }
  });
  app2.post("/api/accounts/:id/upload-media", upload.array("media", 10), async (req, res) => {
    try {
      const { id } = req.params;
      const account = await storage2.getAccount(id);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      const files = req.files;
      if (!files || files.length === 0) {
        return res.status(400).json({ error: "No files uploaded" });
      }
      let existingUrls = [];
      if (account.mediaUrls) {
        try {
          existingUrls = JSON.parse(account.mediaUrls);
        } catch (e) {
          existingUrls = [];
        }
      }
      const newUrls = [];
      for (const file of files) {
        try {
          const { ObjectStorageService: ObjectStorageService2 } = await Promise.resolve().then(() => (init_objectStorage(), objectStorage_exports));
          const objectStorage3 = new ObjectStorageService2();
          const uploadedUrl = await objectStorage3.uploadFile(
            file.path,
            `accounts/${id}/${file.filename}`,
            file.mimetype
          );
          newUrls.push(uploadedUrl);
          console.log(`\u2705 Uploaded media for account ${id}: ${uploadedUrl}`);
        } catch (uploadError) {
          console.error(`Failed to upload file ${file.filename}:`, uploadError);
          newUrls.push(`/uploads/${file.filename}`);
        }
      }
      const allUrls = [...existingUrls, ...newUrls];
      await storage2.updateAccountMedia(id, allUrls);
      res.json({
        success: true,
        uploadedCount: newUrls.length,
        totalMedia: allUrls.length,
        mediaUrls: allUrls
      });
    } catch (error) {
      console.error("Media upload error:", error);
      res.status(500).json({ error: error.message || "Failed to upload media" });
    }
  });
  app2.post("/api/accounts/:id/refresh-social", async (req, res) => {
    try {
      const { id } = req.params;
      const account = await storage2.getAccount(id);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      const { gatherSocialIntelligence: gatherSocialIntelligence2 } = await Promise.resolve().then(() => (init_social_scraper(), social_scraper_exports));
      console.log(`\u{1F50D} Gathering social intelligence for account: ${account.name}`);
      const socialData = await gatherSocialIntelligence2(
        account.website,
        account.instagram
      );
      await storage2.updateAccountSocialIntelligence(id, {
        instagram: socialData.links.instagram || void 0,
        facebook: socialData.links.facebook || void 0,
        tiktok: socialData.links.tiktok || void 0,
        twitter: socialData.links.twitter || void 0,
        youtube: socialData.links.youtube || void 0,
        yelp: socialData.links.yelp || void 0,
        socialIntelligence: JSON.stringify(socialData)
      });
      console.log(`\u2705 Updated social intelligence for account: ${account.name}`);
      res.json({
        success: true,
        socialLinks: socialData.links,
        instagramProfile: socialData.instagram ? {
          handle: socialData.instagram.handle,
          bio: socialData.instagram.bio,
          followerCount: socialData.instagram.followerCount,
          postCount: socialData.instagram.postCount,
          isVerified: socialData.instagram.isVerified
        } : null,
        contentThemes: socialData.contentThemes,
        postingFrequency: socialData.postingFrequency,
        aestheticAnalysis: socialData.aestheticAnalysis
      });
    } catch (error) {
      console.error("Social intelligence refresh error:", error);
      res.status(500).json({ error: error.message || "Failed to refresh social intelligence" });
    }
  });
  app2.get("/api/company-documents", async (req, res) => {
    try {
      const { category } = req.query;
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      const userName = req.session.user?.name;
      console.log(`
========================================`);
      console.log(`[/api/company-documents] REQUEST`);
      console.log(`[/api/company-documents] User: ${userName}`);
      console.log(`[/api/company-documents] Company: ${companyName} (${companyId})`);
      console.log(`========================================`);
      if (!companyId) {
        console.log(`[/api/company-documents] BLOCKED: No companyId`);
        return res.status(403).json({
          error: "Access denied: No company affiliation found"
        });
      }
      const documents = category ? await storage2.getCompanyDocumentsByCategory(category, companyId) : await storage2.getCompanyDocuments(companyId);
      console.log(`[/api/company-documents] Returning ${documents.length} documents`);
      res.json(documents);
    } catch (error) {
      console.error(`[/api/company-documents] ERROR:`, error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });
  app2.post("/api/company-documents", (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            error: "File is too large. Maximum size is 50MB."
          });
        }
        console.error("Multer error:", err);
        return res.status(400).json({
          error: err.message || "File upload failed"
        });
      }
      next();
    });
  }, async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      const title = Array.isArray(req.body.title) ? req.body.title[0] : req.body.title;
      const category = Array.isArray(req.body.category) ? req.body.category[0] : req.body.category;
      const sanitizedFilename = path.basename(req.file.filename);
      if (!title || typeof title !== "string" || title.trim() === "") {
        return res.status(400).json({ error: "Document title is required" });
      }
      if (!category || typeof category !== "string" || category.trim() === "") {
        return res.status(400).json({ error: "Document category is required" });
      }
      const companyId = req.session.user?.companyId;
      if (!companyId) {
        return res.status(403).json({
          error: "Access denied: No company affiliation found"
        });
      }
      const validatedData = insertCompanyDocumentSchema.parse({
        title: title.trim(),
        category: category.trim(),
        filename: sanitizedFilename,
        companyId
      });
      const document = await storage2.createCompanyDocument(validatedData);
      res.json(document);
    } catch (error) {
      console.error("Document upload error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid document data", details: error.errors });
      }
      res.status(500).json({ error: error.message || "Failed to upload document" });
    }
  });
  app2.delete("/api/company-documents/:id", async (req, res) => {
    try {
      const document = await storage2.getCompanyDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      const userCompanyId = req.session.user?.companyId;
      if (!userCompanyId) {
        return res.status(403).json({
          error: "Access denied: No company affiliation found"
        });
      }
      if (document.companyId !== userCompanyId) {
        return res.status(403).json({
          error: "You do not have permission to delete this document"
        });
      }
      const filePath = path.join(uploadsDir, document.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      await storage2.deleteCompanyDocument(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Document delete error:", error);
      res.status(500).json({ error: error.message || "Failed to delete document" });
    }
  });
  app2.get("/api/visits", async (req, res) => {
    try {
      const { accountId } = req.query;
      const visits2 = accountId ? await storage2.getVisitsByAccount(accountId) : await storage2.getVisits();
      res.json(visits2);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch visits" });
    }
  });
  app2.post(
    "/api/visits",
    upload.fields([
      { name: "cocktailMenu", maxCount: 10 },
      { name: "wineList", maxCount: 10 },
      { name: "foodMenu", maxCount: 10 },
      { name: "additionalDocs", maxCount: 10 }
    ]),
    async (req, res) => {
      try {
        let { accountName, accountId, website, instagram, facebook, zone, placeId, address, phone, googleMapsUrl, venueType } = req.body;
        accountName = Array.isArray(accountName) ? accountName[0] : accountName;
        accountId = Array.isArray(accountId) ? accountId[0] : accountId;
        website = Array.isArray(website) ? website[0] : website;
        instagram = Array.isArray(instagram) ? instagram[0] : instagram;
        facebook = Array.isArray(facebook) ? facebook[0] : facebook;
        zone = Array.isArray(zone) ? zone[0] : zone;
        placeId = Array.isArray(placeId) ? placeId[0] : placeId;
        address = Array.isArray(address) ? address[0] : address;
        phone = Array.isArray(phone) ? phone[0] : phone;
        googleMapsUrl = Array.isArray(googleMapsUrl) ? googleMapsUrl[0] : googleMapsUrl;
        venueType = Array.isArray(venueType) ? venueType[0] : venueType;
        if (!accountName || typeof accountName !== "string" || accountName.trim() === "") {
          return res.status(400).json({ error: "Account name is required" });
        }
        const files = req.files;
        const cocktailMenuFiles = files?.cocktailMenu || [];
        const wineListFiles = files?.wineList || [];
        const foodMenuFiles = files?.foodMenu || [];
        const additionalDocsFiles = files?.additionalDocs || [];
        if (cocktailMenuFiles.length === 0 && wineListFiles.length === 0 && foodMenuFiles.length === 0) {
          return res.status(400).json({ error: "At least one menu file is required" });
        }
        const userId = req.session.user?.userId;
        const companyId = req.session.user?.companyId;
        if (!companyId) {
          return res.status(403).json({ error: "Access denied: No company affiliation found" });
        }
        let validAccountId = accountId;
        if (!validAccountId) {
          const existingAccounts = await storage2.getAccounts();
          const existingAccount = existingAccounts.find(
            (acc) => acc.name.toLowerCase() === accountName.toLowerCase()
          );
          if (existingAccount) {
            validAccountId = existingAccount.id;
            if (website || instagram || facebook || zone || address || phone || placeId) {
              await storage2.updateAccount(validAccountId, {
                website: website || existingAccount.website,
                instagram: instagram || existingAccount.instagram,
                facebook: facebook || existingAccount.facebook,
                zone: zone || existingAccount.zone,
                formattedAddress: address || existingAccount.formattedAddress,
                phone: phone || existingAccount.phone,
                googlePlaceId: placeId || existingAccount.googlePlaceId
              });
            }
          } else {
            const validatedAccountData = insertAccountSchema.parse({
              name: accountName,
              type: "Restaurant",
              website: website || void 0,
              instagram: instagram || void 0,
              facebook: facebook || void 0,
              zone: zone || void 0,
              formattedAddress: address || void 0,
              phone: phone || void 0,
              googlePlaceId: placeId || void 0
            });
            const newAccount = await storage2.createAccount({
              ...validatedAccountData,
              userId,
              companyId
            });
            validAccountId = newAccount.id;
          }
        }
        const menuUrls = [];
        const allMenuFiles = [...cocktailMenuFiles, ...wineListFiles, ...foodMenuFiles, ...additionalDocsFiles];
        for (const file of allMenuFiles) {
          try {
            const uploadedUrl = await objectStorage.uploadFile(
              file.path,
              `menus/${validAccountId}/${file.filename}`,
              file.mimetype
            );
            menuUrls.push(uploadedUrl);
          } catch (uploadError) {
            console.error(`Failed to upload ${file.filename}:`, uploadError.message);
            menuUrls.push(`/uploads/${file.filename}`);
          }
        }
        let cocktailMenuText = null;
        let wineListText = null;
        let foodMenuText = null;
        let additionalDocsText = null;
        console.log(`Extracting text from ${allMenuFiles.length} menu files...`);
        const extractFromFile = async (file) => {
          try {
            const buffer = fs.readFileSync(file.path);
            const text2 = await extractTextFromFile(buffer, file.originalname || file.filename);
            return text2;
          } catch (err) {
            console.error(`Failed to extract text from ${file.originalname}: ${err.message}`);
            return "";
          }
        };
        for (const file of cocktailMenuFiles) {
          const text2 = await extractFromFile(file);
          if (text2) cocktailMenuText = cocktailMenuText ? cocktailMenuText + "\n\n" + text2 : text2;
        }
        for (const file of wineListFiles) {
          const text2 = await extractFromFile(file);
          if (text2) wineListText = wineListText ? wineListText + "\n\n" + text2 : text2;
        }
        for (const file of foodMenuFiles) {
          const text2 = await extractFromFile(file);
          if (text2) foodMenuText = foodMenuText ? foodMenuText + "\n\n" + text2 : text2;
        }
        for (const file of additionalDocsFiles) {
          const text2 = await extractFromFile(file);
          if (text2) additionalDocsText = additionalDocsText ? additionalDocsText + "\n\n" + text2 : text2;
        }
        for (const file of allMenuFiles) {
          try {
            if (fs.existsSync(file.path)) {
              fs.unlinkSync(file.path);
            }
          } catch (cleanupErr) {
            console.error(`Failed to cleanup temp file ${file.path}`);
          }
        }
        const MAX_MENU_TEXT_LENGTH = 9e4;
        let combinedMenuText = [cocktailMenuText, wineListText, foodMenuText, additionalDocsText].filter(Boolean).join("\n\n---\n\n");
        if (combinedMenuText.length > MAX_MENU_TEXT_LENGTH) {
          console.warn(`Menu text truncated from ${combinedMenuText.length} to ${MAX_MENU_TEXT_LENGTH} chars`);
          combinedMenuText = combinedMenuText.substring(0, MAX_MENU_TEXT_LENGTH);
        }
        console.log(`Extracted ${combinedMenuText.length} characters of menu text`);
        const getFinalFilename = (files2) => {
          if (files2.length === 0) return null;
          if (files2.length === 1) return files2[0].filename;
          return `${files2[0].filename} (+${files2.length - 1} more)`;
        };
        const initialAnalysis = JSON.stringify({
          menuText: combinedMenuText || "",
          _currentStage: 0
          // Start at stage 0 - no stages completed yet
        });
        const visit = await storage2.createVisit({
          accountId: validAccountId,
          accountName,
          foodMenuFilename: getFinalFilename(foodMenuFiles),
          cocktailMenuFilename: getFinalFilename(cocktailMenuFiles),
          additionalDocsFilename: getFinalFilename(additionalDocsFiles),
          menuUrls: menuUrls.length > 0 ? JSON.stringify(menuUrls) : null,
          pitchSummary: null,
          barscanAnalysis: initialAnalysis
        }, userId, companyId);
        await storage2.updateAccountLastVisit(validAccountId);
        if (menuUrls.length > 0) {
          await storage2.attachUploadedContentToVisit(visit.id, menuUrls);
        }
        console.log(`Visit created with menu text: ${visit.id} for account ${accountName}`);
        res.json({ visit });
      } catch (error) {
        console.error("Visit creation error:", error);
        res.status(500).json({ error: error.message || "Failed to create visit" });
      }
    }
  );
  app2.get("/api/visits/:id", async (req, res) => {
    try {
      const visit = await storage2.getVisit(req.params.id);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      if (visit.barscanAnalysis) {
        try {
          const parsed = JSON.parse(visit.barscanAnalysis);
          console.log(`[VISIT DEBUG] Visit ${visit.id} barscanAnalysis:`);
          console.log(`  - accountSnapshot: ${parsed.accountSnapshot?.substring(0, 50) || "MISSING"}...`);
          console.log(`  - recommendedProducts count: ${parsed.recommendedProducts?.length || 0}`);
          if (parsed.recommendedProducts?.length > 0) {
            console.log(`  - First product: ${JSON.stringify(parsed.recommendedProducts[0])}`);
          }
          console.log(`  - _currentStage: ${parsed._currentStage}`);
        } catch (e) {
          console.log(`[VISIT DEBUG] Failed to parse barscanAnalysis:`, e);
        }
      } else {
        console.log(`[VISIT DEBUG] Visit ${visit.id} has NO barscanAnalysis`);
      }
      const recommendations = await storage2.getPitchRecommendationsByVisit(visit.id);
      const pourCostAnalysis2 = await storage2.getPourCostAnalysisByVisit(visit.id);
      const actionItems2 = await storage2.getActionItemsByVisit(visit.id);
      res.json({ visit, recommendations, pourCostAnalysis: pourCostAnalysis2, actionItems: actionItems2 });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch visit details" });
    }
  });
  app2.delete("/api/visits/:id", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Report not found" });
      }
      const account = await storage2.getAccount(visit.accountId);
      const userCompanyId = req.session.user?.companyId;
      if (!userCompanyId) {
        return res.status(403).json({ error: "Access denied: Not authenticated" });
      }
      if (account && account.companyId !== userCompanyId) {
        return res.status(403).json({ error: "You do not have permission to delete this report" });
      }
      await storage2.deleteVisit(visitId);
      res.status(204).send();
    } catch (error) {
      console.error("Delete visit error:", error);
      res.status(500).json({ error: error.message || "Failed to delete report" });
    }
  });
  app2.post(
    "/api/visits/analyze",
    upload.fields([
      { name: "cocktailMenu", maxCount: 10 },
      { name: "wineList", maxCount: 10 },
      { name: "foodMenu", maxCount: 10 },
      { name: "additionalDocs", maxCount: 10 }
    ]),
    async (req, res) => {
      try {
        let { accountName, accountId, website, instagram, facebook, zone } = req.body;
        accountName = Array.isArray(accountName) ? accountName[0] : accountName;
        accountId = Array.isArray(accountId) ? accountId[0] : accountId;
        website = Array.isArray(website) ? website[0] : website;
        instagram = Array.isArray(instagram) ? instagram[0] : instagram;
        facebook = Array.isArray(facebook) ? facebook[0] : facebook;
        zone = Array.isArray(zone) ? zone[0] : zone;
        if (!accountName || typeof accountName !== "string" || accountName.trim() === "") {
          return res.status(400).json({ error: "Account name is required" });
        }
        const files = req.files;
        const cocktailMenuFiles = files?.cocktailMenu || [];
        const wineListFiles = files?.wineList || [];
        const foodMenuFiles = files?.foodMenu || [];
        const additionalDocsFiles = files?.additionalDocs || [];
        let cocktailMenuText = null;
        let wineListText = null;
        let foodMenuText = null;
        let additionalDocsText = null;
        try {
          if (foodMenuFiles.length > 0) {
            const textParts = [];
            for (let i = 0; i < foodMenuFiles.length; i++) {
              const file = foodMenuFiles[i];
              const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
              const extractedText = await extractTextFromFile(buffer, file.filename);
              if (extractedText) {
                textParts.push(`[Page ${i + 1}]
${extractedText}`);
              }
            }
            foodMenuText = textParts.length > 0 ? textParts.join("\n\n") : null;
            console.log(`Extracted text from ${foodMenuFiles.length} food menu page(s)`);
          }
          if (cocktailMenuFiles.length > 0) {
            const textParts = [];
            for (let i = 0; i < cocktailMenuFiles.length; i++) {
              const file = cocktailMenuFiles[i];
              const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
              const extractedText = await extractTextFromFile(buffer, file.filename);
              if (extractedText) {
                textParts.push(`[Page ${i + 1}]
${extractedText}`);
              }
            }
            cocktailMenuText = textParts.length > 0 ? textParts.join("\n\n") : null;
            console.log(`Extracted text from ${cocktailMenuFiles.length} cocktail menu page(s)`);
          }
          if (wineListFiles.length > 0) {
            const textParts = [];
            for (let i = 0; i < wineListFiles.length; i++) {
              const file = wineListFiles[i];
              const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
              const extractedText = await extractTextFromFile(buffer, file.filename);
              if (extractedText) {
                textParts.push(`[Page ${i + 1}]
${extractedText}`);
              }
            }
            wineListText = textParts.length > 0 ? textParts.join("\n\n") : null;
            console.log(`Extracted text from ${wineListFiles.length} wine list page(s)`);
          }
          if (additionalDocsFiles.length > 0) {
            const textParts = [];
            for (let i = 0; i < additionalDocsFiles.length; i++) {
              const file = additionalDocsFiles[i];
              const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
              const extractedText = await extractTextFromFile(buffer, file.filename);
              if (extractedText) {
                textParts.push(`[Additional Doc ${i + 1}]
${extractedText}`);
              }
            }
            additionalDocsText = textParts.length > 0 ? textParts.join("\n\n") : null;
            console.log(`Extracted text from ${additionalDocsFiles.length} additional doc(s)`);
          }
        } catch (fileError) {
          console.error("File extraction error:", fileError);
          return res.status(400).json({
            error: `Error processing menu files: ${fileError.message}`
          });
        }
        if (!cocktailMenuText && !wineListText && !foodMenuText) {
          return res.status(400).json({
            error: "At least one menu (cocktail, wine, or food) is required for analysis"
          });
        }
        const userId = req.session.user?.userId;
        const companyId = req.session.user?.companyId;
        if (!companyId) {
          return res.status(403).json({
            error: "Access denied: No company affiliation found"
          });
        }
        const creditCheck = await checkCredits(companyId);
        if (!creditCheck.hasCredits) {
          console.log(`Credit check failed for company ${companyId}: ${creditCheck.remainingCredits} credits remaining`);
          return res.status(402).json({
            error: "No credits remaining. Please purchase a credit pack to continue generating reports.",
            creditsRemaining: creditCheck.remainingCredits
          });
        }
        console.log(`Credit check passed for company ${companyId}: ${creditCheck.remainingCredits} credits remaining`);
        console.log(`[BARSCAN] Fetching company documents for companyId: ${companyId}`);
        const companyDocs = await storage2.getCompanyDocuments(companyId);
        console.log(`[BARSCAN] Found ${companyDocs.length} company documents with visibleToReps=true`);
        if (companyDocs.length > 0) {
          console.log(`[BARSCAN] Document titles: ${companyDocs.map((d) => d.title).join(", ")}`);
        }
        let fullCompanyText = "";
        for (const doc of companyDocs) {
          try {
            if (doc.documentUrl) {
              const response = await fetch(doc.documentUrl);
              if (response.ok) {
                const docBuffer = Buffer.from(await response.arrayBuffer());
                const filename = doc.filename || doc.title || "document.pdf";
                const docText = await extractTextFromFile(docBuffer, filename);
                fullCompanyText += `

[${doc.title}]
${docText}`;
                console.log(`Extracted ${docText.length} characters from company document: ${doc.title}`);
              } else {
                console.warn(`Failed to fetch company document from URL: ${doc.title}`);
              }
            } else {
              const docFilePath = path.join(uploadsDir, doc.filename);
              if (fs.existsSync(docFilePath)) {
                const docBuffer = fs.readFileSync(docFilePath);
                const docText = await extractTextFromFile(docBuffer, doc.filename);
                fullCompanyText += `

[${doc.title}]
${docText}`;
              } else {
                console.warn(`Company document not available: ${doc.title}`);
              }
            }
          } catch (docError) {
            console.warn(`Failed to extract text from company document ${doc.title}:`, docError);
          }
        }
        const productList = extractProductsFromText(fullCompanyText);
        console.log(`[BARSCAN] Extracted product list (${productList.length} chars): ${productList.substring(0, 200)}...`);
        console.log(`[BARSCAN] Full company text length: ${fullCompanyText.length} chars`);
        let fullContext = `COMPANY PORTFOLIO:
${productList}

DETAILED INFORMATION:
${fullCompanyText || "No detailed documents"}`;
        if (additionalDocsText) {
          fullContext += `

ADDITIONAL UPLOADED DOCUMENTS:
${additionalDocsText}`;
        }
        let accountZone = zone;
        if (!accountZone && accountId) {
          const existingAccount = await storage2.getAccount(accountId);
          accountZone = existingAccount?.zone || null;
        }
        const computedBrandPriorities = await storage2.computeBrandPriorities({
          companyId,
          zone: accountZone,
          userId
        });
        const brands = await storage2.getBrandsByCompany(companyId, accountZone || void 0);
        console.log(`Found ${brands.length} active brands for company ${companyId}` + (accountZone ? ` in zone "${accountZone}"` : ""));
        const priorityMap = new Map(computedBrandPriorities.map((bp) => [bp.brandId, bp]));
        const sortedBrands = [...brands].sort((a, b) => {
          const priorityA = priorityMap.get(a.id)?.totalScore || 0;
          const priorityB = priorityMap.get(b.id)?.totalScore || 0;
          if (priorityB !== priorityA) return priorityB - priorityA;
          return b.paidIntensity - a.paidIntensity;
        }).slice(0, 5);
        const activeIncentives = await storage2.getIncentives({
          companyId,
          territory: accountZone,
          userId
        });
        let incentivesContext = "";
        if (activeIncentives.length > 0) {
          incentivesContext = "\n\nACTIVE INCENTIVES & PROMOTIONS:\n";
          for (const incentive of activeIncentives) {
            incentivesContext += `- ${incentive.name}${incentive.brandName ? ` (${incentive.brandName})` : ""}: ${incentive.description || "Active promotion"}
`;
            if (incentive.requiredPriorityBoost) {
              incentivesContext += `  * PRIORITY PUSH - Emphasize this in recommendations!
`;
            }
          }
        }
        const paidBrands = brands.filter((b) => b.paidIntensity > 1);
        const hasPaidBrands = paidBrands.length > 0;
        console.log(`Brand Spotlight: Found ${paidBrands.length} brands with Paid Intensity > 1%`);
        if (hasPaidBrands) {
          const sortedForLog = [...paidBrands].sort((a, b) => b.paidIntensity - a.paidIntensity);
          console.log(`Brand Spotlight brands (sorted by intensity): ${sortedForLog.map((b) => `${b.name} (${b.paidIntensity}%)`).join(", ")}`);
        }
        const brandIds = sortedBrands.map((b) => b.id);
        const brandDocumentsByBrand = await storage2.getBrandDocumentsForBrands(brandIds);
        const paidBrandIds = paidBrands.map((b) => b.id);
        const paidBrandDocsByBrand = await storage2.getBrandDocumentsForBrands(paidBrandIds);
        let brandSpotlightInfo = "";
        if (hasPaidBrands) {
          const sortedPaidBrands = [...paidBrands].sort((a, b) => b.paidIntensity - a.paidIntensity);
          for (const brand of sortedPaidBrands) {
            brandSpotlightInfo += `

=== SPOTLIGHT BRAND: ${brand.name} ===
`;
            brandSpotlightInfo += `Category: ${brand.category || "Spirits"}
`;
            brandSpotlightInfo += `Available Zones: ${brand.zone.join(", ")}
`;
            if (brand.brandTrainingDocs && brand.brandTrainingDocs.length > 0) {
              for (const doc of brand.brandTrainingDocs) {
                const docText = await extractTextFromAttachmentURL(doc.url, doc.filename);
                if (docText) {
                  brandSpotlightInfo += `
[Training Doc: ${doc.filename}]
${docText}
`;
                }
              }
            }
            const brandDocs = paidBrandDocsByBrand.get(brand.id) || [];
            if (brandDocs.length > 0) {
              brandSpotlightInfo += `
--- Brand Documents ---
`;
              for (const brandDoc of brandDocs) {
                if (brandDoc.fileUrl) {
                  const docText = await extractTextFromAttachmentURL(brandDoc.fileUrl, brandDoc.name);
                  if (docText) {
                    brandSpotlightInfo += `
[${brandDoc.category || "Document"}: ${brandDoc.name}]
${docText}
`;
                  }
                }
              }
            }
          }
        }
        let incentivesDetailedInfo = "";
        if (activeIncentives.length > 0) {
          incentivesDetailedInfo = "\n\n=== ACTIVE INCENTIVES FROM INCENTIVES TABLE ===\n";
          for (const incentive of activeIncentives) {
            incentivesDetailedInfo += `
--- ${incentive.name} ---
`;
            incentivesDetailedInfo += `Brand: ${incentive.brandName || "General"}
`;
            if (incentive.description) incentivesDetailedInfo += `Description: ${incentive.description}
`;
            if (incentive.startDate) incentivesDetailedInfo += `Start Date: ${incentive.startDate.toISOString().split("T")[0]}
`;
            if (incentive.endDate) incentivesDetailedInfo += `End Date: ${incentive.endDate.toISOString().split("T")[0]}
`;
            if (incentive.requiredPriorityBoost) incentivesDetailedInfo += `*** REQUIRED PRIORITY BOOST - Must include this incentive! ***
`;
          }
        }
        if (hasPaidBrands) {
          brandSpotlightInfo += incentivesDetailedInfo;
        }
        let brandInformation = "";
        for (const brand of sortedBrands) {
          brandInformation += `

=== BRAND: ${brand.name} ===
`;
          brandInformation += `Category: ${brand.category || "Spirits"}
`;
          brandInformation += `Available Zones: ${brand.zone.join(", ")}
`;
          if (brand.brandTrainingDocs && brand.brandTrainingDocs.length > 0) {
            for (const doc of brand.brandTrainingDocs) {
              const docText = await extractTextFromAttachmentURL(doc.url, doc.filename);
              if (docText) {
                brandInformation += `
[Training Doc: ${doc.filename}]
${docText}
`;
              }
            }
          }
          if (brand.zonePromotions && brand.zonePromotions.length > 0) {
            for (const promo of brand.zonePromotions) {
              const promoText = await extractTextFromAttachmentURL(promo.url, promo.filename);
              if (promoText) {
                brandInformation += `
[Zone Promotion: ${promo.filename}]
${promoText}
`;
              }
            }
          }
          const brandDocs = brandDocumentsByBrand.get(brand.id) || [];
          if (brandDocs.length > 0) {
            brandInformation += `
--- Brand Documents ---
`;
            for (const brandDoc of brandDocs) {
              if (brandDoc.fileUrl) {
                const docText = await extractTextFromAttachmentURL(brandDoc.fileUrl, brandDoc.name);
                if (docText) {
                  brandInformation += `
[${brandDoc.category || "Document"}: ${brandDoc.name}]
${docText}
`;
                }
              }
            }
          }
        }
        brandInformation += incentivesContext;
        let trainingDataContext = "";
        try {
          console.log(`[TRAINING DATA] Fetching training data for zone=${accountZone}, country=USA`);
          const trainingData = await storage2.getTrainingData(accountZone || void 0, "USA");
          console.log(`[TRAINING DATA] Found ${trainingData.length} training documents`);
          if (trainingData.length > 0) {
            trainingDataContext = "CRUNCH HOSPITALITY TRAINING MATERIALS & SALES METHODOLOGIES:\n";
            trainingDataContext += "Use these training materials to inform your recommendations and sales approach.\n\n";
            for (const doc of trainingData) {
              console.log(`[TRAINING DATA] Processing: ${doc.name} (type: ${doc.typeOfDocument}, hasURL: ${!!doc.documentUrl})`);
              trainingDataContext += `
=== ${doc.name.toUpperCase()} ===
`;
              trainingDataContext += `Type: ${doc.typeOfDocument || "General Training"}
`;
              if (doc.documentUrl) {
                const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
                if (docText) {
                  console.log(`[TRAINING DATA] Extracted ${docText.length} chars from ${doc.name}`);
                  trainingDataContext += `Content:
${docText}
`;
                } else {
                  console.warn(`[TRAINING DATA] No text extracted from ${doc.name}`);
                  trainingDataContext += `(Document content not available)
`;
                }
              } else {
                console.log(`[TRAINING DATA] No URL for ${doc.name}`);
                trainingDataContext += `(No document URL available)
`;
              }
            }
            console.log(`[TRAINING DATA] Final training context length: ${trainingDataContext.length} chars`);
          } else {
            console.log(`[TRAINING DATA] No training documents found for zone=${accountZone}`);
          }
        } catch (trainingError) {
          console.error("[TRAINING DATA] Error loading training data:", trainingError);
        }
        let validAccountId = accountId;
        let accountDetails = null;
        if (!validAccountId) {
          const existingAccounts = await storage2.getAccounts();
          const existingAccount = existingAccounts.find(
            (acc) => acc.name.toLowerCase() === accountName.toLowerCase()
          );
          if (existingAccount) {
            validAccountId = existingAccount.id;
            accountDetails = existingAccount;
            if (website || instagram || facebook || zone) {
              await storage2.updateAccount(validAccountId, {
                website: website || existingAccount.website,
                instagram: instagram || existingAccount.instagram,
                facebook: facebook || existingAccount.facebook,
                zone: zone || existingAccount.zone
              });
            }
          } else {
            const validatedAccountData = insertAccountSchema.parse({
              name: accountName,
              type: "Restaurant",
              website: website || void 0,
              instagram: instagram || void 0,
              facebook: facebook || void 0,
              zone: zone || void 0
            });
            const newAccount = await storage2.createAccount({
              ...validatedAccountData,
              userId,
              companyId
            });
            validAccountId = newAccount.id;
            accountDetails = newAccount;
          }
        } else {
          accountDetails = await storage2.getAccount(validAccountId);
          if (accountDetails && companyId && accountDetails.companyId !== companyId) {
            return res.status(403).json({
              error: "You do not have permission to create visits for this account"
            });
          }
        }
        let preferredBrandSettings = [];
        let preferredBrandMode = null;
        try {
          const company = await storage2.getCompanyById(companyId);
          if (company?.preferredBrandConfigEnabled) {
            preferredBrandSettings = await storage2.getPreferredBrandSettings(companyId);
            preferredBrandMode = "advanced";
            console.log(`Preferred Brand Config Enabled = true \u2192 Advanced Mode`);
            console.log(`Loaded ${preferredBrandSettings.length} active preferred brand settings`);
          } else if (company && company.preferredBrandsSimple && company.preferredBrandsSimple.length > 0) {
            preferredBrandMode = "simple";
            console.log(`Using Simple Preferred Brand Mode with ${company.preferredBrandsSimple.length} preferred brands`);
          }
        } catch (prefError) {
          console.warn("Failed to load preferred brand settings:", prefError);
        }
        const allCompanyBrands = await storage2.getAllBrandsByCompany(companyId, accountZone || void 0);
        console.log(`[APPROVED BRANDS] Fetched ${allCompanyBrands.length} total brands for company ${companyId}`);
        const approvedBrandsList = allCompanyBrands.map((b) => ({
          id: b.id,
          name: b.name,
          category: b.category || "Spirits",
          zones: b.zone
        }));
        const brandNamesPreview = approvedBrandsList.slice(0, 20).map((b) => b.name).join(", ");
        console.log(`[APPROVED BRANDS] Brand names: ${brandNamesPreview}${approvedBrandsList.length > 20 ? ` ... and ${approvedBrandsList.length - 20} more` : ""}`);
        console.log(`[APPROVED BRANDS] AI will validate recommendations against ${approvedBrandsList.length} approved brands`);
        try {
          console.log(`Starting AI analysis for account: ${accountName}`);
          console.log(`Brand Spotlight: hasPaidBrands=${hasPaidBrands}, brandSpotlightInfo length=${brandSpotlightInfo.length}`);
          const analysis = await analyzeMenusAndGeneratePitch(
            accountName,
            accountDetails?.website || null,
            accountDetails?.instagram || null,
            accountDetails?.facebook || null,
            cocktailMenuText,
            wineListText,
            foodMenuText,
            fullContext,
            "en",
            sortedBrands,
            brandInformation,
            trainingDataContext,
            {
              preferredBrandMode,
              preferredBrandSettings,
              incentives: activeIncentives,
              accountZone,
              approvedBrandsList,
              hasPaidBrands,
              brandSpotlightInfo
            }
          );
          console.log(`AI analysis completed successfully for account: ${accountName}`);
          const getFinalFilename = (files2) => {
            if (files2.length === 0) return null;
            if (files2.length === 1) return files2[0].filename;
            return `${files2[0].filename} (+${files2.length - 1} more)`;
          };
          const menuUrls = [];
          const allMenuFiles = [
            ...cocktailMenuFiles,
            ...wineListFiles,
            ...foodMenuFiles,
            ...additionalDocsFiles
          ];
          for (const file of allMenuFiles) {
            try {
              const { ObjectStorageService: ObjectStorageService2 } = await Promise.resolve().then(() => (init_objectStorage(), objectStorage_exports));
              const objectStorage3 = new ObjectStorageService2();
              const uploadedUrl = await objectStorage3.uploadFile(
                file.path,
                `menus/${validAccountId}/${file.filename}`,
                file.mimetype
              );
              menuUrls.push(uploadedUrl);
              console.log(`\u2705 Uploaded menu file: ${file.filename}`);
            } catch (uploadError) {
              console.error(`Failed to upload menu file ${file.filename}:`, uploadError.message);
              menuUrls.push(`/uploads/${file.filename}`);
            }
          }
          const visit = await storage2.createVisit({
            accountId: validAccountId,
            accountName,
            foodMenuFilename: getFinalFilename(foodMenuFiles),
            cocktailMenuFilename: getFinalFilename(cocktailMenuFiles),
            additionalDocsFilename: getFinalFilename(additionalDocsFiles),
            menuUrls: menuUrls.length > 0 ? JSON.stringify(menuUrls) : null,
            pitchSummary: analysis.accountSnapshot,
            barscanAnalysis: JSON.stringify(analysis)
          }, userId, companyId);
          console.log(`Visit created with ID: ${visit.id}`);
          if (menuUrls.length > 0) {
            await storage2.attachUploadedContentToVisit(visit.id, menuUrls);
          }
          console.log(`\u{1F4CA} [ROUTES] Preparing to track usage for visit ${visit.id}`);
          console.log(`\u{1F4CA} [ROUTES]   - companyId: ${companyId}`);
          console.log(`\u{1F4CA} [ROUTES]   - userId: ${userId}`);
          console.log(`\u{1F4CA} [ROUTES]   - accountName: ${accountName}`);
          if (userId && companyId) {
            try {
              console.log(`\u{1F4CA} [ROUTES] Calling trackReportGenerated...`);
              const usageResult = await trackReportGenerated(
                companyId,
                userId,
                accountName,
                visit.id
              );
              if (usageResult.success) {
                console.log(`\u2705 [ROUTES] Usage tracked successfully: 1 credit deducted, ${usageResult.remainingCredits} remaining`);
              } else {
                console.error(`\u274C [ROUTES] Usage tracking returned failure: ${usageResult.error}`);
              }
            } catch (usageError) {
              console.error(`\u274C [ROUTES] Exception in usage tracking:`, usageError.message);
              console.error(`\u274C [ROUTES] Full error:`, usageError);
            }
          } else {
            console.warn(`\u26A0\uFE0F [ROUTES] Missing session data - cannot track usage`);
            console.warn(`\u26A0\uFE0F [ROUTES]   - userId: ${userId || "MISSING"}`);
            console.warn(`\u26A0\uFE0F [ROUTES]   - companyId: ${companyId || "MISSING"}`);
          }
          try {
            console.log(`\u{1F4C4} [REPORT] Generating Initial Report HTML for visit ${visit.id}...`);
            const htmlContent = generateInitialReportHTML(analysis, accountName);
            const filename = `initial-report-${visit.id}.html`;
            console.log(`\u{1F4C4} [REPORT] HTML generated (${htmlContent.length} chars), uploading to Object Storage...`);
            const { publicUrl } = await objectStorage.uploadReportDocument(htmlContent, filename);
            console.log(`\u2705 [REPORT] Initial Report uploaded to Object Storage: ${publicUrl}`);
            console.log(`\u{1F4C4} [REPORT] Attaching report URL to Airtable Reports table...`);
            await storage2.attachInitialReportToVisit(visit.id, publicUrl);
            console.log(`\u2705 [REPORT] Initial Report attached to visit ${visit.id}`);
            console.log(`\u{1F4C4} [STAGE 1] PDF will be generated after all stages complete`);
          } catch (reportError) {
            console.error("\u274C [REPORT] Failed to generate/upload Initial Report:");
            console.error("\u274C [REPORT]   - Error message:", reportError.message);
            console.error("\u274C [REPORT]   - This is expected in development mode - Object Storage only works when published");
            if (reportError.stack) {
              console.error("\u274C [REPORT]   - Stack:", reportError.stack.split("\n").slice(0, 3).join("\n"));
            }
          }
          if (analysis.brandSpecials && analysis.brandSpecials.brands.length > 0) {
            const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
            for (const brand of analysis.brandSpecials.brands) {
              try {
                const descriptionOfFeedback = await generateBrandFeedbackDescription(
                  brand.name,
                  accountName,
                  brand.position,
                  {
                    recommendedProducts: analysis.recommendedProducts,
                    brandSpotlight: analysis.brandSpotlight,
                    pitchFocus: analysis.salesTactics?.pitchFocus?.join(", "),
                    openingLines: analysis.salesTactics?.sampleLines,
                    opportunityMap: analysis.opportunityMap,
                    salesTactics: analysis.salesTactics
                  }
                );
                await storage2.createBrandFeedbackRecord({
                  name: `${brand.name} - ${accountName} - ${today}`,
                  brandId: brand.id,
                  paidIntensity: brand.paidIntensity,
                  reportId: visit.id,
                  accountId: validAccountId,
                  zone: accountZone || "Unspecified",
                  country: "United States",
                  wasShownInReport: true,
                  positionInReport: brand.position,
                  descriptionOfFeedback
                });
              } catch (feedbackError) {
                console.error(`Failed to create Brand Feedback record for brand ${brand.id}:`, feedbackError);
              }
            }
            console.log(`Created ${analysis.brandSpecials.brands.length} Brand Feedback records for visit ${visit.id}`);
          }
          try {
            console.log(`\u{1F4CA} [DATA INSIGHTS] Generating insights for Premeeting Report ${visit.id}...`);
            const brandsRecommended = [];
            if (analysis.recommendedProducts) {
              for (const prod of analysis.recommendedProducts) {
                if (prod.skuName) brandsRecommended.push(prod.skuName);
              }
            }
            if (analysis.brandSpecials?.brands) {
              for (const brand of analysis.brandSpecials.brands) {
                if (brand.name && !brandsRecommended.includes(brand.name)) {
                  brandsRecommended.push(brand.name);
                }
              }
            }
            const insights = await generateDataCollectionInsights({
              accountName,
              accountType: accountDetails?.type || "Restaurant/Bar",
              zone: accountZone || void 0,
              reportType: "premeeting",
              analysisContent: JSON.stringify(analysis),
              brandsRecommended,
              menuData: cocktailMenuText || wineListText || foodMenuText || void 0
            });
            await storage2.createDataCollectionInsight({
              reportType: "premeeting",
              reportId: visit.id,
              distributorInsights: insights.distributorInsights,
              brandInsights: insights.brandInsights,
              accountId: validAccountId,
              companyId
            });
            console.log(`\u2705 [DATA INSIGHTS] Insights created for Premeeting Report ${visit.id}`);
          } catch (insightError) {
            console.error(`\u274C [DATA INSIGHTS] Failed to generate insights: ${insightError.message}`);
          }
          await storage2.updateAccountLastVisit(validAccountId);
          const brandPriorities = await storage2.computeBrandPriorities({
            companyId,
            zone: accountZone,
            userId
          });
          const incentivesPreMeeting = await storage2.getIncentives({
            companyId,
            territory: accountZone,
            userId,
            visibilityMode: "Show in Pre-Meeting"
          });
          const workflowDocs = await storage2.getWorkflowDocuments({
            companyBrandIds: brandPriorities.map((bp) => bp.brandId),
            territory: accountZone,
            relevantBrandIds: brandPriorities.slice(0, 5).map((bp) => bp.brandId)
          });
          res.json({
            visit,
            analysis,
            brandPriorities,
            incentivesPreMeeting,
            recommendedDocumentsPreMeeting: workflowDocs.preMeetingDocuments
          });
        } catch (analysisError) {
          console.error("AI analysis error:", analysisError);
          console.error("Error stack:", analysisError.stack);
          if (analysisError.message && analysisError.message.includes("OPENAI_API_KEY")) {
            return res.status(503).json({
              error: "AI analysis is not available. Please configure the OpenAI API key to enable menu analysis and pitch generation."
            });
          }
          if (analysisError.status === 429) {
            return res.status(429).json({
              error: "AI service is busy. Please wait a moment and try again."
            });
          }
          if (analysisError.message && (analysisError.message.includes("context_length") || analysisError.message.includes("token"))) {
            return res.status(400).json({
              error: "The menu files are too large to process. Please try with smaller menu images or PDFs."
            });
          }
          return res.status(500).json({
            error: `Analysis failed: ${analysisError.message || "Unknown error"}`
          });
        }
      } catch (error) {
        console.error("Menu analysis endpoint error:", error);
        res.status(500).json({ error: error.message || "Failed to process menu analysis" });
      }
    }
  );
  app2.post(
    "/api/visits/progressive-analyze",
    upload.fields([
      { name: "cocktailMenu", maxCount: 10 },
      { name: "wineList", maxCount: 10 },
      { name: "foodMenu", maxCount: 10 },
      { name: "additionalDocs", maxCount: 10 }
    ]),
    async (req, res) => {
      try {
        let { accountName, accountId, website, instagram, facebook, zone } = req.body;
        accountName = Array.isArray(accountName) ? accountName[0] : accountName;
        accountId = Array.isArray(accountId) ? accountId[0] : accountId;
        website = Array.isArray(website) ? website[0] : website;
        instagram = Array.isArray(instagram) ? instagram[0] : instagram;
        facebook = Array.isArray(facebook) ? facebook[0] : facebook;
        zone = Array.isArray(zone) ? zone[0] : zone;
        if (!accountName || typeof accountName !== "string" || accountName.trim() === "") {
          return res.status(400).json({ error: "Account name is required" });
        }
        const userId = req.session.user?.userId;
        const companyId = req.session.user?.companyId;
        if (!companyId) {
          return res.status(403).json({ error: "Access denied: No company affiliation found" });
        }
        const creditCheck = await checkCredits(companyId);
        if (!creditCheck.hasCredits) {
          return res.status(402).json({
            error: "No credits remaining",
            creditsRemaining: creditCheck.remainingCredits
          });
        }
        const files = req.files;
        const cocktailMenuFiles = files?.cocktailMenu || [];
        const wineListFiles = files?.wineList || [];
        const foodMenuFiles = files?.foodMenu || [];
        const additionalDocsFiles = files?.additionalDocs || [];
        let cocktailMenuText = null;
        let wineListText = null;
        let foodMenuText = null;
        let additionalDocsText = null;
        for (const file of foodMenuFiles) {
          const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
          const text2 = await extractTextFromFile(buffer, file.filename);
          foodMenuText = foodMenuText ? foodMenuText + "\n\n" + text2 : text2;
        }
        for (const file of cocktailMenuFiles) {
          const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
          const text2 = await extractTextFromFile(buffer, file.filename);
          cocktailMenuText = cocktailMenuText ? cocktailMenuText + "\n\n" + text2 : text2;
        }
        for (const file of wineListFiles) {
          const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
          const text2 = await extractTextFromFile(buffer, file.filename);
          wineListText = wineListText ? wineListText + "\n\n" + text2 : text2;
        }
        for (const file of additionalDocsFiles) {
          const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
          const text2 = await extractTextFromFile(buffer, file.filename);
          additionalDocsText = additionalDocsText ? additionalDocsText + "\n\n" + text2 : text2;
        }
        if (!cocktailMenuText && !wineListText && !foodMenuText) {
          return res.status(400).json({ error: "At least one menu is required" });
        }
        const companyDocs = await storage2.getCompanyDocuments(companyId);
        let fullCompanyText = "";
        for (const doc of companyDocs) {
          if (doc.documentUrl) {
            const response = await fetch(doc.documentUrl);
            if (response.ok) {
              const docBuffer = Buffer.from(await response.arrayBuffer());
              const docText = await extractTextFromFile(docBuffer, doc.filename || doc.title);
              fullCompanyText += `

[${doc.title}]
${docText}`;
            }
          }
        }
        const fullContext = `COMPANY PORTFOLIO:
${fullCompanyText}`;
        let accountDetails = accountId ? await storage2.getAccount(accountId) : null;
        let accountZone = zone || accountDetails?.zone || null;
        const allBrands = await storage2.getAllBrandsByCompany(companyId);
        const approvedBrandsList = allBrands.map((b) => ({
          id: b.id,
          name: b.name,
          category: b.category || "Spirits",
          zones: b.zone
        }));
        const brands = await storage2.getBrandsByCompany(companyId, accountZone || void 0);
        let brandInformation = "";
        for (const brand of brands.slice(0, 10)) {
          brandInformation += `

=== BRAND: ${brand.name} ===
`;
          brandInformation += `Category: ${brand.category || "Spirits"}
`;
          brandInformation += `Zones: ${brand.zone.join(", ")}
`;
        }
        let trainingDataContext = "";
        const trainingData = await storage2.getTrainingData(accountZone || void 0, "USA");
        for (const doc of trainingData) {
          trainingDataContext += `
${doc.name}: ${doc.typeOfDocument || ""}
`;
          if (doc.documentUrl) {
            const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
            if (docText) trainingDataContext += docText + "\n";
          }
        }
        const stageOptions = {
          accountName,
          accountWebsite: website || accountDetails?.website || null,
          accountInstagram: instagram || accountDetails?.instagram || null,
          accountFacebook: facebook || accountDetails?.facebook || null,
          cocktailMenuText,
          wineListText,
          foodMenuText,
          companyDocsContext: fullContext,
          brandInformation,
          trainingDataContext,
          accountZone,
          approvedBrandsList,
          brands
        };
        console.log(`[PROGRESSIVE BARSCAN] Starting Stage 1 for ${accountName}`);
        const stage1Result = await generateStage1Overview(stageOptions);
        console.log(`[PROGRESSIVE BARSCAN] Stage 1 complete for ${accountName}`);
        let validAccountId = accountId;
        if (!validAccountId) {
          const existingAccounts = await storage2.getAccounts();
          const existingAccount = existingAccounts.find(
            (acc) => acc.name.toLowerCase() === accountName.toLowerCase()
          );
          if (existingAccount) {
            validAccountId = existingAccount.id;
          } else {
            const newAccount = await storage2.createAccount({
              name: accountName,
              type: "Restaurant",
              website: website || void 0,
              instagram: instagram || void 0,
              facebook: facebook || void 0,
              zone: zone || void 0,
              userId,
              companyId
            });
            validAccountId = newAccount.id;
          }
        }
        const menuUrls = [];
        const allMenuFiles = [
          ...cocktailMenuFiles,
          ...wineListFiles,
          ...foodMenuFiles,
          ...additionalDocsFiles
        ];
        for (const file of allMenuFiles) {
          try {
            const { ObjectStorageService: ObjectStorageService2 } = await Promise.resolve().then(() => (init_objectStorage(), objectStorage_exports));
            const objectStorage3 = new ObjectStorageService2();
            const uploadedUrl = await objectStorage3.uploadFile(
              file.path,
              `menus/${validAccountId}/${file.filename}`,
              file.mimetype
            );
            menuUrls.push(uploadedUrl);
            console.log(`\u2705 Uploaded menu file: ${file.filename}`);
          } catch (uploadError) {
            console.error(`Failed to upload menu file ${file.filename}:`, uploadError.message);
            menuUrls.push(`/uploads/${file.filename}`);
          }
        }
        const combinedMenuText = [cocktailMenuText, wineListText, foodMenuText].filter(Boolean).join("\n\n---\n\n");
        const stageContext = {
          stageOptions,
          completedStages: ["stage1"],
          stage1Result,
          menuText: combinedMenuText || void 0
          // Store in stageContext for persistence
        };
        const visit = await storage2.createVisit({
          accountId: validAccountId,
          accountName,
          cocktailMenuFilename: cocktailMenuFiles[0]?.filename || null,
          foodMenuFilename: foodMenuFiles[0]?.filename || null,
          additionalDocsFilename: additionalDocsFiles[0]?.filename || null,
          menuUrls: menuUrls.length > 0 ? JSON.stringify(menuUrls) : null,
          barscanAnalysis: JSON.stringify({
            ...stage1Result,
            menuText: combinedMenuText || void 0,
            _stageContext: stageContext,
            _currentStage: 1
          })
        }, userId, companyId);
        if (menuUrls.length > 0) {
          await storage2.attachUploadedContentToVisit(visit.id, menuUrls);
        }
        res.json({
          visit,
          stage: 1,
          analysis: stage1Result,
          nextStage: 2
        });
      } catch (error) {
        console.error("Progressive analyze Stage 1 error:", error);
        res.status(500).json({ error: error.message || "Stage 1 analysis failed" });
      }
    }
  );
  app2.post("/api/visits/:id/barscan/stage1", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      if (!companyId) {
        return res.status(403).json({ error: "Access denied: No company affiliation found" });
      }
      const currentAnalysis = JSON.parse(visit.barscanAnalysis || "{}");
      const menuText = currentAnalysis.menuText || "";
      const account = visit.accountId ? await storage2.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || "USA";
      const companyDocs = await storage2.getCompanyDocuments(companyId);
      let fullCompanyText = "";
      for (const doc of companyDocs) {
        if (doc.documentUrl) {
          try {
            const response = await fetch(doc.documentUrl);
            if (response.ok) {
              const docBuffer = Buffer.from(await response.arrayBuffer());
              const docText = await extractTextFromFile(docBuffer, doc.filename || doc.title);
              fullCompanyText += `

[${doc.title}]
${docText}`;
            }
          } catch (err) {
            console.warn(`Failed to fetch company doc: ${doc.title}`);
          }
        }
      }
      const fullContext = `COMPANY PORTFOLIO:
${fullCompanyText}`;
      const allBrands = await storage2.getAllBrandsByCompany(companyId);
      const approvedBrandsList = allBrands.map((b) => ({
        id: b.id,
        name: b.name,
        category: b.category || "Spirits",
        zones: b.zone
      }));
      const brands = await storage2.getBrandsByCompany(companyId, accountZone || void 0);
      let brandInformation = "";
      for (const brand of brands.slice(0, 10)) {
        brandInformation += `

=== BRAND: ${brand.name} ===
`;
        brandInformation += `Category: ${brand.category || "Spirits"}
`;
        brandInformation += `Zones: ${brand.zone.join(", ")}
`;
      }
      let trainingDataContext = "";
      const trainingData = await storage2.getTrainingData(accountZone || void 0, "USA");
      for (const doc of trainingData) {
        trainingDataContext += `
${doc.name}: ${doc.typeOfDocument || ""}
`;
        if (doc.documentUrl) {
          const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
          if (docText) trainingDataContext += docText + "\n";
        }
      }
      const cocktailMenuText = menuText;
      const wineListText = null;
      const foodMenuText = null;
      const stageOptions = {
        accountName: visit.accountName,
        accountWebsite: account?.website || null,
        accountInstagram: account?.instagram || null,
        accountFacebook: account?.facebook || null,
        cocktailMenuText,
        wineListText,
        foodMenuText,
        companyDocsContext: fullContext,
        brandInformation,
        trainingDataContext,
        accountZone,
        approvedBrandsList,
        brands
      };
      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 1 for existing visit ${visitId}`);
      const stage1Result = await generateStage1Overview(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 1 complete for visit ${visitId}`);
      const stageContext = {
        stageOptions,
        completedStages: ["stage1"],
        stage1Result,
        menuText: menuText || void 0
      };
      const combinedAnalysis = {
        ...stage1Result,
        menuText: menuText || void 0,
        _stageContext: stageContext,
        _currentStage: 1
      };
      await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));
      res.json({
        visitId,
        stage: 1,
        analysis: stage1Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 2
      });
    } catch (error) {
      console.error("Progressive analyze Stage 1 error:", error);
      res.status(500).json({ error: error.message || "Stage 1 analysis failed" });
    }
  });
  app2.post("/api/visits/:id/barscan/stage2", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      const currentAnalysis = JSON.parse(visit.barscanAnalysis || "{}");
      const stageContext = currentAnalysis._stageContext;
      if (!stageContext || !stageContext.stage1Result) {
        return res.status(400).json({ error: "Stage 1 must be completed first" });
      }
      const account = visit.accountId ? await storage2.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions.accountZone || "USA";
      const stageOptions = await hydrateStageContext(stageContext.stageOptions, companyId || "", accountZone);
      stageOptions.priorStages = stageContext.stage1Result;
      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 2 for visit ${visitId}`);
      const stage2Result = await generateStage2Tactics(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 2 complete for visit ${visitId}`);
      stageContext.stage2Result = stage2Result;
      stageContext.completedStages.push("stage2");
      const combinedAnalysis = {
        ...stageContext.stage1Result,
        ...stage2Result,
        menuText: stageContext.menuText || currentAnalysis.menuText || void 0,
        _stageContext: stageContext,
        _currentStage: 2
      };
      await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));
      res.json({
        visitId,
        stage: 2,
        analysis: stage2Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 3
      });
    } catch (error) {
      console.error("Progressive analyze Stage 2 error:", error);
      res.status(500).json({ error: error.message || "Stage 2 analysis failed" });
    }
  });
  app2.post("/api/visits/:id/barscan/stage3", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      const currentAnalysis = JSON.parse(visit.barscanAnalysis || "{}");
      const stageContext = currentAnalysis._stageContext;
      if (!stageContext || !stageContext.stage2Result) {
        return res.status(400).json({ error: "Stage 2 must be completed first" });
      }
      const companyId = req.session.user?.companyId || "";
      const account = visit.accountId ? await storage2.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions.accountZone || "USA";
      const priorStages = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result
      };
      const stageOptions = await hydrateStageContext(stageContext.stageOptions, companyId, accountZone);
      stageOptions.priorStages = priorStages;
      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 3 for visit ${visitId}`);
      const stage3Result = await generateStage3Analysis(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 3 complete for visit ${visitId}`);
      console.log(`[STAGE 3 DEBUG] recommendedProducts count: ${stage3Result.recommendedProducts?.length || 0}`);
      if (stage3Result.recommendedProducts?.length > 0) {
        console.log(`[STAGE 3 DEBUG] First product: ${JSON.stringify(stage3Result.recommendedProducts[0])}`);
      } else {
        console.log(`[STAGE 3 DEBUG] NO recommended products returned!`);
      }
      console.log(`[STAGE 3 DEBUG] opportunityMap count: ${stage3Result.opportunityMap?.length || 0}`);
      stageContext.stage3Result = stage3Result;
      stageContext.completedStages.push("stage3");
      const combinedAnalysis = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stage3Result,
        menuText: stageContext.menuText || currentAnalysis.menuText || void 0,
        _stageContext: stageContext,
        _currentStage: 3
      };
      await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));
      res.json({
        visitId,
        stage: 3,
        analysis: stage3Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 4
      });
    } catch (error) {
      console.error("Progressive analyze Stage 3 error:", error);
      res.status(500).json({ error: error.message || "Stage 3 analysis failed" });
    }
  });
  app2.post("/api/visits/:id/barscan/stage4", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      const currentAnalysis = JSON.parse(visit.barscanAnalysis || "{}");
      const stageContext = currentAnalysis._stageContext;
      if (!stageContext || !stageContext.stage3Result) {
        return res.status(400).json({ error: "Stage 3 must be completed first" });
      }
      const account = visit.accountId ? await storage2.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions.accountZone || "USA";
      const priorStages = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result
      };
      const stageOptions = await hydrateStageContext(stageContext.stageOptions, companyId || "", accountZone);
      stageOptions.priorStages = priorStages;
      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 4 (Wine Deep Dive) for visit ${visitId}`);
      const stage4Result = await generateStage4WineDeepDive(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 4 Wine Deep Dive complete for visit ${visitId}`);
      stageContext.stage4WineResult = stage4Result;
      const combinedAnalysis = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
        ...stage4Result,
        menuText: stageContext.menuText || currentAnalysis.menuText || void 0,
        _stageContext: stageContext,
        _currentStage: 4
      };
      await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));
      res.json({
        visitId,
        stage: 4,
        analysis: stage4Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 5
      });
    } catch (error) {
      console.error("Progressive analyze Stage 4 Wine error:", error);
      res.status(500).json({ error: error.message || "Stage 4 Wine analysis failed" });
    }
  });
  app2.post("/api/visits/:id/barscan/stage5", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      const currentAnalysis = JSON.parse(visit.barscanAnalysis || "{}");
      const stageContext = currentAnalysis._stageContext;
      if (!stageContext || !stageContext.stage4WineResult && !stageContext.stage3Result) {
        return res.status(400).json({ error: "Stage 4 must be completed first" });
      }
      const account = visit.accountId ? await storage2.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions.accountZone || "USA";
      const priorStages = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
        ...stageContext.stage4WineResult || {}
      };
      const stageOptions = await hydrateStageContext(stageContext.stageOptions, companyId || "", accountZone);
      stageOptions.priorStages = priorStages;
      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 5 (Prep) for visit ${visitId}`);
      const stage5Result = await generateStage5Prep(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 5 Prep complete for visit ${visitId}`);
      stageContext.stage5PrepResult = stage5Result;
      const combinedAnalysis = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
        ...stageContext.stage4WineResult || {},
        ...stage5Result,
        menuText: stageContext.menuText || currentAnalysis.menuText || void 0,
        _stageContext: stageContext,
        _currentStage: 5
      };
      await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));
      res.json({
        visitId,
        stage: 5,
        analysis: stage5Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 6
      });
    } catch (error) {
      console.error("Progressive analyze Stage 5 Prep error:", error);
      res.status(500).json({ error: error.message || "Stage 5 Prep analysis failed" });
    }
  });
  app2.post("/api/visits/:id/barscan/stage6", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const userId = req.session.user?.userId;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      const currentAnalysis = JSON.parse(visit.barscanAnalysis || "{}");
      const stageContext = currentAnalysis._stageContext;
      if (!stageContext || !stageContext.stage5PrepResult && !stageContext.stage4Result) {
        return res.status(400).json({ error: "Stage 5 must be completed first" });
      }
      const account = visit.accountId ? await storage2.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions.accountZone || "USA";
      const priorStages = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
        ...stageContext.stage4WineResult || {},
        ...stageContext.stage5PrepResult || stageContext.stage4Result || {}
      };
      const activeIncentives = companyId ? await storage2.getIncentives({
        companyId,
        territory: accountZone,
        userId
      }) : [];
      const baseStageOptions = await hydrateStageContext(stageContext.stageOptions, companyId || "", accountZone);
      const paidBrands = baseStageOptions.brands?.filter((b) => b.paidIntensity > 1) || [];
      const hasPaidBrands = paidBrands.length > 0;
      let brandSpotlightInfo = "";
      if (hasPaidBrands) {
        for (const brand of paidBrands) {
          brandSpotlightInfo += `
=== SPOTLIGHT: ${brand.name} ===
`;
          brandSpotlightInfo += `Category: ${brand.category || "Spirits"}
`;
          brandSpotlightInfo += `Zones: ${brand.zone.join(", ")}
`;
        }
      }
      const stageOptions = {
        ...baseStageOptions,
        priorStages,
        incentives: activeIncentives,
        hasPaidBrands,
        brandSpotlightInfo
      };
      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 6 (Brand Spotlight) for visit ${visitId}`);
      const stage6Result = await generateStage6BrandSpotlight(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 6 Brand Spotlight complete for visit ${visitId}`);
      const finalAnalysis = combineStageResults(
        stageContext.stage1Result,
        stageContext.stage2Result,
        stageContext.stage3Result,
        stageContext.stage4WineResult || {},
        stageContext.stage5PrepResult || stageContext.stage4Result || {},
        stage6Result
      );
      const persistedMenuText = stageContext.menuText || currentAnalysis.menuText;
      if (persistedMenuText) {
        finalAnalysis.menuText = persistedMenuText;
      }
      const reportContent = generateReportContentText(finalAnalysis, visit.accountName);
      console.log(`\u{1F4DD} [STAGE 6] Generated Report Content: ${reportContent.length} chars`);
      console.log(`\u{1F4DD} [STAGE 6] Report Content preview: ${reportContent.substring(0, 500)}...`);
      await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(finalAnalysis), reportContent);
      console.log(`\u{1F4DD} [STAGE 6] Called updateVisitBarscanAnalysis with reportContent`);
      if (companyId && userId) {
        try {
          await trackReportGenerated(companyId, userId, visit.accountName, visitId);
        } catch (e) {
          console.error("Usage tracking error:", e);
        }
      }
      await storage2.updateAccountLastVisit(visit.accountId);
      let pdfUrl = null;
      try {
        console.log(`
========== PDF GENERATION START ==========`);
        console.log(`\u{1F4C4} [STEP 1] Starting PDF generation for visit: ${visitId}`);
        console.log(`\u{1F4C4} [STEP 1] Account name: ${visit.accountName}`);
        console.log(`\u{1F4C4} [STEP 2] Checking finalAnalysis structure...`);
        console.log(`\u{1F4C4} [STEP 2] finalAnalysis keys: ${Object.keys(finalAnalysis).join(", ")}`);
        console.log(`\u{1F4C4} [STEP 2] wineDeepDive: ${finalAnalysis.wineDeepDive ? "present" : "missing"}`);
        console.log(`\u{1F4C4} [STEP 2] opportunityMap: ${Array.isArray(finalAnalysis.opportunityMap) ? `${finalAnalysis.opportunityMap.length} items` : typeof finalAnalysis.opportunityMap}`);
        console.log(`\u{1F4C4} [STEP 2] recommendedProducts: ${finalAnalysis.recommendedProducts?.length || 0} items`);
        console.log(`\u{1F4C4} [STEP 2] preMeetingChecklist: ${finalAnalysis.preMeetingChecklist?.length || 0} items`);
        console.log(`\u{1F4C4} [STEP 2] brandSpotlightByCategory: ${finalAnalysis.brandSpotlightByCategory ? "present" : "missing"}`);
        console.log(`\u{1F4C4} [STEP 3] Generating HTML...`);
        const combinedHtml = generateCombinedBarscanReportHTML(finalAnalysis, visit.accountName);
        console.log(`\u2705 [STEP 3] Generated HTML length: ${combinedHtml.length} chars`);
        console.log(`\u{1F4C4} [STEP 4] Converting HTML to PDF and uploading...`);
        const pdfFilename = `premeeting-report-${visitId}.pdf`;
        console.log(`\u{1F4C4} [STEP 4] PDF filename: ${pdfFilename}`);
        const uploadResult = await objectStorage.uploadReportAsPdf(combinedHtml, pdfFilename);
        console.log(`\u2705 [STEP 4] Upload result:`, JSON.stringify(uploadResult));
        pdfUrl = uploadResult.publicUrl;
        console.log(`\u{1F4C4} [STEP 5] Checking URL format...`);
        if (pdfUrl && !pdfUrl.startsWith("http")) {
          const baseUrl = process.env.APP_URL || (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : null);
          console.log(`\u{1F4C4} [STEP 5] URL is relative, baseUrl: ${baseUrl}`);
          if (baseUrl) {
            pdfUrl = `${baseUrl}${pdfUrl}`;
          }
        }
        console.log(`\u2705 [STEP 5] Final PDF URL: ${pdfUrl}`);
        console.log(`\u{1F4C4} [STEP 6] Attaching to Airtable...`);
        console.log(`\u{1F4C4} [STEP 6] Visit ID: ${visitId}`);
        console.log(`\u{1F4C4} [STEP 6] PDF URL: ${pdfUrl}`);
        console.log(`\u{1F4C4} [STEP 6] Report Content length: ${reportContent.length} chars`);
        await storage2.attachPremeetingReportToVisit(visitId, pdfUrl, reportContent);
        console.log(`\u2705 [STEP 6] Premeeting Report attached to Airtable!`);
        console.log(`========== PDF GENERATION COMPLETE ==========
`);
      } catch (pdfError) {
        console.error(`
========== PDF GENERATION FAILED ==========`);
        console.error(`\u274C Error message: ${pdfError.message}`);
        console.error(`\u274C Error name: ${pdfError.name}`);
        console.error(`\u274C Error stack:
${pdfError.stack}`);
        if (pdfError.code) console.error(`\u274C Error code: ${pdfError.code}`);
        if (pdfError.statusCode) console.error(`\u274C Status code: ${pdfError.statusCode}`);
        console.error(`\u274C Full error object:`, pdfError);
        console.error(`==========================================
`);
      }
      res.json({
        visitId,
        stage: 6,
        analysis: stage6Result,
        fullAnalysis: finalAnalysis,
        complete: true,
        pdfUrl
        // Include PDF URL in response if available
      });
    } catch (error) {
      console.error("Progressive analyze Stage 6 error:", error);
      res.status(500).json({ error: error.message || "Stage 6 analysis failed" });
    }
  });
  app2.post("/api/visits/:id/wine-intelligence", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      let currentAnalysis = {};
      if (visit.barscanAnalysis) {
        try {
          currentAnalysis = typeof visit.barscanAnalysis === "string" ? JSON.parse(visit.barscanAnalysis) : visit.barscanAnalysis;
        } catch (e) {
          console.error("Failed to parse barscanAnalysis:", e);
        }
      }
      if (currentAnalysis.wineIntelligence) {
        return res.json({
          visitId,
          wineIntelligence: currentAnalysis.wineIntelligence,
          fullAnalysis: currentAnalysis
        });
      }
      const menuText = currentAnalysis.menuText || currentAnalysis._stageContext?.menuText || "";
      const accountName = visit.accountName;
      let wineSkus = [];
      try {
        const wineSpotlight = currentAnalysis.brandSpotlightByCategory?.wine;
        if (wineSpotlight && Array.isArray(wineSpotlight)) {
          wineSkus = wineSpotlight.map((b) => b.brandName).filter(Boolean);
        }
        if (currentAnalysis.recommendedProducts && Array.isArray(currentAnalysis.recommendedProducts)) {
          const wineProducts = currentAnalysis.recommendedProducts.filter((p) => p.category?.toLowerCase() === "wine").map((p) => p.skuName).filter(Boolean);
          wineSkus = [...wineSkus, ...wineProducts];
        }
      } catch (e) {
        console.log("Could not extract wine SKUs:", e);
      }
      console.log(`[WINE INTELLIGENCE] Generating for visit ${visitId}, account: ${accountName}`);
      const wineIntelligence = await generateWineIntelligenceReport({
        accountName,
        menuText,
        wineSkus,
        existingAnalysis: currentAnalysis
      });
      currentAnalysis.wineIntelligence = wineIntelligence;
      await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(currentAnalysis));
      console.log(`[WINE INTELLIGENCE] Saved to visit ${visitId}`);
      res.json({
        visitId,
        wineIntelligence,
        fullAnalysis: currentAnalysis
      });
    } catch (error) {
      console.error("Wine Intelligence generation error:", error);
      res.status(500).json({ error: error.message || "Wine Intelligence generation failed" });
    }
  });
  app2.get("/api/news", async (req, res) => {
    try {
      const rssFeeds = [
        { url: "https://www.beveragedaily.com/rss/News", source: "Beverage Daily", color: "#0EA5E9" },
        { url: "https://www.thedrinksbusiness.com/feed/", source: "The Drinks Business", color: "#8B5CF6" },
        { url: "https://www.barmagazine.co.uk/feed/", source: "Bar Magazine", color: "#F59E0B" }
      ];
      const allNews = [];
      const extractImageUrl = (item, description) => {
        const mediaContentMatch = item.match(/<media:content[^>]*url=["']([^"']+)["'][^>]*>/i);
        if (mediaContentMatch) return mediaContentMatch[1];
        const mediaThumbnailMatch = item.match(/<media:thumbnail[^>]*url=["']([^"']+)["'][^>]*>/i);
        if (mediaThumbnailMatch) return mediaThumbnailMatch[1];
        const enclosureMatch = item.match(/<enclosure[^>]*url=["']([^"']+)["'][^>]*type=["']image[^"']*["'][^>]*>/i) || item.match(/<enclosure[^>]*type=["']image[^"']*["'][^>]*url=["']([^"']+)["'][^>]*>/i);
        if (enclosureMatch) return enclosureMatch[1];
        const imageMatch = item.match(/<image>[\s\S]*?<url>(.*?)<\/url>[\s\S]*?<\/image>/i);
        if (imageMatch) return imageMatch[1];
        const descImgMatch = description.match(/<img[^>]*src=["']([^"']+)["'][^>]*>/i);
        if (descImgMatch) return descImgMatch[1];
        const contentEncoded = item.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/i);
        if (contentEncoded) {
          const contentImgMatch = contentEncoded[1].match(/<img[^>]*src=["']([^"']+)["'][^>]*>/i);
          if (contentImgMatch) return contentImgMatch[1];
        }
        return null;
      };
      for (const feed of rssFeeds) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5e3);
          const response = await fetch(feed.url, {
            signal: controller.signal,
            headers: {
              "User-Agent": "Spirit Sales Companion/1.0",
              "Accept": "application/rss+xml, application/xml, text/xml"
            }
          });
          clearTimeout(timeout);
          if (!response.ok) continue;
          const text2 = await response.text();
          const items = text2.match(/<item[\s\S]*?<\/item>/g) || [];
          for (const item of items.slice(0, 5)) {
            const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>|<title>(.*?)<\/title>/);
            const descMatch = item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>|<description>(.*?)<\/description>/);
            const linkMatch = item.match(/<link>(.*?)<\/link>/);
            const pubDateMatch = item.match(/<pubDate>(.*?)<\/pubDate>/);
            const title = (titleMatch?.[1] || titleMatch?.[2] || "").trim();
            const rawDescription = descMatch?.[1] || descMatch?.[2] || "";
            const description = rawDescription.replace(/<[^>]*>/g, "").trim().slice(0, 200);
            const link = (linkMatch?.[1] || "").trim();
            const pubDate = pubDateMatch?.[1] || (/* @__PURE__ */ new Date()).toISOString();
            const imageUrl = extractImageUrl(item, rawDescription);
            if (title && link) {
              allNews.push({
                id: Buffer.from(link).toString("base64").slice(0, 16),
                title,
                description,
                link,
                pubDate,
                source: feed.source,
                sourceColor: feed.color,
                imageUrl
              });
            }
          }
        } catch (feedError) {
          console.warn(`Failed to fetch RSS feed from ${feed.source}:`, feedError);
        }
      }
      allNews.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
      res.json(allNews.slice(0, 20));
    } catch (error) {
      console.error("News feed error:", error);
      res.status(500).json({ error: "Failed to fetch news" });
    }
  });
  app2.get("/api/messages", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      console.log(`[Messages API] Request received - userId: ${userId}, companyId: ${companyId}`);
      if (!userId) {
        console.log(`[Messages API] No userId in session, returning 401`);
        return res.status(401).json({ error: "Not authenticated" });
      }
      if (!companyId) {
        console.error(`[Messages API] SECURITY: User ${userId} has no companyId, blocking message access`);
        return res.status(403).json({ error: "Company association required to access messages" });
      }
      console.log(`[Messages API] Fetching messages for user ${userId} in company ${companyId}`);
      const messages = await storage2.getMessagesForUser(userId, companyId);
      console.log(`[Messages API] Got ${messages.length} messages from storage`);
      const transformedMessages = messages.map((msg) => ({
        id: msg.id,
        title: msg.userName || "Team Message",
        // Use sender's name as title
        content: msg.content,
        linkUrl: null,
        linkText: null,
        priority: "normal",
        targetType: "user",
        targetCompanyId: msg.companyId,
        targetUserId: msg.targetUserId,
        expiresAt: null,
        createdAt: msg.createdAt,
        isRead: msg.isRead
      }));
      res.json(transformedMessages);
    } catch (error) {
      console.error("Error fetching user messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });
  app2.get("/api/user-messages", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const messages = await storage2.getUserMessages(userId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching user messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });
  app2.post("/api/user-messages", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      const userName = req.session.user?.name;
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const { content, targetUserId, targetUserName } = req.body;
      if (!content || typeof content !== "string" || content.trim().length === 0) {
        return res.status(400).json({ error: "Message content is required" });
      }
      const message = await storage2.createUserMessage({
        content: content.trim(),
        userId,
        userName: userName ?? null,
        companyId: companyId ?? null,
        companyName: companyName ?? null,
        targetUserId: targetUserId || null,
        targetUserName: targetUserName || null
      });
      res.json(message);
    } catch (error) {
      console.error("Error sending user message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });
  app2.get("/api/teammates", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      if (!companyId) {
        return res.json([]);
      }
      const teammates = await storage2.getTeammates(companyId, userId);
      res.json(teammates);
    } catch (error) {
      console.error("Error fetching teammates:", error);
      res.status(500).json({ error: "Failed to fetch teammates" });
    }
  });
  app2.get("/api/action-items", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const items = await storage2.getActionItemsByUser(userId);
      res.json(items);
    } catch (error) {
      console.error("Error fetching action items:", error);
      res.status(500).json({ error: "Failed to fetch action items" });
    }
  });
  app2.get("/api/visits/:id/action-items", async (req, res) => {
    try {
      const items = await storage2.getActionItemsByVisit(req.params.id);
      res.json(items);
    } catch (error) {
      console.error("Error fetching action items for visit:", error);
      res.status(500).json({ error: "Failed to fetch action items" });
    }
  });
  app2.patch("/api/action-items/:id", async (req, res) => {
    try {
      const { status } = req.body;
      await storage2.updateActionItem(req.params.id, { status });
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating action item:", error);
      res.status(500).json({ error: "Failed to update action item" });
    }
  });
  app2.post("/api/visits/:id/action-report", async (req, res) => {
    try {
      const { meetingNotes } = req.body;
      const visitId = req.params.id;
      const userId = req.session.user?.userId;
      if (!meetingNotes) {
        return res.status(400).json({ error: "Meeting notes are required" });
      }
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      await storage2.updateVisitMeetingNotes(visitId, meetingNotes);
      const account = await storage2.getAccount(visit.accountId);
      const accountZone = account?.zone || void 0;
      let trainingDataContext = "";
      try {
        const trainingData = await storage2.getTrainingData(accountZone, "USA");
        if (trainingData.length > 0) {
          trainingDataContext = "TRAINING MATERIALS:\n";
          for (const doc of trainingData) {
            trainingDataContext += `
--- ${doc.name} (${doc.typeOfDocument || "General"}) ---
`;
            if (doc.documentUrl) {
              const { extractTextFromAttachmentURL: extractTextFromAttachmentURL2 } = await Promise.resolve().then(() => (init_ai(), ai_exports));
              const docText = await extractTextFromAttachmentURL2(doc.documentUrl, doc.filename);
              if (docText) {
                trainingDataContext += docText + "\n";
              }
            }
          }
        }
      } catch (trainingError) {
        console.warn("Failed to load training data for action report:", trainingError);
      }
      const companyId = req.session?.user?.companyId;
      const { generateActionReport: generateActionReport2 } = await Promise.resolve().then(() => (init_ai(), ai_exports));
      const actionReport = await generateActionReport2(
        meetingNotes,
        visit.barscanAnalysis || "",
        visit.accountName,
        trainingDataContext
      );
      await storage2.updateVisitActionReport(visitId, JSON.stringify(actionReport));
      const createdActionItemIds = [];
      if (actionReport.actionItems && actionReport.actionItems.length > 0) {
        for (const item of actionReport.actionItems) {
          const createdItem = await storage2.createActionItem({
            visitId,
            accountId: visit.accountId,
            userId: userId || null,
            companyId: companyId || null,
            name: item.name || null,
            // AI-generated title
            description: item.description,
            status: "open",
            dueDate: item.dueDate ? new Date(item.dueDate) : null
          });
          createdActionItemIds.push(createdItem.id);
        }
      }
      try {
        const htmlContent = generateActionReportHTML(actionReport, visit.accountName);
        const filename = `action-report-${visitId}.html`;
        const { publicUrl } = await objectStorage.uploadReportDocument(htmlContent, filename);
        console.log(`\u2705 Action Report uploaded to Object Storage: ${publicUrl}`);
        await storage2.attachActionReportToVisit(visitId, publicUrl);
        for (const actionItemId of createdActionItemIds) {
          await storage2.attachActionReportToActionItem(actionItemId, publicUrl);
        }
      } catch (reportError) {
        console.error("Failed to generate/upload Action Report:", reportError);
      }
      try {
        console.log(`\u{1F4CA} [DATA INSIGHTS] Generating insights for Action Report ${visitId}...`);
        const brandsRecommended = [];
        if (actionReport.actionItems) {
          for (const item of actionReport.actionItems) {
            if (item.description) {
              const brandMatches = item.description.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)*\b/g);
              if (brandMatches) {
                for (const match of brandMatches.slice(0, 5)) {
                  if (!brandsRecommended.includes(match)) brandsRecommended.push(match);
                }
              }
            }
          }
        }
        const insights = await generateDataCollectionInsights({
          accountName: visit.accountName,
          accountType: "Restaurant/Bar",
          zone: accountZone || void 0,
          reportType: "action",
          analysisContent: JSON.stringify(actionReport),
          brandsRecommended,
          menuData: meetingNotes
        });
        await storage2.createDataCollectionInsight({
          reportType: "action",
          reportId: visitId,
          distributorInsights: insights.distributorInsights,
          brandInsights: insights.brandInsights,
          accountId: visit.accountId,
          companyId: companyId || void 0
        });
        console.log(`\u2705 [DATA INSIGHTS] Insights created for Action Report ${visitId}`);
      } catch (insightError) {
        console.error(`\u274C [DATA INSIGHTS] Failed to generate Action Report insights: ${insightError.message}`);
      }
      let brandPriorities = [];
      let incentivesPostMeeting = [];
      let recommendedDocumentsPostMeeting = [];
      if (companyId) {
        brandPriorities = await storage2.computeBrandPriorities({
          companyId,
          zone: accountZone,
          userId
        });
        incentivesPostMeeting = await storage2.getIncentives({
          companyId,
          territory: accountZone,
          userId,
          visibilityMode: "Show in Post-Meeting"
        });
        const workflowDocs = await storage2.getWorkflowDocuments({
          companyBrandIds: brandPriorities.map((bp) => bp.brandId),
          territory: accountZone,
          relevantBrandIds: brandPriorities.slice(0, 5).map((bp) => bp.brandId)
        });
        recommendedDocumentsPostMeeting = workflowDocs.followUpDocuments;
      }
      res.json({
        success: true,
        actionReport,
        brandPriorities,
        incentivesPostMeeting,
        recommendedDocumentsPostMeeting
      });
    } catch (error) {
      console.error("Error generating action report:", error);
      res.status(500).json({ error: error.message || "Failed to generate action report" });
    }
  });
  app2.post("/api/visits/:id/complete", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      if (visit.isCompleted) {
        return res.status(400).json({ error: "Visit already completed", isCompleted: true });
      }
      await storage2.completeVisit(visitId);
      if (visit.accountId) {
        await storage2.updateAccountLastVisit(visit.accountId);
      }
      res.json({
        success: true,
        message: "Visit completed successfully",
        visitId
      });
    } catch (error) {
      console.error("Error completing visit:", error);
      res.status(500).json({ error: error.message || "Failed to complete visit" });
    }
  });
  app2.post("/api/admin/refresh-training-data", async (req, res) => {
    try {
      const session2 = req.session;
      const userRole = session2?.userRole;
      if (userRole !== "admin") {
        return res.status(403).json({ error: "Admin access required" });
      }
      const airtableStorage = storage2;
      if (typeof airtableStorage.clearTrainingDataCache === "function") {
        airtableStorage.clearTrainingDataCache();
        res.json({ success: true, message: "Training data cache cleared" });
      } else {
        res.status(500).json({ error: "Cache clearing not available" });
      }
    } catch (error) {
      console.error("Error refreshing training data cache:", error);
      res.status(500).json({ error: "Failed to refresh training data cache" });
    }
  });
  app2.get("/api/training-data", async (req, res) => {
    try {
      const zone = req.query.zone;
      const country = req.query.country;
      const trainingData = await storage2.getTrainingData(zone, country);
      res.json({
        count: trainingData.length,
        documents: trainingData.map((d) => ({
          id: d.id,
          name: d.name,
          type: d.typeOfDocument,
          zones: d.zones,
          country: d.country,
          hasDocument: !!d.documentUrl
        }))
      });
    } catch (error) {
      console.error("Error fetching training data:", error);
      res.status(500).json({ error: "Failed to fetch training data" });
    }
  });
  app2.get("/api/brands", async (req, res) => {
    try {
      const companyId = req.session.user?.companyId;
      const territory = req.session.user?.territory;
      if (!companyId) {
        return res.status(403).json({ error: "No company affiliation found" });
      }
      const brands = await storage2.getAllBrandsByCompany(companyId, territory || void 0);
      res.json(brands);
    } catch (error) {
      console.error("Error fetching brands:", error);
      res.status(500).json({ error: "Failed to fetch brands" });
    }
  });
  app2.get("/api/brand-library", async (req, res) => {
    try {
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      const territory = req.session.user?.territory;
      const userName = req.session.user?.name;
      console.log(`[brand-library] ========================================`);
      console.log(`[brand-library] USER: ${userName}`);
      console.log(`[brand-library] COMPANY: ${companyName} (${companyId})`);
      console.log(`[brand-library] TERRITORY: ${territory}`);
      console.log(`[brand-library] ========================================`);
      if (!companyId) {
        console.log("[brand-library] No companyId found in session");
        return res.status(403).json({ error: "No company affiliation found" });
      }
      const brands = await storage2.getAllBrandsByCompany(companyId);
      const companyBrandIds = brands.map((b) => b.id);
      console.log(`[brand-library] Found ${brands.length} brands for company ${companyId}: ${brands.map((b) => b.name).join(", ")}`);
      if (companyBrandIds.length === 0) {
        console.log("[brand-library] No brands found, returning empty array");
        return res.json({ brands: [] });
      }
      const brandLibrary = await storage2.getBrandLibrary({
        companyBrandIds,
        companyId,
        territory
      });
      console.log(`[brand-library] Returning ${brandLibrary.length} brands with documents`);
      res.json({ brands: brandLibrary });
    } catch (error) {
      console.error("Error fetching brand library:", error);
      res.status(500).json({ error: "Failed to fetch brand library" });
    }
  });
  app2.get("/api/visits/:id/documents", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      const userId = req.session.user?.userId;
      const territory = req.session.user?.territory;
      if (!companyId) {
        return res.status(403).json({ error: "No company affiliation found" });
      }
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      const account = await storage2.getAccount(visit.accountId);
      const accountZone = account?.zone || territory;
      const brandPriorities = await storage2.computeBrandPriorities({
        companyId,
        zone: accountZone,
        userId
      });
      const companyBrandIds = brandPriorities.map((bp) => bp.brandId);
      const topBrandIds = brandPriorities.slice(0, 5).map((bp) => bp.brandId);
      const workflowDocs = await storage2.getWorkflowDocuments({
        companyBrandIds,
        territory: accountZone,
        relevantBrandIds: topBrandIds
      });
      const incentivesPreMeeting = await storage2.getIncentives({
        companyId,
        companyName,
        territory: accountZone,
        userId,
        visibilityMode: "Show in Pre-Meeting"
      });
      const incentivesMeeting = await storage2.getIncentives({
        companyId,
        companyName,
        territory: accountZone,
        userId,
        visibilityMode: "Show in Meeting Mode"
      });
      const incentivesPostMeeting = await storage2.getIncentives({
        companyId,
        companyName,
        territory: accountZone,
        userId,
        visibilityMode: "Show in Post-Meeting"
      });
      res.json({
        ...workflowDocs,
        brandPriorities,
        incentivesPreMeeting,
        incentivesMeeting,
        incentivesPostMeeting
      });
    } catch (error) {
      console.error("Error fetching workflow documents:", error);
      res.status(500).json({ error: "Failed to fetch workflow documents" });
    }
  });
  app2.get("/api/incentives", async (req, res) => {
    try {
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      const territory = req.session.user?.territory;
      const userId = req.session.user?.userId;
      if (!companyId) {
        return res.status(403).json({ error: "No company affiliation found" });
      }
      const incentives = await storage2.getIncentives({
        companyId,
        companyName,
        territory,
        userId
      });
      res.json(incentives);
    } catch (error) {
      console.error("Error fetching incentives:", error);
      res.status(500).json({ error: "Failed to fetch incentives" });
    }
  });
  app2.get("/api/incentives/:id/documents", async (req, res) => {
    try {
      const incentiveId = req.params.id;
      const documents = await storage2.getIncentiveDocuments(incentiveId);
      res.json({ documents });
    } catch (error) {
      console.error("Error fetching incentive documents:", error);
      res.status(500).json({ error: "Failed to fetch incentive documents" });
    }
  });
  app2.get("/api/reports/export/:visitId", async (req, res) => {
    try {
      if (!req.session?.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const { visitId } = req.params;
      const companyId = req.session.user?.companyId;
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      if (companyId && visit.companyId !== companyId) {
        return res.status(403).json({ error: "Access denied" });
      }
      const sanitizedName = (visit.accountName || "report").replace(/[^a-zA-Z0-9-_]/g, "_");
      const filename = `BARSCAN_${sanitizedName}_${(/* @__PURE__ */ new Date()).toISOString().split("T")[0]}.pdf`;
      console.log(`\u{1F4C4} [EXPORT] Checking for stored PDF for visit ${visitId}...`);
      const storedPdfUrl = await storage2.getPremeetingReportUrl(visitId);
      if (storedPdfUrl) {
        console.log(`\u2705 [EXPORT] Found stored PDF, redirecting to: ${storedPdfUrl}`);
        return res.redirect(storedPdfUrl);
      }
      console.log(`\u{1F4C4} [EXPORT] No stored PDF found, attempting regeneration...`);
      if (!visit.barscanAnalysis) {
        return res.status(400).json({
          error: "No report available. Please complete the BARSCAN analysis first."
        });
      }
      let analysis;
      try {
        analysis = JSON.parse(visit.barscanAnalysis);
      } catch (e) {
        return res.status(400).json({ error: "Invalid BARSCAN analysis data" });
      }
      console.log(`\u{1F4C4} [EXPORT] Generating PDF for visit ${visitId} - ${visit.accountName}...`);
      const reportContent = generateReportContentText(analysis, visit.accountName);
      try {
        const { publicUrl } = await objectStorage.uploadCombinedReportPdf(
          reportContent,
          visit.accountName,
          `export-${visitId}.pdf`
        );
        console.log(`\u2705 [EXPORT] PDF generated and uploaded: ${publicUrl}`);
        const baseUrl = process.env.APP_URL || (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : "");
        const fullUrl = publicUrl.startsWith("http") ? publicUrl : `${baseUrl}${publicUrl}`;
        return res.redirect(fullUrl);
      } catch (pdfError) {
        console.error(`\u274C [EXPORT] PDF generation failed: ${pdfError.message}`);
        console.log(`\u{1F4C4} [EXPORT] Falling back to HTML export...`);
        const combinedHtml = generateCombinedBarscanReportHTML(analysis, visit.accountName);
        res.setHeader("Content-Type", "text/html");
        res.setHeader("Content-Disposition", `attachment; filename="${sanitizedName}_report.html"`);
        res.send(combinedHtml);
      }
    } catch (error) {
      console.error("\u274C [EXPORT] Export failed:", error);
      res.status(500).json({ error: error.message || "Failed to export report" });
    }
  });
  app2.post("/api/bug-reports", async (req, res) => {
    try {
      if (!req.session?.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const parseResult = insertBugReportSchema.safeParse(req.body);
      if (!parseResult.success) {
        const errorMessage = parseResult.error.errors.map((e) => e.message).join(", ");
        return res.status(400).json({ error: errorMessage });
      }
      const validatedData = parseResult.data;
      const sessionUser = req.session.user;
      const user = {
        id: sessionUser.userId,
        name: sessionUser.name || "Unknown User",
        email: sessionUser.email || "",
        companyId: sessionUser.companyId || null
      };
      const bugReport = await storage2.createBugReport(validatedData, user);
      res.status(201).json({
        success: true,
        message: "Bug report submitted successfully",
        bugReport
      });
    } catch (error) {
      console.error("Error submitting bug report:", error);
      res.status(500).json({ error: "Failed to submit bug report" });
    }
  });
  app2.post("/api/visits/:id/menu-intelligence", async (req, res) => {
    try {
      const visitId = req.params.id;
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      if (!userId || !companyId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      if (visit.companyId !== companyId) {
        return res.status(403).json({ error: "Access denied: Visit belongs to a different company" });
      }
      let analysisData = {};
      try {
        analysisData = visit.barscanAnalysis ? JSON.parse(visit.barscanAnalysis) : {};
      } catch (parseErr) {
        console.error("[MenuIntel] Failed to parse barscanAnalysis:", parseErr);
      }
      const rawMenuText = analysisData.menuText || analysisData._stageContext?.menuText || "";
      if (!rawMenuText || rawMenuText.length < 50) {
        return res.status(400).json({
          error: "No menu text available for this visit",
          hint: "Complete a BARSCAN analysis first to extract menu text"
        });
      }
      const accountDetails = await storage2.getAccount(visit.accountId);
      const accountZone = accountDetails?.zone || void 0;
      let allCompanyBrands = [];
      let brandFetchWarning = null;
      try {
        allCompanyBrands = await storage2.getAllBrandsByCompany(companyId, accountZone);
        if (allCompanyBrands.length === 0) {
          brandFetchWarning = "No approved brands configured for your company. SKU matching will be limited.";
        }
      } catch (brandErr) {
        brandFetchWarning = `Could not fetch brand catalog: ${brandErr.message}. SKU matching will use generic estimates.`;
        console.warn(`[MenuIntel] ${brandFetchWarning}`);
      }
      let priceListText = "";
      let pricingNote = "";
      try {
        const companyDocs = await storage2.getCompanyDocuments(companyId);
        console.log(`[MenuIntel] Fetching pricing from ${companyDocs.length} company documents`);
        for (const doc of companyDocs) {
          const isPriceList = /price|pricing|cost|wholesale|distributor/i.test(doc.title || doc.category || "");
          if (isPriceList && doc.documentUrl) {
            try {
              const response = await fetch(doc.documentUrl);
              if (response.ok) {
                const docBuffer = Buffer.from(await response.arrayBuffer());
                const filename = doc.filename || doc.title || "document.pdf";
                const docText = await extractTextFromFile(docBuffer, filename);
                priceListText += docText + "\n";
                console.log(`[MenuIntel] Extracted ${docText.length} chars from price list: ${doc.title}`);
              }
            } catch (err) {
              console.warn(`[MenuIntel] Failed to extract text from ${doc.title}:`, err);
            }
          }
        }
        if (priceListText.length > 0) {
          pricingNote = "Using pricing from company price lists";
        }
      } catch (docErr) {
        console.warn(`[MenuIntel] Could not fetch company documents: ${docErr.message}`);
      }
      const priceEntries = parsePriceListText(priceListText);
      let baseBrands = allCompanyBrands.map((b) => ({
        id: b.id,
        name: b.name,
        category: b.category || "Spirits",
        costPerOz: void 0,
        aliases: []
      }));
      const approvedBrands = enrichBrandsWithPricing(baseBrands, priceEntries);
      const brandsWithPricing = approvedBrands.filter((b) => b.costPerOz !== void 0).length;
      console.log(`[MenuIntel] Starting analysis for visit ${visitId} with ${approvedBrands.length} approved brands (${brandsWithPricing} with pricing)`);
      let structuredMenu;
      try {
        structuredMenu = await buildStructuredMenu(
          visitId,
          visit.accountId,
          rawMenuText,
          approvedBrands
        );
      } catch (parseErr) {
        console.error("[MenuIntel] GPT-5 parsing failed:", parseErr);
        return res.status(500).json({
          error: "Menu parsing failed",
          details: parseErr.message?.includes("timeout") ? "AI service timeout - please retry" : parseErr.message
        });
      }
      let menuDiff = null;
      try {
        const previousVisits = await storage2.getVisitsByAccount(visit.accountId);
        const previousVisit = previousVisits.filter((v) => v.id !== visitId && v.createdAt < visit.createdAt).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
        if (previousVisit?.barscanAnalysis) {
          const prevData = JSON.parse(previousVisit.barscanAnalysis);
          const prevRawText = prevData.menuText || prevData._stageContext?.menuText || "";
          if (prevRawText.length > 50) {
            const previousStructuredMenu = await buildStructuredMenu(
              previousVisit.id,
              previousVisit.accountId,
              prevRawText,
              approvedBrands
            );
            menuDiff = generateMenuDiff(structuredMenu, previousStructuredMenu);
            console.log(`[MenuIntel] Generated diff: ${menuDiff.changes.length} changes detected`);
          }
        }
      } catch (diffErr) {
        console.warn(`[MenuIntel] Could not generate diff: ${diffErr.message}`);
      }
      res.json({
        success: true,
        visitId,
        accountId: visit.accountId,
        structuredMenu,
        menuDiff,
        metadata: {
          analyzedAt: (/* @__PURE__ */ new Date()).toISOString(),
          approvedBrandsCount: approvedBrands.length,
          brandsWithPricing,
          priceEntriesParsed: priceEntries.length,
          rawTextLength: rawMenuText.length,
          warning: brandFetchWarning,
          pricingSource: priceEntries.length > 0 ? "company_price_lists" : "industry_defaults",
          notes: approvedBrands.length === 0 ? "Pour cost calculations use industry-standard estimates. Configure approved brands for accurate SKU matching." : brandsWithPricing === 0 ? "Pour costs use industry-standard estimates. Upload a price list document to enable accurate calculations." : `Using pricing data for ${brandsWithPricing} brands from company price lists.`
        }
      });
    } catch (error) {
      console.error("[MenuIntel] Error:", error);
      res.status(500).json({ error: error.message || "Menu intelligence analysis failed" });
    }
  });
  app2.get("/api/visits/:id/menu-stats", async (req, res) => {
    try {
      const visitId = req.params.id;
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      if (!userId || !companyId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const visit = await storage2.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      if (visit.companyId !== companyId) {
        return res.status(403).json({ error: "Access denied" });
      }
      if (visit.barscanAnalysis) {
        try {
          const analysis = JSON.parse(visit.barscanAnalysis);
          if (analysis._structuredMenu) {
            return res.json({
              success: true,
              stats: analysis._structuredMenu.stats,
              hasDiff: !!analysis._menuDiff,
              diffSummary: analysis._menuDiff?.summary || null
            });
          }
        } catch (parseErr) {
        }
      }
      res.json({
        success: false,
        message: "No structured menu data available. Run menu intelligence analysis first."
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
  app2.post("/api/internal/intelligence-reports/trigger", async (req, res) => {
    try {
      const automationSecret = req.headers["x-airtable-automation-secret"] || req.headers["authorization"]?.replace("Bearer ", "");
      if (!automationSecret || automationSecret !== process.env.AIRTABLE_AUTOMATION_SECRET) {
        console.warn("[IntelReport] Invalid or missing automation secret");
        return res.status(401).json({ error: "Unauthorized" });
      }
      const { reportId } = req.body;
      if (!reportId) {
        return res.status(400).json({ error: "Missing reportId" });
      }
      console.log(`[IntelReport] Processing Intelligence Report: ${reportId}`);
      res.status(202).json({
        success: true,
        message: "Intelligence Report generation started",
        reportId
      });
      (async () => {
        try {
          const report = await storage2.getIntelligenceReportById(reportId);
          if (!report) {
            console.error(`[IntelReport] Report not found: ${reportId}`);
            return;
          }
          if (!report.produceReport) {
            console.log(`[IntelReport] Produce Report not checked, skipping: ${reportId}`);
            return;
          }
          let companyName = "Unknown Company";
          if (report.companyId) {
            const company = await storage2.getCompanyById(report.companyId);
            if (company) {
              companyName = company.name;
            }
          }
          const accounts2 = [];
          for (const accountId of report.accountIds) {
            const account = await storage2.getAccount(accountId);
            if (account) {
              accounts2.push({
                id: account.id,
                name: account.name,
                type: account.type || "Restaurant/Bar",
                zone: account.zone || null
              });
            }
          }
          if (accounts2.length === 0) {
            console.error(`[IntelReport] No valid accounts found for report: ${reportId}`);
            await storage2.updateIntelligenceReport(reportId, {
              summary: "Error: No valid accounts found for this report.",
              produceReport: false
            });
            return;
          }
          const users2 = [];
          for (const userId of report.userIds) {
            const user = await storage2.getUserById(userId);
            if (user) {
              users2.push({
                id: user.id,
                name: user.name || user.email.split("@")[0],
                email: user.email
              });
            }
          }
          const visits2 = await storage2.getVisitsForAccounts(report.accountIds);
          const visitData = [];
          for (const visit of visits2) {
            let userName = null;
            if (visit.userId) {
              const user = await storage2.getUserById(visit.userId);
              if (user) {
                userName = user.name || user.email.split("@")[0];
              }
            }
            visitData.push({
              accountId: visit.accountId,
              accountName: visit.accountName,
              visitId: visit.id,
              visitDate: visit.createdAt?.toISOString().split("T")[0] || "Unknown",
              userName,
              hasMenuAnalysis: !!(visit.menuUrls || visit.foodMenuFilename || visit.cocktailMenuFilename),
              hasBarscanAnalysis: !!visit.barscanAnalysis
            });
          }
          const brandMentions = [];
          const cocktailPrices = [];
          const menuStats = [];
          for (const visit of visits2) {
            if (visit.barscanAnalysis) {
              try {
                const analysis = JSON.parse(visit.barscanAnalysis);
                if (analysis.recommendedProducts && Array.isArray(analysis.recommendedProducts)) {
                  for (const product of analysis.recommendedProducts) {
                    if (product.skuName) {
                      brandMentions.push({
                        brandName: product.skuName,
                        category: product.category || "Unknown",
                        accountId: visit.accountId,
                        accountName: visit.accountName
                      });
                    }
                  }
                }
                if (analysis._structuredMenu?.items) {
                  const cocktails = analysis._structuredMenu.items.filter(
                    (item) => item.category === "cocktail" && item.price
                  );
                  for (const cocktail of cocktails) {
                    cocktailPrices.push({
                      name: cocktail.name,
                      price: cocktail.price,
                      accountName: visit.accountName
                    });
                  }
                  const items = analysis._structuredMenu.items;
                  const cocktailItems = items.filter((i) => i.category === "cocktail");
                  const avgPrice = cocktailItems.length > 0 ? cocktailItems.reduce((sum, i) => sum + (i.price || 0), 0) / cocktailItems.length : null;
                  menuStats.push({
                    accountName: visit.accountName,
                    cocktailCount: cocktailItems.length,
                    wineCount: items.filter((i) => i.category === "wine").length,
                    beerCount: items.filter((i) => i.category === "beer").length,
                    avgCocktailPrice: avgPrice
                  });
                }
              } catch (parseErr) {
              }
            }
          }
          console.log(`[IntelReport] Collected data - Accounts: ${accounts2.length}, Visits: ${visitData.length}, Brands: ${brandMentions.length}`);
          const aiInput = {
            reportId: report.id,
            reportName: report.name,
            companyName,
            accounts: accounts2,
            users: users2,
            visitData,
            brandMentions,
            cocktailPrices,
            menuStats
          };
          const aiResult = await generateIntelligenceReport(aiInput);
          console.log(`[IntelReport] AI analysis complete for: ${reportId}`);
          const reportData = {
            metadata: {
              reportId: report.id,
              reportName: report.name,
              companyName,
              generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
              accountCount: accounts2.length,
              userCount: users2.length
            },
            ...aiResult
          };
          const html = generateIntelligenceReportHTML(reportData);
          let pdfUrl = null;
          try {
            const pdfFilename = `intelligence-report-${report.id}.pdf`;
            const { publicUrl: objectPath } = await objectStorage.uploadReportAsPdf(html, pdfFilename);
            const baseUrl = process.env.APP_URL || (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : null);
            if (baseUrl) {
              pdfUrl = `${baseUrl}${objectPath}`;
              console.log(`[IntelReport] PDF generated and uploaded: ${pdfUrl}`);
            } else {
              console.warn(`[IntelReport] PDF generated but no APP_URL or REPLIT_DEV_DOMAIN set for full URL`);
              pdfUrl = objectPath;
            }
          } catch (pdfError) {
            console.error(`[IntelReport] PDF generation failed: ${pdfError.message}`);
          }
          await storage2.updateIntelligenceReport(reportId, {
            summary: aiResult.executiveSummary.slice(0, 5e3),
            rawSystemData: JSON.stringify(reportData).slice(0, 5e4),
            produceReport: false
            // Uncheck so it doesn't re-run
          });
          if (pdfUrl) {
            await storage2.attachIntelligenceReportFile(reportId, pdfUrl);
          }
          console.log(`[IntelReport] Successfully completed Intelligence Report: ${reportId}`);
        } catch (asyncError) {
          console.error(`[IntelReport] Async processing error: ${asyncError.message}`);
          try {
            await storage2.updateIntelligenceReport(reportId, {
              summary: `Error generating report: ${asyncError.message}`,
              produceReport: false
            });
          } catch (updateErr) {
            console.error(`[IntelReport] Failed to update error status: ${updateErr}`);
          }
        }
      })();
    } catch (error) {
      console.error("[IntelReport] Webhook error:", error);
      res.status(500).json({ error: error.message || "Failed to process request" });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/routes-auth.ts
import { z as z2 } from "zod";

// server/auth/airtable-auth.ts
import bcrypt from "bcryptjs";
import crypto from "crypto";
var AirtableAuth = class {
  base;
  constructor(base3) {
    this.base = base3;
  }
  generateSetupCode() {
    return crypto.randomBytes(6).toString("hex").toUpperCase();
  }
  async loginByEmail(email, password) {
    console.log("loginByEmail: Attempting login for email:", email);
    const records = await this.base("Users").select({
      filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      console.log("loginByEmail: User not found for email:", email);
      return null;
    }
    const record = records[0];
    const fields = record.fields;
    console.log("loginByEmail: User found, record ID:", record.id);
    console.log("loginByEmail: Available fields:", Object.keys(fields));
    const activeSuspendedValue = fields["Active/Suspended"];
    console.log("loginByEmail: Active/Suspended field value:", activeSuspendedValue);
    const isActive = activeSuspendedValue === "Active";
    if (!isActive) {
      console.log("loginByEmail: User is not active, status:", activeSuspendedValue);
      throw new Error("User account is not active");
    }
    const passwordHash = fields["Password Hash"];
    console.log("loginByEmail: Password Hash exists:", !!passwordHash, "Length:", passwordHash?.length);
    if (!passwordHash) {
      console.log("loginByEmail: No password hash found");
      throw new Error("User account is not properly configured");
    }
    console.log("loginByEmail: Comparing password with bcrypt...");
    const passwordMatches = await bcrypt.compare(password, passwordHash);
    console.log("loginByEmail: Password match result:", passwordMatches);
    if (!passwordMatches) {
      console.log("loginByEmail: Password does not match");
      return null;
    }
    const companyLinks = fields["Company"] || fields["Companies"];
    const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;
    console.log("loginByEmail: Company ID:", companyId);
    const canAccessApp = fields["Can Access App?"] === true;
    console.log("loginByEmail: Can Access App:", canAccessApp);
    console.log("loginByEmail: Login successful for user:", fields["Email"]);
    return {
      id: record.id,
      name: fields["Name"],
      email: fields["Email"],
      role: fields["Role"],
      companyId,
      active: isActive ? 1 : 0,
      canAccessApp: canAccessApp ? 1 : 0
    };
  }
  async getUserById(userId) {
    try {
      const record = await this.base("Users").find(userId);
      const fields = record.fields;
      const isActive = fields["Active/Suspended"] === "Active";
      const companyLinks = fields["Company"];
      const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;
      const canAccessApp = fields["Can Access App?"] === true;
      return {
        id: record.id,
        name: fields["Name"],
        email: fields["Email"],
        role: fields["Role"],
        companyId,
        active: isActive ? 1 : 0,
        canAccessApp: canAccessApp ? 1 : 0
      };
    } catch (error) {
      return null;
    }
  }
  async getCompanyName(companyId) {
    try {
      console.log("getCompanyName: Looking up company ID:", companyId);
      const record = await this.base("Companies").find(companyId);
      const name = record.fields["Company Name"] || record.fields["Name"] || null;
      console.log("getCompanyName: Found company name:", name);
      return name;
    } catch (error) {
      console.log("getCompanyName: Company not found for ID:", companyId, error);
      return null;
    }
  }
  async getUserTerritory(userId) {
    try {
      const record = await this.base("Users").find(userId);
      return record.fields["Territory"] || record.fields["Zone"] || null;
    } catch (error) {
      console.log("getUserTerritory: Failed to get territory for user:", userId);
      return null;
    }
  }
  async setPasswordForUser(email, password) {
    const records = await this.base("Users").select({
      filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      console.log("setPasswordForUser: User not found for email:", email);
      return { success: false, error: "User not found. Please contact your administrator to create your account." };
    }
    const record = records[0];
    const fields = record.fields;
    console.log("setPasswordForUser: Found user, checking Active/Suspended field:", fields["Active/Suspended"]);
    const isActive = fields["Active/Suspended"] === "Active";
    if (!isActive) {
      console.log("setPasswordForUser: User not active, status:", fields["Active/Suspended"]);
      return { success: false, error: "User account is not active. Please contact your administrator." };
    }
    const existingHash = fields["Password Hash"];
    if (existingHash) {
      return { success: false, error: "Password already set. Please use the login page." };
    }
    const passwordHash = await bcrypt.hash(password, 10);
    await this.base("Users").update(record.id, {
      "Password Hash": passwordHash
    });
    const companyLinks = fields["Company"];
    const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;
    const canAccessApp = fields["Can Access App?"] === true;
    const user = {
      id: record.id,
      name: fields["Name"],
      email: fields["Email"],
      role: fields["Role"],
      companyId,
      active: isActive ? 1 : 0,
      canAccessApp: canAccessApp ? 1 : 0
    };
    return { success: true, user };
  }
  async generateSetupCodeForUser(email) {
    const records = await this.base("Users").select({
      filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      return { success: false, error: "User not found" };
    }
    const record = records[0];
    const fields = record.fields;
    const isActive = fields["Active/Suspended"] === "Active";
    if (!isActive) {
      return { success: false, error: "User account is not active" };
    }
    const existingHash = fields["Password Hash"];
    if (existingHash) {
      return { success: false, error: "Password already configured for this user" };
    }
    const setupCode = this.generateSetupCode();
    await this.base("Users").update(record.id, {
      "Setup Code": setupCode
    });
    return { success: true, code: setupCode };
  }
  async resetPasswordForUser(email) {
    const records = await this.base("Users").select({
      filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      return { success: false, error: "User not found" };
    }
    const record = records[0];
    const fields = record.fields;
    const isActive = fields["Active/Suspended"] === "Active";
    if (!isActive) {
      return { success: false, error: "User account is not active" };
    }
    const setupCode = this.generateSetupCode();
    await this.base("Users").update(record.id, {
      "Password Hash": "",
      "Setup Code": setupCode
    });
    return { success: true, code: setupCode };
  }
  async requestPasswordReset(email) {
    const records = await this.base("Users").select({
      filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      return { success: true };
    }
    const record = records[0];
    const fields = record.fields;
    const isActive = fields["Active/Suspended"] === "Active";
    if (!isActive) {
      return { success: true };
    }
    const setupCode = this.generateSetupCode();
    await this.base("Users").update(record.id, {
      "Password Hash": "",
      "Setup Code": setupCode
    });
    return { success: true };
  }
  async setPasswordWithResetCode(email, password, setupCode) {
    const records = await this.base("Users").select({
      filterByFormula: `LOWER({Email}) = "${email.toLowerCase()}"`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      return { success: false, error: "User not found" };
    }
    const record = records[0];
    const fields = record.fields;
    const isActive = fields["Active/Suspended"] === "Active";
    if (!isActive) {
      return { success: false, error: "User account is not active. Please contact your administrator." };
    }
    const storedCode = fields["Setup Code"];
    if (!storedCode || storedCode.toUpperCase() !== setupCode.toUpperCase()) {
      return { success: false, error: "Invalid reset code. Please check the code and try again." };
    }
    const passwordHash = await bcrypt.hash(password, 10);
    await this.base("Users").update(record.id, {
      "Password Hash": passwordHash,
      "Setup Code": ""
    });
    const companyLinks = fields["Company"];
    const companyId = companyLinks && companyLinks.length > 0 ? companyLinks[0] : null;
    const canAccessApp = fields["Can Access App?"] === true;
    const user = {
      id: record.id,
      name: fields["Name"],
      email: fields["Email"],
      role: fields["Role"],
      companyId,
      active: isActive ? 1 : 0,
      canAccessApp: canAccessApp ? 1 : 0
    };
    return { success: true, user };
  }
};

// server/routes-auth.ts
var loginSchema = z2.object({
  email: z2.string().email(),
  password: z2.string().min(1)
});
var setupSchema = z2.object({
  email: z2.string().email(),
  password: z2.string().min(8, "Password must be at least 8 characters")
});
var resetSchema = z2.object({
  email: z2.string().email(),
  password: z2.string().min(8, "Password must be at least 8 characters"),
  setupCode: z2.string().min(1, "Reset code is required")
});
var generateCodeSchema = z2.object({
  email: z2.string().email()
});
function registerAuthRoutes(app2, airtableBase) {
  const auth = new AirtableAuth(airtableBase);
  app2.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const user = await auth.loginByEmail(email, password);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      if (!user.canAccessApp) {
        return res.status(403).json({ error: "You do not have access to this app. Please contact your administrator." });
      }
      let companyName = null;
      let territory = null;
      if (user.companyId) {
        companyName = await auth.getCompanyName(user.companyId);
      }
      territory = await auth.getUserTerritory(user.id);
      req.session.user = {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId || void 0,
        companyName: companyName || void 0,
        territory: territory || void 0
      };
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ error: "Login failed" });
        }
        res.json({
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            companyId: user.companyId,
            companyName,
            territory
          }
        });
      });
    } catch (error) {
      if (error.message?.includes("not active")) {
        return res.status(403).json({ error: "Your account has been suspended. Please contact your administrator." });
      }
      if (error.message?.includes("not properly configured")) {
        return res.status(400).json({ error: "Password not set. Please contact your administrator for a setup code.", code: "PASSWORD_NOT_SET" });
      }
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });
  app2.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });
  app2.get("/api/auth/me", (req, res) => {
    if (!req.session.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    res.json({
      user: {
        id: req.session.user.userId,
        name: req.session.user.name,
        email: req.session.user.email,
        role: req.session.user.role,
        companyId: req.session.user.companyId,
        companyName: req.session.user.companyName,
        territory: req.session.user.territory
      }
    });
  });
  app2.post("/api/auth/setup", async (req, res) => {
    try {
      console.log("Setup request received for email:", req.body.email);
      const { email, password } = setupSchema.parse(req.body);
      const result = await auth.setPasswordForUser(email, password);
      if (!result.success) {
        console.log("Setup failed:", result.error);
        return res.status(400).json({ error: result.error });
      }
      let companyName = null;
      let territory = null;
      if (result.user.companyId) {
        companyName = await auth.getCompanyName(result.user.companyId);
      }
      territory = await auth.getUserTerritory(result.user.id);
      req.session.user = {
        userId: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        companyId: result.user.companyId || void 0,
        companyName: companyName || void 0,
        territory: territory || void 0
      };
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ error: "Setup failed" });
        }
        console.log("Setup successful for user:", result.user.email);
        res.json({
          success: true,
          user: {
            id: result.user.id,
            name: result.user.name,
            email: result.user.email,
            role: result.user.role,
            companyId: result.user.companyId,
            companyName,
            territory
          }
        });
      });
    } catch (error) {
      if (error.issues) {
        console.log("Validation error:", error.issues[0].message);
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error("Setup error:", error);
      res.status(500).json({ error: "Setup failed" });
    }
  });
  app2.post("/api/admin/generate-setup-code", async (req, res) => {
    try {
      if (!req.session.user || req.session.user.role !== "Admin") {
        return res.status(403).json({ error: "Admin access required" });
      }
      const { email } = generateCodeSchema.parse(req.body);
      const result = await auth.generateSetupCodeForUser(email);
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }
      res.json({ success: true, code: result.code });
    } catch (error) {
      if (error.issues) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error("Generate code error:", error);
      res.status(500).json({ error: "Failed to generate setup code" });
    }
  });
  app2.post("/api/admin/reset-password", async (req, res) => {
    try {
      if (!req.session.user || req.session.user.role !== "Admin") {
        return res.status(403).json({ error: "Admin access required" });
      }
      const { email } = generateCodeSchema.parse(req.body);
      const result = await auth.resetPasswordForUser(email);
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }
      res.json({ success: true, code: result.code });
    } catch (error) {
      if (error.issues) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error("Reset password error:", error);
      res.status(500).json({ error: "Failed to reset password" });
    }
  });
  app2.post("/api/auth/request-reset", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email || typeof email !== "string") {
        return res.status(400).json({ error: "Email is required" });
      }
      const trimmedEmail = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
        return res.status(400).json({ error: "Please enter a valid email address" });
      }
      const result = await auth.requestPasswordReset(trimmedEmail);
      res.json({ success: true, message: "If an account exists with this email, a reset code has been sent." });
    } catch (error) {
      console.error("Request reset error:", error);
      res.json({ success: true, message: "If an account exists with this email, a reset code has been sent." });
    }
  });
  app2.post("/api/auth/reset", async (req, res) => {
    try {
      const { email, password, setupCode } = resetSchema.parse(req.body);
      const result = await auth.setPasswordWithResetCode(email, password, setupCode);
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }
      let companyName = null;
      let territory = null;
      if (result.user.companyId) {
        companyName = await auth.getCompanyName(result.user.companyId);
      }
      territory = await auth.getUserTerritory(result.user.id);
      req.session.user = {
        userId: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        companyId: result.user.companyId || void 0,
        companyName: companyName || void 0,
        territory: territory || void 0
      };
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ error: "Password reset failed" });
        }
        res.json({
          success: true,
          user: {
            id: result.user.id,
            name: result.user.name,
            email: result.user.email,
            role: result.user.role,
            companyId: result.user.companyId,
            companyName,
            territory
          }
        });
      });
    } catch (error) {
      if (error.issues) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error("Reset error:", error);
      res.status(500).json({ error: "Password reset failed" });
    }
  });
}

// server/middleware/auth.ts
var publicPaths = [
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/me",
  "/api/auth/setup",
  "/api/auth/reset-password",
  "/api/health",
  "/api/news"
  // Public RSS feed aggregation
];
var publicPrefixes = [
  "/api/stripe",
  // Stripe routes called from Softr
  "/stripe",
  // In case path is relative to /api mount
  "/api/internal"
  // Internal automation webhooks (have their own secret auth)
];
function authenticate(req, res, next) {
  const fullPath = req.originalUrl || req.path;
  if (fullPath.includes("stripe")) {
    console.log("[AUTH DEBUG] path:", req.path, "fullPath:", fullPath);
  }
  if (publicPaths.some((path4) => req.path === path4 || fullPath === path4)) {
    return next();
  }
  if (publicPrefixes.some(
    (prefix) => req.path.startsWith(prefix) || fullPath.startsWith(prefix) || fullPath.includes("/stripe/")
  )) {
    return next();
  }
  if (!req.session.user) {
    console.log("[AUTH] Blocked:", fullPath);
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

// server/vite.ts
import express from "express";
import fs2 from "fs";
import path3 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path2 from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      ),
      await import("@replit/vite-plugin-dev-banner").then(
        (m) => m.devBanner()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path2.resolve(import.meta.dirname, "client", "src"),
      "@shared": path2.resolve(import.meta.dirname, "shared"),
      "@assets": path2.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path2.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path2.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path3.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs2.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path3.resolve(import.meta.dirname, "public");
  if (!fs2.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path3.resolve(distPath, "index.html"));
  });
}

// server/index.ts
import Airtable5 from "airtable";

// server/stripe-routes.ts
import express2 from "express";

// server/stripe-client.ts
import Stripe from "stripe";
async function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY environment variable is required");
  }
  return new Stripe(secretKey, {
    apiVersion: "2025-03-31.basil"
  });
}

// server/airtable-billing.ts
import Airtable3 from "airtable";
var AIRTABLE_PAT2 = process.env.AIRTABLE_PAT;
var AIRTABLE_BASE_ID2 = process.env.AIRTABLE_BASE_ID;
var AIRTABLE_BILLING_TABLE = "Companies";
var AIRTABLE_PLANS_TABLE = "Plans & Pricing";
if (!AIRTABLE_PAT2 || !AIRTABLE_BASE_ID2) {
  console.warn("\u26A0\uFE0F Missing Airtable env vars (AIRTABLE_PAT / AIRTABLE_BASE_ID)");
}
var airtable2 = new Airtable3({ apiKey: AIRTABLE_PAT2 });
var base2 = airtable2.base(AIRTABLE_BASE_ID2);
async function getBillingRecord(recordId) {
  try {
    const record = await base2(AIRTABLE_BILLING_TABLE).find(recordId);
    return {
      id: record.id,
      fields: record.fields
    };
  } catch (error) {
    throw new Error(`Airtable getBillingRecord failed: ${error.message}`);
  }
}
async function updateBillingRecord(recordId, fields) {
  try {
    const record = await base2(AIRTABLE_BILLING_TABLE).update(recordId, fields);
    return {
      id: record.id,
      fields: record.fields
    };
  } catch (error) {
    throw new Error(`Airtable updateBillingRecord failed: ${error.message}`);
  }
}
async function getCompanyIdByEmail(email) {
  try {
    const records = await base2("Users").select({
      filterByFormula: `{Email} = '${email.replace(/'/g, "\\'")}'`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      throw new Error(`No user found with email: ${email}`);
    }
    const user = records[0];
    const companyLink = user.fields["Company"];
    if (!companyLink || companyLink.length === 0) {
      throw new Error(`User ${email} is not linked to any company`);
    }
    return companyLink[0];
  } catch (error) {
    throw new Error(`getCompanyIdByEmail failed: ${error.message}`);
  }
}
function mapAirtableToPlanRecord(record) {
  return {
    id: record.id,
    planName: record.fields["Plan Name"] || "",
    planTier: record.fields["Plan Tier"] || "",
    planColor: record.fields["Plan Color"] || null,
    salesSeatsIncluded: record.fields["Sales Seats Included"] || 0,
    adminSeatsIncluded: record.fields["Admin Seats Included"] || 0,
    creditsIncluded: record.fields["Credits Included"] || 0,
    monthlyPrice: record.fields["Monthly Price"] || null,
    annualPrice: record.fields["Annual Price"] || null,
    hasProTools: record.fields["Has Pro Tools"] === true,
    hasEnterpriseTools: record.fields["Has Enterprise Tools"] === true,
    hasTitanTools: record.fields["Has Titan Tools"] === true,
    featuresList: record.fields["Features List"] || null
  };
}
async function getPlanById(planId) {
  try {
    const record = await base2(AIRTABLE_PLANS_TABLE).find(planId);
    return mapAirtableToPlanRecord(record);
  } catch (error) {
    if (error.statusCode === 404 || error.message?.includes("not found")) {
      return null;
    }
    console.error(`getPlanById failed for ${planId}:`, error.message);
    return null;
  }
}
async function getPlanByName(planName) {
  try {
    const records = await base2(AIRTABLE_PLANS_TABLE).select({
      filterByFormula: `LOWER({Plan Name}) = LOWER('${planName.replace(/'/g, "\\'")}')`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      console.log(`Plan name '${planName}' not found, trying tier lookup...`);
      return getPlanByTier(planName);
    }
    return mapAirtableToPlanRecord(records[0]);
  } catch (error) {
    console.error(`getPlanByName failed for ${planName}:`, error.message);
    return null;
  }
}
async function getPlanByTier(planTier) {
  try {
    const records = await base2(AIRTABLE_PLANS_TABLE).select({
      filterByFormula: `LOWER({Plan Tier}) = LOWER('${planTier.replace(/'/g, "\\'")}')`,
      maxRecords: 1
    }).firstPage();
    if (records.length === 0) {
      return null;
    }
    return mapAirtableToPlanRecord(records[0]);
  } catch (error) {
    console.error(`getPlanByTier failed for ${planTier}:`, error.message);
    return null;
  }
}

// server/stripe-routes.ts
var router = express2.Router();
router.get("/test", (req, res) => {
  console.log("[STRIPE] Test endpoint hit");
  res.json({ success: true, message: "Stripe routes are working" });
});
async function getPriceByLookupKey(stripe, lookupKey) {
  const prices = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 1 });
  if (!prices.data.length) {
    throw new Error(`No price found for lookup key: ${lookupKey}`);
  }
  return prices.data[0].id;
}
router.post("/create-checkout-session", async (req, res) => {
  try {
    const {
      mode,
      planType = "standard",
      planInterval = "monthly",
      companyId,
      quantity = 1,
      seatType = "sales"
    } = req.body;
    if (!companyId) {
      return res.status(400).json({ error: "companyId (Airtable record id) is required" });
    }
    const stripe = await getStripeClient();
    if (mode === "base") {
      const lookupKey = `${planType}_${planInterval}`;
      const priceId = await getPriceByLookupKey(stripe, lookupKey);
      const appUrl = process.env.APP_URL || "https://app.crunchospitality.com";
      const session2 = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [
          {
            price: priceId,
            quantity: 1
          }
        ],
        success_url: `${appUrl}/set-password?welcome=true`,
        cancel_url: process.env.FRONTEND_CANCEL_URL,
        metadata: {
          airtable_company_id: companyId,
          type: "base",
          plan_type: planType,
          plan_interval: planInterval
        }
      });
      return res.json({ url: session2.url });
    } else if (mode === "seat") {
      const record = await getBillingRecord(companyId);
      const stripeCustomerId = record.fields["Stripe Customer ID"];
      if (!stripeCustomerId) {
        return res.status(400).json({
          error: "No Stripe Customer ID stored for this company. They must have an active subscription first."
        });
      }
      const lookupKey = seatType === "admin" ? "admin_seat_addon" : "salesseat_addon_monthly";
      const priceId = await getPriceByLookupKey(stripe, lookupKey);
      const session2 = await stripe.checkout.sessions.create({
        mode: "payment",
        customer: stripeCustomerId,
        line_items: [
          {
            price: priceId,
            quantity
          }
        ],
        success_url: `${process.env.FRONTEND_SUCCESS_URL}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: process.env.FRONTEND_CANCEL_URL,
        metadata: {
          airtable_company_id: companyId,
          type: seatType === "admin" ? "additional_admin_seat" : "additional_sales_seat"
        }
      });
      return res.json({ url: session2.url });
    } else {
      const record = await getBillingRecord(companyId);
      const stripeCustomerId = record.fields["Stripe Customer ID"];
      if (!stripeCustomerId) {
        return res.status(400).json({
          error: "No Stripe Customer ID stored for this company. They must have an active subscription first."
        });
      }
      const priceId = await getPriceByLookupKey(stripe, "credit_pack_100");
      const session2 = await stripe.checkout.sessions.create({
        mode: "payment",
        customer: stripeCustomerId,
        line_items: [
          {
            price: priceId,
            quantity
          }
        ],
        success_url: `${process.env.FRONTEND_SUCCESS_URL}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: process.env.FRONTEND_CANCEL_URL,
        metadata: {
          airtable_company_id: companyId,
          type: "credit_pack"
        }
      });
      return res.json({ url: session2.url });
    }
  } catch (err) {
    console.error("Error creating checkout session", err);
    return res.status(500).json({ error: err.message });
  }
});
router.post("/create-portal-session", async (req, res) => {
  try {
    const { companyId } = req.body;
    if (!companyId) {
      return res.status(400).json({ error: "companyId is required" });
    }
    const record = await getBillingRecord(companyId);
    const stripeCustomerId = record.fields["Stripe Customer ID"];
    if (!stripeCustomerId) {
      return res.status(400).json({ error: "No Stripe Customer ID for this company. Start a subscription first." });
    }
    const stripe = await getStripeClient();
    const session2 = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: process.env.FRONTEND_SUCCESS_URL
    });
    return res.json({ url: session2.url });
  } catch (err) {
    console.error("Error creating portal session", err);
    return res.status(500).json({ error: err.message });
  }
});
router.get("/checkout", async (req, res) => {
  try {
    const { companyId: rawCompanyId, email, mode = "base", plan = "monthly", quantity = "1" } = req.query;
    let companyId = rawCompanyId;
    if (!companyId && email) {
      try {
        companyId = await getCompanyIdByEmail(email);
      } catch (err) {
        console.error("Failed to find company by email:", email, err.message);
        return res.status(400).send(`User not found or not linked to a company. Email: ${email}`);
      }
    }
    if (!companyId) {
      return res.status(400).send("Missing companyId or email parameter");
    }
    const stripe = await getStripeClient();
    if (mode === "base") {
      const priceId = plan === "annual" ? process.env.STRIPE_PRICE_STANDARD_ANNUAL : process.env.STRIPE_PRICE_STANDARD_MONTHLY;
      if (!priceId) {
        return res.status(500).send("Stripe price not configured");
      }
      const appUrl = process.env.APP_URL || "https://app.crunchospitality.com";
      const session2 = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${appUrl}/set-password?welcome=true`,
        cancel_url: process.env.FRONTEND_CANCEL_URL || "https://www.crunchospitality.com/billing",
        metadata: {
          airtable_company_id: companyId,
          type: "base",
          plan_interval: plan
        }
      });
      return res.redirect(session2.url);
    } else if (mode === "credits") {
      let record;
      try {
        record = await getBillingRecord(companyId);
      } catch (err) {
        console.error("Failed to find company:", companyId, err.message);
        return res.status(400).send(`Company not found. CompanyId: ${companyId}`);
      }
      const stripeCustomerId = record.fields["Stripe Customer ID"];
      if (!stripeCustomerId) {
        return res.status(400).send("No active subscription found. Please subscribe first, then you can buy credits.");
      }
      const priceId = await getPriceByLookupKey(stripe, "credit_pack_100");
      const session2 = await stripe.checkout.sessions.create({
        mode: "payment",
        customer: stripeCustomerId,
        line_items: [{ price: priceId, quantity: parseInt(quantity) || 1 }],
        success_url: `${process.env.FRONTEND_SUCCESS_URL || "https://www.crunchospitality.com/dashboard"}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: process.env.FRONTEND_CANCEL_URL || "https://www.crunchospitality.com/billing",
        metadata: {
          airtable_company_id: companyId,
          type: "credit_pack"
        }
      });
      return res.redirect(session2.url);
    } else if (mode === "seat") {
      const seatType = req.query.seatType || "sales";
      let record;
      try {
        record = await getBillingRecord(companyId);
      } catch (err) {
        console.error("Failed to find company:", companyId, err.message);
        return res.status(400).send(`Company not found. Make sure the companyId is correct. Received: ${companyId}`);
      }
      const stripeCustomerId = record.fields["Stripe Customer ID"];
      if (!stripeCustomerId) {
        return res.status(400).send("No active subscription found. Please subscribe first, then you can buy seats.");
      }
      const priceId = seatType === "admin" ? process.env.STRIPE_PRICE_ADDITIONAL_ADMIN_SEAT : process.env.STRIPE_PRICE_ADDITIONAL_SEAT;
      if (!priceId) {
        return res.status(500).send(`${seatType === "admin" ? "Admin" : "Sales"} seat price not configured`);
      }
      const session2 = await stripe.checkout.sessions.create({
        mode: "payment",
        customer: stripeCustomerId,
        line_items: [{ price: priceId, quantity: parseInt(quantity) || 1 }],
        success_url: `${process.env.FRONTEND_SUCCESS_URL || "https://www.crunchospitality.com/dashboard"}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: process.env.FRONTEND_CANCEL_URL || "https://www.crunchospitality.com/billing",
        metadata: {
          airtable_company_id: companyId,
          type: seatType === "admin" ? "additional_admin_seat" : "additional_sales_seat",
          seats_purchased: quantity,
          seat_type: seatType
        }
      });
      return res.redirect(session2.url);
    } else {
      return res.status(400).send("Invalid mode. Use: base, credits, or seat");
    }
  } catch (err) {
    console.error("Error in checkout redirect", err);
    return res.status(500).send("Error creating checkout session");
  }
});
router.get("/portal", async (req, res) => {
  try {
    const { companyId: rawCompanyId, email } = req.query;
    let companyId = rawCompanyId;
    if (!companyId && email) {
      try {
        companyId = await getCompanyIdByEmail(email);
      } catch (err) {
        console.error("Failed to find company by email:", email, err.message);
        return res.status(400).send(`User not found or not linked to a company. Email: ${email}`);
      }
    }
    if (!companyId) {
      return res.status(400).send("Missing companyId or email parameter");
    }
    let record;
    try {
      record = await getBillingRecord(companyId);
    } catch (err) {
      console.error("Failed to find company:", companyId, err.message);
      return res.status(400).send(`Company not found. CompanyId: ${companyId}`);
    }
    const stripeCustomerId = record.fields["Stripe Customer ID"];
    if (!stripeCustomerId) {
      return res.status(400).send("No Stripe customer found. Please subscribe first.");
    }
    const stripe = await getStripeClient();
    const session2 = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: process.env.FRONTEND_SUCCESS_URL || "https://www.crunchospitality.com/dashboard"
    });
    return res.redirect(session2.url);
  } catch (err) {
    console.error("Error in portal redirect", err);
    return res.status(500).send("Error creating portal session");
  }
});
router.get("/signup", async (req, res) => {
  try {
    const {
      plan = "standard",
      interval = "monthly",
      company_name
    } = req.query;
    const stripe = await getStripeClient();
    const lookupKey = `${plan}_${interval === "annual" ? "annually" : interval}`;
    let priceId;
    try {
      priceId = await getPriceByLookupKey(stripe, lookupKey);
    } catch (err) {
      console.log(`Plan ${lookupKey} not found, falling back to standard_monthly`);
      priceId = await getPriceByLookupKey(stripe, "standard_monthly");
    }
    const appUrl = process.env.APP_URL || "https://app.crunchospitality.com";
    const sessionConfig = {
      mode: "subscription",
      line_items: [
        {
          price: priceId,
          quantity: 1
        }
      ],
      success_url: `${appUrl}/set-password?welcome=true`,
      cancel_url: process.env.FRONTEND_CANCEL_URL || "https://www.crunchospitality.com/pricing",
      metadata: {
        type: "base",
        plan_type: plan,
        plan_interval: interval,
        // Pre-fill company name if provided in URL params
        ...company_name ? { company_name } : {}
      },
      // Collect company name from user if not pre-filled
      // Note: The value will be available via Stripe Dashboard/API after completion
      // but webhook receives it in custom_fields only with expansion
      custom_fields: [
        {
          key: "company_name",
          label: {
            type: "custom",
            custom: "Company Name"
          },
          type: "text",
          optional: false
        }
      ]
    };
    const session2 = await stripe.checkout.sessions.create(sessionConfig);
    console.log(`\u{1F195} Self-service checkout created for plan: ${plan} (${interval})`);
    return res.redirect(session2.url);
  } catch (err) {
    console.error("Error creating self-service checkout", err);
    return res.status(500).send("Error creating checkout session");
  }
});
router.post("/signup", async (req, res) => {
  try {
    const {
      plan = "standard",
      interval = "monthly",
      company_name,
      success_url,
      cancel_url
    } = req.body;
    const stripe = await getStripeClient();
    const lookupKey = `${plan}_${interval === "annual" ? "annually" : interval}`;
    let priceId;
    try {
      priceId = await getPriceByLookupKey(stripe, lookupKey);
    } catch (err) {
      console.log(`Plan ${lookupKey} not found, falling back to standard_monthly`);
      priceId = await getPriceByLookupKey(stripe, "standard_monthly");
    }
    const appUrl = process.env.APP_URL || "https://app.crunchospitality.com";
    const sessionConfig = {
      mode: "subscription",
      line_items: [
        {
          price: priceId,
          quantity: 1
        }
      ],
      success_url: success_url || `${appUrl}/set-password?welcome=true`,
      cancel_url: cancel_url || process.env.FRONTEND_CANCEL_URL || "https://www.crunchospitality.com/pricing",
      metadata: {
        type: "base",
        plan_type: plan,
        plan_interval: interval,
        // Pre-fill company name if provided
        ...company_name ? { company_name } : {}
      },
      // Collect company name from user during checkout
      custom_fields: [
        {
          key: "company_name",
          label: {
            type: "custom",
            custom: "Company Name"
          },
          type: "text",
          optional: false
        }
      ]
    };
    const session2 = await stripe.checkout.sessions.create(sessionConfig);
    console.log(`\u{1F195} Self-service checkout created (API) for plan: ${plan} (${interval})`);
    return res.json({ url: session2.url });
  } catch (err) {
    console.error("Error creating self-service checkout", err);
    return res.status(500).json({ error: err.message });
  }
});
router.get("/billing-status", async (req, res) => {
  try {
    const { companyId } = req.query;
    if (!companyId) {
      return res.status(400).json({ error: "companyId is required" });
    }
    const record = await getBillingRecord(companyId);
    const planLinks = record.fields["Plan (from Plan)"];
    let planDetails = null;
    if (planLinks && planLinks.length > 0) {
      planDetails = await getPlanById(planLinks[0]);
    }
    return res.json({
      billingStatus: record.fields["Billing Status"],
      planId: planLinks?.[0] || null,
      planName: planDetails?.planName || null,
      planTier: planDetails?.planTier || null,
      planColor: planDetails?.planColor || null,
      hasProTools: planDetails?.hasProTools || false,
      hasEnterpriseTools: planDetails?.hasEnterpriseTools || false,
      hasTitanTools: planDetails?.hasTitanTools || false,
      featuresList: planDetails?.featuresList || null,
      billingInterval: record.fields["Billing Interval"],
      licenseStart: record.fields["License Start"],
      licenseEnd: record.fields["License End"],
      // Seat counts - separate Sales and Admin
      salesSeats: {
        included: planDetails?.salesSeatsIncluded ?? 0,
        fromAddOns: record.fields["Sales Seats from Add-Ons"] ?? 0,
        total: record.fields["Total Sales Seats Allowed"] ?? 0,
        used: record.fields["Sales Seats Used"] ?? 0,
        left: record.fields["Sales Seats Left"] ?? 0
      },
      adminSeats: {
        included: planDetails?.adminSeatsIncluded ?? 0,
        fromAddOns: record.fields["Admin Seats from Add-Ons"] ?? 0,
        total: record.fields["Total Admin Seats Allowed"] ?? 0,
        used: record.fields["Admin Seats Used"] ?? 0,
        left: record.fields["Admin Seats Left"] ?? 0
      },
      creditsAllowed: record.fields["Usage Credit Allowed"] ?? planDetails?.creditsIncluded ?? 0,
      creditsRemaining: record.fields["Credits Remaining"],
      active: record.fields["Active?"]
    });
  } catch (err) {
    console.error("Error fetching billing status", err);
    return res.status(500).json({ error: err.message });
  }
});
var stripe_routes_default = router;

// server/stripe-webhook.ts
import express3 from "express";
import Airtable4 from "airtable";
var webhookRouter = express3.Router();
async function createCompanyInAirtable(companyName, adminEmail, adminName, stripeCustomerId) {
  const airtableApiKey = process.env.AIRTABLE_PAT;
  const airtableBaseId = process.env.AIRTABLE_BASE_ID;
  if (!airtableApiKey || !airtableBaseId) {
    console.error("\u274C Airtable credentials not configured");
    return null;
  }
  let sanitizedCompanyName = companyName;
  if (!sanitizedCompanyName || sanitizedCompanyName.includes("undefined") || sanitizedCompanyName.trim() === "") {
    if (adminEmail) {
      const emailDomain = adminEmail.split("@")[1]?.split(".")[0];
      sanitizedCompanyName = emailDomain ? `${emailDomain.charAt(0).toUpperCase()}${emailDomain.slice(1)} Company` : "New Company";
      console.log(`\u{1F4DD} Company name fallback to email domain: ${sanitizedCompanyName}`);
    } else {
      sanitizedCompanyName = "New Company";
      console.log(`\u{1F4DD} Company name fallback to default: ${sanitizedCompanyName}`);
    }
  }
  sanitizedCompanyName = sanitizedCompanyName.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\s+/g, " ").trim();
  try {
    const airtable3 = new Airtable4({ apiKey: airtableApiKey });
    const base3 = airtable3.base(airtableBaseId);
    const existingCompanies = await base3("Companies").select({
      filterByFormula: `{Admin Email} = "${adminEmail}"`,
      maxRecords: 1
    }).firstPage();
    if (existingCompanies.length > 0) {
      console.log(`\u2139\uFE0F Company already exists for admin email: ${adminEmail}`);
      const existingCompany = existingCompanies[0];
      if (!existingCompany.fields["Stripe Customer ID"]) {
        await base3("Companies").update(existingCompany.id, {
          "Stripe Customer ID": stripeCustomerId
        });
      }
      return existingCompany.id;
    }
    const companyFields = {
      "Company Name": sanitizedCompanyName,
      "Admin Email": adminEmail,
      "Admin Name": adminName || "",
      "Stripe Customer ID": stripeCustomerId,
      "Setup Status": "Active - Admin Pending Login",
      "Active?": true
    };
    const newRecord = await base3("Companies").create(companyFields);
    console.log(`\u2705 New company created: ${newRecord.id} - "${sanitizedCompanyName}" (Admin: ${adminEmail})`);
    return newRecord.id;
  } catch (err) {
    console.error("\u274C Error creating Airtable company:", err.message);
    return null;
  }
}
async function createAdminUserInAirtable(email, name, companyId) {
  const airtableApiKey = process.env.AIRTABLE_PAT;
  const airtableBaseId = process.env.AIRTABLE_BASE_ID;
  if (!airtableApiKey || !airtableBaseId) {
    console.error("\u274C Airtable credentials not configured");
    return;
  }
  try {
    const airtable3 = new Airtable4({ apiKey: airtableApiKey });
    const base3 = airtable3.base(airtableBaseId);
    const existingUsers = await base3("Users").select({
      filterByFormula: `{Email} = "${email}"`,
      maxRecords: 1
    }).firstPage();
    if (existingUsers.length > 0) {
      console.log(`\u2139\uFE0F Admin user already exists for email: ${email}`);
      const existingUser = existingUsers[0];
      await base3("Users").update(existingUser.id, {
        "Active/Suspended": "Active",
        "Can Access App?": true,
        ...companyId ? { "Company": [companyId] } : {}
      });
      console.log(`\u2705 Updated existing user ${email} with app access`);
      return;
    }
    const userFields = {
      "Name": name || "",
      "Email": email,
      "Role": "Org Admin",
      "Active/Suspended": "Active",
      "Can Access App?": true,
      "Invite Sent?": false
    };
    if (companyId) {
      userFields["Company"] = [companyId];
    }
    const newRecord = await base3("Users").create(userFields);
    console.log(`\u2705 Airtable Admin User created: ${newRecord.id} for ${email} (Company: ${companyId || "none"})`);
  } catch (err) {
    console.error("\u274C Error creating Airtable user:", err.message);
  }
}
webhookRouter.post("/", async (req, res) => {
  const sig = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("\u274C STRIPE_WEBHOOK_SECRET not configured");
    return res.status(500).send("Webhook secret not configured");
  }
  let event;
  const stripe = await getStripeClient();
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      webhookSecret
    );
  } catch (err) {
    console.error("\u274C Webhook signature verification failed.", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session2 = event.data.object;
        let companyId = session2.metadata?.airtable_company_id;
        const type = session2.metadata?.type;
        const customerEmail = session2.customer_details?.email;
        const customerName = session2.customer_details?.name;
        const stripeCustomerId = session2.customer;
        if (!companyId && customerEmail && session2.mode === "subscription") {
          console.log(`\u{1F195} Self-service signup detected for: ${customerEmail}`);
          let companyName = session2.metadata?.company_name;
          if (!companyName) {
            try {
              const expandedSession = await stripe.checkout.sessions.retrieve(session2.id, {
                expand: ["custom_fields"]
              });
              const customFieldValue = expandedSession.custom_fields?.find((f) => f.key === "company_name")?.text?.value;
              if (customFieldValue) {
                companyName = customFieldValue;
                console.log(`\u{1F4DD} Retrieved company name from Stripe custom_fields: ${companyName}`);
              } else {
                console.log(`\u26A0\uFE0F No company_name found in Stripe custom_fields`);
              }
            } catch (e) {
              console.log(`\u26A0\uFE0F Could not retrieve custom_fields from Stripe: ${e.message}`);
            }
          } else {
            console.log(`\u{1F4DD} Using company name from metadata: ${companyName}`);
          }
          if (!companyName) {
            if (customerName) {
              companyName = `${customerName}'s Company`;
              console.log(`\u{1F4DD} Company name fallback to customer name: ${companyName}`);
            } else if (customerEmail) {
              const emailDomain = customerEmail.split("@")[1]?.split(".")[0];
              companyName = emailDomain ? `${emailDomain.charAt(0).toUpperCase()}${emailDomain.slice(1)} Company` : "New Company";
              console.log(`\u{1F4DD} Company name fallback to email domain: ${companyName}`);
            } else {
              companyName = "New Company";
              console.log(`\u{1F4DD} Company name fallback to default: ${companyName}`);
            }
          }
          const newCompanyId = await createCompanyInAirtable(
            companyName,
            customerEmail,
            customerName || "",
            stripeCustomerId
          );
          if (!newCompanyId) {
            console.error("\u274C Failed to create company for self-service signup");
            break;
          }
          companyId = newCompanyId;
          console.log(`\u2705 Self-service company created: ${companyId}`);
          if (session2.subscription) {
            try {
              await stripe.subscriptions.update(session2.subscription, {
                metadata: { airtable_company_id: companyId }
              });
              console.log(`\u{1F4DD} Updated subscription metadata with company ID: ${companyId}`);
            } catch (e) {
              console.error("Failed to update subscription metadata:", e.message);
            }
          }
        }
        if (customerEmail && session2.mode === "subscription") {
          await createAdminUserInAirtable(customerEmail, customerName || "", companyId);
        }
        if (!companyId) break;
        if (type === "base" && session2.mode === "subscription") {
          const subscriptionResponse = await stripe.subscriptions.retrieve(
            session2.subscription
          );
          const subscription = subscriptionResponse;
          const item = subscription.items.data[0];
          const price = item.price;
          const md = price.metadata || {};
          const interval = price.recurring?.interval === "year" ? "Annual" : "Monthly";
          const periodStart = subscription.current_period_start;
          const periodEnd = subscription.current_period_end;
          const planKey = md.plan_key || "Standard";
          const planRecord = await getPlanByName(planKey);
          const includedCredits = planRecord?.creditsIncluded ?? Number(md.included_credits || 5e3);
          const updateFields = {
            "Stripe Customer ID": subscription.customer,
            "Stripe Subscription ID": subscription.id,
            "Stripe Price ID": price.id,
            "Billing Interval": interval,
            "License Start": new Date(periodStart * 1e3).toISOString(),
            "License End": new Date(periodEnd * 1e3).toISOString(),
            "Usage Credit Allowed": includedCredits,
            "Credits Remaining": includedCredits,
            "Active?": true,
            "Billing Status": "Active"
          };
          if (planRecord) {
            updateFields["Plan (from Plan)"] = [planRecord.id];
            console.log(`\u{1F4CB} Linking company ${companyId} to plan: ${planRecord.planName} (${planRecord.id})`);
          } else {
            console.warn(`\u26A0\uFE0F Plan '${planKey}' not found in Plans & Pricing table`);
          }
          await updateBillingRecord(companyId, updateFields);
          console.log(`\u2705 Subscription created for company ${companyId}`);
        }
        if (type === "credit_pack") {
          const record = await getBillingRecord(companyId);
          const currentRemaining = Number(record.fields["Credits Remaining"] || 0);
          const quantity = session2.metadata?.quantity ? Number(session2.metadata.quantity) : 1;
          let creditsPerPack = 100;
          try {
            const lineItems = await stripe.checkout.sessions.listLineItems(session2.id, {
              expand: ["data.price.product"]
            });
            if (lineItems.data.length > 0) {
              const lineItem = lineItems.data[0];
              const price = lineItem.price;
              const product = price?.product;
              if (product?.metadata?.credits) {
                creditsPerPack = Number(product.metadata.credits);
                console.log(`\u{1F4E6} Found credits in product metadata: ${creditsPerPack}`);
              } else if (price?.metadata?.credits) {
                creditsPerPack = Number(price.metadata.credits);
                console.log(`\u{1F4E6} Found credits in price metadata: ${creditsPerPack}`);
              }
            }
          } catch (e) {
            console.log("Could not retrieve line items:", e.message);
          }
          if (session2.metadata?.credits) {
            creditsPerPack = Number(session2.metadata.credits);
          }
          const totalCreditsAdded = creditsPerPack * quantity;
          await updateBillingRecord(companyId, {
            "Credits Remaining": currentRemaining + totalCreditsAdded
          });
          try {
            const airtableApiKey = process.env.AIRTABLE_PAT;
            const airtableBaseId = process.env.AIRTABLE_BASE_ID;
            if (airtableApiKey && airtableBaseId) {
              const airtable3 = new Airtable4({ apiKey: airtableApiKey });
              const base3 = airtable3.base(airtableBaseId);
              await base3("Usage").create({
                "Companies": [companyId],
                "Action Type": "Credit Pack Purchased",
                "Credits Added": totalCreditsAdded,
                "Credits Used": 0
              });
              console.log(`\u{1F4CA} Usage record created for credit pack purchase: +${totalCreditsAdded} credits`);
            }
          } catch (usageErr) {
            console.error("Failed to create Usage record:", usageErr.message);
          }
          console.log(`\u2705 Credit pack purchased for company ${companyId}: +${totalCreditsAdded} credits`);
        }
        if (type === "additional_sales_seat") {
          const record = await getBillingRecord(companyId);
          const currentAddOnSeats = Number(record.fields["Sales Seats from Add-Ons"] || 0);
          const quantity = session2.metadata?.seats_purchased ? Number(session2.metadata.seats_purchased) : 1;
          await updateBillingRecord(companyId, {
            "Sales Seats from Add-Ons": currentAddOnSeats + quantity
          });
          console.log(`\u2705 Sales seat(s) purchased for company ${companyId}: +${quantity} seats`);
        }
        if (type === "additional_admin_seat") {
          const record = await getBillingRecord(companyId);
          const currentAddOnSeats = Number(record.fields["Admin Seats from Add-Ons"] || 0);
          const quantity = session2.metadata?.seats_purchased ? Number(session2.metadata.seats_purchased) : 1;
          await updateBillingRecord(companyId, {
            "Admin Seats from Add-Ons": currentAddOnSeats + quantity
          });
          console.log(`\u2705 Admin seat(s) purchased for company ${companyId}: +${quantity} seats`);
        }
        break;
      }
      case "invoice.paid": {
        const invoice = event.data.object;
        const subscriptionId = invoice.subscription;
        if (!subscriptionId) break;
        const subscriptionResponse = await stripe.subscriptions.retrieve(subscriptionId);
        const subscription = subscriptionResponse;
        const companyId = subscription.metadata.airtable_company_id;
        if (!companyId) {
          console.log("No airtable_company_id in subscription metadata");
          break;
        }
        const periodEnd = subscription.current_period_end;
        await updateBillingRecord(companyId, {
          "License End": new Date(periodEnd * 1e3).toISOString(),
          "Billing Status": "Active"
        });
        let extraCredits = 0;
        for (const line of invoice.lines.data) {
          const lineItem = line;
          if (!lineItem.price?.product) continue;
          const product = await stripe.products.retrieve(lineItem.price.product);
          const productData = product;
          const itemType = productData.metadata?.type;
          if (itemType === "credit_pack") {
            const perPack = Number(productData.metadata.credits || 0);
            extraCredits += perPack * (lineItem.quantity || 1);
          }
        }
        if (extraCredits > 0) {
          const record = await getBillingRecord(companyId);
          const currentRemaining = Number(record.fields["Credits Remaining"] || 0);
          await updateBillingRecord(companyId, {
            "Credits Remaining": currentRemaining + extraCredits
          });
          console.log(`\u2705 Added ${extraCredits} credits for company ${companyId}`);
        }
        console.log(`\u2705 Invoice paid for company ${companyId}`);
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object;
        const subscriptionId = invoice.subscription;
        if (!subscriptionId) break;
        const subscriptionResponse = await stripe.subscriptions.retrieve(subscriptionId);
        const subscription = subscriptionResponse;
        const companyId = subscription.metadata.airtable_company_id;
        if (!companyId) break;
        await updateBillingRecord(companyId, {
          "Billing Status": "Past Due"
        });
        console.log(`\u26A0\uFE0F Payment failed for company ${companyId}`);
        break;
      }
      case "customer.subscription.deleted": {
        const subscription = event.data.object;
        const companyId = subscription.metadata.airtable_company_id;
        if (!companyId) break;
        await updateBillingRecord(companyId, {
          "Active?": false,
          "Billing Status": "Cancelled"
        });
        console.log(`\u274C Subscription cancelled for company ${companyId}`);
        break;
      }
      case "customer.subscription.updated": {
        const subscription = event.data.object;
        const companyId = subscription.metadata.airtable_company_id;
        if (!companyId) break;
        const status = subscription.status;
        let billingStatus = "Active";
        if (status === "past_due") billingStatus = "Past Due";
        else if (status === "canceled") billingStatus = "Cancelled";
        else if (status === "unpaid") billingStatus = "Unpaid";
        else if (status === "trialing") billingStatus = "Trial";
        const periodEnd = subscription.current_period_end;
        await updateBillingRecord(companyId, {
          "License End": new Date(periodEnd * 1e3).toISOString(),
          "Billing Status": billingStatus,
          "Active?": status === "active" || status === "trialing"
        });
        console.log(`\u{1F4DD} Subscription updated for company ${companyId}: ${billingStatus}`);
        break;
      }
      default:
        break;
    }
    res.json({ received: true });
  } catch (err) {
    console.error("\u274C Error handling webhook", err);
    res.status(500).send("Webhook handler failed");
  }
});
var stripe_webhook_default = webhookRouter;

// server/report-routes.ts
import express4 from "express";

// server/report-generator.ts
import OpenAI2 from "openai";
var openaiClient2 = null;
function getOpenAI() {
  if (!openaiClient2) {
    openaiClient2 = new OpenAI2({
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY
    });
  }
  return openaiClient2;
}
async function getFilteredBrands(companyId, zone) {
  const company = await storage2.getCompanyById(companyId);
  const allBrands = await storage2.getAllBrandsByCompany(companyId, zone || void 0);
  let preferredSettings = [];
  if (company?.preferredBrandConfigEnabled) {
    preferredSettings = await storage2.getPreferredBrandSettings(companyId);
  }
  return { brands: allBrands, preferredSettings, company };
}
async function getValidIncentives(companyId, companyName, territory, companyBrandIds) {
  return storage2.getIncentives({
    companyId,
    companyName,
    territory: territory || void 0,
    companyBrandIds
  });
}
function applyBrandNarrowingRules(brands, company, preferredSettings, incentives) {
  if (!company) return brands;
  const now = /* @__PURE__ */ new Date();
  let filteredBrands = [...brands];
  if (company.preferredBrandsSimple.length > 0) {
    const preferredIds = new Set(company.preferredBrandsSimple);
    filteredBrands = filteredBrands.filter((b) => preferredIds.has(b.id));
  }
  if (company.preferredBrandConfigEnabled && preferredSettings.length > 0) {
    const activeSettings = preferredSettings.filter((s) => {
      if (!s.active) return false;
      if (s.startDate && new Date(s.startDate) > now) return false;
      if (s.endDate && new Date(s.endDate) < now) return false;
      return true;
    });
    filteredBrands.sort((a, b) => {
      const settingA = activeSettings.find((s) => s.brandId === a.id);
      const settingB = activeSettings.find((s) => s.brandId === b.id);
      const scoreA = settingA?.priorityScore || 0;
      const scoreB = settingB?.priorityScore || 0;
      return scoreB - scoreA;
    });
  }
  return filteredBrands;
}
function getPaidIntensityBrands(brands) {
  return brands.filter((b) => b.paidIntensity > 0).sort((a, b) => b.paidIntensity - a.paidIntensity);
}
async function generateOverviewReport(ctx) {
  const { account, menuText } = ctx;
  const reviewCount = typeof account.googleReviewCount === "number" ? account.googleReviewCount : parseInt(account.googleReviewCount || "0", 10);
  const rating = typeof account.googleRating === "number" ? account.googleRating : parseFloat(account.googleRating || "0");
  const hasReviews = reviewCount > 0;
  const hasRating = rating > 0;
  let socialIntelligence = null;
  if (account.socialIntelligence) {
    try {
      socialIntelligence = JSON.parse(account.socialIntelligence);
    } catch (e) {
      console.warn("Failed to parse social intelligence data");
    }
  }
  let socialMediaContext = "";
  if (socialIntelligence?.instagram) {
    const ig = socialIntelligence.instagram;
    socialMediaContext = `
SOCIAL MEDIA INTELLIGENCE (Real Data from Instagram @${ig.handle}):
- Bio: ${ig.bio || "Not available"}
- Followers: ${ig.followerCount ? ig.followerCount.toLocaleString() : "Unknown"}
- Posts: ${ig.postCount || "Unknown"}
- Verified: ${ig.isVerified ? "Yes" : "No"}
- Content Themes: ${socialIntelligence.contentThemes?.join(", ") || "Not analyzed"}
- Posting Frequency: ${socialIntelligence.postingFrequency || "Unknown"}
- Aesthetic Analysis: ${socialIntelligence.aestheticAnalysis || "Not analyzed"}
${ig.recentPosts?.length > 0 ? `
RECENT POST CAPTIONS (for understanding their content focus):
${ig.recentPosts.slice(0, 5).map((p, i) => `${i + 1}. ${p.caption?.substring(0, 150) || "No caption"}...`).join("\n")}
` : ""}`;
  } else if (account.instagram) {
    socialMediaContext = `
Instagram Handle: @${account.instagram} (profile not yet scraped - basic handle only)`;
  }
  let otherSocialLinks = "";
  if (socialIntelligence?.links) {
    const links = socialIntelligence.links;
    const platforms = [];
    if (links.facebook) platforms.push(`Facebook: @${links.facebook}`);
    if (links.tiktok) platforms.push(`TikTok: @${links.tiktok}`);
    if (links.twitter) platforms.push(`Twitter/X: @${links.twitter}`);
    if (links.youtube) platforms.push(`YouTube: ${links.youtube}`);
    if (links.yelp) platforms.push(`Yelp: ${links.yelp}`);
    if (platforms.length > 0) {
      otherSocialLinks = `
Other Social Platforms: ${platforms.join(", ")}`;
    }
  }
  const prompt = `You are an expert sales intelligence analyst for the hospitality industry. Generate a comprehensive OVERVIEW report for a liquor sales representative visiting this venue.

VENUE DATA:
- Name: ${account.name}
- Address: ${account.formattedAddress || "Unknown"}
- Type: ${account.type || "Restaurant/Bar"}
- Website: ${account.website || "Not available"}
- Instagram: ${account.instagram || "Not available"}
- Google Rating: ${hasRating ? rating : "N/A"} (${reviewCount} reviews)
- Price Level: ${account.priceLevel ? "$".repeat(account.priceLevel) : "Unknown"}
- Business Hours: ${account.businessHours || "Not available"}
- Google Types: ${account.googleTypes || "Not available"}${socialMediaContext}${otherSocialLinks}

${menuText ? `MENU OVERVIEW (use this to understand their beverage program):
${menuText.substring(0, 2e3)}` : ""}

CRITICAL RULES:
1. ${hasRating && hasReviews ? `This venue HAS ${reviewCount} Google reviews with a ${rating} rating - you MUST provide detailed analysis of what this indicates about guest sentiment.` : "This venue has no Google reviews - note this limitation in your analysis."}
2. Base all insights on the provided data - do NOT fabricate information not present in the input.
3. If information is not available, explicitly state "Information not available" rather than making assumptions.
4. The guest feedback section MUST reflect the rating and review count provided.
5. Include market intelligence: neighborhood trends, competitive positioning, and cultural alignment insights.

Generate a detailed JSON response with this exact structure:
{
  "venueName": "${account.name}",
  "address": "${account.formattedAddress || ""}",
  "website": "${account.website || null}",
  "venueType": "the primary type of venue (steakhouse, cocktail bar, hotel bar, etc.)",
  "concept": "describe the venue's concept and positioning based on available data",
  "cuisine": "primary cuisine type if applicable",
  "priceTier": "price tier description ($, $$, $$$, $$$$)",
  "operatingHours": "${account.businessHours || "Not available"}",
  "keyPeople": {
    "owner": "owner name if known from provided data or null",
    "chef": "chef name if known from provided data or null",
    "beverageDirector": "beverage director if known from provided data or null",
    "barManager": "bar manager if known from provided data or null",
    "leadBartender": "lead bartender if known from provided data or null"
  },
  "latestNews": ["based on available data only - do not fabricate"],
  "googleReviews": {
    "rating": ${hasRating ? rating : null},
    "reviewCount": ${reviewCount || null},
    "summary": "${hasRating && hasReviews ? `Analyze what a ${rating}-star rating with ${reviewCount} reviews indicates - is this good/average/needs improvement? What does this volume of reviews suggest about the venue's popularity?` : "No reviews available to analyze"}"
  },
  "socialMedia": {
    "instagram": "${account.instagram || null}",
    "recentContent": "${socialIntelligence?.instagram ? "Analyze the REAL Instagram data provided above - reference their actual bio, follower count, content themes, and posting frequency" : "describe likely social media activity based on venue type and concept"}"
  },
  "neighborhoodTrends": {
    "cocktailTrends": "What cocktail styles are trending in this area (e.g., aperitivo, tiki, low-ABV)",
    "flavorProfiles": "Popular flavor profiles in the neighborhood (e.g., tropical, herbal, bitter-forward)",
    "marketPosition": "How this venue compares to nearby competitors in terms of pricing and positioning"
  },
  "competitiveBenchmark": {
    "pricingAnalysis": "How their cocktail pricing compares to comparable venues (above/below/at market)",
    "pricingOpportunity": "Is there room for pricing adjustments or premium positioning?",
    "competitorWeaknesses": "What standard/lower-quality products are competitors typically using?"
  },
  "culturalAlignment": {
    "venueIdentity": "The cultural/thematic identity of this venue",
    "brandFitOpportunity": "What types of craft or premium brands would naturally align with their identity?",
    "guestExpectations": "What guests expect from this type of establishment"
  },
  "aiOpportunityRadar": {
    "topOpportunities": ["Top 3-4 high-level opportunities identified for this account"],
    "quickWins": ["2-3 easy wins that require minimal operational change"],
    "strategicPlays": ["1-2 longer-term strategic opportunities"]
  },
  "aiSummary": {
    "whoTheyAre": "2-3 sentences on venue identity and concept based on provided data",
    "whoRunsIt": "who runs the bar/beverage program - state if unknown",
    "knownFor": "what the place is known for based on type, rating, and menu if available",
    "guestFeedback": "${hasRating && hasReviews ? `With ${reviewCount} reviews and a ${rating} rating, provide specific insights on guest sentiment` : "No guest reviews available to analyze"}",
    "importantContext": "any important context from the provided data",
    "quickTake": "1-2 sentence quick take for the sales rep: 'Here's the story of this place...'"
  }
}

Return ONLY valid JSON, no markdown or explanation.`;
  const response = await getOpenAI().chat.completions.create({
    model: "gpt-5",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  return JSON.parse(content || "{}");
}
async function generateAnalysisReport(ctx) {
  const { account, menuText, brands } = ctx;
  const brandContext = brands?.length ? `Available brands from distributor: ${brands.map((b) => `${b.name} (${b.category || "General"})`).join(", ")}` : "";
  const hasMenuData = menuText && menuText.trim().length > 50;
  const prompt = `You are an expert beverage menu analyst for the hospitality industry. Analyze this venue's menu and provide deep insights.

VENUE: ${account.name}
VENUE TYPE: ${account.type || "Restaurant/Bar"}
CONCEPT: ${account.googleTypes || "General dining/drinking establishment"}

MENU CONTENT:
${menuText || "NO MENU DATA PROVIDED"}

${brandContext}

====================
CRITICAL RULES - FOLLOW EXACTLY:
====================
1. ${hasMenuData ? "ONLY reference cocktails, drinks, and brands that EXPLICITLY appear in the MENU CONTENT above. Do NOT invent or hallucinate cocktail names." : "No menu data provided - you MUST clearly state this limitation. Use ONLY generic venue-type analysis without specific cocktail names."}
2. ${hasMenuData ? "Every cocktail name in your analysis MUST be copy-pasted directly from the menu text above. If a cocktail is not literally written in the menu, DO NOT include it." : "Do NOT fabricate specific cocktail names."}
3. You MUST provide AT LEAST 10 pour cost calculations total (combining topProfitable and leastProfitable).
4. ${hasMenuData ? "For brand substitutions, only suggest replacing brands that ACTUALLY APPEAR on their menu." : "Since no menu is available, provide general guidance without specific brand replacement suggestions."}
5. If the menu doesn't have enough cocktails for 10 pour cost calculations, include wine and beer items with price analysis.

Generate a detailed JSON analysis with this exact structure:
{
  "menuDataAvailable": ${hasMenuData},
  "spiritCategoryUsage": {
    "mostUsed": [
      {"category": "Category Name", "count": NUMBER, "percentage": NUMBER}
    ],
    "leastUsed": [
      {"category": "Category Name", "count": NUMBER, "percentage": NUMBER}
    ],
    "missingCategories": ["List categories not represented on the menu"]
  },
  "brandUsage": {
    "mostUsedBrands": [
      {"brand": "Brand Name from menu", "count": NUMBER}
    ],
    "overRelianceWarnings": ["Specific observations about brand concentration"]
  },
  "pourCostProfitability": {
    "topProfitable": [
      {
        "cocktailName": "EXACT name from menu - DO NOT INVENT",
        "price": NUMBER,
        "menuPrice": NUMBER,
        "estimatedCost": NUMBER,
        "pourCostPercent": NUMBER,
        "explanation": "Why this item has good margins"
      }
    ],
    "leastProfitable": [
      {
        "cocktailName": "EXACT name from menu - DO NOT INVENT",
        "price": NUMBER,
        "menuPrice": NUMBER,
        "estimatedCost": NUMBER,
        "pourCostPercent": NUMBER,
        "explanation": "Why margins are thin"
      }
    ]
  },
  "profitUpliftSimulation": {
    "topOpportunity": {
      "cocktailName": "The cocktail with highest profit improvement potential",
      "currentMargin": NUMBER,
      "projectedMargin": NUMBER,
      "marginIncrease": NUMBER,
      "weeklyVolume": "Estimated weekly sales volume",
      "weeklyUplift": "Estimated weekly profit increase in dollars",
      "annualUplift": "Estimated annual profit increase in dollars",
      "howToAchieve": "What substitution or change would achieve this"
    },
    "totalPortfolioUplift": {
      "estimatedWeeklyIncrease": "Total weekly profit increase if all recommended changes are made",
      "estimatedAnnualIncrease": "Total annual profit increase",
      "assumptionNotes": "Key assumptions made in this calculation"
    }
  },
  "highCostOptimization": {
    "highPourCostItems": [
      {
        "cocktailName": "Cocktail with 25%+ pour cost",
        "currentPourCost": NUMBER,
        "targetPourCost": NUMBER,
        "optimizationStrategy": "How to reduce pour cost without changing flavor profile"
      }
    ]
  },
  "skuConsolidation": {
    "currentSkuCount": "Estimated number of spirit SKUs on backbar",
    "recommendedReductions": [
      {
        "category": "Spirit category to consolidate",
        "currentSkus": NUMBER,
        "recommendedSkus": NUMBER,
        "consolidationStrategy": "Replace X low-volume SKUs with Y versatile alternatives",
        "efficiencyGain": "Percentage shelf/inventory efficiency improvement"
      }
    ],
    "totalEfficiencyGain": "Overall shelf/prep efficiency improvement estimate"
  },
  "serviceSpeedInsights": {
    "slowBuilds": ["Cocktails that take longer to make based on complexity"],
    "speedOptimizations": [
      {
        "strategy": "e.g., Pre-batched Negroni or Spritz template",
        "timeReduction": "Estimated seconds saved per drink",
        "peakNightImpact": "Estimated labor time saved on busy nights"
      }
    ]
  },
  "competitorComparison": {
    "competitorBrands": ["Brands competitors typically use in this market segment"],
    "differentiationOpportunity": "How switching to premium alternatives provides competitive advantage",
    "storytellingAdvantage": "Why craft brands offer better guest engagement"
  },
  "opportunities": {
    "marginImprovements": ["Specific actionable suggestions"],
    "menuSimplifications": ["Efficiency improvements"],
    "brandSubstitutions": [
      {"current": "Brand currently on menu", "suggested": "Alternative brand", "reason": "Why switch", "estimatedSavings": "Savings estimate"}
    ]
  }
}

REMINDER: You MUST have at least 10 items total in pourCostProfitability (combining topProfitable and leastProfitable). ${hasMenuData ? "All cocktail names must be EXACTLY as they appear on the menu." : 'State "Menu not available" for cocktail names and provide range-based estimates for venue type.'}

Return ONLY valid JSON.`;
  let attempts = 0;
  const maxAttempts = 2;
  let parsed = {};
  while (attempts < maxAttempts) {
    attempts++;
    const response = await getOpenAI().chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" }
    });
    const content = response.choices[0].message.content;
    parsed = JSON.parse(content || "{}");
    const topCount = parsed.pourCostProfitability?.topProfitable?.length || 0;
    const bottomCount = parsed.pourCostProfitability?.leastProfitable?.length || 0;
    const totalPourCosts = topCount + bottomCount;
    if (totalPourCosts >= 10) {
      console.log(`Analysis report has ${totalPourCosts} pour cost calculations - requirement met`);
      break;
    }
    if (attempts < maxAttempts) {
      console.log(`Analysis report only has ${totalPourCosts} pour cost calculations, retrying (attempt ${attempts + 1}/${maxAttempts})...`);
    } else {
      console.warn(`Analysis report only has ${totalPourCosts} pour cost calculations after ${maxAttempts} attempts`);
    }
  }
  return parsed;
}
async function generateTacticsReport(ctx) {
  const { account, brands, previousReports, company } = ctx;
  const overviewReport = previousReports?.overview;
  const analysisReport = previousReports?.analysis;
  const narrowedBrands = brands || [];
  const brandList = narrowedBrands.map((b) => {
    const brandData = b;
    return {
      name: b.name,
      category: b.category,
      paidIntensity: b.paidIntensity,
      abv: brandData.abv || null,
      msrp: brandData.msrp || null,
      wholesalePrice: brandData.wholesalePrice || null,
      size: brandData.size || null,
      tastingNotes: brandData.tastingNotes || null
    };
  });
  const brandNames = brandList.map((b) => b.name);
  const hasBrands = brandNames.length > 0;
  if (!hasBrands) {
    return {
      recommendedProducts: [],
      bestSubstitutions: [],
      storytellingPositioning: [],
      catalogNote: "No brand catalog available for this company. Contact your distributor for product recommendations."
    };
  }
  const prompt = `You are an expert liquor sales strategist. Create a concrete TACTICS report that converts venue analysis into a sales plan using ONLY the distributor's brands.

VENUE: ${account.name}
TYPE: ${overviewReport?.venueType || account.type || "Restaurant/Bar"}
CONCEPT: ${overviewReport?.concept || "General establishment"}
KNOWN FOR: ${overviewReport?.aiSummary?.knownFor || "Quality food and drinks"}

ANALYSIS INSIGHTS:
- Most Used Categories: ${JSON.stringify(analysisReport?.spiritCategoryUsage?.mostUsed || [])}
- Missing Categories: ${JSON.stringify(analysisReport?.spiritCategoryUsage?.missingCategories || [])}
- Over-Reliance: ${JSON.stringify(analysisReport?.brandUsage?.overRelianceWarnings || [])}
- Opportunities: ${JSON.stringify(analysisReport?.opportunities || {})}

=== AUTHORIZED BRAND CATALOG (${brandList.length} brands) ===
The ONLY brands you may reference are listed below. Do NOT invent, fabricate, or reference any brand not in this list:
${JSON.stringify(brandList, null, 2)}

BRAND NAME WHITELIST (you may ONLY use these ${brandNames.length} exact names):
${brandNames.join(", ")}

=== CRITICAL ANTI-HALLUCINATION RULES ===
1. ONLY recommend products from the AUTHORIZED BRAND CATALOG above - NO EXCEPTIONS
2. Every brand name in your response MUST appear exactly as written in the BRAND NAME WHITELIST above
3. DO NOT invent SKUs, products, or brand names - this is strictly forbidden
4. If you cannot find a suitable brand in the catalog for a recommendation, skip that recommendation entirely
5. Use ONLY the ABV, MSRP, and wholesale prices from the catalog - if null, state "Contact for pricing"
6. Prioritize brands with higher paidIntensity
7. Tie recommendations to venue concept and current gaps

Generate a detailed JSON tactics report:
{
  "recommendedProducts": [
    {
      "productName": "Specific SKU/Product Name",
      "brand": "Brand Name",
      "category": "Spirit Category (Tequila, Vodka, Whiskey, etc.)",
      "abv": "ABV percentage (e.g., 40%)",
      "size": "Bottle size (e.g., 750ml)",
      "wholesalePrice": "Wholesale price or 'Contact for pricing'",
      "suggestedRetail": "MSRP or estimated retail",
      "whyItFits": "Why this product fits the venue's concept and needs",
      "cocktailPlugins": ["Cocktail 1 it can be used in", "Cocktail 2"],
      "replacesProduct": "Current product it could replace or null",
      "marginOpportunity": "Estimated margin improvement"
    }
  ],
  "dropInReplacements": [
    {
      "targetCocktail": "Cocktail name where this replacement works",
      "currentIngredient": "What they're currently using",
      "suggestedReplacement": "Our product (MUST be from catalog)",
      "replacementType": "1:1 direct swap or slight adjustment needed",
      "trainingRequired": "None - zero training needed",
      "flavorImpact": "How the flavor profile changes (subtle/noticeable/improved)",
      "marginImpact": "Margin improvement per cocktail"
    }
  ],
  "batchingImprovements": [
    {
      "cocktailName": "Cocktail suitable for batching",
      "batchableWith": "Product from our catalog that works in batches",
      "shelfStability": "How long the batch stays stable (e.g., 72 hours)",
      "volumeCapacity": "How many drinks per batch",
      "laborSavings": "Estimated time/labor reduction",
      "qualityBenefit": "Consistency and quality improvements"
    }
  ],
  "speedEfficiencyWins": [
    {
      "strategy": "Low-ABV spritz templates, pre-mixed components, etc.",
      "applicableTo": ["Drink types or occasions this applies to"],
      "timeSavings": "Seconds saved per drink",
      "rushHourImpact": "Impact during peak service"
    }
  ],
  "scriptedSalesLines": [
    {
      "situation": "When presenting this product or handling an objection",
      "scriptLine": "Exact line the bartender/server can use with guests",
      "whyItWorks": "Why this script is effective"
    }
  ],
  "bestSubstitutions": [
    {
      "currentProduct": "What they're currently using",
      "suggestedProduct": "Our alternative",
      "suggestedProductAbv": "ABV of suggested product",
      "suggestedProductPrice": "Wholesale price of suggested product",
      "conceptFit": "How it fits their concept",
      "flavorProfile": "Why the flavor works",
      "marginBenefit": "Specific margin improvement (e.g., 'Save $3/bottle')"
    }
  ],
  "storytellingPositioning": [
    {
      "brandName": "Brand Name",
      "category": "Spirit category",
      "abv": "Product ABV",
      "storyBlurb": "2-3 sentence story the rep can tell about this brand",
      "keyTalkingPoints": ["Point 1 with specific detail", "Point 2", "Point 3"],
      "idealServe": "Best way to serve/present this product"
    }
  ],
  "noDisruptionSummary": {
    "operationalImpact": "All recommendations require zero operational changes",
    "trainingRequired": "No new training, equipment, or prep methods needed",
    "implementationEase": "How easy these changes are to implement"
  }
}

Provide 5-10 recommended products, 3-5 drop-in replacements, 2-3 batching improvements, 2-3 speed wins, 3-5 scripted sales lines, 3-5 substitutions, and 3-5 brand stories. Each MUST include ABV and pricing from the catalog. DO NOT invent any brand names. Return ONLY valid JSON.`;
  const response = await getOpenAI().chat.completions.create({
    model: "gpt-5",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  return JSON.parse(content || "{}");
}
async function generatePreparationReport(ctx) {
  const { account, previousReports, brands, incentives } = ctx;
  const overviewReport = previousReports?.overview;
  const analysisReport = previousReports?.analysis;
  const tacticsReport = previousReports?.tactics;
  const activeIncentives = incentives?.filter((i) => i.active) || [];
  const prompt = `You are an expert sales meeting preparation coach. Create a PREPARATION report that helps the sales rep prepare for their meeting - with specific questions to ask AND concrete ideas to offer.

VENUE: ${account.name}
TYPE: ${overviewReport?.venueType || account.type || "Restaurant/Bar"}
CONCEPT: ${overviewReport?.concept || "General establishment"}
KEY PEOPLE: ${JSON.stringify(overviewReport?.keyPeople || {})}

ANALYSIS INSIGHTS:
- Opportunities: ${JSON.stringify(analysisReport?.opportunities || {})}
- Missing Categories: ${JSON.stringify(analysisReport?.spiritCategoryUsage?.missingCategories || [])}

TACTICS SUMMARY:
- Recommended Products: ${tacticsReport?.recommendedProducts?.map((p) => p.productName).join(", ") || "See tactics report"}
- Key Substitutions: ${tacticsReport?.bestSubstitutions?.length || 0} identified

ACTIVE INCENTIVES AVAILABLE:
${activeIncentives.map((i) => `- ${i.name}: ${i.description || "Active incentive"}`).join("\n") || "None currently"}

IMPORTANT: The preparation report MUST include BOTH:
1. Questions to ask the venue (information gathering)
2. Concrete ideas to OFFER (value creation) - don't just take information, GIVE value!
3. Role-specific talking points for different decision makers
4. Activation readiness items to bring to the meeting

Generate a detailed JSON preparation report:
{
  "preparationQuestions": [
    {"category": "Well Program", "question": "What well spirits are you using right now? Are there any categories you're open to optimizing?"},
    {"category": "Menu Timing", "question": "When is the next menu change or seasonal update planned?"},
    {"category": "Staff Training", "question": "Would the team benefit from a staff training, tasting, or education session?"},
    {"category": "Activations", "question": "Are there any events, themed nights, or promotions coming up where we can support with activations?"},
    {"category": "Collaborations", "question": "Do you have any collaborations planned with chefs, guest bartenders, bars, or brands that we can help enhance?"},
    {"category": "Operational", "question": "Is there anything in the cocktail program you'd like to improve\u2014speed, cost, consistency, or creativity?"},
    {"category": "Product Gaps", "question": "Is there anything missing from your backbar or cocktail list that you've been wanting to add?"}
  ],
  "roleSpecificTalkingPoints": {
    "owners": {
      "focus": "Profit lift, labor reduction, and pricing power",
      "keyPoints": ["Specific profit improvement numbers", "Labor cost reduction opportunities", "Competitive positioning advantages"],
      "avoidTopics": ["Technical cocktail details unless asked"]
    },
    "barManagers": {
      "focus": "Consistency, batching, better flavor control",
      "keyPoints": ["How products perform in high-volume", "Quality consistency across shifts", "Simplified inventory management"],
      "avoidTopics": ["Financial details they can't control"]
    },
    "bartenders": {
      "focus": "Storytelling and elevated creative freedom",
      "keyPoints": ["Brand stories they can share with guests", "Creative cocktail possibilities", "Why these products are exciting to work with"],
      "avoidTopics": ["Cost discussions - save for managers"]
    },
    "purchasing": {
      "focus": "SKU consolidation and cleaner ordering",
      "keyPoints": ["Reduced vendor complexity", "Consistent pricing/availability", "Streamlined inventory"],
      "avoidTopics": ["Creative cocktail concepts"]
    }
  },
  "meetingSetup": {
    "confirmDecisionMakers": ["GM", "Beverage Director", "Bar Manager"],
    "tastingNotes": ["Specific products to sample and key talking points for each"],
    "menuReadySpecs": ["2-3 ready-to-go cocktail specs using our products that fit this venue"]
  },
  "activationReadiness": {
    "bringToMeeting": [
      "Tasting samples for key products",
      "Menu mockups or insert templates",
      "Cocktail spec cards ready to leave behind",
      "Pricing sheets for recommended products"
    ],
    "posMockups": ["Table cards", "Menu inserts", "Cocktail nameplates"],
    "signatureCocktailConcepts": ["2-3 custom cocktail names/concepts tailored to this venue"]
  },
  "aiToolsForMeeting": {
    "realTimeTools": ["Menu breakdown on-the-fly", "Cost calculator for live adjustments", "Instant cocktail spec variations"],
    "howToUse": "How to leverage these during the conversation"
  },
  "ideasToOffer": [
    {"category": "Brand Events", "idea": "Propose a brand-sponsored takeover night", "details": "Specific event concept tied to venue's concept and our brands"},
    {"category": "New Cocktails", "idea": "Suggest 1-3 new cocktails using our brands", "details": "Specific cocktail concepts that fit their menu style"},
    {"category": "Staff Training", "idea": "Offer a tasting/education session", "details": "What brands and topics we'd cover"},
    {"category": "Cost Optimization", "idea": "Menu cost optimization using our substitutions", "details": "How switching to our brands can improve their margins"},
    {"category": "Seasonal Specials", "idea": "Seasonal menu concepts to test", "details": "Specific seasonal ideas using our products"},
    {"category": "Social Support", "idea": "Content and social media collaboration", "details": "What kind of content support we can provide"}
  ]
}

Include 5-8 questions, role-specific talking points for all 4 roles, meeting setup items, activation readiness checklist, and 4-6 concrete ideas to offer. Return ONLY valid JSON.`;
  const response = await getOpenAI().chat.completions.create({
    model: "gpt-5",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  return JSON.parse(content || "{}");
}
function getOnePerCategory(brands) {
  const categoryMap = /* @__PURE__ */ new Map();
  for (const brand of brands) {
    const category = (brand.category || "General").toLowerCase();
    if (!categoryMap.has(category)) {
      categoryMap.set(category, brand);
    }
  }
  return Array.from(categoryMap.values());
}
async function generateBrandSpotlightReport(ctx) {
  const { account, brands, incentives, previousReports } = ctx;
  const paidBrands = getPaidIntensityBrands(brands || []);
  if (paidBrands.length === 0) {
    return {
      hasPaidBrands: false,
      featuredBrands: [],
      incentives: []
    };
  }
  const overviewReport = previousReports?.overview;
  const topBrandsByCategory = getOnePerCategory(paidBrands);
  const topBrands = topBrandsByCategory.slice(0, 5);
  const brandIncentives = incentives?.filter((i) => {
    const brandIds = topBrands.map((b) => b.id);
    return i.brandId && brandIds.includes(i.brandId) && i.active;
  }) || [];
  const brandNamesAllowed = topBrands.map((b) => b.name);
  const brandDetails = topBrands.map((b) => {
    const bd = b;
    return {
      name: b.name,
      category: b.category,
      abv: bd.abv || null,
      msrp: bd.msrp || null,
      wholesalePrice: bd.wholesalePrice || null,
      size: bd.size || null,
      skus: bd.skus || []
    };
  });
  const prompt = `You are a brand marketing specialist. Create a BRAND SPOTLIGHT report featuring ONE brand per spirit category for this venue.

VENUE: ${account.name}
TYPE: ${overviewReport?.venueType || account.type || "Restaurant/Bar"}
CONCEPT: ${overviewReport?.concept || "General establishment"}

=== AUTHORIZED BRANDS FOR SPOTLIGHT ===
You may ONLY feature brands from this list. DO NOT invent or fabricate any brand names:
${JSON.stringify(brandDetails, null, 2)}

BRAND NAME WHITELIST (ONLY use these exact names):
${brandNamesAllowed.join(", ")}

ACTIVE INCENTIVES FOR THESE BRANDS:
${brandIncentives.map((i) => `- ${i.name}: ${i.description || "Active incentive"} (Valid: ${i.startDate ? new Date(i.startDate).toLocaleDateString() : "Now"} - ${i.endDate ? new Date(i.endDate).toLocaleDateString() : "Ongoing"})`).join("\n") || "None currently"}

=== CRITICAL ANTI-HALLUCINATION RULES ===
1. Feature ONLY ONE brand per spirit category (Tequila, Vodka, Whiskey, Rum, Gin, etc.)
2. ONLY use brand names from the BRAND NAME WHITELIST above - NO EXCEPTIONS
3. DO NOT invent SKU names, product names, or brand names - strictly forbidden
4. Use ONLY the ABV, MSRP, and wholesale prices from the brand details above
5. If a brand doesn't have specific SKU data, use the brand name as the product name
6. If pricing data is not available, state "Contact for pricing" instead of fabricating prices

Generate a JSON brand spotlight report:
{
  "hasPaidBrands": true,
  "signatureOpportunity": {
    "brandName": "The ONE brand to position as the 'Signature Opportunity Partner' for this venue",
    "category": "Spirit category",
    "whyThisBrand": "Why this brand is the best fit for signature partnership",
    "venueAlignment": "How this brand aligns with the venue's cultural/thematic identity"
  },
  "featuredBrands": [
    {
      "brandName": "Brand Name",
      "category": "Spirit Category (e.g., Tequila, Vodka)",
      "brandOverview": "2-3 sentence overview of the brand's story and positioning",
      "accountFit": "Why this brand specifically fits this venue and its guests",
      "menuPairings": ["Existing menu items this brand would pair well with"],
      "pitchStrategy": "How to position this brand in the sales conversation",
      "portfolio": [
        {
          "skuName": "Specific Product/SKU",
          "abv": "ABV percentage",
          "size": "Bottle size",
          "price": "Wholesale price or MSRP",
          "application": "How this SKU applies to this specific venue",
          "cocktailStyles": ["Cocktail styles it works in"],
          "conceptFit": "Why it fits this venue's concept and guest profile"
        }
      ]
    }
  ],
  "highValueInclusions": {
    "limitedTimeCocktail": "Custom limited-time cocktail concept for this venue's special nights or events",
    "menuInsert": "Premium branded menu insert concept (digital + print)",
    "staffIncentive": "Bar staff incentive concept (e.g., $25 gift card for top upseller)",
    "socialAssets": "Pre-designed social media assets for the venue to use"
  },
  "culturalTieIn": {
    "brandHeritage": "How the brand's craft heritage aligns with the venue's story",
    "venueStory": "The venue's cultural identity and how it connects to the brand",
    "guestResonance": "Why this connection will resonate with the venue's guests"
  },
  "activationConcepts": [
    {
      "conceptName": "e.g., 'Negroni Night' or 'Latin Craft Spotlight'",
      "description": "Detailed description of the activation",
      "products": ["Products from our catalog used in this activation"],
      "timing": "Best timing for this activation (e.g., early evening, special event)",
      "guestExperience": "What the guest experience looks like"
    }
  ],
  "resultsGuarantee": {
    "commitment": "One placement with a two-week check-in",
    "metrics": ["Sales lift", "Margin lift", "Guest preference alignment"],
    "roiSummary": "AI-generated ROI summary after trial period",
    "nextSteps": "Clear next steps if the trial is successful"
  },
  "incentives": [
    {
      "incentiveName": "Incentive Name",
      "brandName": "Associated Brand",
      "summary": "Brief summary of the incentive rules",
      "bonus": "What the reward/bonus is",
      "validityPeriod": "When it's valid"
    }
  ]
}

IMPORTANT: Only feature ONE brand per spirit category. Include signature opportunity, high-value inclusions, cultural tie-in, 2-3 activation concepts, and results guarantee. Use ONLY brand names from the whitelist. DO NOT invent any products or prices. Return ONLY valid JSON.`;
  const response = await getOpenAI().chat.completions.create({
    model: "gpt-5",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" }
  });
  const content = response.choices[0].message.content;
  return JSON.parse(content || "{}");
}
async function generateReport(visitId, accountId, reportType, companyId, userId) {
  const visit = await storage2.getVisit(visitId);
  const account = await storage2.getAccount(accountId);
  if (!account) {
    throw new Error(`Account not found: ${accountId}`);
  }
  const { brands, preferredSettings, company } = await getFilteredBrands(companyId, account.zone);
  const companyName = company?.name || "";
  const companyBrandIds = brands.map((b) => b.id);
  const incentives = await getValidIncentives(companyId, companyName, account.zone, companyBrandIds);
  const narrowedBrands = reportType === ReportType.BRAND_SPOTLIGHT ? getPaidIntensityBrands(brands) : applyBrandNarrowingRules(brands, company, preferredSettings, incentives);
  const existingReports = await storage2.getVisitReports(visitId);
  const previousReports = {};
  for (const report2 of existingReports) {
    if (report2.status === "completed" && report2.content) {
      previousReports[report2.reportType] = JSON.parse(report2.content);
    }
  }
  let menuText = "";
  if (visit?.barscanAnalysis) {
    try {
      const analysis = JSON.parse(visit.barscanAnalysis);
      menuText = analysis.menuText || analysis.extractedMenu || "";
    } catch (e) {
      console.warn("Could not parse menu text from barscanAnalysis");
    }
  }
  const ctx = {
    account,
    visit,
    menuText,
    company,
    brands: narrowedBrands,
    incentives,
    preferredBrandSettings: preferredSettings,
    previousReports
  };
  let content;
  switch (reportType) {
    case ReportType.OVERVIEW:
      content = await generateOverviewReport(ctx);
      break;
    case ReportType.ANALYSIS:
      content = await generateAnalysisReport(ctx);
      break;
    case ReportType.TACTICS:
      content = await generateTacticsReport(ctx);
      break;
    case ReportType.PREPARATION:
      content = await generatePreparationReport(ctx);
      break;
    case ReportType.BRAND_SPOTLIGHT:
      content = await generateBrandSpotlightReport(ctx);
      break;
    default:
      throw new Error(`Unknown report type: ${reportType}`);
  }
  const report = {
    id: `${visitId}-${reportType}`,
    visitId,
    accountId,
    reportType,
    status: "completed",
    content: JSON.stringify(content),
    errorMessage: null,
    generatedAt: /* @__PURE__ */ new Date(),
    createdAt: /* @__PURE__ */ new Date()
  };
  await storage2.saveVisitReport(report);
  return report;
}

// server/report-routes.ts
init_objectStorage();
init_ai();
var objectStorage2 = new ObjectStorageService();
var router2 = express4.Router();
router2.get("/visit/:visitId", async (req, res) => {
  try {
    const { visitId } = req.params;
    const reports = await storage2.getVisitReports(visitId);
    const reportSummary = [
      ReportType.OVERVIEW,
      ReportType.TACTICS,
      ReportType.ANALYSIS,
      ReportType.WINE,
      ReportType.PREPARATION,
      ReportType.BRAND_SPOTLIGHT
    ].map((type) => {
      const report = reports.find((r) => r.reportType === type);
      return {
        reportType: type,
        status: report?.status || ReportStatus.PENDING,
        generatedAt: report?.generatedAt || null,
        hasContent: !!report?.content
      };
    });
    res.json({ visitId, reports: reportSummary });
  } catch (error) {
    console.error("Error getting visit reports:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.get("/visit/:visitId/:reportType", async (req, res) => {
  try {
    const { visitId, reportType } = req.params;
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(", ")}` });
    }
    const report = await storage2.getVisitReport(visitId, reportType);
    if (!report) {
      return res.json({
        visitId,
        reportType,
        status: ReportStatus.PENDING,
        content: null
      });
    }
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    res.json({
      ...report,
      content: parsedContent
    });
  } catch (error) {
    console.error("Error getting report:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.get("/:reportType/:reportId", async (req, res) => {
  try {
    const { reportType, reportId } = req.params;
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(", ")}` });
    }
    const report = await storage2.getReportById(reportId);
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }
    if (report.reportType !== reportType) {
      return res.status(400).json({ error: `Report type mismatch. Expected ${reportType}, got ${report.reportType}` });
    }
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    res.json({
      ...report,
      content: parsedContent
    });
  } catch (error) {
    console.error("Error getting report by ID:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.post("/generate/:reportType", async (req, res) => {
  try {
    const { reportType } = req.params;
    const { visitId, accountId, companyId, userId } = req.body;
    if (!visitId || !accountId) {
      return res.status(400).json({ error: "visitId and accountId are required" });
    }
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(", ")}` });
    }
    const report = await generateReport(
      visitId,
      accountId,
      reportType,
      companyId,
      userId
    );
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    try {
      const allReports = await storage2.getVisitReports(visitId);
      const completedReports = allReports.filter((r) => r.status === ReportStatus.COMPLETED);
      if (completedReports.length === 5) {
        console.log(`[GENERATE INDIVIDUAL] All 5 reports complete for visit ${visitId}. Generating combined PDF...`);
        const visit = await storage2.getVisit(visitId);
        const account = await storage2.getAccount(accountId);
        const accountName = visit?.accountName || account?.name || "Unknown Account";
        const combinedAnalysis = {};
        for (const r of completedReports) {
          try {
            const content = JSON.parse(r.content || "{}");
            Object.assign(combinedAnalysis, content);
          } catch (e) {
          }
        }
        const reportContent = generateReportContentText2(combinedAnalysis, accountName);
        console.log(`[GENERATE INDIVIDUAL] Generated Report Content: ${reportContent.length} chars`);
        await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis), reportContent);
        console.log(`[GENERATE INDIVIDUAL] Report Content synced to Airtable`);
        const pdfFilename = `premeeting-report-${visitId}.pdf`;
        const { publicUrl } = await objectStorage2.uploadCombinedReportPdf(
          reportContent,
          accountName,
          pdfFilename
        );
        console.log(`\u2705 [GENERATE INDIVIDUAL] PDF uploaded: ${publicUrl}`);
        await storage2.attachPremeetingReportToVisit(visitId, publicUrl, reportContent);
        console.log(`\u2705 [GENERATE INDIVIDUAL] Premeeting Report attached to Airtable`);
      }
    } catch (pdfError) {
      console.error(`[GENERATE INDIVIDUAL] PDF/sync error (non-fatal): ${pdfError.message}`);
    }
    res.json({
      ...report,
      content: parsedContent
    });
  } catch (error) {
    console.error("Error generating report:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.post("/generate-all", async (req, res) => {
  try {
    console.log("[GENERATE-ALL PROGRESSIVE] ============================================");
    console.log("[GENERATE-ALL PROGRESSIVE] Request received at /api/reports/generate-all");
    console.log("[GENERATE-ALL PROGRESSIVE] Request body:", JSON.stringify(req.body, null, 2));
    console.log("[GENERATE-ALL PROGRESSIVE] Starting full report generation with progressive stages...");
    const { visitId, accountId, companyId, userId } = req.body;
    if (!visitId || !accountId) {
      return res.status(400).json({ error: "visitId and accountId are required" });
    }
    console.log(`[GENERATE-ALL PROGRESSIVE] visitId=${visitId}, accountId=${accountId}`);
    const visit = await storage2.getVisit(visitId);
    if (!visit) {
      return res.status(404).json({ error: "Visit not found" });
    }
    const account = await storage2.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }
    const accountName = visit.accountName || account.name || "Unknown Account";
    let cocktailMenuText = "";
    if (visit.barscanAnalysis) {
      try {
        const existingAnalysis = JSON.parse(visit.barscanAnalysis);
        cocktailMenuText = existingAnalysis.menuText || existingAnalysis._stageContext?.menuText || "";
      } catch (e) {
      }
    }
    let brands = [];
    let brandInformation = "";
    const zoneForQuery = account.zone || void 0;
    if (companyId) {
      brands = await storage2.getAllBrandsByCompany(companyId, zoneForQuery);
      if (brands.length > 0) {
        brandInformation = `APPROVED BRANDS LIST:
${brands.map((b) => `- ${b.name} (${b.category || "General"})`).join("\n")}`;
      }
    }
    const activeIncentives = companyId ? await storage2.getIncentives({
      companyId,
      territory: account.zone || void 0,
      userId
    }) : [];
    const baseStageOptions = {
      accountName,
      accountWebsite: account.website || null,
      accountInstagram: account.instagram || null,
      accountFacebook: null,
      cocktailMenuText,
      wineListText: null,
      foodMenuText: null,
      companyDocsContext: "",
      brandInformation,
      trainingDataContext: "",
      accountZone: account.zone || null,
      approvedBrandsList: brands.map((b) => ({ id: b.id, name: b.name, category: b.category || "General", zones: b.zone || [] })),
      brands,
      hasPaidBrands: brands.some((b) => b.paidIntensity > 1)
    };
    console.log(`[GENERATE-ALL PROGRESSIVE] Running Stage 1 (Overview)...`);
    const stage1Result = await generateStage1Overview(baseStageOptions);
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 1 complete - accountSnapshot: ${stage1Result.accountSnapshot?.substring(0, 50)}...`);
    console.log(`[GENERATE-ALL PROGRESSIVE] Running Stage 2 (Tactics)...`);
    const stage2Result = await generateStage2Tactics({
      ...baseStageOptions,
      priorStages: stage1Result
    });
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 2 complete - strategicQuestions: ${stage2Result.strategicQuestions?.length || 0}`);
    console.log(`[GENERATE-ALL PROGRESSIVE] Running Stage 3 (Analysis)...`);
    const stage3Result = await generateStage3Analysis({
      ...baseStageOptions,
      priorStages: { ...stage1Result, ...stage2Result }
    });
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 3 complete - recommendedProducts: ${stage3Result.recommendedProducts?.length || 0}`);
    const paidBrands = brands.filter((b) => b.paidIntensity > 1);
    let brandSpotlightInfo = "";
    if (paidBrands.length > 0) {
      for (const brand of paidBrands) {
        brandSpotlightInfo += `
=== SPOTLIGHT: ${brand.name} ===
`;
        brandSpotlightInfo += `Category: ${brand.category || "Spirits"}
`;
      }
    }
    console.log(`[GENERATE-ALL PROGRESSIVE] Running Stage 4 (Prep & Brands)...`);
    const stage4Result = await generateStage4PrepAndBrands({
      ...baseStageOptions,
      priorStages: { ...stage1Result, ...stage2Result, ...stage3Result },
      incentives: activeIncentives,
      hasPaidBrands: paidBrands.length > 0,
      brandSpotlightInfo
    });
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 4 complete - preMeetingChecklist: ${stage4Result.preMeetingChecklist?.length || 0}`);
    const finalAnalysis = {
      metadata: stage1Result.metadata,
      accountSnapshot: stage1Result.accountSnapshot,
      aboutAccount: stage1Result.aboutAccount,
      menuStyle: stage1Result.menuStyle,
      reviewsAndFeedback: stage1Result.reviewsAndFeedback,
      currentBeverageAnalysis: stage1Result.currentBeverageAnalysis,
      salesTactics: stage2Result.salesTactics,
      strategicQuestions: stage2Result.strategicQuestions,
      opportunityMap: stage3Result.opportunityMap,
      recommendedProducts: stage3Result.recommendedProducts,
      competitionAnalysis: stage3Result.competitionAnalysis,
      pourCostAnalysis: stage3Result.pourCostAnalysis,
      preMeetingChecklist: stage4Result.preMeetingChecklist,
      dealStructure: stage4Result.dealStructure,
      followUpPlan: stage4Result.followUpPlan,
      customCocktails: stage4Result.customCocktails,
      shareableSummary: stage4Result.shareableSummary,
      brandSpotlightByCategory: stage4Result.brandSpotlightByCategory,
      incentivesSection: stage4Result.incentivesSection,
      brandSpecials: stage4Result.brandSpecials,
      _currentStage: 4
    };
    if (cocktailMenuText) {
      finalAnalysis.menuText = cocktailMenuText;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    finalAnalysis._visitReports = [
      {
        id: `${visitId}-overview`,
        visitId,
        reportType: "overview",
        status: "completed",
        generatedAt: now,
        content: JSON.stringify({
          accountSnapshot: finalAnalysis.accountSnapshot,
          aboutAccount: finalAnalysis.aboutAccount,
          menuStyle: finalAnalysis.menuStyle,
          reviewsAndFeedback: finalAnalysis.reviewsAndFeedback,
          currentBeverageAnalysis: finalAnalysis.currentBeverageAnalysis
        })
      },
      {
        id: `${visitId}-tactics`,
        visitId,
        reportType: "tactics",
        status: "completed",
        generatedAt: now,
        content: JSON.stringify({
          salesTactics: finalAnalysis.salesTactics,
          strategicQuestions: finalAnalysis.strategicQuestions
        })
      },
      {
        id: `${visitId}-analysis`,
        visitId,
        reportType: "analysis",
        status: "completed",
        generatedAt: now,
        content: JSON.stringify({
          opportunityMap: finalAnalysis.opportunityMap,
          recommendedProducts: finalAnalysis.recommendedProducts,
          competitionAnalysis: finalAnalysis.competitionAnalysis,
          pourCostAnalysis: finalAnalysis.pourCostAnalysis
        })
      },
      {
        id: `${visitId}-preparation`,
        visitId,
        reportType: "preparation",
        status: "completed",
        generatedAt: now,
        content: JSON.stringify({
          preMeetingChecklist: finalAnalysis.preMeetingChecklist,
          dealStructure: finalAnalysis.dealStructure,
          followUpPlan: finalAnalysis.followUpPlan,
          customCocktails: finalAnalysis.customCocktails,
          shareableSummary: finalAnalysis.shareableSummary
        })
      },
      {
        id: `${visitId}-brand_spotlight`,
        visitId,
        reportType: "brand_spotlight",
        status: "completed",
        generatedAt: now,
        content: JSON.stringify({
          brandSpotlightByCategory: finalAnalysis.brandSpotlightByCategory,
          incentivesSection: finalAnalysis.incentivesSection,
          brandSpecials: finalAnalysis.brandSpecials
        })
      }
    ];
    console.log(`[GENERATE-ALL PROGRESSIVE] Created ${finalAnalysis._visitReports.length} report records`);
    console.log(`[GENERATE-ALL PROGRESSIVE] Final analysis has:`);
    console.log(`  - accountSnapshot: ${!!finalAnalysis.accountSnapshot}`);
    console.log(`  - recommendedProducts: ${finalAnalysis.recommendedProducts?.length || 0}`);
    console.log(`  - opportunityMap: ${finalAnalysis.opportunityMap?.length || 0}`);
    console.log(`  - strategicQuestions: ${finalAnalysis.strategicQuestions?.length || 0}`);
    const reportContent = generateReportContentText2(finalAnalysis, accountName);
    console.log(`[GENERATE-ALL PROGRESSIVE] Generated Report Content: ${reportContent.length} chars`);
    await storage2.updateVisitBarscanAnalysis(visitId, JSON.stringify(finalAnalysis), reportContent);
    console.log("[GENERATE-ALL PROGRESSIVE] Report Content synced to Airtable successfully");
    let pdfUrl = null;
    try {
      console.log(`\u{1F4C4} [GENERATE-ALL PROGRESSIVE] Generating PDF with pdf-lib for ${accountName}...`);
      const pdfFilename = `premeeting-report-${visitId}.pdf`;
      const { publicUrl } = await objectStorage2.uploadCombinedReportPdf(
        reportContent,
        accountName,
        pdfFilename
      );
      pdfUrl = publicUrl;
      console.log(`\u2705 [GENERATE-ALL PROGRESSIVE] PDF uploaded: ${pdfUrl}`);
      await storage2.attachPremeetingReportToVisit(visitId, pdfUrl, reportContent);
      console.log(`\u2705 [GENERATE-ALL PROGRESSIVE] Premeeting Report attached to Airtable`);
    } catch (pdfError) {
      console.error(`\u274C [GENERATE-ALL PROGRESSIVE] PDF generation failed: ${pdfError.message}`);
      console.error(pdfError.stack);
    }
    res.json({
      visitId,
      complete: true,
      reportContentLength: reportContent.length,
      pdfUrl,
      message: "All reports generated successfully with progressive stages"
    });
  } catch (error) {
    console.error("[GENERATE-ALL PROGRESSIVE] Error:", error);
    res.status(500).json({ error: error.message });
  }
});
function generateReportContentText2(analysis, accountName) {
  const sections = [];
  const toArray = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === "string") return [val];
    if (typeof val === "object") return [val];
    return [];
  };
  const formatKey = (key) => {
    return key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()).trim();
  };
  const stringifyImpl = (val, indent, depth, path4) => {
    if (val === null || val === void 0) return "";
    if (typeof val === "string") return val;
    if (typeof val === "number" || typeof val === "boolean") return String(val);
    if (depth > 12) {
      if (typeof val === "object") {
        try {
          return JSON.stringify(val);
        } catch {
          return "[max depth reached]";
        }
      }
      return String(val);
    }
    if (typeof val === "object") {
      if (path4.has(val)) return "[circular]";
      path4 = new Set(path4);
      path4.add(val);
    }
    const effectiveIndent = indent.length > 80 ? indent.substring(0, 80) : indent;
    if (Array.isArray(val)) {
      const lines = [];
      val.forEach((item, idx) => {
        if (typeof item === "string") {
          lines.push(`${effectiveIndent}- ${item}`);
        } else if (typeof item === "number" || typeof item === "boolean") {
          lines.push(`${effectiveIndent}- ${item}`);
        } else if (typeof item === "object" && item !== null) {
          const primaryKey = item.name || item.title || item.brandName || item.cocktailName || item.sku || item.productName || item.tier || item.category || "";
          const headerLabel = primaryKey || `Item ${idx + 1}`;
          lines.push(`${effectiveIndent}- ${headerLabel}:`);
          Object.entries(item).forEach(([k, v]) => {
            if (v === null || v === void 0 || v === "") return;
            const label = formatKey(k);
            if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
              lines.push(`${effectiveIndent}    ${label}: ${v}`);
            } else {
              lines.push(`${effectiveIndent}    ${label}:`);
              const nested = stringifyImpl(v, effectiveIndent + "      ", depth + 1, path4);
              if (nested) lines.push(nested);
            }
          });
        }
      });
      return lines.filter((l) => l.trim()).join("\n");
    }
    if (typeof val === "object") {
      const lines = [];
      Object.entries(val).forEach(([k, v]) => {
        if (v === null || v === void 0 || v === "") return;
        const label = formatKey(k);
        if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
          lines.push(`${effectiveIndent}${label}: ${v}`);
        } else {
          lines.push(`${effectiveIndent}${label}:`);
          const nested = stringifyImpl(v, effectiveIndent + "  ", depth + 1, path4);
          if (nested) lines.push(nested);
        }
      });
      return lines.filter((l) => l.trim()).join("\n");
    }
    return String(val);
  };
  const stringify = (val, indent = "") => {
    return stringifyImpl(val, indent, 0, /* @__PURE__ */ new Set());
  };
  sections.push(`BARSCAN REPORT: ${accountName}`);
  sections.push(`Generated: ${(/* @__PURE__ */ new Date()).toISOString()}`);
  sections.push("");
  if (analysis.accountSnapshot) {
    sections.push("=== ACCOUNT SNAPSHOT ===");
    const snapshotStr = stringify(analysis.accountSnapshot, "");
    sections.push(snapshotStr || "(no data)");
    sections.push("");
  }
  if (analysis.aboutAccount) {
    sections.push("=== VENUE DETAILS ===");
    const venueStr = stringify(analysis.aboutAccount, "");
    sections.push(venueStr || "(no data)");
    sections.push("");
  }
  if (analysis.menuStyle) {
    sections.push("=== MENU STYLE ===");
    const menuStyleStr = stringify(analysis.menuStyle, "");
    sections.push(menuStyleStr || "(no data)");
    sections.push("");
  }
  const ba = analysis.beverageAnalysis || analysis.currentBeverageAnalysis;
  if (ba) {
    sections.push("=== BEVERAGE ANALYSIS ===");
    const baStr = stringify(ba, "");
    sections.push(baStr || "(no data)");
    sections.push("");
  }
  if (analysis.salesTactics) {
    sections.push("=== SALES TACTICS ===");
    const tacticsStr = stringify(analysis.salesTactics, "");
    sections.push(tacticsStr || "(no data)");
    sections.push("");
  }
  if (analysis.strategicQuestions) {
    sections.push("=== STRATEGIC QUESTIONS ===");
    const questionsStr = stringify(analysis.strategicQuestions, "");
    sections.push(questionsStr || "(no data)");
    sections.push("");
  }
  if (analysis.opportunityMap) {
    sections.push("=== OPPORTUNITY MAP ===");
    const oppStr = stringify(analysis.opportunityMap, "");
    sections.push(oppStr || "(no data)");
    sections.push("");
  }
  if (analysis.recommendedProducts) {
    sections.push("=== RECOMMENDED PRODUCTS ===");
    const prodStr = stringify(analysis.recommendedProducts, "");
    sections.push(prodStr || "(no data)");
    sections.push("");
  }
  if (analysis.competitionAnalysis) {
    sections.push("=== COMPETITION ANALYSIS ===");
    const compStr = stringify(analysis.competitionAnalysis, "");
    sections.push(compStr || "(no data)");
    sections.push("");
  }
  if (analysis.pourCostAnalysis) {
    sections.push("=== POUR COST ANALYSIS ===");
    const pcStr = stringify(analysis.pourCostAnalysis, "");
    sections.push(pcStr || "(no data)");
    sections.push("");
  }
  const wineData = {
    ...analysis.wineProgramAnalysis || {},
    ...analysis.wineDeepDive || {},
    ...analysis.wineAnalysis || {}
  };
  if (Object.keys(wineData).length > 0) {
    sections.push("=== WINE DEEP DIVE ===");
    const wineStr = stringify(wineData, "");
    sections.push(wineStr || "(no data)");
    sections.push("");
  }
  if (analysis.brandSpotlight) {
    sections.push("=== BRAND SPOTLIGHT ===");
    const spotlightStr = stringify(analysis.brandSpotlight, "");
    sections.push(spotlightStr || "(no data)");
    sections.push("");
  }
  if (analysis.brandSpotlightByCategory && typeof analysis.brandSpotlightByCategory === "object") {
    const categoryLabels = {
      spirits: "Spirits",
      wine: "Wine",
      beer: "Beer",
      rtd: "Ready-to-Drink",
      na: "Non-Alcoholic",
      cocktails: "Cocktails",
      whiskey: "Whiskey",
      lto: "Limited Time Offers"
    };
    for (const [cat, items] of Object.entries(analysis.brandSpotlightByCategory)) {
      if (items === null || items === void 0 || items === "" || items === "NO BRAND SPONSORED") continue;
      const categoryLabel = categoryLabels[cat] || formatKey(cat);
      sections.push(`=== BRAND SPOTLIGHT: ${categoryLabel.toUpperCase()} ===`);
      const categoryStr = stringify(items, "");
      if (categoryStr) {
        sections.push(categoryStr);
      } else {
        sections.push("(no items)");
      }
      sections.push("");
    }
  }
  if (analysis.customCocktails) {
    sections.push("=== CUSTOM COCKTAIL SUGGESTIONS ===");
    const cocktailsStr = stringify(analysis.customCocktails, "");
    sections.push(cocktailsStr || "(no data)");
    sections.push("");
  }
  const incentiveData = analysis.incentives || analysis.incentivesSection || analysis.activeIncentives;
  if (incentiveData) {
    sections.push("=== ACTIVE INCENTIVES ===");
    const incentivesStr = stringify(incentiveData, "");
    sections.push(incentivesStr || "(no data)");
    sections.push("");
  }
  if (analysis.brandSpecials) {
    sections.push("=== BRAND SPECIALS ===");
    const specialsStr = stringify(analysis.brandSpecials, "");
    sections.push(specialsStr || "(no data)");
    sections.push("");
  }
  if (analysis.preMeetingChecklist) {
    sections.push("=== PRE-MEETING CHECKLIST ===");
    const checklistStr = stringify(analysis.preMeetingChecklist, "");
    sections.push(checklistStr || "(no data)");
    sections.push("");
  }
  if (analysis.dealStructure) {
    sections.push("=== DEAL STRUCTURE ===");
    const dsStr = stringify(analysis.dealStructure, "");
    sections.push(dsStr || "(no data)");
    sections.push("");
  }
  if (analysis.followUpPlan) {
    sections.push("=== FOLLOW-UP PLAN ===");
    const followUpStr = stringify(analysis.followUpPlan, "");
    sections.push(followUpStr || "(no data)");
    sections.push("");
  }
  if (analysis.shareableSummary) {
    sections.push("=== SHAREABLE SUMMARY ===");
    const summaryStr = stringify(analysis.shareableSummary, "");
    sections.push(summaryStr || "(no data)");
    sections.push("");
  }
  if (analysis.metadata) {
    sections.push("=== REPORT METADATA ===");
    const metaStr = stringify(analysis.metadata, "");
    sections.push(metaStr || "(no data)");
    sections.push("");
  }
  if (analysis.stageContext) {
    sections.push("=== STAGE CONTEXT ===");
    const stageCtxStr = stringify(analysis.stageContext, "");
    sections.push(stageCtxStr || "(no data)");
    sections.push("");
  }
  const handledKeys = /* @__PURE__ */ new Set([
    "accountSnapshot",
    "aboutAccount",
    "menuStyle",
    "beverageAnalysis",
    "currentBeverageAnalysis",
    "salesTactics",
    "strategicQuestions",
    "opportunityMap",
    "recommendedProducts",
    "competitionAnalysis",
    "pourCostAnalysis",
    "wineAnalysis",
    "wineDeepDive",
    "wineProgramAnalysis",
    "brandSpotlight",
    "brandSpotlightByCategory",
    "customCocktails",
    "incentives",
    "incentivesSection",
    "activeIncentives",
    "brandSpecials",
    "preMeetingChecklist",
    "dealStructure",
    "followUpPlan",
    "shareableSummary",
    "metadata",
    "accountProfile",
    "venueDetails",
    "menuStyleAnalysis",
    "stageContext",
    "menuText",
    "extractedMenuText",
    "_stageContext"
  ]);
  const remainingKeys = Object.keys(analysis).filter((key) => !handledKeys.has(key));
  if (remainingKeys.length > 0) {
    sections.push("=== ADDITIONAL DATA ===");
    for (const key of remainingKeys) {
      const value = analysis[key];
      if (value === null || value === void 0) continue;
      const title = key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase()).trim();
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        sections.push(`${title}: ${value}`);
      } else {
        sections.push(`${title}:`);
        const content = stringify(value, "");
        sections.push(content || "(no data)");
      }
    }
    sections.push("");
  }
  if (analysis.menuText || analysis.extractedMenuText) {
    sections.push("=== MENU TEXT ===");
    const menuText = analysis.menuText || analysis.extractedMenuText;
    const menuStr = stringify(menuText, "");
    sections.push(menuStr || "(no data)");
    sections.push("");
  }
  return sections.join("\n");
}
router2.get("/export/:visitId", async (req, res) => {
  try {
    const { visitId } = req.params;
    const visit = await storage2.getVisit(visitId);
    if (!visit) {
      return res.status(404).json({ error: "Visit not found" });
    }
    const account = await storage2.getAccount(visit.accountId);
    const reports = await storage2.getVisitReports(visitId);
    const exportData = {
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      visit: {
        id: visit.id,
        accountName: visit.accountName,
        createdAt: visit.createdAt
      },
      account: account ? {
        name: account.name,
        address: account.formattedAddress,
        phone: account.phone,
        website: account.website,
        type: account.type,
        googleRating: account.googleRating,
        googleReviewCount: account.googleReviewCount
      } : null,
      reports: reports.map((report) => {
        let parsedContent = null;
        if (report.content) {
          try {
            parsedContent = JSON.parse(report.content);
          } catch (e) {
            parsedContent = report.content;
          }
        }
        return {
          type: report.reportType,
          status: report.status,
          generatedAt: report.generatedAt,
          content: parsedContent
        };
      })
    };
    const jsonContent = JSON.stringify(exportData, null, 2);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${(visit.accountName || "report").replace(/[^a-zA-Z0-9]/g, "_")}-barscan-export.json"`);
    res.setHeader("Content-Length", Buffer.byteLength(jsonContent));
    res.send(jsonContent);
  } catch (error) {
    console.error("Error exporting reports:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.get("/overview", async (req, res) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    if (!visitId || !accountId) {
      return res.status(400).json({ error: "visitId and accountId query params are required" });
    }
    const report = await generateReport(
      visitId,
      accountId,
      ReportType.OVERVIEW,
      companyId,
      userId
    );
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    res.json({
      ...report,
      content: parsedContent
    });
  } catch (error) {
    console.error("Error generating overview report:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.get("/analysis", async (req, res) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    if (!visitId || !accountId) {
      return res.status(400).json({ error: "visitId and accountId query params are required" });
    }
    const report = await generateReport(
      visitId,
      accountId,
      ReportType.ANALYSIS,
      companyId,
      userId
    );
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    res.json({
      ...report,
      content: parsedContent
    });
  } catch (error) {
    console.error("Error generating analysis report:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.get("/tactics", async (req, res) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    if (!visitId || !accountId) {
      return res.status(400).json({ error: "visitId and accountId query params are required" });
    }
    const report = await generateReport(
      visitId,
      accountId,
      ReportType.TACTICS,
      companyId,
      userId
    );
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    res.json({
      ...report,
      content: parsedContent
    });
  } catch (error) {
    console.error("Error generating tactics report:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.get("/preparation", async (req, res) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    if (!visitId || !accountId) {
      return res.status(400).json({ error: "visitId and accountId query params are required" });
    }
    const report = await generateReport(
      visitId,
      accountId,
      ReportType.PREPARATION,
      companyId,
      userId
    );
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    res.json({
      ...report,
      content: parsedContent
    });
  } catch (error) {
    console.error("Error generating preparation report:", error);
    res.status(500).json({ error: error.message });
  }
});
router2.get("/brand-spotlight", async (req, res) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    if (!visitId || !accountId) {
      return res.status(400).json({ error: "visitId and accountId query params are required" });
    }
    const report = await generateReport(
      visitId,
      accountId,
      ReportType.BRAND_SPOTLIGHT,
      companyId,
      userId
    );
    let parsedContent = null;
    if (report.content) {
      try {
        parsedContent = JSON.parse(report.content);
      } catch (e) {
        parsedContent = report.content;
      }
    }
    res.json({
      ...report,
      content: parsedContent
    });
  } catch (error) {
    console.error("Error generating brand spotlight report:", error);
    res.status(500).json({ error: error.message });
  }
});
var report_routes_default = router2;

// server/index.ts
var app = express5();
var MemoryStore = memorystore(session);
if (process.env.NODE_ENV === "production") {
  console.warn("\u26A0\uFE0F  WARNING: Using MemoryStore for sessions in production is UNSAFE!");
  console.warn("   Sessions will be lost on server restart and cannot scale.");
  console.warn("   For production, use Redis (connect-redis) or PostgreSQL (connect-pg-simple).");
}
var useSecureCookies = process.env.FORCE_INSECURE_COOKIES !== "true";
app.set("trust proxy", 1);
app.use(session({
  secret: process.env.SESSION_SECRET || "dev-secret-please-change-in-production",
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 864e5
    // prune expired entries every 24h
  }),
  cookie: {
    httpOnly: true,
    sameSite: useSecureCookies ? "none" : "lax",
    // 'none' for HTTPS, 'lax' for local HTTP
    secure: useSecureCookies,
    // true for HTTPS (Replit default)
    maxAge: 7 * 24 * 60 * 60 * 1e3
    // 7 days
  }
}));
app.post(
  "/api/stripe/webhook",
  express5.raw({ type: "application/json" }),
  stripe_webhook_default
);
app.use(express5.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express5.urlencoded({ extended: false }));
app.use("/api/stripe", stripe_routes_default);
app.use("/api/reports", report_routes_default);
app.use((req, res, next) => {
  const start = Date.now();
  const path4 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path4.startsWith("/api")) {
      let logLine = `${req.method} ${path4} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const airtable3 = new Airtable5({
    apiKey: process.env.AIRTABLE_PAT
  });
  const airtableBase = airtable3.base(process.env.AIRTABLE_BASE_ID);
  registerAuthRoutes(app, airtableBase);
  app.get("/api/places/autocomplete", async (req, res) => {
    try {
      const { input } = req.query;
      if (!input || typeof input !== "string" || input.length < 2) {
        return res.json({ predictions: [] });
      }
      const apiKey = process.env.GOOGLE_PLACES_API_KEY;
      if (!apiKey) {
        console.error("GOOGLE_PLACES_API_KEY not configured");
        return res.status(500).json({ error: "Places API not configured" });
      }
      const response = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey
        },
        body: JSON.stringify({
          input,
          includedPrimaryTypes: ["restaurant", "bar", "cafe", "night_club", "food"],
          includedRegionCodes: ["us"]
        })
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Google Places API error:", errorText);
        return res.status(500).json({ error: "Places search failed" });
      }
      const data = await response.json();
      const predictions = (data.suggestions || []).filter((s) => s.placePrediction).map((s) => ({
        placeId: s.placePrediction.placeId,
        name: s.placePrediction.structuredFormat?.mainText?.text || s.placePrediction.text?.text || "",
        address: s.placePrediction.structuredFormat?.secondaryText?.text || "",
        description: s.placePrediction.text?.text || ""
      }));
      res.json({ predictions });
    } catch (error) {
      console.error("Places autocomplete error:", error);
      res.status(500).json({ error: "Places search failed" });
    }
  });
  app.get("/api/places/:placeId", async (req, res) => {
    try {
      const { placeId } = req.params;
      const apiKey = process.env.GOOGLE_PLACES_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Places API not configured" });
      }
      const response = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "id,displayName,formattedAddress,websiteUri,googleMapsUri,internationalPhoneNumber,regularOpeningHours,primaryType"
        }
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Google Places Details API error:", errorText);
        return res.status(500).json({ error: "Failed to get place details" });
      }
      const place = await response.json();
      res.json({
        placeId: place.id,
        name: place.displayName?.text || "",
        address: place.formattedAddress || "",
        website: place.websiteUri || "",
        phone: place.internationalPhoneNumber || "",
        googleMapsUrl: place.googleMapsUri || "",
        type: place.primaryType || ""
      });
    } catch (error) {
      console.error("Places details error:", error);
      res.status(500).json({ error: "Failed to get place details" });
    }
  });
  app.use("/api", authenticate);
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
