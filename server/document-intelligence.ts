import { storage } from "./airtable-storage";
import { extractTextFromAttachmentURL, getOpenAIClient } from "./ai";
import type { CompanyDocument, BrandDocument, Brand } from "@shared/schema";

interface DocumentAnalysisResult {
  documentId: string;
  documentName: string;
  analyzedIntelligence: string;
  analysisDate: Date;
  success: boolean;
  error?: string;
}

interface CompanyDocumentWithAnalysisFields extends CompanyDocument {
  addToAnalysis?: boolean;
  analyzedIntelligence?: string | null;
  analysisDate?: Date | null;
}

interface BrandDocumentWithAnalysisFields extends BrandDocument {
  addToAnalysis?: boolean;
  analyzedIntelligence?: string | null;
  analysisDate?: Date | null;
}

const DEBOUNCE_TIMEOUT = 60000;

let companyDocDebounceTimer: NodeJS.Timeout | null = null;
let brandDocDebounceTimer: NodeJS.Timeout | null = null;
let companyDocPendingTrigger = false;
let brandDocPendingTrigger = false;

export function triggerCompanyDocumentAnalysis(): void {
  console.log("[DocIntel] Company document analysis triggered, starting 60s debounce...");
  companyDocPendingTrigger = true;
  
  if (companyDocDebounceTimer) {
    clearTimeout(companyDocDebounceTimer);
  }
  
  companyDocDebounceTimer = setTimeout(async () => {
    if (companyDocPendingTrigger) {
      companyDocPendingTrigger = false;
      console.log("[DocIntel] Debounce complete, processing company documents...");
      await processCompanyDocumentsWithAnalysisFlag();
    }
  }, DEBOUNCE_TIMEOUT);
}

export function triggerBrandDocumentAnalysis(): void {
  console.log("[DocIntel] Brand document analysis triggered, starting 60s debounce...");
  brandDocPendingTrigger = true;
  
  if (brandDocDebounceTimer) {
    clearTimeout(brandDocDebounceTimer);
  }
  
  brandDocDebounceTimer = setTimeout(async () => {
    if (brandDocPendingTrigger) {
      brandDocPendingTrigger = false;
      console.log("[DocIntel] Debounce complete, processing brand documents...");
      await processBrandDocumentsWithAnalysisFlag();
    }
  }, DEBOUNCE_TIMEOUT);
}

async function processCompanyDocumentsWithAnalysisFlag(): Promise<void> {
  try {
    console.log("[DocIntel] Fetching company documents with 'Add to Analysis' checked...");
    const documents = await storage.getCompanyDocumentsForAnalysis();
    
    if (documents.length === 0) {
      console.log("[DocIntel] No company documents marked for analysis");
      return;
    }
    
    console.log(`[DocIntel] Found ${documents.length} company document(s) to analyze`);
    
    for (const doc of documents) {
      try {
        console.log(`[DocIntel] Analyzing company document: ${doc.title} (${doc.id})`);
        const result = await analyzeCompanyDocument(doc);
        
        if (result.success) {
          await storage.updateCompanyDocumentIntelligence(doc.id, {
            analyzedIntelligence: result.analyzedIntelligence,
            analysisDate: result.analysisDate,
            addToAnalysis: false
          });
          console.log(`[DocIntel] ✓ Successfully analyzed: ${doc.title}`);
        } else {
          console.error(`[DocIntel] ✗ Failed to analyze ${doc.title}: ${result.error}`);
          await storage.updateCompanyDocumentIntelligence(doc.id, {
            analyzedIntelligence: `Analysis failed: ${result.error}`,
            analysisDate: new Date(),
            addToAnalysis: false
          });
        }
      } catch (docError: any) {
        console.error(`[DocIntel] Error processing document ${doc.id}:`, docError.message);
      }
    }
    
    console.log("[DocIntel] Company document analysis batch complete");
  } catch (error: any) {
    console.error("[DocIntel] Error in company document analysis:", error.message);
  }
}

