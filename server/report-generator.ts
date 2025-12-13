import OpenAI from 'openai';
import { storage } from './airtable-storage';
import type { 
  VisitReport, 
  InsertVisitReport, 
  ReportTypeValue,
  OverviewReportContent,
  AnalysisReportContent,
  TacticsReportContent,
  PreparationReportContent,
  BrandSpotlightReportContent,
  Account,
  Brand,
  Incentive,
  Company,
  PreferredBrandSetting,
} from '@shared/schema';
import { ReportType, ReportStatus } from '@shared/schema';

let openaiClient: OpenAI | null = null;

// Using Replit's AI Integrations service for OpenAI-compatible API access
// Using gpt-5.2-pro - OpenAI's most accurate model (released December 2025)
function getOpenAI(): OpenAI {
  if (!openaiClient) {
    // Prioritize direct OpenAI API key for access to latest models (GPT-5.2)
    // Fall back to Replit AI Integrations if no direct key is provided
    const directApiKey = process.env.OPENAI_API_KEY;
    const replitApiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
    const replitBaseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
    
    const apiKey = directApiKey || replitApiKey;
    const baseURL = !directApiKey && replitBaseURL ? replitBaseURL : undefined;
    
    if (!apiKey) {
      throw new Error("OpenAI API key is not configured.");
    }
    
    openaiClient = new OpenAI({
      apiKey,
      ...(baseURL && { baseURL }),
    });
  }
  return openaiClient;
}

interface ReportContext {
  account: Account;
  visit: any;
  menuText?: string;
  company?: Company | null;
  brands?: Brand[];
  incentives?: Incentive[];
  preferredBrandSettings?: PreferredBrandSetting[];
  previousReports?: Record<string, any>;
}

async function getFilteredBrands(
  companyId: string,
  zone?: string | null
): Promise<{ brands: Brand[]; preferredSettings: PreferredBrandSetting[]; company: Company | null }> {
  const company = await storage.getCompanyById(companyId);
  const allBrands = await storage.getAllBrandsByCompany(companyId, zone || undefined);
  
  let preferredSettings: PreferredBrandSetting[] = [];
  
  if (company?.preferredBrandConfigEnabled) {
    preferredSettings = await storage.getPreferredBrandSettings(companyId);
  }
  
  return { brands: allBrands, preferredSettings, company };
}

async function getValidIncentives(
  companyId: string,
  companyName: string,
  territory?: string | null,
  companyBrandIds?: string[]
): Promise<Incentive[]> {
  return storage.getIncentives({
    companyId,
    companyName,
    territory: territory || undefined,
    companyBrandIds,
  });
}

function applyBrandNarrowingRules(
  brands: Brand[],
  company: Company | null,
  preferredSettings: PreferredBrandSetting[],
  incentives: Incentive[]
): Brand[] {
  if (!company) return brands;
  
  const now = new Date();
  let filteredBrands = [...brands];
  
  if (company.preferredBrandsSimple.length > 0) {
    const preferredIds = new Set(company.preferredBrandsSimple);
    filteredBrands = filteredBrands.filter(b => preferredIds.has(b.id));
  }
  
  if (company.preferredBrandConfigEnabled && preferredSettings.length > 0) {
    const activeSettings = preferredSettings.filter(s => {
      if (!s.active) return false;
      if (s.startDate && new Date(s.startDate) > now) return false;
      if (s.endDate && new Date(s.endDate) < now) return false;
      return true;
    });
    
    filteredBrands.sort((a, b) => {
      const settingA = activeSettings.find(s => s.brandId === a.id);
      const settingB = activeSettings.find(s => s.brandId === b.id);
      const scoreA = settingA?.priorityScore || 0;
      const scoreB = settingB?.priorityScore || 0;
      return scoreB - scoreA;
    });
  }
  
  return filteredBrands;
}

function getPaidIntensityBrands(brands: Brand[]): Brand[] {
  return brands
    .filter(b => b.paidIntensity > 0)
    .sort((a, b) => b.paidIntensity - a.paidIntensity);
}

