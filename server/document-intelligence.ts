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
    
    const prompt = `You are an expert sales intelligence analyst for a beverage alcohol distributor. Analyze this company document and extract actionable intelligence that sales reps can use during account visits.

DOCUMENT TITLE: ${doc.title}
DOCUMENT CATEGORY: ${doc.category || 'General'}

DOCUMENT CONTENT:
${extractedText.substring(0, 15000)}

Create a structured intelligence summary that includes:

1. **KEY PRODUCTS & BRANDS**: List all products, brands, and SKUs mentioned with their key details (size, ABV, pricing if available)

2. **SELLING POINTS**: Extract compelling selling points, unique value propositions, and competitive advantages

3. **TARGET ACCOUNTS**: What types of accounts or venues would benefit most from these products?

4. **PRICING INTELLIGENCE**: Any wholesale prices, case deals, or margin information

5. **TALKING POINTS**: 3-5 conversation starters or objection handlers based on this document

6. **INCENTIVES & PROGRAMS**: Any special programs, incentives, or promotions mentioned

7. **QUICK REFERENCE**: A 2-3 sentence summary a sales rep could use immediately

Format your response as clear, scannable sections. Be specific and actionable. Do not fabricate information not present in the document.`;

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2000,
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

    const prompt = `You are an expert brand specialist for a beverage alcohol distributor. Analyze this brand document and extract intelligence that empowers sales reps to sell this brand effectively.

${brandContext}
DOCUMENT NAME: ${doc.name}
DOCUMENT CATEGORY: ${doc.category || 'General'}
INTENDED USE: ${doc.intendedUse?.join(', ') || 'General'}

DOCUMENT CONTENT:
${extractedText.substring(0, 15000)}

Create a structured brand intelligence summary:

1. **BRAND STORY**: The heritage, origin, and compelling narrative of this brand (2-3 sentences)

2. **PRODUCT PORTFOLIO**: List SKUs, sizes, ABVs, and suggested retail/wholesale prices

3. **UNIQUE SELLING PROPOSITIONS**: What makes this brand stand out from competitors?

4. **IDEAL ACCOUNT PROFILES**: What types of venues and clientele are the best fit?

5. **MENU/COCKTAIL APPLICATIONS**: Signature serves, cocktail recipes, or food pairings

6. **SALES TALKING POINTS**: 5 specific things a rep should say when presenting this brand

7. **OBJECTION HANDLERS**: Common pushbacks and how to address them

8. **COMPETITIVE POSITIONING**: How does this brand compare to alternatives?

9. **INCENTIVES & PROGRAMS**: Any current promotions, spiffs, or support programs

10. **QUICK PITCH**: A 30-second elevator pitch for this brand

Format your response as clear, scannable sections. Be specific and actionable. Only include information present in the document.`;

    const openai = getOpenAIClient();
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2500,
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