async function processBrandDocumentsWithAnalysisFlag(): Promise<void> {
  try {
    console.log("[DocIntel] Fetching brand documents with 'Add to Analysis' checked...");
    const documents = await storage.getBrandDocumentsForAnalysis();
    
    if (documents.length === 0) {
      console.log("[DocIntel] No brand documents marked for analysis");
      return;
    }
    
    console.log(`[DocIntel] Found ${documents.length} brand document(s) to analyze`);
    
    const allBrands = await storage.getAllBrands();
    const brandMap = new Map<string, Brand>();
    allBrands.forEach((b: Brand) => brandMap.set(b.id, b));
    
    for (const doc of documents) {
      try {
        const brand = doc.brandId ? brandMap.get(doc.brandId) : null;
        console.log(`[DocIntel] Analyzing brand document: ${doc.name} (${doc.id}) for brand: ${brand?.name || 'Unknown'}`);
        
        const result = await analyzeBrandDocument(doc, brand);
        
        if (result.success) {
          await storage.updateBrandDocumentIntelligence(doc.id, {
            analyzedIntelligence: result.analyzedIntelligence,
            analysisDate: result.analysisDate,
            addToAnalysis: false
          });
          console.log(`[DocIntel] ✓ Successfully analyzed: ${doc.name}`);
        } else {
          console.error(`[DocIntel] ✗ Failed to analyze ${doc.name}: ${result.error}`);
          await storage.updateBrandDocumentIntelligence(doc.id, {
            analyzedIntelligence: `Analysis failed: ${result.error}`,
            analysisDate: new Date(),
            addToAnalysis: false
          });
        }
      } catch (docError: any) {
        console.error(`[DocIntel] Error processing brand document ${doc.id}:`, docError.message);
      }
    }
    
    console.log("[DocIntel] Brand document analysis batch complete");
  } catch (error: any) {
    console.error("[DocIntel] Error in brand document analysis:", error.message);
  }
}

async function analyzeCompanyDocument(doc: CompanyDocumentWithAnalysisFields): Promise<DocumentAnalysisResult> {
  try {
    if (!doc.documentUrl) {
      return {
        documentId: doc.id,
        documentName: doc.title,
        analyzedIntelligence: "",
        analysisDate: new Date(),
        success: false,
        error: "No document URL available"
      };
    }
    
    console.log(`[DocIntel] Extracting text from: ${doc.documentUrl.substring(0, 80)}...`);
    const extractedText = await extractTextFromAttachmentURL(doc.documentUrl, doc.title || 'document');
    
    if (!extractedText || extractedText.trim().length < 50) {
      return {
        documentId: doc.id,
        documentName: doc.title,
        analyzedIntelligence: "",
        analysisDate: new Date(),
        success: false,
        error: "Could not extract meaningful text from document"
      };
    }
    
    console.log(`[DocIntel] Extracted ${extractedText.length} chars, running AI analysis...`);
    
    const prompt = `You are an expert sales intelligence analyst for a beverage alcohol distributor. Analyze this company document and extract actionable intelligence that sales reps can use during account visits and order processing.

DOCUMENT TITLE: ${doc.title}
DOCUMENT CATEGORY: ${doc.category || 'General'}

DOCUMENT CONTENT:
${extractedText.substring(0, 15000)}

Create a comprehensive intelligence summary. Extract ALL business-critical information:

1. **COMPLETE PRODUCT CATALOG**: For EVERY product mentioned, extract:
   - Brand name
   - Product/SKU name
   - Bottle size (750mL, 1L, etc.)
   - Case pack size (x6, x12, etc.)
   - Wholesale/bottle price
   - Case price
   - Suggested MSRP
   - Calculate margin opportunity where possible
   Format as a scannable table or list.

2. **PRICING TIERS & STRUCTURES**: 
   - Standard pricing vs. volume discounts
   - House bar vs. premium bar options
   - Split case fees
   - Any seasonal or promotional pricing

3. **ORDERING & DELIVERY LOGISTICS**:
   - Minimum order requirements ($ or cases)
   - Delivery schedule by region/county
   - Lead time requirements
   - Re-delivery or late order fees
   - Warehouse pickup options

4. **PAYMENT TERMS & POLICIES**:
   - Accepted payment methods (Zelle, ACH, checks, etc.)
   - Payment contact/account info
   - Credit terms and late payment penalties
   - Return policies and restocking fees
   - Breakage/shortage claim procedures

5. **COMPANY & CONTACT INFORMATION**:
   - Company name and key personnel
   - Phone, email, and addresses
   - Territory coverage
   - Social media handles

6. **BRAND PORTFOLIO OVERVIEW**: 
   - List all brands represented with their origin/category
   - Highlight any exclusive or allocated products
   - Note any brands subject to availability

7. **SELLING POINTS BY BRAND**: For each major brand, note 2-3 key selling points or story elements

8. **ACCOUNT FIT GUIDANCE**: Which account types (fine dining, craft cocktail bars, volume venues, etc.) are best suited for which products?

9. **QUICK REFERENCE CARD**: A compact summary with the most important ordering info (minimums, delivery days, contact, top products)

Format your response with clear headers. Extract EVERY piece of pricing and logistics data - this information is critical for order processing and customer service.`;

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: 'gpt-5.2-pro',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4000,
      temperature: 0.3
    });

    const analyzedIntelligence = response.choices[0].message.content || "";
    
    return {
      documentId: doc.id,
      documentName: doc.title,
      analyzedIntelligence,
      analysisDate: new Date(),
      success: true
    };
  } catch (error: any) {
    return {
      documentId: doc.id,
      documentName: doc.title,
      analyzedIntelligence: "",
      analysisDate: new Date(),
      success: false,
      error: error.message
    };
  }
}

