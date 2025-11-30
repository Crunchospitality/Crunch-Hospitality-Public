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
// the newest OpenAI model is "gpt-5" which was released August 7, 2025
function getOpenAI(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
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
  territory?: string | null
): Promise<Incentive[]> {
  return storage.getIncentives({
    companyId,
    companyName,
    territory: territory || undefined,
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
  const { account } = ctx;
  
  const prompt = `You are an expert sales intelligence analyst for the hospitality industry. Generate a comprehensive OVERVIEW report for a liquor sales representative visiting this venue.

VENUE DATA:
- Name: ${account.name}
- Address: ${account.formattedAddress || 'Unknown'}
- Type: ${account.type || 'Restaurant/Bar'}
- Website: ${account.website || 'Not available'}
- Instagram: ${account.instagram || 'Not available'}
- Google Rating: ${account.googleRating || 'N/A'} (${account.googleReviewCount || 0} reviews)
- Price Level: ${account.priceLevel ? '$'.repeat(account.priceLevel) : 'Unknown'}
- Business Hours: ${account.businessHours || 'Not available'}
- Google Types: ${account.googleTypes || 'Not available'}

Generate a detailed JSON response with this exact structure:
{
  "venueName": "${account.name}",
  "address": "${account.formattedAddress || ''}",
  "website": "${account.website || null}",
  "venueType": "the primary type of venue (steakhouse, cocktail bar, hotel bar, etc.)",
  "concept": "describe the venue's concept and positioning",
  "cuisine": "primary cuisine type if applicable",
  "priceTier": "price tier description ($, $$, $$$, $$$$)",
  "operatingHours": "summarized hours",
  "keyPeople": {
    "owner": "owner name if known or null",
    "chef": "chef name if known or null",
    "beverageDirector": "beverage director if known or null",
    "barManager": "bar manager if known or null",
    "leadBartender": "lead bartender if known or null"
  },
  "latestNews": ["any recent news or press about the venue"],
  "googleReviews": {
    "rating": ${account.googleRating || null},
    "reviewCount": ${account.googleReviewCount || null},
    "summary": "summary of what guests are saying based on the rating and review count"
  },
  "socialMedia": {
    "instagram": "${account.instagram || null}",
    "recentContent": "describe likely recent social media activity based on venue type"
  },
  "aiSummary": {
    "whoTheyAre": "2-3 sentences on venue identity and concept",
    "whoRunsIt": "who runs the bar/beverage program",
    "knownFor": "what the place is known for",
    "guestFeedback": "what guests are saying",
    "importantContext": "any important news or context",
    "quickTake": "1-2 sentence quick take for the sales rep: 'Here's the story of this place...'"
  }
}

Return ONLY valid JSON, no markdown or explanation.`;

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content || '{}');
}

export async function generateAnalysisReport(ctx: ReportContext): Promise<AnalysisReportContent> {
  const { account, menuText, brands } = ctx;
  
  const brandContext = brands?.length 
    ? `Available brands from distributor: ${brands.map(b => `${b.name} (${b.category || 'General'})`).join(', ')}`
    : '';

  const prompt = `You are an expert beverage menu analyst for the hospitality industry. Analyze this venue's menu and provide deep insights on spirit/category usage, brand usage, pour cost profitability, and opportunities.

VENUE: ${account.name}
VENUE TYPE: ${account.type || 'Restaurant/Bar'}
CONCEPT: ${account.googleTypes || 'General dining/drinking establishment'}

MENU CONTENT:
${menuText || 'No menu text available - analyze based on venue type and concept.'}

${brandContext}

Generate a detailed JSON analysis with this exact structure:
{
  "spiritCategoryUsage": {
    "mostUsed": [
      {"category": "Tequila", "count": 5, "percentage": 25},
      {"category": "Whiskey", "count": 4, "percentage": 20}
    ],
    "leastUsed": [
      {"category": "Mezcal", "count": 1, "percentage": 5}
    ],
    "missingCategories": ["Amaro", "Vermouth", "Rum"]
  },
  "brandUsage": {
    "mostUsedBrands": [
      {"brand": "Tito's", "count": 3},
      {"brand": "Casamigos", "count": 2}
    ],
    "overRelianceWarnings": ["Heavy reliance on Tito's for vodka cocktails", "Limited tequila variety"]
  },
  "pourCostProfitability": {
    "topProfitable": [
      {
        "cocktailName": "House Margarita",
        "price": 14,
        "pourCostPercent": 18,
        "explanation": "High margin due to house-made mix and efficient spirit usage"
      }
    ],
    "leastProfitable": [
      {
        "cocktailName": "Premium Old Fashioned",
        "price": 16,
        "pourCostPercent": 32,
        "explanation": "Premium whiskey and heavy pour drives cost up"
      }
    ]
  },
  "opportunities": {
    "marginImprovements": ["Switch to house-made syrups", "Optimize spirit selection in well drinks"],
    "menuSimplifications": ["Consolidate similar cocktails", "Reduce SKU count in backbar"],
    "brandSubstitutions": [
      {"current": "Premium Brand X", "suggested": "Quality Alternative Y", "reason": "Similar profile at 20% lower cost"}
    ]
  }
}

Provide realistic analysis based on the venue type even if menu details are limited. Return ONLY valid JSON.`;

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content || '{}');
}