export async function generateOverviewReport(ctx: ReportContext): Promise<OverviewReportContent> {
  const { account, menuText } = ctx;
  
  const reviewCount = typeof account.googleReviewCount === 'number' ? account.googleReviewCount : parseInt(account.googleReviewCount || '0', 10);
  const rating = typeof account.googleRating === 'number' ? account.googleRating : parseFloat(account.googleRating || '0');
  const hasReviews = reviewCount > 0;
  const hasRating = rating > 0;
  
  // Parse social intelligence data if available
  let socialIntelligence: any = null;
  if (account.socialIntelligence) {
    try {
      socialIntelligence = JSON.parse(account.socialIntelligence);
    } catch (e) {
      console.warn('Failed to parse social intelligence data');
    }
  }
  
  // Build social media context for the prompt
  let socialMediaContext = '';
  if (socialIntelligence?.instagram) {
    const ig = socialIntelligence.instagram;
    socialMediaContext = `
SOCIAL MEDIA INTELLIGENCE (Real Data from Instagram @${ig.handle}):
- Bio: ${ig.bio || 'Not available'}
- Followers: ${ig.followerCount ? ig.followerCount.toLocaleString() : 'Unknown'}
- Posts: ${ig.postCount || 'Unknown'}
- Verified: ${ig.isVerified ? 'Yes' : 'No'}
- Content Themes: ${socialIntelligence.contentThemes?.join(', ') || 'Not analyzed'}
- Posting Frequency: ${socialIntelligence.postingFrequency || 'Unknown'}
- Aesthetic Analysis: ${socialIntelligence.aestheticAnalysis || 'Not analyzed'}
${ig.recentPosts?.length > 0 ? `
RECENT POST CAPTIONS (for understanding their content focus):
${ig.recentPosts.slice(0, 5).map((p: any, i: number) => `${i + 1}. ${p.caption?.substring(0, 150) || 'No caption'}...`).join('\n')}
` : ''}`;
  } else if (account.instagram) {
    socialMediaContext = `\nInstagram Handle: @${account.instagram} (profile not yet scraped - basic handle only)`;
  }
  
  // Build other social links context
  let otherSocialLinks = '';
  if (socialIntelligence?.links) {
    const links = socialIntelligence.links;
    const platforms = [];
    if (links.facebook) platforms.push(`Facebook: @${links.facebook}`);
    if (links.tiktok) platforms.push(`TikTok: @${links.tiktok}`);
    if (links.twitter) platforms.push(`Twitter/X: @${links.twitter}`);
    if (links.youtube) platforms.push(`YouTube: ${links.youtube}`);
    if (links.yelp) platforms.push(`Yelp: ${links.yelp}`);
    if (platforms.length > 0) {
      otherSocialLinks = `\nOther Social Platforms: ${platforms.join(', ')}`;
    }
  }
  
  const prompt = `You are an expert sales intelligence analyst for the hospitality industry. Generate a comprehensive OVERVIEW report for a liquor sales representative visiting this venue.

VENUE DATA:
- Name: ${account.name}
- Address: ${account.formattedAddress || 'Unknown'}
- Type: ${account.type || 'Restaurant/Bar'}
- Website: ${account.website || 'Not available'}
- Instagram: ${account.instagram || 'Not available'}
- Google Rating: ${hasRating ? rating : 'N/A'} (${reviewCount} reviews)
- Price Level: ${account.priceLevel ? '$'.repeat(account.priceLevel) : 'Unknown'}
- Business Hours: ${account.businessHours || 'Not available'}
- Google Types: ${account.googleTypes || 'Not available'}${socialMediaContext}${otherSocialLinks}

${menuText ? `MENU OVERVIEW (use this to understand their beverage program):
${menuText.substring(0, 2000)}` : ''}

CRITICAL RULES:
1. ${hasRating && hasReviews ? `This venue HAS ${reviewCount} Google reviews with a ${rating} rating - you MUST provide detailed analysis of what this indicates about guest sentiment.` : 'This venue has no Google reviews - note this limitation in your analysis.'}
2. Base all insights on the provided data - do NOT fabricate information not present in the input.
3. If information is not available, explicitly state "Information not available" rather than making assumptions.
4. The guest feedback section MUST reflect the rating and review count provided.
5. Include market intelligence: neighborhood trends, competitive positioning, and cultural alignment insights.

Generate a detailed JSON response with this exact structure:
{
  "venueName": "${account.name}",
  "address": "${account.formattedAddress || ''}",
  "website": "${account.website || null}",
  "venueType": "the primary type of venue (steakhouse, cocktail bar, hotel bar, etc.)",
  "concept": "describe the venue's concept and positioning based on available data",
  "cuisine": "primary cuisine type if applicable",
  "priceTier": "price tier description ($, $$, $$$, $$$$)",
  "operatingHours": "${account.businessHours || 'Not available'}",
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
    "summary": "${hasRating && hasReviews ? `Analyze what a ${rating}-star rating with ${reviewCount} reviews indicates - is this good/average/needs improvement? What does this volume of reviews suggest about the venue's popularity?` : 'No reviews available to analyze'}"
  },
  "socialMedia": {
    "instagram": "${account.instagram || null}",
    "recentContent": "${socialIntelligence?.instagram ? 'Analyze the REAL Instagram data provided above - reference their actual bio, follower count, content themes, and posting frequency' : 'describe likely social media activity based on venue type and concept'}"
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
    "guestFeedback": "${hasRating && hasReviews ? `With ${reviewCount} reviews and a ${rating} rating, provide specific insights on guest sentiment` : 'No guest reviews available to analyze'}",
    "importantContext": "any important context from the provided data",
    "quickTake": "1-2 sentence quick take for the sales rep: 'Here's the story of this place...'"
  }
}