async function analyzeBrandDocument(doc: BrandDocumentWithAnalysisFields, brand: Brand | null | undefined): Promise<DocumentAnalysisResult> {
  try {
    if (!doc.fileUrl) {
      return {
        documentId: doc.id,
        documentName: doc.name,
        analyzedIntelligence: "",
        analysisDate: new Date(),
        success: false,
        error: "No document URL available"
      };
    }
    
    console.log(`[DocIntel] Extracting text from brand doc: ${doc.fileUrl.substring(0, 80)}...`);
    const extractedText = await extractTextFromAttachmentURL(doc.fileUrl, doc.name || 'document');
    
    if (!extractedText || extractedText.trim().length < 50) {
      return {
        documentId: doc.id,
        documentName: doc.name,
        analyzedIntelligence: "",
        analysisDate: new Date(),
        success: false,
        error: "Could not extract meaningful text from document"
      };
    }
    
    console.log(`[DocIntel] Extracted ${extractedText.length} chars from brand doc, running AI analysis...`);
    
    const brandContext = brand ? `
BRAND NAME: ${brand.name}
BRAND CATEGORY: ${brand.category || 'Spirits'}
BRAND ZONES: ${brand.zone?.join(', ') || 'All regions'}` : '';

    const prompt = `You are an expert brand specialist for a beverage alcohol distributor. Analyze this brand document and extract intelligence that empowers sales reps to craft compelling, authentic pitches during account visits.

${brandContext}
DOCUMENT NAME: ${doc.name}
DOCUMENT CATEGORY: ${doc.category || 'General'}
INTENDED USE: ${doc.intendedUse?.join(', ') || 'General'}

DOCUMENT CONTENT:
${extractedText.substring(0, 15000)}

Create a deeply detailed brand intelligence summary. Extract EVERY piece of useful information:

1. **BRAND STORY & PHILOSOPHY**: The heritage, origin story, founder vision, and compelling narrative. Include quotes if available. What makes this brand's creators passionate about their craft?

2. **PRODUCTION METHODS & CRAFTSMANSHIP**: Extract ALL details about how products are made - distillation methods (vacuum distillation, CO2 extraction, enfleurage), aging processes, vineyard details, fermentation techniques, barrel types, unique processes. These details make pitches authentic.

3. **PRODUCT PORTFOLIO WITH SPECS**: For each product, extract:
   - Name, Size, ABV/Alcohol %
   - Sugar content, acidity levels if mentioned
   - Aging details (months, barrel type, % new oak)
   - Production quantities (cases produced)
   - Wholesale/retail pricing if available
   - Awards/ratings with scores and years

4. **TASTING NOTES & FLAVOR PROFILES**: Detailed nose, palate, finish descriptions. Key ingredients/botanicals and their characteristics. What specific flavors should sales reps highlight?

5. **UNIQUE SELLING PROPOSITIONS**: What makes this brand stand out? Certifications (organic, sustainable, Salmon Safe), unique processes, origin exclusivity, founder credentials.

6. **IDEAL ACCOUNT PROFILES**: What types of venues, clientele, and price points are the best fit? Be specific (upscale cocktail bars, farm-to-table restaurants, etc.)

7. **COCKTAIL RECIPES & FOOD PAIRINGS**: Extract EXACT cocktail recipes with measurements. List specific food pairing suggestions. These are invaluable for menu placement discussions.

8. **SALES TALKING POINTS**: 5-7 specific, quotable things a rep should say. Include sensory language and storytelling elements.

9. **AWARDS & ACCOLADES**: List ALL ratings, awards, and press mentions with source, score, and year. These validate quality during pitches.

10. **COMPETITIVE POSITIONING**: How does this brand compare to known alternatives? Where does it sit in the market?

11. **QUICK PITCH (30 SECONDS)**: A polished elevator pitch incorporating the brand's best story elements and key differentiators.

Format your response with clear headers. Be EXHAUSTIVELY detailed - extract every piece of information from the document. Sales reps need these specifics to sound knowledgeable and authentic.`;

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: 'gpt-5.2-pro',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4000,
      temperature: 0.3
    });

    const analyzedIntelligence = response.choices[0].message.content || "";
    
    return {
      documentId: doc.id,
      documentName: doc.name,
      analyzedIntelligence,
      analysisDate: new Date(),
      success: true
    };
  } catch (error: any) {
    return {
      documentId: doc.id,
      documentName: doc.name,
      analyzedIntelligence: "",
      analysisDate: new Date(),
      success: false,
      error: error.message
    };
  }
}

