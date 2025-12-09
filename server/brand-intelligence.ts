import OpenAI from 'openai';
import { storage } from './airtable-storage';
import type { Brand, BrandDocument, BrandIntelligence, InsertBrandIntelligence } from '@shared/schema';

let openaiClient: OpenAI | null = null;

// Using Replit's AI Integrations service for OpenAI-compatible API access
function getOpenAI(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
    });
  }
  return openaiClient;
}

export interface BrandIntelligenceResult {
  brandId: string;
  brandName: string;
  success: boolean;
  error?: string;
  intelligence?: BrandIntelligence;
}

export interface GenerateBrandIntelligenceOptions {
  companyId: string;
  brandIds?: string[];
  forceRegenerate?: boolean;
}

export async function generateBrandIntelligenceForCompany(
  options: GenerateBrandIntelligenceOptions
): Promise<BrandIntelligenceResult[]> {
  const { companyId, brandIds, forceRegenerate = false } = options;
  const results: BrandIntelligenceResult[] = [];
  
  console.log(`[Brand Intelligence] Starting generation for company ${companyId}`);
  
  const allBrands = await storage.getAllBrandsByCompany(companyId);
  console.log(`[Brand Intelligence] Found ${allBrands.length} brands for company`);
  
  const brandsToProcess = brandIds 
    ? allBrands.filter(b => brandIds.includes(b.id))
    : allBrands;
  
  console.log(`[Brand Intelligence] Processing ${brandsToProcess.length} brands`);
  
  for (const brand of brandsToProcess) {
    try {
      if (!forceRegenerate) {
        const existing = await storage.getBrandIntelligence(brand.id, companyId);
        if (existing) {
          console.log(`[Brand Intelligence] Skipping ${brand.name} - already has intelligence`);
          results.push({
            brandId: brand.id,
            brandName: brand.name,
            success: true,
            intelligence: existing,
          });
          continue;
        }
      }
      
      console.log(`[Brand Intelligence] Generating for ${brand.name}...`);
      const intelligence = await generateBrandIntelligence(brand, companyId);
      
      const saved = await storage.saveBrandIntelligence(intelligence);
      
      results.push({
        brandId: brand.id,
        brandName: brand.name,
        success: true,
        intelligence: saved,
      });
      
      console.log(`[Brand Intelligence] ✓ Generated for ${brand.name}`);
      
    } catch (error: any) {
      console.error(`[Brand Intelligence] Error for ${brand.name}:`, error.message);
      results.push({
        brandId: brand.id,
        brandName: brand.name,
        success: false,
        error: error.message,
      });
    }
  }
  
  return results;
}