Return ONLY valid JSON, no markdown or explanation.`;

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-5.2',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content || '{}');
}

export async function generateAnalysisReport(ctx: ReportContext): Promise<AnalysisReportContent> {
  const { account, menuText, brands } = ctx;
  
  const brandContext = brands?.length 
    ? `Available brands from distributor: ${brands.map(b => `${b.name} (${b.category || 'General'})`).join(', ')}`
    : '';

  const hasMenuData = menuText && menuText.trim().length > 50;

  const prompt = `You are an expert beverage menu analyst for the hospitality industry. Analyze this venue's menu and provide deep insights.

VENUE: ${account.name}
VENUE TYPE: ${account.type || 'Restaurant/Bar'}
CONCEPT: ${account.googleTypes || 'General dining/drinking establishment'}

MENU CONTENT:
${menuText || 'NO MENU DATA PROVIDED'}

${brandContext}

====================
CRITICAL RULES - FOLLOW EXACTLY:
====================
1. ${hasMenuData ? 'ONLY reference cocktails, drinks, and brands that EXPLICITLY appear in the MENU CONTENT above. Do NOT invent or hallucinate cocktail names.' : 'No menu data provided - you MUST clearly state this limitation. Use ONLY generic venue-type analysis without specific cocktail names.'}
2. ${hasMenuData ? 'Every cocktail name in your analysis MUST be copy-pasted directly from the menu text above. If a cocktail is not literally written in the menu, DO NOT include it.' : 'Do NOT fabricate specific cocktail names.'}
3. You MUST provide AT LEAST 10 pour cost calculations total (combining topProfitable and leastProfitable).
4. ${hasMenuData ? 'For brand substitutions, only suggest replacing brands that ACTUALLY APPEAR on their menu.' : 'Since no menu is available, provide general guidance without specific brand replacement suggestions.'}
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

REMINDER: You MUST have at least 10 items total in pourCostProfitability (combining topProfitable and leastProfitable). ${hasMenuData ? 'All cocktail names must be EXACTLY as they appear on the menu.' : 'State "Menu not available" for cocktail names and provide range-based estimates for venue type.'}

Return ONLY valid JSON.`;

  let attempts = 0;
  const maxAttempts = 2;
  let parsed: any = {};
  
  while (attempts < maxAttempts) {
    attempts++;
    
    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-5.2',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0].message.content;
    parsed = JSON.parse(content || '{}');
    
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

export async function generateTacticsReport(ctx: ReportContext): Promise<TacticsReportContent> {
  const { account, brands, previousReports, company } = ctx;
  
  const overviewReport = previousReports?.overview as OverviewReportContent | undefined;
  const analysisReport = previousReports?.analysis as AnalysisReportContent | undefined;
  
  const narrowedBrands = brands || [];
  const brandList = narrowedBrands.map(b => {
    const brandData = b as any;
    return {
      name: b.name,
      category: b.category,
      paidIntensity: b.paidIntensity,
      abv: brandData.abv || null,
      msrp: brandData.msrp || null,
      wholesalePrice: brandData.wholesalePrice || null,
      size: brandData.size || null,
      tastingNotes: brandData.tastingNotes || null,
    };
  });

  const brandNames = brandList.map(b => b.name);
  const hasBrands = brandNames.length > 0;
  
  if (!hasBrands) {
    return {
      recommendedProducts: [],
      bestSubstitutions: [],
      storytellingPositioning: [],
      catalogNote: "No brand catalog available for this company. Contact your distributor for product recommendations.",
    } as TacticsReportContent;
  }
  
  const prompt = `You are an expert liquor sales strategist. Create a concrete TACTICS report that converts venue analysis into a sales plan using ONLY the distributor's brands.

VENUE: ${account.name}
TYPE: ${overviewReport?.venueType || account.type || 'Restaurant/Bar'}
CONCEPT: ${overviewReport?.concept || 'General establishment'}
KNOWN FOR: ${overviewReport?.aiSummary?.knownFor || 'Quality food and drinks'}

ANALYSIS INSIGHTS:
- Most Used Categories: ${JSON.stringify(analysisReport?.spiritCategoryUsage?.mostUsed || [])}
- Missing Categories: ${JSON.stringify(analysisReport?.spiritCategoryUsage?.missingCategories || [])}
- Over-Reliance: ${JSON.stringify(analysisReport?.brandUsage?.overRelianceWarnings || [])}
- Opportunities: ${JSON.stringify(analysisReport?.opportunities || {})}

=== AUTHORIZED BRAND CATALOG (${brandList.length} brands) ===
The ONLY brands you may reference are listed below. Do NOT invent, fabricate, or reference any brand not in this list:
${JSON.stringify(brandList, null, 2)}

BRAND NAME WHITELIST (you may ONLY use these ${brandNames.length} exact names):
${brandNames.join(', ')}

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
    model: 'gpt-5.2',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content || '{}');
}