export async function getCompanyIntelligence(companyId: string): Promise<string> {
  try {
    const documents = await storage.getCompanyDocumentsWithIntelligence(companyId);
    
    if (documents.length === 0) {
      return "";
    }
    
    const intelligenceSections: string[] = [];
    
    for (const doc of documents) {
      if (doc.analyzedIntelligence && doc.analyzedIntelligence.trim()) {
        intelligenceSections.push(`
=== ${doc.title} (${doc.category || 'Document'}) ===
${doc.analyzedIntelligence}
`);
      }
    }
    
    if (intelligenceSections.length === 0) {
      return "";
    }
    
    return `
### PRE-ANALYZED COMPANY INTELLIGENCE ###
The following intelligence has been pre-analyzed from company documents:

${intelligenceSections.join('\n')}
### END COMPANY INTELLIGENCE ###
`;
  } catch (error: any) {
    console.error("[DocIntel] Error fetching company intelligence:", error.message);
    return "";
  }
}

export async function getBrandIntelligenceForCompany(companyId: string, brandIds: string[]): Promise<string> {
  try {
    const documents = await storage.getBrandDocumentsWithIntelligence(brandIds);
    
    if (documents.length === 0) {
      return "";
    }
    
    const intelligenceSections: string[] = [];
    
    for (const doc of documents) {
      if (doc.analyzedIntelligence && doc.analyzedIntelligence.trim()) {
        intelligenceSections.push(`
=== ${doc.name} (${doc.brandName || 'Brand Document'}) ===
${doc.analyzedIntelligence}
`);
      }
    }
    
    if (intelligenceSections.length === 0) {
      return "";
    }
    
    return `
### PRE-ANALYZED BRAND INTELLIGENCE ###
The following intelligence has been pre-analyzed from brand documents:

${intelligenceSections.join('\n')}
### END BRAND INTELLIGENCE ###
`;
  } catch (error: any) {
    console.error("[DocIntel] Error fetching brand intelligence:", error.message);
    return "";
  }
}