async function generateBrandIntelligence(
  brand: Brand,
  companyId: string
): Promise<InsertBrandIntelligence> {
  const brandDocs = await storage.getBrandDocumentsByBrandId(brand.id);
  console.log(`[Brand Intelligence] Found ${brandDocs.length} documents for ${brand.name}`);
  
  const docContext = brandDocs.map(doc => ({
    name: doc.name,
    category: doc.category,
    notes: doc.notes,
  }));
  
  const trainingDocsContext = brand.brandTrainingDocs?.map(d => d.filename).join(', ') || 'None';
  
  const prompt = `You are a brand intelligence analyst for the spirits and beverage industry. Analyze the following brand information and generate comprehensive brand intelligence that sales representatives can use to tell compelling stories and make effective sales pitches.

BRAND: ${brand.name}
CATEGORY: ${brand.category || 'Unknown'}
WEBSITE: ${brand.website || 'Not available'}
INSTAGRAM: ${brand.instagram || 'Not available'}

AVAILABLE BRAND DOCUMENTS:
${JSON.stringify(docContext, null, 2)}

TRAINING DOCUMENTS: ${trainingDocsContext}

Based on all available information about this brand (and your knowledge of the brand if it's a well-known spirits brand), generate comprehensive brand intelligence.

IMPORTANT RULES:
1. If you know factual information about this brand (ownership, founding, production), use it
2. If information is not available and you cannot verify it, say "Information not available" rather than fabricating
3. Focus on information that helps sales reps tell compelling stories and make effective pitches
4. Be specific about production methods, ingredients, and differentiators when known

Generate a JSON response with the following structure:
{
  "brandStory": "A compelling 2-3 paragraph brand story covering heritage, founding, and philosophy",
  "ownership": "Who owns the brand - parent company, distillery, or independent. Include acquisition history if relevant",
  "countryOfOrigin": "Country where the brand originates",
  "foundedYear": "Year the brand was founded or first produced",
  "founder": "Name of founder(s) if known",
  "productionMethod": "How the product is made - distillation method, aging process, special techniques",
  "keyIngredients": "Special ingredients, sourcing, or terroir that makes this product unique",
  "qualityDifferentiators": ["Array of 3-5 key quality differentiators that set this brand apart"],
  "heroProducts": [
    {
      "name": "Product/SKU name",
      "description": "Brief description",
      "abv": "ABV percentage",
      "size": "Bottle size",
      "tastingNotes": "Flavor profile and tasting notes",
      "bestFor": "Best uses - cocktails, sipping, specific drinks"
    }
  ],
  "talkingPoints": ["Array of 5-8 key sales talking points for reps to use"],
  "targetAccountTypes": ["Array of ideal account types - fine dining, sports bar, craft cocktail bar, etc."],
  "pricePositioning": "Premium/Super-premium/Ultra-premium/Value/Mid-tier",
  "competitiveAdvantage": "Why choose this brand over competitors in the same category",
  "signatureCocktails": ["Array of 3-5 signature cocktail suggestions featuring this brand"],
  "foodPairings": ["Array of food pairing recommendations"]
}

Respond with ONLY the JSON object, no additional text.`;

  const response = await getOpenAI().chat.completions.create({
    model: 'gpt-5',
    messages: [
      { role: 'system', content: 'You are a brand intelligence analyst specializing in spirits and beverages. Provide accurate, sales-focused brand intelligence.' },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.7,
    max_tokens: 3000,
  });

  const content = response.choices[0]?.message?.content || '{}';
  let parsed: any;
  
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    console.error(`[Brand Intelligence] Failed to parse AI response for ${brand.name}`);
    throw new Error('Failed to parse AI response');
  }

  const intelligence: InsertBrandIntelligence = {
    brandId: brand.id,
    brandName: brand.name,
    companyId,
    brandStory: parsed.brandStory || `${brand.name} is a ${brand.category || 'spirits'} brand.`,
    ownership: parsed.ownership || 'Information not available',
    countryOfOrigin: parsed.countryOfOrigin || null,
    foundedYear: parsed.foundedYear || null,
    founder: parsed.founder || null,
    productionMethod: parsed.productionMethod || null,
    keyIngredients: parsed.keyIngredients || null,
    qualityDifferentiators: Array.isArray(parsed.qualityDifferentiators) ? parsed.qualityDifferentiators : [],
    heroProducts: Array.isArray(parsed.heroProducts) ? parsed.heroProducts.map((p: any) => ({
      name: p.name || brand.name,
      description: p.description || '',
      abv: p.abv || null,
      size: p.size || null,
      tastingNotes: p.tastingNotes || null,
      bestFor: p.bestFor || 'General use',
    })) : [],
    talkingPoints: Array.isArray(parsed.talkingPoints) ? parsed.talkingPoints : [],
    targetAccountTypes: Array.isArray(parsed.targetAccountTypes) ? parsed.targetAccountTypes : [],
    pricePositioning: parsed.pricePositioning || null,
    competitiveAdvantage: parsed.competitiveAdvantage || null,
    signatureCocktails: Array.isArray(parsed.signatureCocktails) ? parsed.signatureCocktails : [],
    foodPairings: Array.isArray(parsed.foodPairings) ? parsed.foodPairings : [],
    sourceDocuments: brandDocs.map(d => d.id),
  };

  return intelligence;
}

export async function getBrandIntelligenceContext(
  companyId: string,
  brandIds: string[]
): Promise<string> {
  const intelligence = await storage.getBrandIntelligenceForCompany(companyId);
  
  const relevantIntel = intelligence.filter(i => brandIds.includes(i.brandId));
  
  if (relevantIntel.length === 0) {
    return '';
  }
  
  const context = relevantIntel.map(intel => {
    const heroProductsList = intel.heroProducts
      .slice(0, 3)
      .map(p => `  - ${p.name}: ${p.description} (Best for: ${p.bestFor})`)
      .join('\n');
    
    const talkingPointsList = intel.talkingPoints
      .slice(0, 5)
      .map(p => `  - ${p}`)
      .join('\n');
    
    return `
=== ${intel.brandName} ===
BRAND STORY: ${intel.brandStory}

OWNERSHIP: ${intel.ownership}
ORIGIN: ${intel.countryOfOrigin || 'N/A'} | FOUNDED: ${intel.foundedYear || 'N/A'} | FOUNDER: ${intel.founder || 'N/A'}

PRODUCTION: ${intel.productionMethod || 'N/A'}
KEY INGREDIENTS: ${intel.keyIngredients || 'N/A'}

QUALITY DIFFERENTIATORS:
${intel.qualityDifferentiators.map(d => `  - ${d}`).join('\n')}

HERO PRODUCTS:
${heroProductsList}

SALES TALKING POINTS:
${talkingPointsList}

TARGET ACCOUNTS: ${intel.targetAccountTypes.join(', ')}
PRICE POSITIONING: ${intel.pricePositioning || 'N/A'}
COMPETITIVE ADVANTAGE: ${intel.competitiveAdvantage || 'N/A'}

SIGNATURE COCKTAILS: ${intel.signatureCocktails.slice(0, 3).join(', ')}
FOOD PAIRINGS: ${intel.foodPairings.slice(0, 3).join(', ')}
`;
  }).join('\n\n');
  
  return `
=============================================================================
BRAND INTELLIGENCE LIBRARY
Use this verified brand information to craft compelling, accurate recommendations
=============================================================================
${context}
=============================================================================
`;
}