export async function generateTacticsReport(ctx: ReportContext): Promise<TacticsReportContent> {
  const { account, brands, previousReports, company } = ctx;
  
  const overviewReport = previousReports?.overview as OverviewReportContent | undefined;
  const analysisReport = previousReports?.analysis as AnalysisReportContent | undefined;
  
  const narrowedBrands = brands || [];
  const brandList = narrowedBrands.map(b => ({
    name: b.name,
    category: b.category,
    paidIntensity: b.paidIntensity,
  }));

  const prompt = `You are an expert liquor sales strategist. Create a concrete TACTICS report that converts venue analysis into a sales plan using the distributor's brands.

VENUE: ${account.name}
TYPE: ${overviewReport?.venueType || account.type || 'Restaurant/Bar'}
CONCEPT: ${overviewReport?.concept || 'General establishment'}
KNOWN FOR: ${overviewReport?.aiSummary?.knownFor || 'Quality food and drinks'}

ANALYSIS INSIGHTS:
- Most Used Categories: ${JSON.stringify(analysisReport?.spiritCategoryUsage?.mostUsed || [])}
- Missing Categories: ${JSON.stringify(analysisReport?.spiritCategoryUsage?.missingCategories || [])}
- Over-Reliance: ${JSON.stringify(analysisReport?.brandUsage?.overRelianceWarnings || [])}
- Opportunities: ${JSON.stringify(analysisReport?.opportunities || {})}

AVAILABLE BRANDS FROM DISTRIBUTOR (prioritized):
${JSON.stringify(brandList, null, 2)}

IMPORTANT RULES:
- Only recommend products from the distributor's brand list above
- Prioritize brands with higher paidIntensity
- Tie recommendations to venue concept and current gaps

Generate a detailed JSON tactics report:
{
  "recommendedProducts": [
    {
      "productName": "Specific SKU/Product Name",
      "brand": "Brand Name",
      "whyItFits": "Why this product fits the venue's concept and needs",
      "cocktailPlugins": ["Cocktail 1 it can be used in", "Cocktail 2"],
      "replacesProduct": "Current product it could replace or null"
    }
  ],
  "bestSubstitutions": [
    {
      "currentProduct": "What they're currently using",
      "suggestedProduct": "Our alternative",
      "conceptFit": "How it fits their concept",
      "flavorProfile": "Why the flavor works",
      "marginBenefit": "How it improves their margins"
    }
  ],
  "storytellingPositioning": [
    {
      "brandName": "Brand Name",
      "storyBlurb": "2-3 sentence story the rep can tell about this brand",
      "keyTalkingPoints": ["Point 1", "Point 2", "Point 3"]
    }
  ]
}

Provide 3-10 recommended products, 2-5 substitutions, and 2-4 brand stories. Return ONLY valid JSON.`;

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.7,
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
  "ideasToOffer": [
    {"category": "Brand Events", "idea": "Propose a brand-sponsored takeover night", "details": "Specific event concept tied to venue's concept and our brands"},
    {"category": "New Cocktails", "idea": "Suggest 1-3 new cocktails using our brands", "details": "Specific cocktail concepts that fit their menu style"},
    {"category": "Staff Training", "idea": "Offer a tasting/education session", "details": "What brands and topics we'd cover"},
    {"category": "Cost Optimization", "idea": "Menu cost optimization using our substitutions", "details": "How switching to our brands can improve their margins"},
    {"category": "Seasonal Specials", "idea": "Seasonal menu concepts to test", "details": "Specific seasonal ideas using our products"},
    {"category": "Social Support", "idea": "Content and social media collaboration", "details": "What kind of content support we can provide"}
  ]
}

Include 5-8 questions and 4-6 concrete ideas to offer. Return ONLY valid JSON.`;

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content || '{}');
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

  const overviewReport = previousReports?.overview as OverviewReportContent | undefined;
  
  const topBrands = paidBrands.slice(0, 3);
  const brandIncentives = incentives?.filter(i => {
    const brandIds = topBrands.map(b => b.id);
    return i.brandId && brandIds.includes(i.brandId) && i.active;
  }) || [];

  const prompt = `You are a brand marketing specialist. Create a BRAND SPOTLIGHT report featuring paid priority brands for this venue.

VENUE: ${account.name}
TYPE: ${overviewReport?.venueType || account.type || 'Restaurant/Bar'}
CONCEPT: ${overviewReport?.concept || 'General establishment'}

TOP PAID BRANDS TO FEATURE (sorted by Paid Intensity):
${topBrands.map(b => `- ${b.name} (Category: ${b.category || 'General'}, Paid Intensity: ${b.paidIntensity}%)`).join('\n')}

ACTIVE INCENTIVES FOR THESE BRANDS:
${brandIncentives.map(i => `- ${i.name}: ${i.description || 'Active incentive'} (Valid: ${i.startDate ? new Date(i.startDate).toLocaleDateString() : 'Now'} - ${i.endDate ? new Date(i.endDate).toLocaleDateString() : 'Ongoing'})`).join('\n') || 'None currently'}

Generate a JSON brand spotlight report:
{
  "hasPaidBrands": true,
  "featuredBrands": [
    {
      "brandName": "Brand Name",
      "paidIntensity": 85,
      "portfolio": [
        {
          "skuName": "Specific Product/SKU",
          "application": "How this SKU applies to this specific venue",
          "cocktailStyles": ["Cocktail styles it works in"],
          "conceptFit": "Why it fits this venue's concept and guest profile"
        }
      ]
    }
  ],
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

For each brand, include 2-4 SKUs with specific applications for this venue. Return ONLY valid JSON.`;

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content;
  return JSON.parse(content || '{}');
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
  const incentives = await getValidIncentives(companyId, companyName, account.zone);
  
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
      const report = await generateReport(visitId, accountId, reportType, companyId, userId);
      reports.push(report);
    } catch (error: any) {
      console.error(`Error generating ${reportType} report:`, error);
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
  
  return reports;
}