export async function generatePreparationReport(ctx: ReportContext): Promise<PreparationReportContent> {
  const { account, previousReports, brands, incentives } = ctx;
  
  const overviewReport = previousReports?.overview as OverviewReportContent | undefined;
  const analysisReport = previousReports?.analysis as AnalysisReportContent | undefined;
  const tacticsReport = previousReports?.tactics as TacticsReportContent | undefined;

  const activeIncentives = incentives?.filter(i => i.active) || [];

  const prompt = `You are an expert sales meeting preparation coach. Create a PREPARATION report that helps the sales rep prepare for their meeting - with specific questions to ask AND concrete ideas to offer.

VENUE: ${account.name}
TYPE: ${overviewReport?.venueType || account.type || 'Restaurant/Bar'}
CONCEPT: ${overviewReport?.concept || 'General establishment'}
KEY PEOPLE: ${JSON.stringify(overviewReport?.keyPeople || {})}

ANALYSIS INSIGHTS:
- Opportunities: ${JSON.stringify(analysisReport?.opportunities || {})}
- Missing Categories: ${JSON.stringify(analysisReport?.spiritCategoryUsage?.missingCategories || [])}

TACTICS SUMMARY:
- Recommended Products: ${tacticsReport?.recommendedProducts?.map(p => p.productName).join(', ') || 'See tactics report'}
- Key Substitutions: ${tacticsReport?.bestSubstitutions?.length || 0} identified

ACTIVE INCENTIVES AVAILABLE:
${activeIncentives.map(i => `- ${i.name}: ${i.description || 'Active incentive'}`).join('\n') || 'None currently'}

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
    {"category": "Operational", "question": "Is there anything in the cocktail program you'd like to improve—speed, cost, consistency, or creativity?"},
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
    model: 'gpt-5.2',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content || '{}');
}

function getOnePerCategory(brands: Brand[]): Brand[] {
  const categoryMap = new Map<string, Brand>();
  
  for (const brand of brands) {
    const category = (brand.category || 'General').toLowerCase();
    if (!categoryMap.has(category)) {
      categoryMap.set(category, brand);
    }
  }
  
  return Array.from(categoryMap.values());
}

// Separate Wine and Spirits brands per whitepaper: up to 5 Wine + up to 5 Spirits
function separateWineAndSpirits(brands: Brand[]): { wine: Brand[]; spirits: Brand[] } {
  const wineCategories = ['wine', 'red wine', 'white wine', 'sparkling', 'champagne', 'rosé', 'rose'];
  
  const wine = brands
    .filter(b => {
      const cat = (b.category || '').toLowerCase();
      return wineCategories.some(w => cat.includes(w));
    })
    .sort((a, b) => b.paidIntensity - a.paidIntensity)
    .slice(0, 5);
  
  const spirits = brands
    .filter(b => {
      const cat = (b.category || '').toLowerCase();
      return !wineCategories.some(w => cat.includes(w));
    })
    .sort((a, b) => b.paidIntensity - a.paidIntensity)
    .slice(0, 5);
  
  return { wine, spirits };
}

export async function generateBrandSpotlightReport(ctx: ReportContext): Promise<BrandSpotlightReportContent> {
  const { account, brands, incentives, previousReports } = ctx;
  
  const paidBrands = getPaidIntensityBrands(brands || []);
  
  if (paidBrands.length === 0) {
    return {
      hasPaidBrands: false,
      featuredBrands: [],
      incentives: [],
    };
  }

  // STEP 1: Fetch brand documents FIRST to filter by document availability (per whitepaper)
  const allPaidBrandIds = paidBrands.map(b => b.id);
  let brandDocsMap: Map<string, any[]> = new Map();
  try {
    brandDocsMap = await storage.getBrandDocumentsForBrands(allPaidBrandIds);
  } catch (e) {
    console.warn('Could not fetch brand documents for spotlight:', e);
  }

  // STEP 2: Filter brands to ONLY those with linked brand documents (per whitepaper requirement)
  const hasDocuments = (brandId: string) => {
    const docs = brandDocsMap.get(brandId) || [];
    return docs.length > 0;
  };
  
  const documentBackedBrands = paidBrands.filter(b => hasDocuments(b.id));
  
  if (documentBackedBrands.length === 0) {
    console.log('Brand Spotlight: No paid brands have linked documents - returning empty');
    return {
      hasPaidBrands: true,
      featuredBrands: [],
      incentives: [],
    };
  }

  // STEP 3: Separate into Wine and Spirits, up to 5 each sorted by PaidIntensity (per whitepaper)
  const { wine: filteredWineBrands, spirits: filteredSpiritBrands } = separateWineAndSpirits(documentBackedBrands);
  
  console.log(`Brand Spotlight: ${filteredSpiritBrands.length} spirits + ${filteredWineBrands.length} wine brands with documents`);
  
  const overviewReport = previousReports?.overview as OverviewReportContent | undefined;
  const analysisReport = previousReports?.analysis as any;
  
  // STEP 4: Pull incentives ONLY for document-backed spotlight brands
  const filteredBrandIds = [...filteredSpiritBrands, ...filteredWineBrands].map(b => b.id);
  const brandIncentives = incentives?.filter(i => {
    return i.brandId && filteredBrandIds.includes(i.brandId) && i.active;
  }) || [];

  // Build brand details with documents
  const buildBrandDetails = (brandList: Brand[]) => brandList.map(b => {
    const bd = b as any;
    const docs = brandDocsMap.get(b.id) || [];
    const docSummaries = docs.slice(0, 3).map((d: any) => ({
      name: d.name,
      category: d.category,
      intelligence: d.analyzedIntelligence || null,
    }));
    return {
      name: b.name,
      category: b.category,
      paidIntensity: b.paidIntensity,
      abv: bd.abv || null,
      msrp: bd.msrp || null,
      wholesalePrice: bd.wholesalePrice || null,
      size: bd.size || null,
      skus: bd.skus || [],
      brandDocuments: docSummaries,
    };
  });

  const spiritDetails = buildBrandDetails(filteredSpiritBrands);
  const wineDetails = buildBrandDetails(filteredWineBrands);
  
  // Update brand names whitelist to only include brands with documents
  const allBrandNames = [...filteredSpiritBrands, ...filteredWineBrands].map(b => b.name);
  
  const prompt = `You are a brand marketing specialist. Generate a BRAND SPOTLIGHT report following these EXACT rules:

=== BRAND SPOTLIGHT WHITEPAPER RULES ===

**DATA SELECTION (Already Applied)**
- Brands eligible for Spotlight MUST: be in distributor's portfolio AND paidIntensity > 0 AND have brand documents
- Up to 5 Spirits brands + up to 5 Wine brands (separated by category)
- Sorted by paidIntensity descending

**CRITICAL RULES**
- Section 1 (Brand Showcase): Fixed content from brand documents - NOT venue-dependent
- Section 2 (Venue Alignment): Uses venue-specific data (menu, back-bar, concept)
- NEVER include brands with paidIntensity = 0
- NEVER invent incentives, brand descriptions, SKUs, or prices
- If brand has no documents, omit detailed showcase content

=== VENUE CONTEXT (For Section 2 Only) ===
VENUE: ${account.name}
TYPE: ${overviewReport?.venueType || account.type || 'Restaurant/Bar'}
CONCEPT: ${overviewReport?.concept || 'General establishment'}
MENU HIGHLIGHTS: ${analysisReport?.menuStructureBreakdown?.cocktails?.join(', ') || 'Menu data available'}
BACK BAR: ${analysisReport?.backBarSnapshot || 'Standard bar setup'}

=== SPIRITS BRANDS (Up to 5) ===
${spiritDetails.length > 0 ? JSON.stringify(spiritDetails, null, 2) : 'None'}

=== WINE BRANDS (Up to 5) ===
${wineDetails.length > 0 ? JSON.stringify(wineDetails, null, 2) : 'None'}

=== BRAND NAME WHITELIST (Only use these exact names) ===
${allBrandNames.join(', ')}

=== ACTIVE INCENTIVES ===
${brandIncentives.map(i => `- ${i.name}: ${i.description || 'Active incentive'} (Valid: ${i.startDate ? new Date(i.startDate).toLocaleDateString() : 'Now'} - ${i.endDate ? new Date(i.endDate).toLocaleDateString() : 'Ongoing'})`).join('\n') || 'None currently'}

Generate this JSON structure:
{
  "hasPaidBrands": true,
  "spiritsBrands": [
    {
      "brandName": "Exact brand name from whitelist",
      "category": "Spirit category (e.g., Tequila, Vodka, Whiskey)",
      "paidIntensity": 75,
      "brandShowcase": {
        "brandOverview": "2-3 sentence overview from brand documents ONLY",
        "keySellingPoints": ["3-5 key selling points from brand documents"],
        "productHighlights": [
          {
            "skuName": "Product name from brand data",
            "abv": "ABV if available",
            "price": "Wholesale price or 'Contact for pricing'",
            "description": "Brief product description"
          }
        ]
      },
      "venueAlignment": {
        "conceptFit": "How this brand aligns with this specific venue's concept",
        "menuOpportunities": ["Specific menu items or cocktails this brand could replace/complement"],
        "backBarPlacement": "Where this would fit in their current back bar",
        "seasonalRelevance": "Current seasonal relevance if applicable",
        "guestAppeal": "Why this venue's guests would resonate with this brand"
      },
      "incentives": [
        {
          "name": "Incentive name",
          "description": "What the incentive offers",
          "validPeriod": "When it's valid"
        }
      ]
    }
  ],
  "wineBrands": [
    {
      "brandName": "Exact brand name from whitelist",
      "category": "Wine category (e.g., Red Wine, Sparkling, Champagne)",
      "paidIntensity": 60,
      "brandShowcase": {
        "brandOverview": "2-3 sentence overview from brand documents ONLY",
        "keySellingPoints": ["3-5 key selling points from brand documents"],
        "productHighlights": [
          {
            "skuName": "Wine name from brand data",
            "varietal": "Grape varietal if applicable",
            "region": "Wine region if available",
            "price": "Wholesale price or 'Contact for pricing'"
          }
        ]
      },
      "venueAlignment": {
        "wineListFit": "How this fits their current wine list structure",
        "foodPairings": ["Menu items this wine pairs with"],
        "pricePointAlignment": "How it fits their BTG/bottle price tiers",
        "guestAppeal": "Why this venue's guests would appreciate this wine"
      },
      "incentives": []
    }
  ],
  "activationConcepts": [
    {
      "conceptName": "e.g., 'Craft Spirits Showcase' or 'Wine Pairing Night'",
      "description": "Detailed activation description",
      "brandsInvolved": ["Which spotlight brands would participate"],
      "timing": "Best timing for this activation"
    }
  ],
  "incentives": [
    {
      "incentiveName": "Name",
      "brandName": "Associated brand",
      "summary": "Brief summary",
      "bonus": "What the reward is",
      "validityPeriod": "When valid"
    }
  ]
}

CRITICAL:
- spiritsBrands array: Only spirits brands (max 5)
- wineBrands array: Only wine brands (max 5)
- brandShowcase section: Use ONLY brand document content - venue-independent
- venueAlignment section: Use venue context - venue-specific
- Return ONLY valid JSON`;

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-5.2',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
  });

  const content = response.choices[0].message.content;
  const result = JSON.parse(content || '{}');
  
  // Merge spiritsBrands and wineBrands into featuredBrands for backward compatibility
  const featuredBrands = [
    ...(result.spiritsBrands || []),
    ...(result.wineBrands || []),
  ];
  
  return {
    ...result,
    featuredBrands,
  };
}

export async function generateReport(
  visitId: string,
  accountId: string,
  reportType: ReportTypeValue,
  companyId: string,
  userId?: string
): Promise<VisitReport> {
  const visit = await storage.getVisit(visitId);
  const account = await storage.getAccount(accountId);
  
  if (!account) {
    throw new Error(`Account not found: ${accountId}`);
  }
  
  const { brands, preferredSettings, company } = await getFilteredBrands(companyId, account.zone);
  const companyName = company?.name || '';
  const companyBrandIds = brands.map(b => b.id);
  const incentives = await getValidIncentives(companyId, companyName, account.zone, companyBrandIds);
  
  const narrowedBrands = reportType === ReportType.BRAND_SPOTLIGHT
    ? getPaidIntensityBrands(brands)
    : applyBrandNarrowingRules(brands, company, preferredSettings, incentives);
  
  const existingReports = await storage.getVisitReports(visitId);
  const previousReports: Record<string, any> = {};
  
  for (const report of existingReports) {
    if (report.status === 'completed' && report.content) {
      previousReports[report.reportType] = JSON.parse(report.content);
    }
  }
  
  let menuText = '';
  if (visit?.barscanAnalysis) {
    try {
      const analysis = JSON.parse(visit.barscanAnalysis);
      menuText = analysis.menuText || analysis.extractedMenu || '';
    } catch (e) {
      console.warn('Could not parse menu text from barscanAnalysis');
    }
  }
  
  const ctx: ReportContext = {
    account,
    visit,
    menuText,
    company,
    brands: narrowedBrands,
    incentives,
    preferredBrandSettings: preferredSettings,
    previousReports,
  };
  
  let content: any;
  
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
  
  const report: VisitReport = {
    id: `${visitId}-${reportType}`,
    visitId,
    accountId,
    reportType,
    status: 'completed',
    content: JSON.stringify(content),
    errorMessage: null,
    generatedAt: new Date(),
    createdAt: new Date(),
  };
  
  await storage.saveVisitReport(report);
  
  return report;
}

export async function generateAllReports(
  visitId: string,
  accountId: string,
  companyId: string,
  userId?: string
): Promise<VisitReport[]> {
  const reportTypes: ReportTypeValue[] = [
    ReportType.OVERVIEW,
    ReportType.ANALYSIS,
    ReportType.TACTICS,
    ReportType.PREPARATION,
    ReportType.BRAND_SPOTLIGHT,
  ];
  
  const reports: VisitReport[] = [];
  
  for (const reportType of reportTypes) {
    try {
      console.log(`[GENERATE-ALL] Generating ${reportType} report...`);
      const report = await generateReport(visitId, accountId, reportType, companyId, userId);
      reports.push(report);
      console.log(`[GENERATE-ALL] Completed ${reportType} report`);
    } catch (error: any) {
      console.error(`[GENERATE-ALL] Error generating ${reportType} report:`, error);
      reports.push({
        id: `${visitId}-${reportType}`,
        visitId,
        accountId,
        reportType,
        status: 'error',
        content: null,
        errorMessage: error.message,
        generatedAt: null,
        createdAt: new Date(),
      });
    }
  }
  
  console.log(`[GENERATE-ALL] All ${reports.length} reports generated, compiling Report Content...`);
  
  try {
    const visit = await storage.getVisit(visitId);
    const accountName = visit?.accountName || 'Unknown Account';
    
    const combinedAnalysis: any = {};
    for (const report of reports) {
      if (report.content && report.status === 'completed') {
        try {
          const parsedContent = JSON.parse(report.content);
          Object.assign(combinedAnalysis, parsedContent);
        } catch (e) {
          console.warn(`[GENERATE-ALL] Could not parse ${report.reportType} content`);
        }
      }
    }
    
    const reportContent = compileReportContent(combinedAnalysis, accountName);
    console.log(`[GENERATE-ALL] Report Content compiled: ${reportContent.length} chars`);
    
    if (reportContent.length > 100) {
      console.log(`[GENERATE-ALL] Syncing Report Content to Airtable...`);
      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis), reportContent);
      console.log(`[GENERATE-ALL] Report Content synced to Airtable successfully!`);
    }
  } catch (error: any) {
    console.error(`[GENERATE-ALL] Error syncing Report Content:`, error);
  }
  
  return reports;
}

function compileReportContent(analysis: any, accountName: string): string {
  const sections: string[] = [];
  
  const toArray = (val: any): any[] => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') return [val];
    return [];
  };
  
  sections.push(`BARSCAN REPORT: ${accountName}`);
  sections.push(`Generated: ${new Date().toISOString()}`);
  sections.push('');
  
  if (analysis.accountSnapshot) {
    sections.push('=== ACCOUNT SNAPSHOT ===');
    sections.push(analysis.accountSnapshot);
    sections.push('');
  }
  
  if (analysis.aboutAccount) {
    sections.push('=== VENUE DETAILS ===');
    sections.push(`Type: ${analysis.aboutAccount.venueType || 'N/A'}`);
    sections.push(`Concept: ${analysis.aboutAccount.conceptCuisine || 'N/A'}`);
    sections.push(`Clientele: ${analysis.aboutAccount.clienteleType || 'N/A'}`);
    sections.push(`Price Tier: ${analysis.aboutAccount.priceTier || 'N/A'}`);
    sections.push('');
  }
  
  if (analysis.menuStyle) {
    sections.push('=== MENU STYLE ===');
    sections.push(typeof analysis.menuStyle === 'string' ? analysis.menuStyle : JSON.stringify(analysis.menuStyle));
    sections.push('');
  }
  
  if (analysis.beverageAnalysis) {
    sections.push('=== BEVERAGE ANALYSIS ===');
    const ba = analysis.beverageAnalysis;
    if (ba.spiritCategories) {
      sections.push('Spirit Categories:');
      toArray(ba.spiritCategories).forEach((cat: string) => sections.push(`  - ${cat}`));
    }
    if (ba.cocktailStyle) sections.push(`Cocktail Style: ${ba.cocktailStyle}`);
    if (ba.pricingTier) sections.push(`Pricing Tier: ${ba.pricingTier}`);
    if (ba.programStrength) sections.push(`Program Strength: ${ba.programStrength}`);
    sections.push('');
  }
  
  if (analysis.salesTactics) {
    sections.push('=== SALES TACTICS ===');
    if (toArray(analysis.salesTactics.pitchFocus).length) {
      sections.push('Pitch Focus:');
      toArray(analysis.salesTactics.pitchFocus).forEach((item: string) => sections.push(`  - ${item}`));
    }
    if (toArray(analysis.salesTactics.openingLines).length) {
      sections.push('Opening Lines:');
      toArray(analysis.salesTactics.openingLines).forEach((item: string) => sections.push(`  - ${item}`));
    }
    sections.push('');
  }
  
  if (analysis.strategicQuestions?.length) {
    sections.push('=== STRATEGIC QUESTIONS ===');
    toArray(analysis.strategicQuestions).forEach((q: any) => {
      if (typeof q === 'string') sections.push(`  - ${q}`);
      else if (q.question) sections.push(`  - ${q.question}${q.rationale ? ` (${q.rationale})` : ''}`);
    });
    sections.push('');
  }
  
  if (analysis.opportunityMap) {
    sections.push('=== OPPORTUNITY MAP ===');
    if (toArray(analysis.opportunityMap.menuGaps).length) {
      sections.push('Menu Gaps:');
      toArray(analysis.opportunityMap.menuGaps).forEach((gap: any) => {
        if (typeof gap === 'string') sections.push(`  - ${gap}`);
        else sections.push(`  - ${gap.gap || gap.category || 'Gap'}: ${gap.opportunity || gap.description || ''}`);
      });
    }
    if (toArray(analysis.opportunityMap.whitespace).length) {
      sections.push('Whitespace Opportunities:');
      toArray(analysis.opportunityMap.whitespace).forEach((w: string) => sections.push(`  - ${w}`));
    }
    sections.push('');
  }
  
  if (toArray(analysis.recommendedProducts).length) {
    sections.push('=== RECOMMENDED PRODUCTS ===');
    toArray(analysis.recommendedProducts).forEach((prod: any, idx: number) => {
      sections.push(`${idx + 1}. ${prod.skuName || prod.productName || prod.name || 'Product'}`);
      if (prod.pitch || prod.menuPitch) sections.push(`   Pitch: ${prod.pitch || prod.menuPitch}`);
      if (prod.whyItFits) sections.push(`   Why: ${prod.whyItFits}`);
      if (prod.suggestedPrice) sections.push(`   Price: ${prod.suggestedPrice}`);
    });
    sections.push('');
  }
  
  if (analysis.competitionAnalysis) {
    sections.push('=== COMPETITION ANALYSIS ===');
    const ca = analysis.competitionAnalysis;
    if (ca.currentBrands) {
      sections.push('Current Brands:');
      toArray(ca.currentBrands).forEach((b: string) => sections.push(`  - ${b}`));
    }
    if (ca.displacementTargets) {
      sections.push('Displacement Targets:');
      toArray(ca.displacementTargets).forEach((t: any) => {
        if (typeof t === 'string') sections.push(`  - ${t}`);
        else sections.push(`  - ${t.brand || t.target}: ${t.strategy || ''}`);
      });
    }
    sections.push('');
  }
  
  if (analysis.pourCostAnalysis) {
    sections.push('=== POUR COST ANALYSIS ===');
    const pc = analysis.pourCostAnalysis;
    if (pc.calculations?.length) {
      toArray(pc.calculations).forEach((calc: any) => {
        sections.push(`  ${calc.drink || calc.cocktail}: ${calc.pourCost || calc.cost || 'N/A'}%`);
      });
    }
    if (pc.summary) sections.push(`Summary: ${pc.summary}`);
    sections.push('');
  }
  
  if (toArray(analysis.brandSpotlight).length) {
    sections.push('=== BRAND SPOTLIGHT ===');
    toArray(analysis.brandSpotlight).forEach((brand: any) => {
      sections.push(`Brand: ${brand.brandName || brand.name || 'Brand'}`);
      if (brand.overview) sections.push(`  Overview: ${brand.overview}`);
      if (brand.venueFit) sections.push(`  Venue Fit: ${brand.venueFit}`);
      if (brand.pitchStrategy) sections.push(`  Pitch Strategy: ${brand.pitchStrategy}`);
      sections.push('');
    });
  }
  
  // Use signatureCocktails (new) or fall back to customCocktails (legacy)
  const cocktails = toArray(analysis.signatureCocktails).length > 0 
    ? toArray(analysis.signatureCocktails) 
    : toArray(analysis.customCocktails);
  
  if (cocktails.length > 0) {
    sections.push('=== SIGNATURE COCKTAILS ===');
    sections.push('Master bartender crafted cocktails featuring your portfolio:');
    sections.push('');
    cocktails.forEach((cocktail: any, idx: number) => {
      sections.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      sections.push(`COCKTAIL ${idx + 1}: ${(cocktail.name || 'Signature Cocktail').toUpperCase()}`);
      sections.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      if (cocktail.concept) sections.push(`Concept: ${cocktail.concept}`);
      if (cocktail.glassware) sections.push(`Glassware: ${cocktail.glassware}`);
      sections.push('');
      sections.push('INGREDIENTS:');
      if (cocktail.ingredients && Array.isArray(cocktail.ingredients)) {
        cocktail.ingredients.forEach((ing: string) => sections.push(`  • ${ing}`));
      }
      sections.push('');
      if (cocktail.method) sections.push(`METHOD: ${cocktail.method}`);
      if (cocktail.garnish) sections.push(`GARNISH: ${cocktail.garnish}`);
      sections.push('');
      if (cocktail.flavorProfile) sections.push(`Flavor Profile: ${cocktail.flavorProfile}`);
      if (cocktail.portfolioSpirit) sections.push(`Portfolio Spirit: ${cocktail.portfolioSpirit}`);
      if (cocktail.whyItFits) sections.push(`Why It Fits: ${cocktail.whyItFits}`);
      if (cocktail.suggestedPrice) sections.push(`Suggested Price: ${cocktail.suggestedPrice}`);
      // Legacy support: also include recipe if present (from old customCocktails format)
      if (cocktail.recipe && !cocktail.ingredients) sections.push(`Recipe: ${cocktail.recipe}`);
      sections.push('');
    });
  }
  
  if (toArray(analysis.preMeetingChecklist).length) {
    sections.push('=== PRE-MEETING CHECKLIST ===');
    toArray(analysis.preMeetingChecklist).forEach((item: string) => sections.push(`  [ ] ${item}`));
    sections.push('');
  }
  
  if (analysis.dealStructure) {
    sections.push('=== DEAL STRUCTURE ===');
    const ds = analysis.dealStructure;
    if (ds.openingOffer) sections.push(`Opening Offer: ${ds.openingOffer}`);
    if (ds.targetVolume) sections.push(`Target Volume: ${ds.targetVolume}`);
    sections.push('');
  }
  
  if (analysis.followUpPlan) {
    sections.push('=== FOLLOW-UP PLAN ===');
    if (typeof analysis.followUpPlan === 'string') {
      sections.push(analysis.followUpPlan);
    } else if (analysis.followUpPlan.timeline) {
      sections.push(`Timeline: ${analysis.followUpPlan.timeline}`);
    }
    sections.push('');
  }
  
  if (analysis.shareableSummary) {
    sections.push('=== SHAREABLE SUMMARY ===');
    toArray(analysis.shareableSummary).forEach((item: string) => sections.push(`  - ${item}`));
    sections.push('');
  }
  
  return sections.join('\n');
}
