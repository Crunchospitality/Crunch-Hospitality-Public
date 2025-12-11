import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./airtable-storage";
import multer from "multer";
import path from "path";
import fs from "fs";
import { analyzeMenusAndGeneratePitch, extractTextFromFile, extractTextFromAttachmentURL, correctAccountName, generateDataCollectionInsights, generateBrandFeedbackDescription, generateStage1Overview, generateStage2Tactics, generateStage3Analysis, generateStage4WineDeepDive, generateStage5Prep, generateStage6BrandSpotlight, generateStage4PrepAndBrands, combineStageResults, StageOptions, Stage4WineResult, Stage5PrepResult, Stage6BrandSpotlightResult, computeSeasonalContext } from "./ai";
import {
  insertAccountSchema,
  insertCompanyDocumentSchema,
  insertVisitSchema,
  insertBugReportSchema,
  type Visit,
} from "@shared/schema";
import { checkCredits, trackReportGenerated } from "./usage-tracking";
import { ObjectStorageService } from "./objectStorage";
import { generateInitialReportHTML, generateActionReportHTML, generateActionReportTextContent, generateIntelligenceReportHTML, generateCombinedBarscanReportHTML } from "./reportGenerator";
import { buildAccountHistoryContext, type AccountHistoryContext } from "./account-history";
import { generateIntelligenceReport, generateWineIntelligenceReport, type IntelligenceReportInput } from "./ai";
import { buildStructuredMenu, generateMenuDiff, parsePriceListText, enrichBrandsWithPricing, type ApprovedBrand } from "./menu-intelligence";

const objectStorage = new ObjectStorageService();

const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Extract pricing information from company documents (generic, no hardcoded brands)
// Brand validation is now handled by the APPROVED BRANDS LIST in AI prompt
function extractProductsFromText(text: string): string {
  // Look for price-related data in the document
  const lines = text.split('\n');
  const priceLines: string[] = [];
  
  for (const line of lines) {
    const trimmed = line.trim();
    // Look for lines with pricing indicators (dollar signs, mL volumes)
    if (trimmed.includes('$') || /\d+\s*mL/i.test(trimmed)) {
      // Skip header lines
      if (!trimmed.includes('PRICE') && !trimmed.includes('SIZE') && !trimmed.includes('BRAND')) {
        priceLines.push(trimmed);
      }
    }
  }
  
  if (priceLines.length > 0) {
    return `COMPANY PRICING DATA:\n${priceLines.slice(0, 100).join('\n')}`;
  }
  
  // If no structured pricing found, just note that documents are available
  return "Note: Company documents are included for reference. The AI must only recommend brands from the APPROVED BRANDS LIST.";
}

// Generate Report Content - full human-readable text of the BARSCAN report
// Used for archiving in Airtable "Report Content" field
function generateReportContentText(analysis: any, accountName: string): string {
  const sections: string[] = [];
  
  // Helper to safely convert value to array for iteration
  const toArray = (val: any): any[] => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') return [val];
    return [];
  };
  
  sections.push(`BARSCAN REPORT: ${accountName}`);
  sections.push(`Generated: ${new Date().toISOString()}`);
  sections.push('');
  
  // Account Overview
  if (analysis.accountSnapshot) {
    sections.push('=== ACCOUNT SNAPSHOT ===');
    sections.push(analysis.accountSnapshot);
    sections.push('');
  }
  
  // Venue Details
  if (analysis.aboutAccount) {
    sections.push('=== VENUE DETAILS ===');
    sections.push(`Type: ${analysis.aboutAccount.venueType || 'N/A'}`);
    sections.push(`Concept: ${analysis.aboutAccount.conceptCuisine || 'N/A'}`);
    sections.push(`Clientele: ${analysis.aboutAccount.clienteleType || 'N/A'}`);
    sections.push(`Price Tier: ${analysis.aboutAccount.priceTier || 'N/A'}`);
    sections.push('');
  }
  
  // Menu Style
  if (analysis.menuStyle) {
    sections.push('=== MENU STYLE ===');
    if (typeof analysis.menuStyle === 'string') {
      sections.push(analysis.menuStyle);
    } else if (typeof analysis.menuStyle === 'object') {
      if (analysis.menuStyle.classification) sections.push(`Classification: ${analysis.menuStyle.classification}`);
      if (analysis.menuStyle.justification) sections.push(`Justification: ${analysis.menuStyle.justification}`);
      if (analysis.menuStyle.description) sections.push(analysis.menuStyle.description);
    }
    sections.push('');
  }
  
  // Beverage Analysis (Stage 1 returns currentBeverageAnalysis)
  const ba = analysis.beverageAnalysis || analysis.currentBeverageAnalysis;
  if (ba) {
    sections.push('=== BEVERAGE ANALYSIS ===');
    if (ba.spiritCategories) {
      sections.push('Spirit Categories:');
      toArray(ba.spiritCategories).forEach((cat: string) => sections.push(`  - ${cat}`));
    }
    if (ba.spiritsAssessment) sections.push(`Spirits: ${ba.spiritsAssessment}`);
    if (ba.cocktailStyle || ba.cocktailProgram) sections.push(`Cocktail Style: ${ba.cocktailStyle || ba.cocktailProgram}`);
    if (ba.pricingTier) sections.push(`Pricing Tier: ${ba.pricingTier}`);
    if (ba.programStrength) sections.push(`Program Strength: ${ba.programStrength}`);
    if (ba.wineProgram) sections.push(`Wine: ${ba.wineProgram}`);
    if (ba.beerSelection) sections.push(`Beer: ${ba.beerSelection}`);
    sections.push('');
  }
  
  // Sales Tactics
  if (analysis.salesTactics) {
    sections.push('=== SALES TACTICS ===');
    if (analysis.salesTactics.openingLine) {
      sections.push(`Opening Line: ${analysis.salesTactics.openingLine}`);
    }
    if (toArray(analysis.salesTactics.pitchFocus).length) {
      sections.push('Pitch Focus:');
      toArray(analysis.salesTactics.pitchFocus).forEach((item: string) => sections.push(`  - ${item}`));
    }
    const sampleLines = analysis.salesTactics.sampleLines || analysis.salesTactics.openingLines;
    if (toArray(sampleLines).length) {
      sections.push('Sample Lines:');
      toArray(sampleLines).forEach((item: string) => sections.push(`  - ${item}`));
    }
    sections.push('');
  }
  
  // Strategic Questions
  if (analysis.strategicQuestions?.length) {
    sections.push('=== STRATEGIC QUESTIONS ===');
    toArray(analysis.strategicQuestions).forEach((q: any) => {
      if (typeof q === 'string') sections.push(`  • ${q}`);
      else if (q.question) sections.push(`  • ${q.question}${q.rationale ? ` (${q.rationale})` : ''}`);
    });
    sections.push('');
  }
  
  // Opportunity Map (handles Stage 3 array format and legacy object format)
  if (analysis.opportunityMap) {
    sections.push('=== OPPORTUNITY MAP ===');
    if (Array.isArray(analysis.opportunityMap)) {
      analysis.opportunityMap.forEach((item: any) => {
        sections.push(`  ${item.cocktailName || item.name || 'Opportunity'}:`);
        if (item.currentSpirit) sections.push(`    Current: ${item.currentSpirit}`);
        if (item.suggestedProduct) sections.push(`    Suggested: ${item.suggestedProduct}`);
        if (item.rationale) sections.push(`    ${item.rationale}`);
      });
    } else {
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
    }
    sections.push('');
  }
  
  // Recommended Products (handles Stage 3 ProductFocus format)
  if (toArray(analysis.recommendedProducts).length) {
    sections.push('=== RECOMMENDED PRODUCTS ===');
    toArray(analysis.recommendedProducts).forEach((prod: any, idx: number) => {
      sections.push(`${idx + 1}. ${prod.skuName || prod.productName || prod.name || 'Product'}`);
      if (prod.description) sections.push(`   Description: ${prod.description}`);
      if (prod.bestUseCase || prod.whyItFits) sections.push(`   Best Use: ${prod.bestUseCase || prod.whyItFits}`);
      if (prod.talkingAngle) sections.push(`   Talking Angle: ${prod.talkingAngle}`);
      if (prod.pitch || prod.menuPitch) sections.push(`   Pitch: ${prod.pitch || prod.menuPitch}`);
      if (prod.suggestedPrice) sections.push(`   Price: ${prod.suggestedPrice}`);
    });
    sections.push('');
  }
  
  // Competition Analysis (handles Stage 3 topCompetitors format)
  if (analysis.competitionAnalysis) {
    sections.push('=== COMPETITION ANALYSIS ===');
    const ca = analysis.competitionAnalysis;
    if (ca.topCompetitors && ca.topCompetitors.length > 0) {
      sections.push('Top Competitors:');
      toArray(ca.topCompetitors).forEach((c: any) => {
        sections.push(`  - ${c.brandName || c.brand || c} (${c.category || 'N/A'})`);
        if (c.ourSubstitute) sections.push(`    Our Substitute: ${c.ourSubstitute}`);
        if (c.substitutionRationale) sections.push(`    Rationale: ${c.substitutionRationale}`);
      });
    }
    if (ca.costComparison) {
      sections.push(`Cost Comparison: ${ca.costComparison}`);
    }
    if (ca.currentBrands && !ca.topCompetitors) {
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
  
  // Pour Cost Analysis (handles Stage 3 format with targetBenchmark and cocktails)
  if (analysis.pourCostAnalysis) {
    sections.push('=== POUR COST ANALYSIS ===');
    const pc = analysis.pourCostAnalysis;
    if (pc.targetBenchmark) sections.push(`Target Benchmark: ${pc.targetBenchmark}`);
    if (pc.cocktails?.length) {
      sections.push('Cocktail Pour Costs:');
      toArray(pc.cocktails).forEach((c: any) => {
        sections.push(`  ${c.cocktailName || c.name}: ${c.estimatedPourCost || c.pourCost || 'N/A'}`);
        if (c.menuPrice) sections.push(`    Menu Price: ${c.menuPrice}`);
        if (c.estimatedCost) sections.push(`    Est. Cost: ${c.estimatedCost}`);
        if (c.profitabilityTag) sections.push(`    Status: ${c.profitabilityTag}`);
      });
    }
    if (pc.overallNotes) sections.push(`Notes: ${pc.overallNotes}`);
    if (pc.calculations?.length) {
      toArray(pc.calculations).forEach((calc: any) => {
        sections.push(`  ${calc.drink || calc.cocktail}: ${calc.pourCost || calc.cost || 'N/A'}%`);
      });
    }
    if (pc.summary) sections.push(`Summary: ${pc.summary}`);
    sections.push('');
  }
  
  // Brand Spotlight
  if (toArray(analysis.brandSpotlight).length) {
    sections.push('=== BRAND SPOTLIGHT ===');
    toArray(analysis.brandSpotlight).forEach((brand: any) => {
      sections.push(`Brand: ${brand.brandName || brand.name || 'Brand'}`);
      if (brand.overview) sections.push(`  Overview: ${brand.overview}`);
      if (brand.venueFit) sections.push(`  Venue Fit: ${brand.venueFit}`);
      if (brand.pitchStrategy) sections.push(`  Pitch Strategy: ${brand.pitchStrategy}`);
      if (brand.keyProducts?.length) {
        sections.push('  Key Products:');
        toArray(brand.keyProducts).forEach((p: any) => {
          if (typeof p === 'string') sections.push(`    - ${p}`);
          else sections.push(`    - ${p.name || p.sku}: ${p.price || ''}`);
        });
      }
      sections.push('');
    });
  }
  
  // Custom Cocktails
  if (toArray(analysis.customCocktails).length) {
    sections.push('=== CUSTOM COCKTAIL SUGGESTIONS ===');
    toArray(analysis.customCocktails).forEach((cocktail: any) => {
      sections.push(`  ${cocktail.name || 'Cocktail'}:`);
      if (cocktail.recipe) sections.push(`    Recipe: ${cocktail.recipe}`);
      if (cocktail.inspiration) sections.push(`    Inspiration: ${cocktail.inspiration}`);
    });
    sections.push('');
  }
  
  // Incentives
  if (toArray(analysis.incentives).length) {
    sections.push('=== ACTIVE INCENTIVES ===');
    toArray(analysis.incentives).forEach((inc: any) => {
      if (typeof inc === 'string') sections.push(`  - ${inc}`);
      else sections.push(`  - ${inc.name || inc.title}: ${inc.description || inc.details || ''}`);
    });
    sections.push('');
  }
  
  // Pre-Meeting Checklist
  if (toArray(analysis.preMeetingChecklist).length) {
    sections.push('=== PRE-MEETING CHECKLIST ===');
    toArray(analysis.preMeetingChecklist).forEach((item: string) => sections.push(`  [ ] ${item}`));
    sections.push('');
  }
  
  // Deal Structure
  if (analysis.dealStructure) {
    sections.push('=== DEAL STRUCTURE ===');
    const ds = analysis.dealStructure;
    if (ds.openingOffer) sections.push(`Opening Offer: ${ds.openingOffer}`);
    if (ds.targetVolume) sections.push(`Target Volume: ${ds.targetVolume}`);
    if (ds.discountTiers?.length) {
      sections.push('Discount Tiers:');
      toArray(ds.discountTiers).forEach((tier: string) => sections.push(`  - ${tier}`));
    }
    sections.push('');
  }
  
  // Follow-Up Plan
  if (analysis.followUpPlan) {
    sections.push('=== FOLLOW-UP PLAN ===');
    if (typeof analysis.followUpPlan === 'string') {
      sections.push(analysis.followUpPlan);
    } else {
      if (analysis.followUpPlan.timeline) sections.push(`Timeline: ${analysis.followUpPlan.timeline}`);
      if (analysis.followUpPlan.actions?.length) {
        toArray(analysis.followUpPlan.actions).forEach((a: string) => sections.push(`  - ${a}`));
      }
    }
    sections.push('');
  }
  
  // Shareable Summary
  if (analysis.shareableSummary) {
    sections.push('=== SHAREABLE SUMMARY ===');
    toArray(analysis.shareableSummary).forEach((item: string) => sections.push(`• ${item}`));
    sections.push('');
  }
  
  return sections.join('\n');
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
});

// Helper function to fetch full analysis from object storage when stored there
// Large analyses are stored in object storage with only a lightweight reference in Airtable
async function fetchFullAnalysisIfStored(
  currentAnalysis: any,
  visitId: string
): Promise<any> {
  // Check if full analysis is stored in object storage
  if (currentAnalysis._storageKey) {
    console.log(`[BARSCAN] Fetching full analysis from object storage: ${currentAnalysis._storageKey}`);
    try {
      const { ObjectStorageService } = await import('./objectStorage');
      const objectStorage = new ObjectStorageService();
      // Strip /objects/ prefix if present - downloadAsBytes expects the raw path
      let storageKey = currentAnalysis._storageKey;
      if (storageKey.startsWith('/objects/')) {
        storageKey = storageKey.substring('/objects/'.length);
      }
      const fullData = await objectStorage.downloadAsBytes(storageKey);
      if (fullData) {
        const fullAnalysis = JSON.parse(fullData.toString('utf-8'));
        console.log(`[BARSCAN] Retrieved full analysis: menuText=${fullAnalysis.menuText?.length || 0} chars, stageContext.menuText=${fullAnalysis._stageContext?.menuText?.length || 0} chars`);
        return fullAnalysis;
      }
    } catch (error) {
      console.error(`[BARSCAN] Failed to fetch full analysis from object storage:`, error);
    }
  }
  return currentAnalysis;
}

// Helper function to ensure menuText is available, either from stageContext or by re-extracting
async function ensureMenuText(
  stageContext: any,
  currentAnalysis: any,
  visit: any
): Promise<string | null> {
  // Try stageContext first
  let menuText = stageContext?.menuText || currentAnalysis?.menuText;
  
  if (menuText && menuText.length > 0) {
    console.log(`[BARSCAN] Found menuText in stageContext: ${menuText.length} chars`);
    return menuText;
  }
  
  // Try stageOptions
  menuText = stageContext?.stageOptions?.menuText || 
             stageContext?.stageOptions?.cocktailMenuText || 
             stageContext?.stageOptions?.wineListText;
  
  if (menuText && menuText.length > 0) {
    console.log(`[BARSCAN] Found menuText in stageOptions: ${menuText.length} chars`);
    return menuText;
  }
  
  // Re-extract from uploaded menu files as last resort
  if (visit.menuUrls) {
    console.log(`[BARSCAN] Re-extracting menu text from uploaded files...`);
    try {
      const menuUrlList = JSON.parse(visit.menuUrls as string);
      const extractedTexts: string[] = [];
      
      for (const url of menuUrlList) {
        try {
          const fullUrl = url.startsWith('http') ? url : `${process.env.REPL_SLUG ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co` : ''}${url}`;
          const response = await fetch(fullUrl);
          if (response.ok) {
            const buffer = Buffer.from(await response.arrayBuffer());
            const filename = url.split('/').pop() || 'menu.pdf';
            const text = await extractTextFromFile(buffer, filename);
            if (text && text.length > 0) {
              extractedTexts.push(text);
              console.log(`[BARSCAN] Re-extracted ${text.length} chars from ${filename}`);
            }
          }
        } catch (urlError: any) {
          console.warn(`[BARSCAN] Failed to re-extract from ${url}: ${urlError.message}`);
        }
      }
      
      if (extractedTexts.length > 0) {
        menuText = extractedTexts.join('\n\n---\n\n');
        console.log(`[BARSCAN] Re-extracted total ${menuText.length} chars from ${extractedTexts.length} files`);
        return menuText;
      }
    } catch (parseError: any) {
      console.warn(`[BARSCAN] Failed to parse menuUrls: ${parseError.message}`);
    }
  }
  
  console.warn(`[BARSCAN] No menu text available from any source`);
  return null;
}

// Helper function to re-fetch stripped context data for progressive BARSCAN stages
// This is needed because large text fields are stripped when storing to Airtable
async function hydrateStageContext(
  stageOptions: any,
  companyId: string,
  accountZone: string
): Promise<any> {
  // Debug: Log incoming seasonalContextCache
  console.log(`[BARSCAN HYDRATE] Input seasonalContextCache: ${stageOptions.seasonalContextCache?.length || 0} chars`);
  
  const hydrated = { ...stageOptions };
  
  // Debug: Verify spread copied seasonalContextCache
  console.log(`[BARSCAN HYDRATE] After spread seasonalContextCache: ${hydrated.seasonalContextCache?.length || 0} chars`);
  
  // Re-fetch company docs context if missing
  if (!hydrated.companyDocsContext) {
    console.log(`[BARSCAN HYDRATE] Re-fetching company docs context`);
    const companyDocs = await storage.getCompanyDocuments(companyId);
    let fullCompanyText = "";
    for (const doc of companyDocs) {
      if (doc.documentUrl) {
        try {
          const response = await fetch(doc.documentUrl);
          if (response.ok) {
            const docBuffer = Buffer.from(await response.arrayBuffer());
            const docText = await extractTextFromFile(docBuffer, doc.filename || doc.title);
            fullCompanyText += `\n\n[${doc.title}]\n${docText}`;
          }
        } catch (err) {
          console.warn(`Failed to fetch company doc: ${doc.title}`);
        }
      }
    }
    hydrated.companyDocsContext = `COMPANY PORTFOLIO:\n${fullCompanyText}`;
  }

  // Re-fetch training data context if missing
  if (!hydrated.trainingDataContext) {
    console.log(`[BARSCAN HYDRATE] Re-fetching training data context`);
    let trainingDataContext = "";
    const trainingData = await storage.getTrainingData(accountZone, 'USA');
    for (const doc of trainingData) {
      trainingDataContext += `\n${doc.name}: ${doc.typeOfDocument || ''}\n`;
      if (doc.documentUrl) {
        const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
        if (docText) trainingDataContext += docText + "\n";
      }
    }
    hydrated.trainingDataContext = trainingDataContext;
  }

  // Re-fetch brand information if missing OR if brands array is missing
  // (brands array is critical for Stage 4 Wine Deep Dive to filter wine products)
  if (!hydrated.brandInformation || !hydrated.brands || hydrated.brands.length === 0) {
    console.log(`[BARSCAN HYDRATE] Re-fetching brand information (brandInfo: ${!!hydrated.brandInformation}, brands: ${hydrated.brands?.length || 0})`);
    const brands = await storage.getBrandsByCompany(companyId, accountZone || undefined);
    console.log(`[BARSCAN HYDRATE] Fetched ${brands.length} brands from Airtable`);
    if (brands.length > 0) {
      console.log(`[BARSCAN HYDRATE] Brand categories: ${brands.slice(0, 10).map(b => `${b.name}:${b.category}`).join(', ')}`);
    }
    let brandInformation = "";
    for (const brand of brands.slice(0, 10)) {
      brandInformation += `\n\n=== BRAND: ${brand.name} ===\n`;
      brandInformation += `Category: ${brand.category || 'Spirits'}\n`;
      brandInformation += `Zones: ${brand.zone.join(', ')}\n`;
    }
    hydrated.brandInformation = brandInformation;
    hydrated.brands = brands;
  }

  // Re-fetch approved brands list if missing
  if (!hydrated.approvedBrandsList || hydrated.approvedBrandsList.length === 0) {
    console.log(`[BARSCAN HYDRATE] Re-fetching approved brands list`);
    const allBrands = await storage.getAllBrandsByCompany(companyId);
    hydrated.approvedBrandsList = allBrands.map(b => ({
      id: b.id,
      name: b.name,
      category: b.category || 'Spirits',
      zones: b.zone,
    }));
  }

  // Preserve accountHistoryContext from stageOptions (persisted from Stage 1)
  // This ensures all stages have access to prior visit history
  if (!hydrated.accountHistoryContext && stageOptions.accountHistoryContext) {
    hydrated.accountHistoryContext = stageOptions.accountHistoryContext;
  }

  // Ensure menuText is preserved (critical for Stage 3/4 when individual menu fields are missing)
  if (!hydrated.menuText && stageOptions.menuText) {
    hydrated.menuText = stageOptions.menuText;
  }

  // Preserve location data for seasonal intelligence (persisted from Stage 1)
  if (!hydrated.accountAddress && stageOptions.accountAddress) {
    hydrated.accountAddress = stageOptions.accountAddress;
  }
  if (!hydrated.accountCity && stageOptions.accountCity) {
    hydrated.accountCity = stageOptions.accountCity;
  }
  if (!hydrated.accountState && stageOptions.accountState) {
    hydrated.accountState = stageOptions.accountState;
  }
  if (!hydrated.accountCountry && stageOptions.accountCountry) {
    hydrated.accountCountry = stageOptions.accountCountry;
  }
  
  // Preserve pre-computed seasonal context string (avoids recomputation in later stages)
  if (!hydrated.seasonalContextCache && stageOptions.seasonalContextCache) {
    hydrated.seasonalContextCache = stageOptions.seasonalContextCache;
    console.log(`[BARSCAN HYDRATE] Preserved seasonalContextCache: ${stageOptions.seasonalContextCache?.length || 0} chars`);
  } else if (hydrated.seasonalContextCache) {
    console.log(`[BARSCAN HYDRATE] seasonalContextCache already present: ${hydrated.seasonalContextCache?.length || 0} chars`);
  }

  // Log menu text availability for debugging
  console.log(`[BARSCAN HYDRATE] Menu text check: cocktail=${hydrated.cocktailMenuText?.length || 0}, wine=${hydrated.wineListText?.length || 0}, food=${hydrated.foodMenuText?.length || 0}, combined=${hydrated.menuText?.length || 0}`);

  return hydrated;
}

// Helper function to build account history context for progressive BARSCAN
async function buildHistoryContextForVisit(
  accountId: string,
  accountName: string,
  currentVisitId: string,
  currentMenuText?: string | null
): Promise<string> {
  try {
    console.log(`[BARSCAN HISTORY] Building history context for account ${accountId}`);
    const priorVisits = await storage.getVisitsByAccount(accountId);
    
    if (priorVisits.length <= 1) {
      console.log(`[BARSCAN HISTORY] No prior visits for account ${accountId}`);
      return `This is the first visit to ${accountName}. No prior visit data available.`;
    }
    
    const historyContext = await buildAccountHistoryContext(
      accountId,
      accountName,
      currentVisitId,
      priorVisits as any,
      currentMenuText
    );
    
    console.log(`[BARSCAN HISTORY] Built context with ${historyContext.visitSummaries.length} prior visits`);
    return historyContext.contextText;
  } catch (error) {
    console.error(`[BARSCAN HISTORY] Error building history context:`, error);
    return '';
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Serve files from object storage (PDFs, reports, etc.)
  app.get("/objects/*", async (req, res) => {
    try {
      const objectPath = req.path; // e.g., /objects/.private/reports/xxx.pdf
      console.log(`[OBJECTS] Serving file: ${objectPath}`);
      
      // Extract the path after /objects/
      const filePath = objectPath.replace(/^\/objects\//, '');
      console.log(`[OBJECTS] Looking for file: ${filePath}`);
      
      // Try to download directly using the path
      const content = await objectStorage.downloadAsBytes(filePath);
      
      if (!content) {
        console.error(`[OBJECTS] File not found: ${filePath}`);
        return res.status(404).json({ error: "File not found" });
      }
      
      // Determine content type from extension
      const ext = path.extname(filePath).toLowerCase();
      const contentTypes: Record<string, string> = {
        '.pdf': 'application/pdf',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.html': 'text/html',
      };
      const contentType = contentTypes[ext] || 'application/octet-stream';
      
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `inline; filename="${path.basename(objectPath)}"`);
      
      console.log(`[OBJECTS] Serving ${content.length} bytes as ${contentType}`);
      res.send(content);
    } catch (error: any) {
      console.error(`[OBJECTS] Error serving file: ${error.message}`);
      res.status(404).json({ error: "File not found" });
    }
  });

  app.get("/api/accounts", async (req, res) => {
    try {
      // Filter accounts by logged-in user's company
      const companyId = req.session.user?.companyId;
      const userName = req.session.user?.name;
      
      console.log(`[/api/accounts] User: ${userName}, CompanyId: ${companyId}`);
      
      const accounts = await storage.getAccounts(companyId);
      res.json(accounts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch accounts" });
    }
  });

  // Check for duplicate accounts by Google Place ID
  app.post("/api/accounts/check", async (req, res) => {
    try {
      const { placeId, accountName } = req.body;
      
      if (!placeId) {
        return res.status(400).json({ error: "placeId is required" });
      }
      
      // Check if an account with this Place ID already exists
      const existingAccount = await storage.getAccountByPlaceId(placeId);
      
      if (existingAccount) {
        console.log(`Duplicate account check: Found existing account "${existingAccount.name}" with Place ID ${placeId}`);
        return res.json({ 
          exists: true, 
          recordId: existingAccount.id,
          accountName: existingAccount.name,
        });
      }
      
      res.json({ exists: false });
    } catch (error: any) {
      console.error("Account duplicate check error:", error);
      res.status(500).json({ error: error.message || "Failed to check for duplicate" });
    }
  });

  app.post("/api/accounts", async (req, res) => {
    try {
      const validatedData = insertAccountSchema.parse(req.body);
      
      // Check for duplicate by Place ID before creating
      if (validatedData.googlePlaceId) {
        const existingAccount = await storage.getAccountByPlaceId(validatedData.googlePlaceId);
        if (existingAccount) {
          console.log(`Duplicate account prevented: "${validatedData.name}" already exists as "${existingAccount.name}"`);
          return res.status(409).json({ 
            error: "DUPLICATE_ACCOUNT",
            message: "An account with this location already exists",
            existingAccountId: existingAccount.id,
            existingAccountName: existingAccount.name,
          });
        }
      }
      
      // Use AI to correct any spelling mistakes in the account name
      const correctedName = await correctAccountName(validatedData.name);
      
      // Extract userId and companyId from session to link account to logged-in user
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      
      // Only include userId/companyId if they are defined to avoid clearing existing links
      const accountData: any = { ...validatedData, name: correctedName };
      if (userId) accountData.userId = userId;
      if (companyId) accountData.companyId = companyId;
      
      const account = await storage.createAccount(accountData);
      console.log(`✅ Created new account: ${account.name} (Place ID: ${account.googlePlaceId || 'none'})`);
      
      // Trigger background social intelligence gathering (non-blocking)
      if (account.website) {
        (async () => {
          try {
            const { gatherSocialIntelligence } = await import('./social-scraper');
            console.log(`🔍 Background: Gathering social intelligence for: ${account.name}`);
            
            const socialData = await gatherSocialIntelligence(
              account.website,
              account.instagram
            );
            
            await storage.updateAccountSocialIntelligence(account.id, {
              instagram: socialData.links.instagram || undefined,
              facebook: socialData.links.facebook || undefined,
              tiktok: socialData.links.tiktok || undefined,
              twitter: socialData.links.twitter || undefined,
              youtube: socialData.links.youtube || undefined,
              yelp: socialData.links.yelp || undefined,
              socialIntelligence: JSON.stringify(socialData),
            });
            
            console.log(`✅ Background: Updated social intelligence for: ${account.name}`);
          } catch (socialError: any) {
            console.error(`⚠️ Background social scraping failed for ${account.name}:`, socialError.message);
          }
        })();
      }
      
      res.json(account);
    } catch (error: any) {
      console.error("Account creation error:", error);
      res.status(400).json({ error: error.message || "Invalid account data" });
    }
  });

  // Get single account by ID
  app.get("/api/accounts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const account = await storage.getAccount(id);
      
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      
      res.json(account);
    } catch (error: any) {
      console.error("Error fetching account:", error);
      res.status(500).json({ error: "Failed to fetch account" });
    }
  });

  // Upload media to an account
  app.post("/api/accounts/:id/upload-media", upload.array("media"), async (req, res) => {
    try {
      const { id } = req.params;
      
      // Verify account exists
      const account = await storage.getAccount(id);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ error: "No files uploaded" });
      }
      
      // Get existing media URLs
      let existingUrls: string[] = [];
      if (account.mediaUrls) {
        try {
          existingUrls = JSON.parse(account.mediaUrls);
        } catch (e) {
          existingUrls = [];
        }
      }
      
      // Upload each file to object storage and collect URLs
      const newUrls: string[] = [];
      for (const file of files) {
        try {
          // Upload to object storage
          const { ObjectStorageService } = await import('./objectStorage');
          const objectStorage = new ObjectStorageService();
          const uploadedUrl = await objectStorage.uploadFile(
            file.path,
            `accounts/${id}/${file.filename}`,
            file.mimetype
          );
          newUrls.push(uploadedUrl);
          console.log(`✅ Uploaded media for account ${id}: ${uploadedUrl}`);
        } catch (uploadError: any) {
          console.error(`Failed to upload file ${file.filename}:`, uploadError);
          // If object storage fails, store local path as fallback
          newUrls.push(`/uploads/${file.filename}`);
        }
      }
      
      // Combine existing and new URLs
      const allUrls = [...existingUrls, ...newUrls];
      
      // Update account with new media URLs
      await storage.updateAccountMedia(id, allUrls);
      
      res.json({ 
        success: true,
        uploadedCount: newUrls.length,
        totalMedia: allUrls.length,
        mediaUrls: allUrls,
      });
    } catch (error: any) {
      console.error("Media upload error:", error);
      res.status(500).json({ error: error.message || "Failed to upload media" });
    }
  });

  // Refresh social intelligence for an account
  app.post("/api/accounts/:id/refresh-social", async (req, res) => {
    try {
      const { id } = req.params;
      
      // Verify account exists
      const account = await storage.getAccount(id);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      
      // Import social scraper
      const { gatherSocialIntelligence } = await import('./social-scraper');
      
      console.log(`🔍 Gathering social intelligence for account: ${account.name}`);
      
      // Gather social intelligence from website and existing Instagram handle
      const socialData = await gatherSocialIntelligence(
        account.website,
        account.instagram
      );
      
      // Update account with social data
      await storage.updateAccountSocialIntelligence(id, {
        instagram: socialData.links.instagram || undefined,
        facebook: socialData.links.facebook || undefined,
        tiktok: socialData.links.tiktok || undefined,
        twitter: socialData.links.twitter || undefined,
        youtube: socialData.links.youtube || undefined,
        yelp: socialData.links.yelp || undefined,
        socialIntelligence: JSON.stringify(socialData),
      });
      
      console.log(`✅ Updated social intelligence for account: ${account.name}`);
      
      res.json({
        success: true,
        socialLinks: socialData.links,
        instagramProfile: socialData.instagram ? {
          handle: socialData.instagram.handle,
          bio: socialData.instagram.bio,
          followerCount: socialData.instagram.followerCount,
          postCount: socialData.instagram.postCount,
          isVerified: socialData.instagram.isVerified,
        } : null,
        contentThemes: socialData.contentThemes,
        postingFrequency: socialData.postingFrequency,
        aestheticAnalysis: socialData.aestheticAnalysis,
      });
    } catch (error: any) {
      console.error("Social intelligence refresh error:", error);
      res.status(500).json({ error: error.message || "Failed to refresh social intelligence" });
    }
  });

  app.get("/api/company-documents", async (req, res) => {
    try {
      const { category } = req.query;
      // Filter documents by logged-in user's company
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      const userName = req.session.user?.name;
      
      console.log(`\n========================================`);
      console.log(`[/api/company-documents] REQUEST`);
      console.log(`[/api/company-documents] User: ${userName}`);
      console.log(`[/api/company-documents] Company: ${companyName} (${companyId})`);
      console.log(`========================================`);
      
      // Enforce that user must have a companyId to access documents (tenant isolation)
      if (!companyId) {
        console.log(`[/api/company-documents] BLOCKED: No companyId`);
        return res.status(403).json({ 
          error: "Access denied: No company affiliation found" 
        });
      }
      
      const documents = category
        ? await storage.getCompanyDocumentsByCategory(category as string, companyId)
        : await storage.getCompanyDocuments(companyId);
      
      console.log(`[/api/company-documents] Returning ${documents.length} documents`);
      res.json(documents);
    } catch (error) {
      console.error(`[/api/company-documents] ERROR:`, error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.post("/api/company-documents", (req, res, next) => {
    upload.single("file")(req, res, (err: any) => {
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

      // Normalize FormData fields (handle array values from some browsers)
      const title = Array.isArray(req.body.title) ? req.body.title[0] : req.body.title;
      const category = Array.isArray(req.body.category) ? req.body.category[0] : req.body.category;
      
      // Sanitize filename to prevent path traversal
      const sanitizedFilename = path.basename(req.file.filename);
      
      // Validate required fields before Zod
      if (!title || typeof title !== "string" || title.trim() === "") {
        return res.status(400).json({ error: "Document title is required" });
      }
      
      if (!category || typeof category !== "string" || category.trim() === "") {
        return res.status(400).json({ error: "Document category is required" });
      }

      // Extract companyId from session to link document to logged-in user's company
      const companyId = req.session.user?.companyId;

      // Enforce that user must have a companyId to upload documents (tenant isolation)
      if (!companyId) {
        return res.status(403).json({ 
          error: "Access denied: No company affiliation found" 
        });
      }

      const validatedData = insertCompanyDocumentSchema.parse({
        title: title.trim(),
        category: category.trim(),
        filename: sanitizedFilename,
        companyId: companyId,
      });

      const document = await storage.createCompanyDocument(validatedData);

      res.json(document);
    } catch (error: any) {
      console.error("Document upload error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid document data", details: error.errors });
      }
      res.status(500).json({ error: error.message || "Failed to upload document" });
    }
  });

  app.delete("/api/company-documents/:id", async (req, res) => {
    try {
      const document = await storage.getCompanyDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      // Verify the document belongs to the logged-in user's company (authorization check)
      const userCompanyId = req.session.user?.companyId;
      
      // Enforce that user must have a companyId (tenant isolation)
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

      await storage.deleteCompanyDocument(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Document delete error:", error);
      res.status(500).json({ error: error.message || "Failed to delete document" });
    }
  });

  app.get("/api/visits", async (req, res) => {
    try {
      const { accountId } = req.query;
      const visits = accountId
        ? await storage.getVisitsByAccount(accountId as string)
        : await storage.getVisits();
      res.json(visits);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch visits" });
    }
  });

  // Lightweight visit creation - saves menus without AI analysis
  // Reports are generated on-demand via /api/reports/:visitId/:reportType
  app.post(
    "/api/visits",
    upload.fields([
      { name: "cocktailMenu" },
      { name: "wineList" },
      { name: "foodMenu" },
      { name: "additionalDocs" },
    ]),
    async (req, res) => {
      try {
        let { accountName, accountId, website, instagram, facebook, zone, placeId, address, phone, googleMapsUrl, venueType } = req.body;
        
        // Normalize FormData fields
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

        const files = req.files as { [fieldname: string]: Express.Multer.File[] };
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

        // Find or create account
        let validAccountId = accountId;
        if (!validAccountId) {
          const existingAccounts = await storage.getAccounts();
          const existingAccount = existingAccounts.find(
            (acc) => acc.name.toLowerCase() === accountName.toLowerCase()
          );
          
          if (existingAccount) {
            validAccountId = existingAccount.id;
            if (website || instagram || facebook || zone || address || phone || placeId) {
              await storage.updateAccount(validAccountId, {
                website: website || existingAccount.website,
                instagram: instagram || existingAccount.instagram,
                facebook: facebook || existingAccount.facebook,
                zone: zone || existingAccount.zone,
                formattedAddress: address || existingAccount.formattedAddress,
                phone: phone || existingAccount.phone,
                googlePlaceId: placeId || existingAccount.googlePlaceId,
              });
            }
          } else {
            const validatedAccountData = insertAccountSchema.parse({
              name: accountName,
              type: "Restaurant",
              website: website || undefined,
              instagram: instagram || undefined,
              facebook: facebook || undefined,
              zone: zone || undefined,
              formattedAddress: address || undefined,
              phone: phone || undefined,
              googlePlaceId: placeId || undefined,
            });
            const newAccount = await storage.createAccount({
              ...validatedAccountData,
              userId,
              companyId,
            });
            validAccountId = newAccount.id;
          }
        }

        // Upload menu files to object storage
        const menuUrls: string[] = [];
        const allMenuFiles = [...cocktailMenuFiles, ...wineListFiles, ...foodMenuFiles, ...additionalDocsFiles];
        
        for (const file of allMenuFiles) {
          try {
            const uploadedUrl = await objectStorage.uploadFile(
              file.path,
              `menus/${validAccountId}/${file.filename}`,
              file.mimetype
            );
            menuUrls.push(uploadedUrl);
          } catch (uploadError: any) {
            console.error(`Failed to upload ${file.filename}:`, uploadError.message);
            menuUrls.push(`/uploads/${file.filename}`);
          }
        }

        // Helper for filenames
        const getFinalFilename = (files: Express.Multer.File[]): string | null => {
          if (files.length === 0) return null;
          if (files.length === 1) return files[0].filename;
          return `${files[0].filename} (+${files.length - 1} more)`;
        };

        // Create visit IMMEDIATELY with processing status - OCR happens in background
        // This prevents client timeout during long OCR operations
        const initialAnalysis = JSON.stringify({ 
          menuText: '',
          _currentStage: 0,
          _processingMenus: true  // Flag to indicate menus are being processed
        });
        
        const visit = await storage.createVisit({
          accountId: validAccountId,
          accountName,
          foodMenuFilename: getFinalFilename(foodMenuFiles),
          cocktailMenuFilename: getFinalFilename(cocktailMenuFiles),
          additionalDocsFilename: getFinalFilename(additionalDocsFiles),
          menuUrls: menuUrls.length > 0 ? JSON.stringify(menuUrls) : null,
          pitchSummary: null,
          barscanAnalysis: initialAnalysis,
        }, userId, companyId);

        await storage.updateAccountLastVisit(validAccountId);
        
        // Attach uploaded menu files to Airtable "Uploaded Content" field
        if (menuUrls.length > 0) {
          await storage.attachUploadedContentToVisit(visit.id, menuUrls);
        }

        console.log(`Visit created: ${visit.id} for account ${accountName} - starting background OCR`);
        
        // Send response immediately to prevent client timeout
        res.json({ visit, processingMenus: true });
        console.log(`Response sent for visit: ${visit.id} - OCR processing in background`);

        // Process OCR in background (after response is sent)
        // Copy file paths before cleanup
        const filesToProcess = allMenuFiles.map(f => ({
          path: f.path,
          originalname: f.originalname || f.filename,
          category: cocktailMenuFiles.includes(f) ? 'cocktail' :
                   wineListFiles.includes(f) ? 'wine' :
                   foodMenuFiles.includes(f) ? 'food' : 'additional'
        }));

        // Background OCR processing
        (async () => {
          try {
            console.log(`[Background OCR] Starting extraction for visit ${visit.id}`);
            
            let cocktailMenuText: string | null = null;
            let wineListText: string | null = null;
            let foodMenuText: string | null = null;
            let additionalDocsText: string | null = null;

            // Helper to extract text and handle errors per file
            const extractFromFile = async (filePath: string, filename: string): Promise<string> => {
              try {
                const buffer = fs.readFileSync(filePath);
                const text = await extractTextFromFile(buffer, filename);
                return text;
              } catch (err: any) {
                console.error(`[Background OCR] Failed to extract from ${filename}: ${err.message}`);
                return '';
              }
            };

            for (const file of filesToProcess) {
              const text = await extractFromFile(file.path, file.originalname);
              if (text) {
                switch (file.category) {
                  case 'cocktail':
                    cocktailMenuText = cocktailMenuText ? cocktailMenuText + "\n\n" + text : text;
                    break;
                  case 'wine':
                    wineListText = wineListText ? wineListText + "\n\n" + text : text;
                    break;
                  case 'food':
                    foodMenuText = foodMenuText ? foodMenuText + "\n\n" + text : text;
                    break;
                  case 'additional':
                    additionalDocsText = additionalDocsText ? additionalDocsText + "\n\n" + text : text;
                    break;
                }
              }
            }

            // Cleanup temp files after extraction
            for (const file of filesToProcess) {
              try {
                if (fs.existsSync(file.path)) {
                  fs.unlinkSync(file.path);
                }
              } catch (cleanupErr) {
                console.error(`[Background OCR] Failed to cleanup temp file ${file.path}`);
              }
            }

            // Combine all menu text for storage
            const MAX_MENU_TEXT_LENGTH = 90000;
            let combinedMenuText = [cocktailMenuText, wineListText, foodMenuText, additionalDocsText]
              .filter(Boolean)
              .join('\n\n---\n\n');
            
            if (combinedMenuText.length > MAX_MENU_TEXT_LENGTH) {
              console.warn(`[Background OCR] Menu text truncated from ${combinedMenuText.length} to ${MAX_MENU_TEXT_LENGTH} chars`);
              combinedMenuText = combinedMenuText.substring(0, MAX_MENU_TEXT_LENGTH);
            }
            
            console.log(`[Background OCR] Extracted ${combinedMenuText.length} characters for visit ${visit.id}`);

            // Update visit with extracted menu text
            const updatedAnalysis = JSON.stringify({ 
              menuText: combinedMenuText || '',
              _currentStage: 0,
              _processingMenus: false
            });
            
            await storage.updateVisitBarscanAnalysis(visit.id, updatedAnalysis);
            console.log(`[Background OCR] Visit ${visit.id} updated with menu text`);
            
          } catch (error: any) {
            console.error(`[Background OCR] Error processing visit ${visit.id}:`, error);
            // Mark as failed but don't lose the visit
            try {
              const failedAnalysis = JSON.stringify({ 
                menuText: '',
                _currentStage: 0,
                _processingMenus: false,
                _ocrError: error.message || 'OCR extraction failed'
              });
              await storage.updateVisitBarscanAnalysis(visit.id, failedAnalysis);
            } catch (updateErr) {
              console.error(`[Background OCR] Failed to update error status:`, updateErr);
            }
          }
        })();
      } catch (error: any) {
        console.error("Visit creation error:", error);
        if (!res.headersSent) {
          res.status(500).json({ error: error.message || "Failed to create visit" });
        }
      }
    }
  );

  app.get("/api/visits/:id", async (req, res) => {
    try {
      const visit = await storage.getVisit(req.params.id);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Debug: Log what's in barscanAnalysis
      if (visit.barscanAnalysis) {
        try {
          const parsed = JSON.parse(visit.barscanAnalysis);
          console.log(`[VISIT DEBUG] Visit ${visit.id} barscanAnalysis:`);
          console.log(`  - accountSnapshot: ${parsed.accountSnapshot?.substring(0, 50) || 'MISSING'}...`);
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

      const recommendations = await storage.getPitchRecommendationsByVisit(visit.id);
      const pourCostAnalysis = await storage.getPourCostAnalysisByVisit(visit.id);
      const actionItems = await storage.getActionItemsByVisit(visit.id);

      res.json({ visit, recommendations, pourCostAnalysis, actionItems });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch visit details" });
    }
  });

  app.delete("/api/visits/:id", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage.getVisit(visitId);
      
      if (!visit) {
        return res.status(404).json({ error: "Report not found" });
      }

      // Get the account to check company ownership
      const account = await storage.getAccount(visit.accountId);
      const userCompanyId = req.session.user?.companyId;

      // Enforce tenant isolation - user must belong to the same company
      if (!userCompanyId) {
        return res.status(403).json({ error: "Access denied: Not authenticated" });
      }

      if (account && account.companyId !== userCompanyId) {
        return res.status(403).json({ error: "You do not have permission to delete this report" });
      }

      await storage.deleteVisit(visitId);
      res.status(204).send();
    } catch (error: any) {
      console.error("Delete visit error:", error);
      res.status(500).json({ error: error.message || "Failed to delete report" });
    }
  });

  app.post(
    "/api/visits/analyze",
    upload.fields([
      { name: "cocktailMenu" },
      { name: "wineList" },
      { name: "foodMenu" },
      { name: "additionalDocs" },
    ]),
    async (req, res) => {
      try {
        let { accountName, accountId, website, instagram, facebook, zone } = req.body;
        
        // Normalize FormData fields
        accountName = Array.isArray(accountName) ? accountName[0] : accountName;
        accountId = Array.isArray(accountId) ? accountId[0] : accountId;
        website = Array.isArray(website) ? website[0] : website;
        instagram = Array.isArray(instagram) ? instagram[0] : instagram;
        facebook = Array.isArray(facebook) ? facebook[0] : facebook;
        zone = Array.isArray(zone) ? zone[0] : zone;

        // Validate required fields early
        if (!accountName || typeof accountName !== "string" || accountName.trim() === "") {
          return res.status(400).json({ error: "Account name is required" });
        }

        const files = req.files as { [fieldname: string]: Express.Multer.File[] };

        // Get all uploaded files for each category (supports multi-page menus)
        const cocktailMenuFiles = files?.cocktailMenu || [];
        const wineListFiles = files?.wineList || [];
        const foodMenuFiles = files?.foodMenu || [];
        const additionalDocsFiles = files?.additionalDocs || [];

        let cocktailMenuText: string | null = null;
        let wineListText: string | null = null;
        let foodMenuText: string | null = null;
        let additionalDocsText: string | null = null;

        try {
          // Process all food menu pages and combine their text
          if (foodMenuFiles.length > 0) {
            const textParts: string[] = [];
            for (let i = 0; i < foodMenuFiles.length; i++) {
              const file = foodMenuFiles[i];
              const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
              const extractedText = await extractTextFromFile(buffer, file.filename);
              if (extractedText) {
                textParts.push(`[Page ${i + 1}]\n${extractedText}`);
              }
            }
            foodMenuText = textParts.length > 0 ? textParts.join('\n\n') : null;
            console.log(`Extracted text from ${foodMenuFiles.length} food menu page(s)`);
          }

          // Process all cocktail menu pages and combine their text
          if (cocktailMenuFiles.length > 0) {
            const textParts: string[] = [];
            for (let i = 0; i < cocktailMenuFiles.length; i++) {
              const file = cocktailMenuFiles[i];
              const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
              const extractedText = await extractTextFromFile(buffer, file.filename);
              if (extractedText) {
                textParts.push(`[Page ${i + 1}]\n${extractedText}`);
              }
            }
            cocktailMenuText = textParts.length > 0 ? textParts.join('\n\n') : null;
            console.log(`Extracted text from ${cocktailMenuFiles.length} cocktail menu page(s)`);
          }

          // Process all wine list pages and combine their text
          if (wineListFiles.length > 0) {
            const textParts: string[] = [];
            for (let i = 0; i < wineListFiles.length; i++) {
              const file = wineListFiles[i];
              const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
              const extractedText = await extractTextFromFile(buffer, file.filename);
              if (extractedText) {
                textParts.push(`[Page ${i + 1}]\n${extractedText}`);
              }
            }
            wineListText = textParts.length > 0 ? textParts.join('\n\n') : null;
            console.log(`Extracted text from ${wineListFiles.length} wine list page(s)`);
          }

          // Process all additional docs pages and combine their text
          if (additionalDocsFiles.length > 0) {
            const textParts: string[] = [];
            for (let i = 0; i < additionalDocsFiles.length; i++) {
              const file = additionalDocsFiles[i];
              const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
              const extractedText = await extractTextFromFile(buffer, file.filename);
              if (extractedText) {
                textParts.push(`[Additional Doc ${i + 1}]\n${extractedText}`);
              }
            }
            additionalDocsText = textParts.length > 0 ? textParts.join('\n\n') : null;
            console.log(`Extracted text from ${additionalDocsFiles.length} additional doc(s)`);
          }
        } catch (fileError: any) {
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

        // Extract userId and companyId from session to link visit to logged-in user
        const userId = req.session.user?.userId;
        const companyId = req.session.user?.companyId;

        // Enforce that user must have a companyId to run analysis (tenant isolation)
        if (!companyId) {
          return res.status(403).json({ 
            error: "Access denied: No company affiliation found" 
          });
        }

        // Check if company has credits available before running analysis
        const creditCheck = await checkCredits(companyId);
        if (!creditCheck.hasCredits) {
          console.log(`Credit check failed for company ${companyId}: ${creditCheck.remainingCredits} credits remaining`);
          return res.status(402).json({ 
            error: "No credits remaining. Please purchase a credit pack to continue generating reports.",
            creditsRemaining: creditCheck.remainingCredits
          });
        }
        console.log(`Credit check passed for company ${companyId}: ${creditCheck.remainingCredits} credits remaining`);

        // Fetch company documents filtered by logged-in user's company
        console.log(`[BARSCAN] Fetching company documents for companyId: ${companyId}`);
        const companyDocs = await storage.getCompanyDocuments(companyId);
        console.log(`[BARSCAN] Found ${companyDocs.length} company documents with visibleToReps=true`);
        if (companyDocs.length > 0) {
          console.log(`[BARSCAN] Document titles: ${companyDocs.map(d => d.title).join(', ')}`);
        }
        let fullCompanyText = "";
        
        for (const doc of companyDocs) {
          try {
            // Company documents are stored in Airtable - fetch from URL
            if (doc.documentUrl) {
              const response = await fetch(doc.documentUrl);
              if (response.ok) {
                const docBuffer = Buffer.from(await response.arrayBuffer());
                const filename = doc.filename || doc.title || 'document.pdf';
                const docText = await extractTextFromFile(docBuffer, filename);
                fullCompanyText += `\n\n[${doc.title}]\n${docText}`;
                console.log(`Extracted ${docText.length} characters from company document: ${doc.title}`);
              } else {
                console.warn(`Failed to fetch company document from URL: ${doc.title}`);
              }
            } else {
              // Fallback to local file if no URL (legacy support)
              const docFilePath = path.join(uploadsDir, doc.filename);
              if (fs.existsSync(docFilePath)) {
                const docBuffer = fs.readFileSync(docFilePath);
                const docText = await extractTextFromFile(docBuffer, doc.filename);
                fullCompanyText += `\n\n[${doc.title}]\n${docText}`;
              } else {
                console.warn(`Company document not available: ${doc.title}`);
              }
            }
          } catch (docError) {
            console.warn(`Failed to extract text from company document ${doc.title}:`, docError);
          }
        }

        // Extract structured product information from company documents
        const productList = extractProductsFromText(fullCompanyText);
        console.log(`[BARSCAN] Extracted product list (${productList.length} chars): ${productList.substring(0, 200)}...`);
        console.log(`[BARSCAN] Full company text length: ${fullCompanyText.length} chars`);
        
        // Build context including company docs and any uploaded additional docs
        let fullContext = `COMPANY PORTFOLIO:\n${productList}\n\nDETAILED INFORMATION:\n${fullCompanyText || "No detailed documents"}`;
        
        // Include additional uploaded documents in the context
        if (additionalDocsText) {
          fullContext += `\n\nADDITIONAL UPLOADED DOCUMENTS:\n${additionalDocsText}`;
        }

        // Determine which zone to use for brand filtering
        let accountZone = zone; // Zone from form submission (new or updated)
        
        // If no zone provided in form, try to get it from the account if it exists
        if (!accountZone && accountId) {
          const existingAccount = await storage.getAccount(accountId);
          accountZone = existingAccount?.zone || null;
        }
        
        // Compute brand priorities using new system (Simple/Advanced mode + incentive boosts)
        const computedBrandPriorities = await storage.computeBrandPriorities({
          companyId,
          zone: accountZone,
          userId,
        });
        
        // Fetch raw brands for document extraction (still needed for brand info)
        const brands = await storage.getBrandsByCompany(companyId, accountZone || undefined);
        console.log(`Found ${brands.length} active brands for company ${companyId}` + (accountZone ? ` in zone "${accountZone}"` : ''));
        
        // Sort brands by computed priority (not just paid intensity)
        const priorityMap = new Map(computedBrandPriorities.map(bp => [bp.brandId, bp]));
        const sortedBrands = [...brands].sort((a, b) => {
          const priorityA = priorityMap.get(a.id)?.totalScore || 0;
          const priorityB = priorityMap.get(b.id)?.totalScore || 0;
          if (priorityB !== priorityA) return priorityB - priorityA;
          return b.paidIntensity - a.paidIntensity;
        }).slice(0, 5);
        
        // Fetch active incentives for AI context
        const activeIncentives = await storage.getIncentives({
          companyId,
          territory: accountZone,
          userId,
        });
        
        // Build incentives context for AI
        let incentivesContext = "";
        if (activeIncentives.length > 0) {
          incentivesContext = "\n\nACTIVE INCENTIVES & PROMOTIONS:\n";
          for (const incentive of activeIncentives) {
            incentivesContext += `- ${incentive.name}${incentive.brandName ? ` (${incentive.brandName})` : ''}: ${incentive.description || 'Active promotion'}\n`;
            if (incentive.requiredPriorityBoost) {
              incentivesContext += `  * PRIORITY PUSH - Emphasize this in recommendations!\n`;
            }
          }
        }
        
        // BRAND SPOTLIGHT: Filter brands that have Paid Intensity > 0% (these are spotlight placements)
        // Any brand with positive Paid Intensity qualifies for Brand Spotlight
        const paidBrands = brands.filter(b => b.paidIntensity > 0);
        const hasPaidBrands = paidBrands.length > 0;
        
        console.log(`Brand Spotlight: Found ${paidBrands.length} brands with Paid Intensity > 0%`);
        if (hasPaidBrands) {
          // Log the qualifying brands and their paid intensity for debugging
          const sortedForLog = [...paidBrands].sort((a, b) => b.paidIntensity - a.paidIntensity);
          console.log(`Brand Spotlight brands (sorted by intensity): ${sortedForLog.map(b => `${b.name} (${b.paidIntensity}%)`).join(', ')}`);
        }
        
        // Fetch Brand Documents for all brands in one query
        const brandIds = sortedBrands.map(b => b.id);
        const brandDocumentsByBrand = await storage.getBrandDocumentsForBrands(brandIds);
        
        // Also fetch Brand Documents for paid brands (for Brand Spotlight)
        const paidBrandIds = paidBrands.map(b => b.id);
        const paidBrandDocsByBrand = await storage.getBrandDocumentsForBrands(paidBrandIds);
        
        // Build Brand Spotlight information (ONLY for brands with Paid Intensity > 0)
        let brandSpotlightInfo = "";
        if (hasPaidBrands) {
          // Sort paid brands by paid intensity (highest first)
          const sortedPaidBrands = [...paidBrands].sort((a, b) => b.paidIntensity - a.paidIntensity);
          
          for (const brand of sortedPaidBrands) {
            brandSpotlightInfo += `\n\n=== SPOTLIGHT BRAND: ${brand.name} ===\n`;
            brandSpotlightInfo += `Category: ${brand.category || 'Spirits'}\n`;
            brandSpotlightInfo += `Available Zones: ${brand.zone.join(', ')}\n`;
            
            // Extract training docs for paid brands
            if (brand.brandTrainingDocs && brand.brandTrainingDocs.length > 0) {
              for (const doc of brand.brandTrainingDocs) {
                const docText = await extractTextFromAttachmentURL(doc.url, doc.filename);
                if (docText) {
                  brandSpotlightInfo += `\n[Training Doc: ${doc.filename}]\n${docText}\n`;
                }
              }
            }
            
            // Extract Brand Documents for paid brands
            const brandDocs = paidBrandDocsByBrand.get(brand.id) || [];
            if (brandDocs.length > 0) {
              brandSpotlightInfo += `\n--- Brand Documents ---\n`;
              for (const brandDoc of brandDocs) {
                if (brandDoc.fileUrl) {
                  const docText = await extractTextFromAttachmentURL(brandDoc.fileUrl, brandDoc.name);
                  if (docText) {
                    brandSpotlightInfo += `\n[${brandDoc.category || 'Document'}: ${brandDoc.name}]\n${docText}\n`;
                  }
                }
              }
            }
          }
        }
        
        // Build detailed incentives info for Brand Spotlight
        let incentivesDetailedInfo = "";
        if (activeIncentives.length > 0) {
          incentivesDetailedInfo = "\n\n=== ACTIVE INCENTIVES FROM INCENTIVES TABLE ===\n";
          for (const incentive of activeIncentives) {
            incentivesDetailedInfo += `\n--- ${incentive.name} ---\n`;
            incentivesDetailedInfo += `Brand: ${incentive.brandName || 'General'}\n`;
            if (incentive.description) incentivesDetailedInfo += `Description: ${incentive.description}\n`;
            if (incentive.startDate) incentivesDetailedInfo += `Start Date: ${incentive.startDate.toISOString().split('T')[0]}\n`;
            if (incentive.endDate) incentivesDetailedInfo += `End Date: ${incentive.endDate.toISOString().split('T')[0]}\n`;
            if (incentive.requiredPriorityBoost) incentivesDetailedInfo += `*** REQUIRED PRIORITY BOOST - Must include this incentive! ***\n`;
          }
        }
        
        // Combine Brand Spotlight info with incentives
        if (hasPaidBrands) {
          brandSpotlightInfo += incentivesDetailedInfo;
        }
        
        // Extract text from brand attachments and Brand Documents (for general recommendations)
        let brandInformation = "";
        for (const brand of sortedBrands) {
          brandInformation += `\n\n=== BRAND: ${brand.name} ===\n`;
          brandInformation += `Category: ${brand.category || 'Spirits'}\n`;
          brandInformation += `Available Zones: ${brand.zone.join(', ')}\n`;
          
          // Extract training docs
          if (brand.brandTrainingDocs && brand.brandTrainingDocs.length > 0) {
            for (const doc of brand.brandTrainingDocs) {
              const docText = await extractTextFromAttachmentURL(doc.url, doc.filename);
              if (docText) {
                brandInformation += `\n[Training Doc: ${doc.filename}]\n${docText}\n`;
              }
            }
          }
          
          // Extract zone promotions
          if (brand.zonePromotions && brand.zonePromotions.length > 0) {
            for (const promo of brand.zonePromotions) {
              const promoText = await extractTextFromAttachmentURL(promo.url, promo.filename);
              if (promoText) {
                brandInformation += `\n[Zone Promotion: ${promo.filename}]\n${promoText}\n`;
              }
            }
          }
          
          // Extract content from Brand Documents (product catalogs, price lists, etc.)
          const brandDocs = brandDocumentsByBrand.get(brand.id) || [];
          if (brandDocs.length > 0) {
            brandInformation += `\n--- Brand Documents ---\n`;
            for (const brandDoc of brandDocs) {
              if (brandDoc.fileUrl) {
                const docText = await extractTextFromAttachmentURL(brandDoc.fileUrl, brandDoc.name);
                if (docText) {
                  brandInformation += `\n[${brandDoc.category || 'Document'}: ${brandDoc.name}]\n${docText}\n`;
                }
              }
            }
          }
        }
        
        // Add incentives context to brand information
        brandInformation += incentivesContext;

        // Fetch Crunch Training Data for this zone
        let trainingDataContext = "";
        try {
          console.log(`[TRAINING DATA] Fetching training data for zone=${accountZone}, country=USA`);
          const trainingData = await storage.getTrainingData(accountZone || undefined, 'USA');
          console.log(`[TRAINING DATA] Found ${trainingData.length} training documents`);
          
          if (trainingData.length > 0) {
            trainingDataContext = "CRUNCH HOSPITALITY TRAINING MATERIALS & SALES METHODOLOGIES:\n";
            trainingDataContext += "Use these training materials to inform your recommendations and sales approach.\n\n";
            
            for (const doc of trainingData) {
              console.log(`[TRAINING DATA] Processing: ${doc.name} (type: ${doc.typeOfDocument}, hasURL: ${!!doc.documentUrl})`);
              trainingDataContext += `\n=== ${doc.name.toUpperCase()} ===\n`;
              trainingDataContext += `Type: ${doc.typeOfDocument || 'General Training'}\n`;
              
              // If document has a URL, try to extract its content
              if (doc.documentUrl) {
                const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
                if (docText) {
                  console.log(`[TRAINING DATA] Extracted ${docText.length} chars from ${doc.name}`);
                  trainingDataContext += `Content:\n${docText}\n`;
                } else {
                  console.warn(`[TRAINING DATA] No text extracted from ${doc.name}`);
                  trainingDataContext += `(Document content not available)\n`;
                }
              } else {
                console.log(`[TRAINING DATA] No URL for ${doc.name}`);
                trainingDataContext += `(No document URL available)\n`;
              }
            }
            console.log(`[TRAINING DATA] Final training context length: ${trainingDataContext.length} chars`);
          } else {
            console.log(`[TRAINING DATA] No training documents found for zone=${accountZone}`);
          }
        } catch (trainingError) {
          console.error('[TRAINING DATA] Error loading training data:', trainingError);
          // Continue without training data - it's not critical
        }

        // Ensure we have a valid account
        let validAccountId = accountId;
        let accountDetails = null;
        
        if (!validAccountId) {
          // Find or create account for this visit
          const existingAccounts = await storage.getAccounts();
          const existingAccount = existingAccounts.find(
            (acc) => acc.name.toLowerCase() === accountName.toLowerCase()
          );
          
          if (existingAccount) {
            validAccountId = existingAccount.id;
            accountDetails = existingAccount;
            
            // Update account with new social media fields or zone if provided
            if (website || instagram || facebook || zone) {
              await storage.updateAccount(validAccountId, {
                website: website || existingAccount.website,
                instagram: instagram || existingAccount.instagram,
                facebook: facebook || existingAccount.facebook,
                zone: zone || existingAccount.zone,
              });
            }
          } else {
            // Create new account with validated data, linked to logged-in user
            const validatedAccountData = insertAccountSchema.parse({
              name: accountName,
              type: "Restaurant",
              website: website || undefined,
              instagram: instagram || undefined,
              facebook: facebook || undefined,
              zone: zone || undefined,
            });
            const newAccount = await storage.createAccount({
              ...validatedAccountData,
              userId,
              companyId,
            });
            validAccountId = newAccount.id;
            accountDetails = newAccount;
          }
        } else {
          // Fetch account details if we have an ID
          accountDetails = await storage.getAccount(validAccountId);
          
          // Authorization: Verify the account belongs to the user's company
          if (accountDetails && companyId && accountDetails.companyId !== companyId) {
            return res.status(403).json({ 
              error: "You do not have permission to create visits for this account" 
            });
          }
        }

        // Fetch company settings and determine Preferred Brand Mode
        let preferredBrandSettings: any[] = [];
        let preferredBrandMode: "simple" | "advanced" | null = null;
        try {
          // First check the company's "Preferred Brand Config Enabled" checkbox
          const company = await storage.getCompanyById(companyId);
          
          if (company?.preferredBrandConfigEnabled) {
            // Advanced mode: Use Preferred Brand Settings table for priority rules
            preferredBrandSettings = await storage.getPreferredBrandSettings(companyId);
            preferredBrandMode = "advanced";
            console.log(`Preferred Brand Config Enabled = true → Advanced Mode`);
            console.log(`Loaded ${preferredBrandSettings.length} active preferred brand settings`);
          } else if (company && company.preferredBrandsSimple && company.preferredBrandsSimple.length > 0) {
            // Simple mode: Use Preferred Brands linked field (equal priority for all)
            preferredBrandMode = "simple";
            console.log(`Using Simple Preferred Brand Mode with ${company.preferredBrandsSimple.length} preferred brands`);
          }
        } catch (prefError) {
          console.warn('Failed to load preferred brand settings:', prefError);
        }

        // Build structured approved brands list for AI validation
        // CRITICAL FIX: Fetch ALL company brands, not just the top 5 used for prioritization
        const allCompanyBrands = await storage.getAllBrandsByCompany(companyId, accountZone || undefined);
        console.log(`[APPROVED BRANDS] Fetched ${allCompanyBrands.length} total brands for company ${companyId}`);
        
        const approvedBrandsList = allCompanyBrands.map(b => ({
          id: b.id,
          name: b.name,
          category: b.category || 'Spirits',
          zones: b.zone,
        }));
        
        // Log brand names for debugging (first 20 to avoid log spam)
        const brandNamesPreview = approvedBrandsList.slice(0, 20).map(b => b.name).join(', ');
        console.log(`[APPROVED BRANDS] Brand names: ${brandNamesPreview}${approvedBrandsList.length > 20 ? ` ... and ${approvedBrandsList.length - 20} more` : ''}`);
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
              brandSpotlightInfo,
            }
          );
          console.log(`AI analysis completed successfully for account: ${accountName}`);

          // Store complete BARSCAN analysis as JSON, linked to logged-in user
          // For multiple files, store first filename with count indicator
          const getFinalFilename = (files: Express.Multer.File[]): string | null => {
            if (files.length === 0) return null;
            if (files.length === 1) return files[0].filename;
            return `${files[0].filename} (+${files.length - 1} more)`;
          };

          // Upload menu files to object storage and collect URLs
          const menuUrls: string[] = [];
          const allMenuFiles = [
            ...cocktailMenuFiles,
            ...wineListFiles,
            ...foodMenuFiles,
            ...additionalDocsFiles,
          ];
          
          for (const file of allMenuFiles) {
            try {
              const { ObjectStorageService } = await import('./objectStorage');
              const objectStorage = new ObjectStorageService();
              const uploadedUrl = await objectStorage.uploadFile(
                file.path,
                `menus/${validAccountId}/${file.filename}`,
                file.mimetype
              );
              menuUrls.push(uploadedUrl);
              console.log(`✅ Uploaded menu file: ${file.filename}`);
            } catch (uploadError: any) {
              console.error(`Failed to upload menu file ${file.filename}:`, uploadError.message);
              // Store local path as fallback
              menuUrls.push(`/uploads/${file.filename}`);
            }
          }

          const visit = await storage.createVisit({
            accountId: validAccountId,
            accountName,
            foodMenuFilename: getFinalFilename(foodMenuFiles),
            cocktailMenuFilename: getFinalFilename(cocktailMenuFiles),
            additionalDocsFilename: getFinalFilename(additionalDocsFiles),
            menuUrls: menuUrls.length > 0 ? JSON.stringify(menuUrls) : null,
            pitchSummary: analysis.accountSnapshot,
            barscanAnalysis: JSON.stringify(analysis),
          }, userId, companyId);
          console.log(`Visit created with ID: ${visit.id}`);
          
          // Attach uploaded menu files to Airtable "Uploaded Content" field
          if (menuUrls.length > 0) {
            await storage.attachUploadedContentToVisit(visit.id, menuUrls);
          }

          // Track usage and deduct 1 credit for BARSCAN report generation
          console.log(`📊 [ROUTES] Preparing to track usage for visit ${visit.id}`);
          console.log(`📊 [ROUTES]   - companyId: ${companyId}`);
          console.log(`📊 [ROUTES]   - userId: ${userId}`);
          console.log(`📊 [ROUTES]   - accountName: ${accountName}`);
          
          if (userId && companyId) {
            try {
              console.log(`📊 [ROUTES] Calling trackReportGenerated...`);
              const usageResult = await trackReportGenerated(
                companyId,
                userId,
                accountName,
                visit.id
              );
              if (usageResult.success) {
                console.log(`✅ [ROUTES] Usage tracked successfully: 1 credit deducted, ${usageResult.remainingCredits} remaining`);
              } else {
                console.error(`❌ [ROUTES] Usage tracking returned failure: ${usageResult.error}`);
              }
            } catch (usageError: any) {
              console.error(`❌ [ROUTES] Exception in usage tracking:`, usageError.message);
              console.error(`❌ [ROUTES] Full error:`, usageError);
            }
          } else {
            console.warn(`⚠️ [ROUTES] Missing session data - cannot track usage`);
            console.warn(`⚠️ [ROUTES]   - userId: ${userId || 'MISSING'}`);
            console.warn(`⚠️ [ROUTES]   - companyId: ${companyId || 'MISSING'}`);
          }

          // Generate HTML report and upload to Object Storage (Initial Report only - NO PDF yet)
          // PDF will only be generated after ALL 5 stages complete (Stage 4 / Brand Spotlight)
          try {
            console.log(`📄 [REPORT] Generating Initial Report HTML for visit ${visit.id}...`);
            const htmlContent = generateInitialReportHTML(analysis, accountName);
            const filename = `initial-report-${visit.id}.html`;
            console.log(`📄 [REPORT] HTML generated (${htmlContent.length} chars), uploading to Object Storage...`);
            
            const { publicUrl } = await objectStorage.uploadReportDocument(htmlContent, filename);
            console.log(`✅ [REPORT] Initial Report uploaded to Object Storage: ${publicUrl}`);
            
            console.log(`📄 [REPORT] Attaching report URL to Airtable Reports table...`);
            await storage.attachInitialReportToVisit(visit.id, publicUrl);
            console.log(`✅ [REPORT] Initial Report attached to visit ${visit.id}`);
            
            // NOTE: PDF generation moved to Stage 4 (after all 5 stages complete)
            // This prevents premature PDF attachment that could be overwritten
            console.log(`📄 [STAGE 1] PDF will be generated after all stages complete`);
          } catch (reportError: any) {
            console.error('❌ [REPORT] Failed to generate/upload Initial Report:');
            console.error('❌ [REPORT]   - Error message:', reportError.message);
            console.error('❌ [REPORT]   - This is expected in development mode - Object Storage only works when published');
            if (reportError.stack) {
              console.error('❌ [REPORT]   - Stack:', reportError.stack.split('\n').slice(0, 3).join('\n'));
            }
          }

          // Track brand performance in Brand Feedback Bank for each brand shown in the report
          if (analysis.brandSpecials && analysis.brandSpecials.brands.length > 0) {
            const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
            
            for (const brand of analysis.brandSpecials.brands) {
              try {
                // Generate AI summary of how the brand was presented (MOST IMPORTANT FIELD)
                const descriptionOfFeedback = await generateBrandFeedbackDescription(
                  brand.name,
                  accountName,
                  brand.position,
                  {
                    recommendedProducts: analysis.recommendedProducts,
                    brandSpotlight: analysis.brandSpotlight,
                    pitchFocus: analysis.salesTactics?.pitchFocus?.join(', '),
                    openingLines: analysis.salesTactics?.sampleLines,
                    opportunityMap: analysis.opportunityMap,
                    salesTactics: analysis.salesTactics,
                  }
                );
                
                await storage.createBrandFeedbackRecord({
                  name: `${brand.name} - ${accountName} - ${today}`,
                  brandId: brand.id,
                  paidIntensity: brand.paidIntensity,
                  reportId: visit.id,
                  accountId: validAccountId,
                  zone: accountZone || 'Unspecified',
                  country: 'United States',
                  wasShownInReport: true,
                  positionInReport: brand.position,
                  descriptionOfFeedback,
                });
              } catch (feedbackError) {
                // Log error but don't fail the entire request
                console.error(`Failed to create Brand Feedback record for brand ${brand.id}:`, feedbackError);
              }
            }
            console.log(`Created ${analysis.brandSpecials.brands.length} Brand Feedback records for visit ${visit.id}`);
          }

          // Generate and store Data Collection & Trend Insights
          try {
            console.log(`📊 [DATA INSIGHTS] Generating insights for Premeeting Report ${visit.id}...`);
            
            // Extract brands mentioned in recommendations
            const brandsRecommended: string[] = [];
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
              accountType: accountDetails?.type || 'Restaurant/Bar',
              zone: accountZone || undefined,
              reportType: 'premeeting',
              analysisContent: JSON.stringify(analysis),
              brandsRecommended,
              menuData: cocktailMenuText || wineListText || foodMenuText || undefined,
            });
            
            await storage.createDataCollectionInsight({
              reportType: 'premeeting',
              reportId: visit.id,
              distributorInsights: insights.distributorInsights,
              brandInsights: insights.brandInsights,
              accountId: validAccountId,
              companyId: companyId,
            });
            
            console.log(`✅ [DATA INSIGHTS] Insights created for Premeeting Report ${visit.id}`);
          } catch (insightError: any) {
            // Log error but don't fail the entire request
            console.error(`❌ [DATA INSIGHTS] Failed to generate insights: ${insightError.message}`);
          }

          await storage.updateAccountLastVisit(validAccountId);

          // Compute brand priorities using new system
          const brandPriorities = await storage.computeBrandPriorities({
            companyId,
            zone: accountZone,
            userId,
          });

          // Fetch phase-specific incentives (pre-meeting)
          const incentivesPreMeeting = await storage.getIncentives({
            companyId,
            territory: accountZone,
            userId,
            visibilityMode: 'Show in Pre-Meeting',
          });

          // Fetch phase-specific documents (pre-meeting)
          const workflowDocs = await storage.getWorkflowDocuments({
            companyBrandIds: brandPriorities.map(bp => bp.brandId),
            territory: accountZone,
            relevantBrandIds: brandPriorities.slice(0, 5).map(bp => bp.brandId),
          });

          res.json({ 
            visit, 
            analysis,
            brandPriorities,
            incentivesPreMeeting,
            recommendedDocumentsPreMeeting: workflowDocs.preMeetingDocuments,
          });
        } catch (analysisError: any) {
          console.error("AI analysis error:", analysisError);
          console.error("Error stack:", analysisError.stack);
          
          if (analysisError.message && analysisError.message.includes("OPENAI_API_KEY")) {
            return res.status(503).json({ 
              error: "AI analysis is not available. Please configure the OpenAI API key to enable menu analysis and pitch generation." 
            });
          }
          
          // Check for rate limiting or token issues
          if (analysisError.status === 429) {
            return res.status(429).json({ 
              error: "AI service is busy. Please wait a moment and try again." 
            });
          }
          
          // Check for context length exceeded
          if (analysisError.message && (analysisError.message.includes("context_length") || analysisError.message.includes("token"))) {
            return res.status(400).json({ 
              error: "The menu files are too large to process. Please try with smaller menu images or PDFs." 
            });
          }
          
          return res.status(500).json({ 
            error: `Analysis failed: ${analysisError.message || "Unknown error"}` 
          });
        }
      } catch (error: any) {
        console.error("Menu analysis endpoint error:", error);
        res.status(500).json({ error: error.message || "Failed to process menu analysis" });
      }
    }
  );

  // ========================================================
  // PROGRESSIVE BARSCAN - Stage-by-Stage Analysis Routes
  // ========================================================
  
  // Stage 1: Overview - Account Profiling & Menu Understanding
  app.post(
    "/api/visits/progressive-analyze",
    upload.fields([
      { name: "cocktailMenu" },
      { name: "wineList" },
      { name: "foodMenu" },
      { name: "additionalDocs" },
    ]),
    async (req, res) => {
      try {
        let { accountName, accountId, website, instagram, facebook, zone } = req.body;
        
        // Normalize FormData fields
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

        // Check credits
        const creditCheck = await checkCredits(companyId);
        if (!creditCheck.hasCredits) {
          return res.status(402).json({ 
            error: "No credits remaining",
            creditsRemaining: creditCheck.remainingCredits
          });
        }

        // Extract menu text from uploaded files
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };
        const cocktailMenuFiles = files?.cocktailMenu || [];
        const wineListFiles = files?.wineList || [];
        const foodMenuFiles = files?.foodMenu || [];
        const additionalDocsFiles = files?.additionalDocs || [];

        // Process menu files in PARALLEL for speed
        console.log(`[STAGE 1 PERF] Starting parallel menu extraction...`);
        const menuExtractionStart = Date.now();
        
        const extractFileText = async (file: Express.Multer.File): Promise<string> => {
          const buffer = fs.readFileSync(path.join(uploadsDir, file.filename));
          return extractTextFromFile(buffer, file.filename);
        };
        
        const [foodTexts, cocktailTexts, wineTexts, additionalTexts] = await Promise.all([
          Promise.all(foodMenuFiles.map(extractFileText)),
          Promise.all(cocktailMenuFiles.map(extractFileText)),
          Promise.all(wineListFiles.map(extractFileText)),
          Promise.all(additionalDocsFiles.map(extractFileText)),
        ]);
        
        // Preserve null semantics: empty arrays should result in null, not empty string
        const foodMenuText = foodTexts.length > 0 ? foodTexts.join("\n\n") || null : null;
        const cocktailMenuText = cocktailTexts.length > 0 ? cocktailTexts.join("\n\n") || null : null;
        const wineListText = wineTexts.length > 0 ? wineTexts.join("\n\n") || null : null;
        const additionalDocsText = additionalTexts.length > 0 ? additionalTexts.join("\n\n") || null : null;
        
        console.log(`[STAGE 1 PERF] Menu extraction completed in ${Date.now() - menuExtractionStart}ms`);

        if (!cocktailMenuText && !wineListText && !foodMenuText) {
          return res.status(400).json({ error: "At least one menu is required" });
        }

        // Build company context - fetch and process in PARALLEL
        console.log(`[STAGE 1 PERF] Starting parallel company docs extraction...`);
        const companyDocsStart = Date.now();
        const companyDocs = await storage.getCompanyDocuments(companyId);
        
        const companyDocTexts = await Promise.all(
          companyDocs.map(async (doc) => {
            if (!doc.documentUrl) return null;
            try {
              const response = await fetch(doc.documentUrl);
              if (response.ok) {
                const docBuffer = Buffer.from(await response.arrayBuffer());
                const docText = await extractTextFromFile(docBuffer, doc.filename || doc.title);
                return `\n\n[${doc.title}]\n${docText}`;
              }
            } catch (err) {
              console.warn(`Failed to extract company doc: ${doc.title}`);
            }
            return null;
          })
        );
        
        const fullCompanyText = companyDocTexts.filter(Boolean).join('');
        const fullContext = `COMPANY PORTFOLIO:\n${fullCompanyText}`;
        console.log(`[STAGE 1 PERF] Company docs extraction completed in ${Date.now() - companyDocsStart}ms`);

        // PARALLEL PHASE 1: Fetch account details (needed for zone) and start independent fetches
        console.log(`[STAGE 1 PERF] Starting parallel data fetching...`);
        const dataFetchStart = Date.now();
        
        const combinedMenuText = [cocktailMenuText, wineListText, foodMenuText]
          .filter(Boolean)
          .join('\n\n---\n\n');
        
        // Import document-intelligence upfront
        const { getCompanyIntelligence, getBrandIntelligenceForCompany } = await import('./document-intelligence');
        
        // These can all run in parallel - they don't depend on zone
        const [accountDetails, allBrands, companyIntelligence, accountHistoryContext] = await Promise.all([
          accountId ? storage.getAccount(accountId) : Promise.resolve(null),
          storage.getAllBrandsByCompany(companyId),
          getCompanyIntelligence(companyId),
          accountId ? buildHistoryContextForVisit(accountId, accountName, '', combinedMenuText) : Promise.resolve(''),
        ]);
        
        const accountZone = zone || accountDetails?.zone || null;
        
        // Prepare approved brands list (no async needed)
        const approvedBrandsList = allBrands.map(b => ({
          id: b.id,
          name: b.name,
          category: b.category || 'Spirits',
          zones: b.zone,
        }));
        
        // PARALLEL PHASE 2: Zone-dependent fetches
        const [brands, trainingData] = await Promise.all([
          storage.getBrandsByCompany(companyId, accountZone || undefined),
          storage.getTrainingData(accountZone || undefined, 'USA'),
        ]);
        
        // Build brand information (no async needed)
        let brandInformation = "";
        for (const brand of brands.slice(0, 10)) {
          brandInformation += `\n\n=== BRAND: ${brand.name} ===\n`;
          brandInformation += `Category: ${brand.category || 'Spirits'}\n`;
          brandInformation += `Zones: ${brand.zone.join(', ')}\n`;
        }
        
        // Process training data documents in PARALLEL
        const trainingDocTexts = await Promise.all(
          trainingData.map(async (doc) => {
            let text = `\n${doc.name}: ${doc.typeOfDocument || ''}\n`;
            if (doc.documentUrl) {
              const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
              if (docText) text += docText + "\n";
            }
            return text;
          })
        );
        const trainingDataContext = trainingDocTexts.join('');
        
        // Brand intelligence (depends on brands)
        const brandIds = brands.map(b => b.id);
        const brandIntelligenceContext = await getBrandIntelligenceForCompany(companyId, brandIds);
        
        console.log(`[STAGE 1 PERF] Data fetching completed in ${Date.now() - dataFetchStart}ms`);
        console.log(`[PROGRESSIVE BARSCAN] Fetched intelligence: company=${companyIntelligence.length} chars, brands=${brandIntelligenceContext.length} chars`);

        // Build stage options - include menuText as fallback for later stages
        const stageOptions: StageOptions = {
          accountName,
          accountWebsite: website || accountDetails?.website || null,
          accountInstagram: instagram || accountDetails?.instagram || null,
          accountFacebook: facebook || accountDetails?.facebook || null,
          cocktailMenuText,
          wineListText,
          foodMenuText,
          menuText: combinedMenuText || null, // Combined text fallback for later stages
          companyDocsContext: fullContext,
          brandInformation,
          trainingDataContext,
          accountZone,
          approvedBrandsList,
          brands,
          accountHistoryContext,
          companyIntelligence,
          brandIntelligence: brandIntelligenceContext,
          // Location data for seasonal intelligence
          accountAddress: accountDetails?.formattedAddress || undefined,
          accountCity: accountDetails?.city || undefined,
          accountState: accountDetails?.state || undefined,
          accountCountry: accountDetails?.country || 'United States',
        };

        // Generate Stage 1: Overview
        console.log(`[PROGRESSIVE BARSCAN] Starting Stage 1 for ${accountName}`);
        const stage1Result = await generateStage1Overview(stageOptions);
        console.log(`[PROGRESSIVE BARSCAN] Stage 1 complete for ${accountName}`);

        // Create or find account
        let validAccountId = accountId;
        if (!validAccountId) {
          const existingAccounts = await storage.getAccounts();
          const existingAccount = existingAccounts.find(
            (acc) => acc.name.toLowerCase() === accountName.toLowerCase()
          );
          if (existingAccount) {
            validAccountId = existingAccount.id;
          } else {
            const newAccount = await storage.createAccount({
              name: accountName,
              type: "Restaurant",
              website: website || undefined,
              instagram: instagram || undefined,
              facebook: facebook || undefined,
              zone: zone || undefined,
              userId,
              companyId,
            });
            validAccountId = newAccount.id;
          }
        }

        // Upload menu files to object storage and collect URLs
        const menuUrls: string[] = [];
        const allMenuFiles = [
          ...cocktailMenuFiles,
          ...wineListFiles,
          ...foodMenuFiles,
          ...additionalDocsFiles,
        ];
        
        for (const file of allMenuFiles) {
          try {
            const { ObjectStorageService } = await import('./objectStorage');
            const objectStorage = new ObjectStorageService();
            const uploadedUrl = await objectStorage.uploadFile(
              file.path,
              `menus/${validAccountId}/${file.filename}`,
              file.mimetype
            );
            menuUrls.push(uploadedUrl);
            console.log(`✅ Uploaded menu file: ${file.filename}`);
          } catch (uploadError: any) {
            console.error(`Failed to upload menu file ${file.filename}:`, uploadError.message);
            menuUrls.push(`/uploads/${file.filename}`);
          }
        }

        // Create visit with Stage 1 results and context stored for next stages
        // Note: combinedMenuText and accountHistoryContext are already defined above
        console.log(`[STAGE 1 DEBUG] combinedMenuText length: ${combinedMenuText?.length || 0} chars`);
        console.log(`[STAGE 1 DEBUG] Individual menus - cocktail: ${cocktailMenuText?.length || 0}, wine: ${wineListText?.length || 0}, food: ${foodMenuText?.length || 0}`);
        
        // Compute seasonal context once for all stages (will be cached on stageContext)
        const seasonalContextCache = computeSeasonalContext(stageOptions);
        stageOptions.seasonalContextCache = seasonalContextCache;
        
        const stageContext = {
          stageOptions,
          completedStages: ['stage1'],
          stage1Result,
          menuText: combinedMenuText || undefined,
          accountHistoryContext: accountHistoryContext || undefined, // Persist for subsequent stages
          seasonalContextCache: seasonalContextCache || undefined, // Persist for subsequent stages
        };

        console.log(`[STAGE 1 DEBUG] stageContext.menuText: ${stageContext.menuText?.length || 0} chars, stageOptions.menuText: ${stageOptions.menuText?.length || 0} chars, seasonalCache: ${seasonalContextCache?.length || 0} chars`);

        const visit = await storage.createVisit({
          accountId: validAccountId,
          accountName,
          cocktailMenuFilename: cocktailMenuFiles[0]?.filename || null,
          foodMenuFilename: foodMenuFiles[0]?.filename || null,
          additionalDocsFilename: additionalDocsFiles[0]?.filename || null,
          menuUrls: menuUrls.length > 0 ? JSON.stringify(menuUrls) : null,
          barscanAnalysis: JSON.stringify({
            ...stage1Result,
            menuText: combinedMenuText || undefined,
            _stageContext: stageContext,
            _currentStage: 1,
          }),
        }, userId, companyId);
        
        // Attach uploaded menu files to Airtable "Uploaded Content" field
        if (menuUrls.length > 0) {
          await storage.attachUploadedContentToVisit(visit.id, menuUrls);
        }

        res.json({
          visit,
          stage: 1,
          analysis: stage1Result,
          nextStage: 2,
        });
      } catch (error: any) {
        console.error("Progressive analyze Stage 1 error:", error);
        res.status(500).json({ error: error.message || "Stage 1 analysis failed" });
      }
    }
  );

  // Stage 1: Overview - Generate for existing visits that have menu text but no Stage 1 content
  app.post("/api/visits/:id/barscan/stage1", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage.getVisit(visitId);
      
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;

      if (!companyId) {
        return res.status(403).json({ error: "Access denied: No company affiliation found" });
      }

      // Parse existing analysis
      const currentAnalysis = JSON.parse(visit.barscanAnalysis || '{}');
      const menuText = currentAnalysis.menuText || '';

      // Get account details for zone
      const account = visit.accountId ? await storage.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || 'USA';

      // Build company context
      const companyDocs = await storage.getCompanyDocuments(companyId);
      let fullCompanyText = "";
      for (const doc of companyDocs) {
        if (doc.documentUrl) {
          try {
            const response = await fetch(doc.documentUrl);
            if (response.ok) {
              const docBuffer = Buffer.from(await response.arrayBuffer());
              const docText = await extractTextFromFile(docBuffer, doc.filename || doc.title);
              fullCompanyText += `\n\n[${doc.title}]\n${docText}`;
            }
          } catch (err) {
            console.warn(`Failed to fetch company doc: ${doc.title}`);
          }
        }
      }
      const fullContext = `COMPANY PORTFOLIO:\n${fullCompanyText}`;

      // Get brand information
      const allBrands = await storage.getAllBrandsByCompany(companyId);
      const approvedBrandsList = allBrands.map(b => ({
        id: b.id,
        name: b.name,
        category: b.category || 'Spirits',
        zones: b.zone,
      }));

      const brands = await storage.getBrandsByCompany(companyId, accountZone || undefined);
      let brandInformation = "";
      for (const brand of brands.slice(0, 10)) {
        brandInformation += `\n\n=== BRAND: ${brand.name} ===\n`;
        brandInformation += `Category: ${brand.category || 'Spirits'}\n`;
        brandInformation += `Zones: ${brand.zone.join(', ')}\n`;
      }

      // Fetch training data
      let trainingDataContext = "";
      const trainingData = await storage.getTrainingData(accountZone || undefined, 'USA');
      for (const doc of trainingData) {
        trainingDataContext += `\n${doc.name}: ${doc.typeOfDocument || ''}\n`;
        if (doc.documentUrl) {
          const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
          if (docText) trainingDataContext += docText + "\n";
        }
      }

      // Parse menu text into components (combined menuText uses "---" separators)
      // Try to detect wine list content from the combined text
      let cocktailMenuText: string | null = null;
      let wineListText: string | null = null;
      let foodMenuText: string | null = null;
      
      if (menuText) {
        // Check if text contains wine-related keywords to identify wine list
        const lowerMenu = menuText.toLowerCase();
        const hasWineContent = lowerMenu.includes('wine') || lowerMenu.includes('cabernet') || 
          lowerMenu.includes('chardonnay') || lowerMenu.includes('pinot') || lowerMenu.includes('merlot') ||
          lowerMenu.includes('by the glass') || lowerMenu.includes('btg') || lowerMenu.includes('varietal');
        const hasCocktailContent = lowerMenu.includes('cocktail') || lowerMenu.includes('margarita') ||
          lowerMenu.includes('martini') || lowerMenu.includes('old fashioned') || lowerMenu.includes('mojito');
        
        if (hasWineContent && hasCocktailContent) {
          // Both types present - try to split on common separators
          const sections = menuText.split(/---+/);
          
          // If split didn't create multiple sections, use full text for both
          if (sections.length <= 1) {
            cocktailMenuText = menuText;
            wineListText = menuText; // Let AI extract relevant parts
            console.log(`[STAGE 1 REGEN] No clear separator found, using full text for both cocktail and wine`);
          } else {
            for (const section of sections) {
              const sectionLower = section.toLowerCase();
              if (sectionLower.includes('wine') || sectionLower.includes('cabernet') || sectionLower.includes('chardonnay')) {
                wineListText = wineListText ? wineListText + '\n\n' + section.trim() : section.trim();
              } else if (sectionLower.includes('cocktail') || sectionLower.includes('beverage')) {
                cocktailMenuText = cocktailMenuText ? cocktailMenuText + '\n\n' + section.trim() : section.trim();
              } else {
                // Default to cocktail menu for unclassified sections
                cocktailMenuText = cocktailMenuText ? cocktailMenuText + '\n\n' + section.trim() : section.trim();
              }
            }
          }
        } else if (hasWineContent) {
          // Primarily wine content
          wineListText = menuText;
        } else {
          // Primarily cocktail/other content
          cocktailMenuText = menuText;
        }
      }
      
      console.log(`[STAGE 1 REGEN] Menu parsing: cocktail=${cocktailMenuText?.length || 0} chars, wine=${wineListText?.length || 0} chars`);

      // Build account history context for AI (prior visits)
      const accountHistoryContext = visit.accountId 
        ? await buildHistoryContextForVisit(visit.accountId, visit.accountName, visitId, menuText)
        : '';

      // Fetch pre-digested document intelligence
      const { getCompanyIntelligence, getBrandIntelligenceForCompany } = await import('./document-intelligence');
      const companyIntelligence = await getCompanyIntelligence(companyId);
      const brandIds = brands.map(b => b.id);
      const brandIntelligenceContext = await getBrandIntelligenceForCompany(companyId, brandIds);
      console.log(`[PROGRESSIVE BARSCAN] Fetched intelligence for regen: company=${companyIntelligence.length} chars, brands=${brandIntelligenceContext.length} chars`);

      // Build stage options - include menuText as fallback for later stages
      const stageOptions: StageOptions = {
        accountName: visit.accountName,
        accountWebsite: account?.website || null,
        accountInstagram: account?.instagram || null,
        accountFacebook: account?.facebook || null,
        cocktailMenuText,
        wineListText,
        foodMenuText,
        menuText: menuText || null, // Combined text fallback for later stages
        companyDocsContext: fullContext,
        brandInformation,
        trainingDataContext,
        accountZone,
        approvedBrandsList,
        brands,
        accountHistoryContext,
        companyIntelligence,
        brandIntelligence: brandIntelligenceContext,
        // Location data for seasonal intelligence
        accountAddress: account?.formattedAddress || undefined,
        accountCity: account?.city || undefined,
        accountState: account?.state || undefined,
        accountCountry: account?.country || 'United States',
      };

      // Generate Stage 1: Overview
      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 1 for existing visit ${visitId}`);
      const stage1Result = await generateStage1Overview(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 1 complete for visit ${visitId}`);

      // Build stage context
      // Compute seasonal context once for all stages (will be cached on stageContext)
      const seasonalContextCache = computeSeasonalContext(stageOptions);
      stageOptions.seasonalContextCache = seasonalContextCache;
      
      const stageContext = {
        stageOptions,
        completedStages: ['stage1'],
        stage1Result,
        menuText: menuText || undefined,
        accountHistoryContext: accountHistoryContext || undefined, // Persist for subsequent stages
        seasonalContextCache: seasonalContextCache || undefined, // Persist for subsequent stages
      };

      // Update visit with Stage 1 results
      const combinedAnalysis = {
        ...stage1Result,
        menuText: menuText || undefined,
        _stageContext: stageContext,
        _currentStage: 1,
      };

      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));

      res.json({
        visitId,
        stage: 1,
        analysis: stage1Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 2,
      });
    } catch (error: any) {
      console.error("Progressive analyze Stage 1 error:", error);
      res.status(500).json({ error: error.message || "Stage 1 analysis failed" });
    }
  });

  // Stage 2: Tactics - Sales Strategy & Questions
  app.post("/api/visits/:id/barscan/stage2", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage.getVisit(visitId);
      
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;

      // Parse existing analysis - fetch from object storage if needed
      let currentAnalysis = JSON.parse(visit.barscanAnalysis || '{}');
      console.log(`[STAGE 2 DEBUG] Raw analysis - menuText: ${currentAnalysis.menuText?.length || 0}, stageContext.menuText: ${currentAnalysis._stageContext?.menuText?.length || 0}, stageOptions.menuText: ${currentAnalysis._stageContext?.stageOptions?.menuText?.length || 0}`);
      
      currentAnalysis = await fetchFullAnalysisIfStored(currentAnalysis, visitId);
      console.log(`[STAGE 2 DEBUG] After fetchFull - menuText: ${currentAnalysis.menuText?.length || 0}, stageContext.menuText: ${currentAnalysis._stageContext?.menuText?.length || 0}`);
      
      const stageContext = currentAnalysis._stageContext;
      
      if (!stageContext || !stageContext.stage1Result) {
        return res.status(400).json({ error: "Stage 1 must be completed first" });
      }
      
      // Ensure menuText is available (may have been stripped from storage)
      const menuText = await ensureMenuText(stageContext, currentAnalysis, visit);
      console.log(`[STAGE 2 DEBUG] ensureMenuText returned: ${menuText?.length || 0} chars`);
      if (menuText) {
        stageContext.menuText = menuText;
      }
      
      // Initialize completedStages if missing (can happen with truncated data)
      if (!stageContext.completedStages) {
        stageContext.completedStages = [];
      }
      
      // Ensure stageOptions exists (can be stripped from truncated data)
      if (!stageContext.stageOptions) {
        stageContext.stageOptions = {};
      }
      
      // Inherit seasonalContextCache from stageContext if not on stageOptions (persisted from Stage 1)
      console.log(`[STAGE 2] seasonalContextCache - stageContext: ${stageContext.seasonalContextCache?.length || 0}, stageOptions: ${stageContext.stageOptions?.seasonalContextCache?.length || 0}`);
      if (!stageContext.stageOptions.seasonalContextCache && stageContext.seasonalContextCache) {
        stageContext.stageOptions.seasonalContextCache = stageContext.seasonalContextCache;
        console.log(`[STAGE 2] Copied seasonalContextCache from stageContext to stageOptions: ${stageContext.seasonalContextCache.length} chars`);
      }

      // Re-fetch stripped context data (company docs, training data, brand info)
      const account = visit.accountId ? await storage.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions.accountZone || 'USA';
      const stageOptions = await hydrateStageContext(stageContext.stageOptions, companyId || '', accountZone);
      
      console.log(`[STAGE 2] After hydrate - seasonalContextCache: ${stageOptions.seasonalContextCache?.length || 0} chars`);
      
      // Add prior stage results
      stageOptions.priorStages = stageContext.stage1Result;

      // Fetch Company Incentives for Tactics (from "Company Incentives" table - trade programs)
      const companyName = req.session.user?.companyName;
      const companyIncentives = companyId ? await storage.getCompanyIncentives({
        companyId,
        companyName,
        territory: accountZone,
        userId,
      }) : [];
      stageOptions.companyIncentives = companyIncentives;
      console.log(`[PROGRESSIVE BARSCAN] Fetched ${companyIncentives.length} company incentives for Stage 2`);

      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 2 for visit ${visitId}`);
      const stage2Result = await generateStage2Tactics(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 2 complete for visit ${visitId}`);

      // Update stage context
      stageContext.stage2Result = stage2Result;
      if (!stageContext.completedStages.includes('stage2')) {
        stageContext.completedStages.push('stage2');
      }

      // Combine results and update visit, preserving menu text from stageContext
      const combinedAnalysis = {
        ...stageContext.stage1Result,
        ...stage2Result,
        menuText: stageContext.menuText || currentAnalysis.menuText || undefined,
        _stageContext: stageContext,
        _currentStage: 2,
      };

      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));

      res.json({
        visitId,
        stage: 2,
        analysis: stage2Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 3,
      });
    } catch (error: any) {
      console.error("Progressive analyze Stage 2 error:", error);
      res.status(500).json({ error: error.message || "Stage 2 analysis failed" });
    }
  });

  // Stage 3: Analysis - Products, Competition, Pour Cost
  app.post("/api/visits/:id/barscan/stage3", async (req, res) => {
    try {
      const visitId = req.params.id;
      const visit = await storage.getVisit(visitId);
      
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Parse existing analysis - fetch from object storage if needed
      let currentAnalysis = JSON.parse(visit.barscanAnalysis || '{}');
      console.log(`[STAGE 3 DEBUG] Raw analysis has _storageKey: ${!!currentAnalysis._storageKey}, menuText: ${currentAnalysis.menuText?.length || 0} chars`);
      
      currentAnalysis = await fetchFullAnalysisIfStored(currentAnalysis, visitId);
      console.log(`[STAGE 3 DEBUG] After fetchFull: menuText: ${currentAnalysis.menuText?.length || 0} chars, stageContext.menuText: ${currentAnalysis._stageContext?.menuText?.length || 0} chars`);
      
      const stageContext = currentAnalysis._stageContext;
      
      if (!stageContext || !stageContext.stage2Result) {
        return res.status(400).json({ error: "Stage 2 must be completed first" });
      }
      
      // Ensure menuText is available (may have been stripped from storage)
      const menuText = await ensureMenuText(stageContext, currentAnalysis, visit);
      console.log(`[STAGE 3 DEBUG] ensureMenuText returned: ${menuText?.length || 0} chars`);
      if (menuText) {
        stageContext.menuText = menuText;
      }
      
      // Initialize completedStages if missing (can happen with truncated data)
      if (!stageContext.completedStages) {
        stageContext.completedStages = [];
      }
      
      // Ensure stageOptions exists (can be stripped from truncated data)
      if (!stageContext.stageOptions) {
        stageContext.stageOptions = {};
      }
      
      // Inherit seasonalContextCache from stageContext if not on stageOptions (persisted from Stage 1)
      if (!stageContext.stageOptions.seasonalContextCache && stageContext.seasonalContextCache) {
        stageContext.stageOptions.seasonalContextCache = stageContext.seasonalContextCache;
      }

      // Re-fetch stripped context data
      const companyId = req.session.user?.companyId || '';
      const account = visit.accountId ? await storage.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions?.accountZone || 'USA';
      
      // Combine prior stages for context
      const priorStages = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
      };

      const stageOptions = await hydrateStageContext(stageContext.stageOptions, companyId, accountZone);
      stageOptions.priorStages = priorStages;
      
      // CRITICAL: Ensure ALL menu fields are populated for consistent analysis across stages
      // Use combined menuText as fallback for ANY missing field (not just when all are empty)
      const fallbackMenuText = menuText || stageContext.menuText || currentAnalysis.menuText;
      
      if (!stageOptions.menuText || stageOptions.menuText.length === 0) {
        stageOptions.menuText = fallbackMenuText;
      }
      if (!stageOptions.wineListText || stageOptions.wineListText.length === 0) {
        stageOptions.wineListText = fallbackMenuText;
        console.log(`[STAGE 3] Set wineListText from combined menuText: ${stageOptions.wineListText?.length || 0} chars`);
      }
      if (!stageOptions.cocktailMenuText || stageOptions.cocktailMenuText.length === 0) {
        stageOptions.cocktailMenuText = fallbackMenuText;
        console.log(`[STAGE 3] Set cocktailMenuText from combined menuText: ${stageOptions.cocktailMenuText?.length || 0} chars`);
      }
      
      // Persist updated fields back to stageContext for future stages
      stageContext.stageOptions.wineListText = stageOptions.wineListText;
      stageContext.stageOptions.cocktailMenuText = stageOptions.cocktailMenuText;
      stageContext.stageOptions.menuText = stageOptions.menuText;
      
      // DEBUG: Log final menu data being sent to AI
      console.log(`[STAGE 3 DEBUG] Final stageOptions - menuText: ${stageOptions.menuText?.length || 0}, cocktailMenuText: ${stageOptions.cocktailMenuText?.length || 0}, wineListText: ${stageOptions.wineListText?.length || 0}`);

      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 3 for visit ${visitId}`);
      const stage3Result = await generateStage3Analysis(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 3 complete for visit ${visitId}`);
      
      // Debug: Log Stage 3 results to verify data
      console.log(`[STAGE 3 DEBUG] recommendedProducts count: ${stage3Result.recommendedProducts?.length || 0}`);
      if (stage3Result.recommendedProducts?.length > 0) {
        console.log(`[STAGE 3 DEBUG] First product: ${JSON.stringify(stage3Result.recommendedProducts[0])}`);
      } else {
        console.log(`[STAGE 3 DEBUG] NO recommended products returned!`);
      }
      console.log(`[STAGE 3 DEBUG] opportunityMap count: ${stage3Result.opportunityMap?.length || 0}`);

      // Update stage context
      stageContext.stage3Result = stage3Result;
      stageContext.completedStages.push('stage3');

      const combinedAnalysis = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stage3Result,
        menuText: stageContext.menuText || currentAnalysis.menuText || undefined,
        _stageContext: stageContext,
        _currentStage: 3,
      };

      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));

      res.json({
        visitId,
        stage: 3,
        analysis: stage3Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 4,
      });
    } catch (error: any) {
      console.error("Progressive analyze Stage 3 error:", error);
      res.status(500).json({ error: error.message || "Stage 3 analysis failed" });
    }
  });

  // Stage 4: Wine Deep Dive - Comprehensive wine analysis (NEW)
  app.post("/api/visits/:id/barscan/stage4", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const visit = await storage.getVisit(visitId);
      
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Parse existing analysis - fetch from object storage if needed
      let currentAnalysis = JSON.parse(visit.barscanAnalysis || '{}');
      currentAnalysis = await fetchFullAnalysisIfStored(currentAnalysis, visitId);
      const stageContext = currentAnalysis._stageContext;
      
      if (!stageContext || !stageContext.stage3Result) {
        return res.status(400).json({ error: "Stage 3 must be completed first" });
      }
      
      // Ensure menuText is available (may have been stripped from storage)
      const menuText = await ensureMenuText(stageContext, currentAnalysis, visit);
      if (menuText) {
        stageContext.menuText = menuText;
        console.log(`[STAGE 4] Restored menuText: ${menuText.length} chars`);
      }
      
      // Initialize completedStages if missing (can happen with truncated data)
      if (!stageContext.completedStages) {
        stageContext.completedStages = [];
      }
      
      // Ensure stageOptions exists (can be stripped from truncated data)
      if (!stageContext.stageOptions) {
        stageContext.stageOptions = {};
      }
      
      // Inherit seasonalContextCache from stageContext if not on stageOptions (persisted from Stage 1)
      if (!stageContext.stageOptions.seasonalContextCache && stageContext.seasonalContextCache) {
        stageContext.stageOptions.seasonalContextCache = stageContext.seasonalContextCache;
      }

      // Re-fetch stripped context data
      const account = visit.accountId ? await storage.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions?.accountZone || 'USA';

      // Combine all prior stages for context
      const priorStages = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
      };

      const stageOptions = await hydrateStageContext(stageContext.stageOptions, companyId || '', accountZone);
      stageOptions.priorStages = priorStages;
      
      // CRITICAL FIX: Ensure wine analysis has access to menu data
      // Set BOTH wineListText AND menuText from the combined menu text
      // This ensures buildBaseContext gets wine data regardless of which field it checks
      if (!stageOptions.wineListText || stageOptions.wineListText.length === 0) {
        stageOptions.wineListText = menuText;
        console.log(`[STAGE 4] Set wineListText from combined menuText: ${stageOptions.wineListText?.length || 0} chars`);
      }
      if (!stageOptions.menuText || stageOptions.menuText.length === 0) {
        stageOptions.menuText = menuText;
      }
      
      // Persist updated fields back to stageContext for future stages (Stage 5, 6)
      stageContext.stageOptions.wineListText = stageOptions.wineListText;
      stageContext.stageOptions.menuText = stageOptions.menuText;
      
      console.log(`[STAGE 4] Final menu data - wineListText: ${stageOptions.wineListText?.length || 0} chars, menuText: ${stageOptions.menuText?.length || 0} chars`);

      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 4 (Wine Deep Dive) for visit ${visitId}`);
      const stage4Result = await generateStage4WineDeepDive(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 4 Wine Deep Dive complete for visit ${visitId}`);

      // Store stage 4 result in context for Stage 5
      stageContext.stage4WineResult = stage4Result;

      // Build combined analysis including stage 4 (but not complete yet - need stages 5 & 6)
      const combinedAnalysis = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
        ...stage4Result,
        menuText: stageContext.menuText || currentAnalysis.menuText || undefined,
        _stageContext: stageContext,
        _currentStage: 4,
      };

      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));

      res.json({
        visitId,
        stage: 4,
        analysis: stage4Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 5,
      });
    } catch (error: any) {
      console.error("Progressive analyze Stage 4 Wine error:", error);
      res.status(500).json({ error: error.message || "Stage 4 Wine analysis failed" });
    }
  });

  // Stage 5: Prep - Meeting Prep, Custom Cocktails (was Stage 4)
  app.post("/api/visits/:id/barscan/stage5", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const visit = await storage.getVisit(visitId);
      
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Parse existing analysis - fetch from object storage if needed
      let currentAnalysis = JSON.parse(visit.barscanAnalysis || '{}');
      currentAnalysis = await fetchFullAnalysisIfStored(currentAnalysis, visitId);
      const stageContext = currentAnalysis._stageContext;
      
      // Check for Stage 4 Wine result (new flow) OR legacy Stage 3 result
      if (!stageContext || (!stageContext.stage4WineResult && !stageContext.stage3Result)) {
        return res.status(400).json({ error: "Stage 4 must be completed first" });
      }
      
      // Ensure menuText is available (may have been stripped from storage)
      const menuText = await ensureMenuText(stageContext, currentAnalysis, visit);
      if (menuText) {
        stageContext.menuText = menuText;
      }
      
      // Initialize completedStages if missing (can happen with truncated data)
      if (!stageContext.completedStages) {
        stageContext.completedStages = [];
      }
      
      // Ensure stageOptions exists (can be stripped from truncated data)
      if (!stageContext.stageOptions) {
        stageContext.stageOptions = {};
      }
      
      // Inherit seasonalContextCache from stageContext if not on stageOptions (persisted from Stage 1)
      if (!stageContext.stageOptions.seasonalContextCache && stageContext.seasonalContextCache) {
        stageContext.stageOptions.seasonalContextCache = stageContext.seasonalContextCache;
      }

      // Re-fetch stripped context data
      const account = visit.accountId ? await storage.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions?.accountZone || 'USA';

      // Combine all prior stages for context
      const priorStages = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
        ...(stageContext.stage4WineResult || {}),
      };

      // Fetch Company Incentives (from "Company Incentives" table - for trade programs)
      const userId = req.session.user?.userId;
      const companyName = req.session.user?.companyName;
      const companyIncentives = companyId ? await storage.getCompanyIncentives({
        companyId,
        companyName,
        territory: accountZone,
        userId,
      }) : [];
      console.log(`[PROGRESSIVE BARSCAN] Fetched ${companyIncentives.length} company incentives for Stage 5`);

      const stageOptions = await hydrateStageContext(stageContext.stageOptions, companyId || '', accountZone);
      stageOptions.priorStages = priorStages;
      stageOptions.companyIncentives = companyIncentives;

      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 5 (Prep) for visit ${visitId}`);
      const stage5Result = await generateStage5Prep(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 5 Prep complete for visit ${visitId}`);

      // Store stage 5 result in context for Stage 6
      stageContext.stage5PrepResult = stage5Result;

      // Build combined analysis including stage 5 (but not complete yet - need stage 6)
      const combinedAnalysis = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
        ...(stageContext.stage4WineResult || {}),
        ...stage5Result,
        menuText: stageContext.menuText || currentAnalysis.menuText || undefined,
        _stageContext: stageContext,
        _currentStage: 5,
      };

      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis));

      res.json({
        visitId,
        stage: 5,
        analysis: stage5Result,
        fullAnalysis: combinedAnalysis,
        nextStage: 6,
      });
    } catch (error: any) {
      console.error("Progressive analyze Stage 5 Prep error:", error);
      res.status(500).json({ error: error.message || "Stage 5 Prep analysis failed" });
    }
  });

  // Stage 6: Brand Spotlight - Final stage with PDF generation (was Stage 5)
  app.post("/api/visits/:id/barscan/stage6", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const userId = req.session.user?.userId;
      const visit = await storage.getVisit(visitId);
      
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Parse existing analysis - fetch from object storage if needed
      let currentAnalysis = JSON.parse(visit.barscanAnalysis || '{}');
      currentAnalysis = await fetchFullAnalysisIfStored(currentAnalysis, visitId);
      const stageContext = currentAnalysis._stageContext;
      
      // Check for Stage 5 Prep result (new flow) OR legacy Stage 4 result
      if (!stageContext || (!stageContext.stage5PrepResult && !stageContext.stage4Result)) {
        return res.status(400).json({ error: "Stage 5 must be completed first" });
      }
      
      // Ensure menuText is available (may have been stripped from storage)
      const menuText = await ensureMenuText(stageContext, currentAnalysis, visit);
      if (menuText) {
        stageContext.menuText = menuText;
      }
      
      // Initialize completedStages if missing (can happen with truncated data)
      if (!stageContext.completedStages) {
        stageContext.completedStages = [];
      }
      
      // Ensure stageOptions exists (can be stripped from truncated data)
      if (!stageContext.stageOptions) {
        stageContext.stageOptions = {};
      }
      
      // Inherit seasonalContextCache from stageContext if not on stageOptions (persisted from Stage 1)
      if (!stageContext.stageOptions.seasonalContextCache && stageContext.seasonalContextCache) {
        stageContext.stageOptions.seasonalContextCache = stageContext.seasonalContextCache;
      }

      // Re-fetch stripped context data
      const account = visit.accountId ? await storage.getAccount(visit.accountId) : null;
      const accountZone = account?.zone || stageContext.stageOptions?.accountZone || 'USA';

      // Combine all prior stages for context
      const priorStages = {
        ...stageContext.stage1Result,
        ...stageContext.stage2Result,
        ...stageContext.stage3Result,
        ...(stageContext.stage4WineResult || {}),
        ...(stageContext.stage5PrepResult || stageContext.stage4Result || {}),
      };

      // Fetch incentives and brand spotlight info
      const activeIncentives = companyId ? await storage.getIncentives({
        companyId,
        territory: accountZone,
        userId,
      }) : [];

      // Hydrate the context first
      const baseStageOptions = await hydrateStageContext(stageContext.stageOptions, companyId || '', accountZone);

      // Check for paid brands (any positive Paid Intensity qualifies)
      const paidBrands = baseStageOptions.brands?.filter((b: any) => b.paidIntensity > 0) || [];
      const hasPaidBrands = paidBrands.length > 0;
      
      let brandSpotlightInfo = "";
      if (hasPaidBrands) {
        for (const brand of paidBrands) {
          brandSpotlightInfo += `\n=== SPOTLIGHT: ${brand.name} ===\n`;
          brandSpotlightInfo += `Category: ${brand.category || 'Spirits'}\n`;
          brandSpotlightInfo += `Zones: ${brand.zone.join(', ')}\n`;
        }
      }

      const stageOptions = {
        ...baseStageOptions,
        priorStages,
        incentives: activeIncentives,
        hasPaidBrands,
        brandSpotlightInfo,
      };

      console.log(`[PROGRESSIVE BARSCAN] Starting Stage 6 (Brand Spotlight) for visit ${visitId}`);
      const stage6Result = await generateStage6BrandSpotlight(stageOptions);
      console.log(`[PROGRESSIVE BARSCAN] Stage 6 Brand Spotlight complete for visit ${visitId}`);

      // Build final combined analysis (without internal stage context)
      const finalAnalysis = combineStageResults(
        stageContext.stage1Result,
        stageContext.stage2Result,
        stageContext.stage3Result,
        stageContext.stage4WineResult || {},
        stageContext.stage5PrepResult || stageContext.stage4Result || {},
        stage6Result
      );
      
      // Preserve menu text from stageContext for reports (most reliable source)
      const persistedMenuText = stageContext.menuText || currentAnalysis.menuText;
      if (persistedMenuText) {
        (finalAnalysis as any).menuText = persistedMenuText;
      }

      // Generate full text Report Content for archiving
      const reportContent = generateReportContentText(finalAnalysis, visit.accountName);
      console.log(`📝 [STAGE 6] Generated Report Content: ${reportContent.length} chars`);
      console.log(`📝 [STAGE 6] Report Content preview: ${reportContent.substring(0, 500)}...`);

      // Update visit with final analysis and report content
      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(finalAnalysis), reportContent);
      console.log(`📝 [STAGE 6] Called updateVisitBarscanAnalysis with reportContent`);

      // Track usage (only after ALL stages complete)
      if (companyId && userId) {
        try {
          await trackReportGenerated(companyId, userId, visit.accountName, visitId);
        } catch (e) {
          console.error("Usage tracking error:", e);
        }
      }

      // Update account last visit
      await storage.updateAccountLastVisit(visit.accountId);

      // Generate combined PDF with all 6 stages and upload to Airtable
      let pdfUrl: string | null = null;
      try {
        console.log(`\n========== PDF GENERATION START ==========`);
        console.log(`📄 [STEP 1] Starting PDF generation for visit: ${visitId}`);
        console.log(`📄 [STEP 1] Account name: ${visit.accountName}`);
        
        // Enhanced debug: Log exact data structure before PDF generation
        console.log(`📄 [STEP 2] Checking finalAnalysis structure...`);
        console.log(`📄 [STEP 2] finalAnalysis keys: ${Object.keys(finalAnalysis).join(', ')}`);
        console.log(`📄 [STEP 2] wineDeepDive: ${(finalAnalysis as any).wineDeepDive ? 'present' : 'missing'}`);
        console.log(`📄 [STEP 2] opportunityMap: ${Array.isArray(finalAnalysis.opportunityMap) 
          ? `${finalAnalysis.opportunityMap.length} items` 
          : typeof finalAnalysis.opportunityMap}`);
        console.log(`📄 [STEP 2] recommendedProducts: ${finalAnalysis.recommendedProducts?.length || 0} items`);
        console.log(`📄 [STEP 2] preMeetingChecklist: ${finalAnalysis.preMeetingChecklist?.length || 0} items`);
        console.log(`📄 [STEP 2] brandSpotlightByCategory: ${finalAnalysis.brandSpotlightByCategory ? 'present' : 'missing'}`);
        
        // Generate combined HTML with all 6 sections
        console.log(`📄 [STEP 3] Generating HTML...`);
        const combinedHtml = generateCombinedBarscanReportHTML(finalAnalysis, visit.accountName);
        console.log(`✅ [STEP 3] Generated HTML length: ${combinedHtml.length} chars`);
        
        // Convert to PDF and upload
        console.log(`📄 [STEP 4] Converting HTML to PDF and uploading...`);
        const pdfFilename = `premeeting-report-${visitId}.pdf`;
        console.log(`📄 [STEP 4] PDF filename: ${pdfFilename}`);
        
        const uploadResult = await objectStorage.uploadStyledHtmlReportPdf(combinedHtml, visit.accountName, pdfFilename);
        console.log(`✅ [STEP 4] Upload result:`, JSON.stringify(uploadResult));
        
        // uploadResult.publicUrl already contains the full URL from objectStorage
        // (it builds the URL internally using APP_URL or REPLIT_DEV_DOMAIN)
        pdfUrl = uploadResult.publicUrl;
        
        // If the URL is still relative (no base URL was available), try to add it here
        console.log(`📄 [STEP 5] Checking URL format...`);
        if (pdfUrl && !pdfUrl.startsWith('http')) {
          const baseUrl = process.env.APP_URL || 
                         (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : null);
          console.log(`📄 [STEP 5] URL is relative, baseUrl: ${baseUrl}`);
          if (baseUrl) {
            pdfUrl = `${baseUrl}${pdfUrl}`;
          }
        }
        console.log(`✅ [STEP 5] Final PDF URL: ${pdfUrl}`)
        
        // Attach PDF to Airtable Reports table "Premeeting Report" field
        console.log(`📄 [STEP 6] Attaching to Airtable...`);
        console.log(`📄 [STEP 6] Visit ID: ${visitId}`);
        console.log(`📄 [STEP 6] PDF URL: ${pdfUrl}`);
        console.log(`📄 [STEP 6] Report Content length: ${reportContent.length} chars`);
        
        await storage.attachPremeetingReportToVisit(visitId, pdfUrl, reportContent);
        console.log(`✅ [STEP 6] Premeeting Report attached to Airtable!`);
        console.log(`========== PDF GENERATION COMPLETE ==========\n`);
        
      } catch (pdfError: any) {
        console.error(`\n========== PDF GENERATION FAILED ==========`);
        console.error(`❌ Error message: ${pdfError.message}`);
        console.error(`❌ Error name: ${pdfError.name}`);
        console.error(`❌ Error stack:\n${pdfError.stack}`);
        if (pdfError.code) console.error(`❌ Error code: ${pdfError.code}`);
        if (pdfError.statusCode) console.error(`❌ Status code: ${pdfError.statusCode}`);
        console.error(`❌ Full error object:`, pdfError);
        console.error(`==========================================\n`);
        // Don't fail the entire request if PDF upload fails
      }

      res.json({
        visitId,
        stage: 6,
        analysis: stage6Result,
        fullAnalysis: finalAnalysis,
        complete: true,
        pdfUrl, // Include PDF URL in response if available
      });
    } catch (error: any) {
      console.error("Progressive analyze Stage 6 error:", error);
      res.status(500).json({ error: error.message || "Stage 6 analysis failed" });
    }
  });

  // Wine Intelligence Report generation endpoint
  app.post("/api/visits/:id/wine-intelligence", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const visit = await storage.getVisit(visitId);
      
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Parse existing analysis
      let currentAnalysis: any = {};
      if (visit.barscanAnalysis) {
        try {
          currentAnalysis = typeof visit.barscanAnalysis === 'string' 
            ? JSON.parse(visit.barscanAnalysis) 
            : visit.barscanAnalysis;
        } catch (e) {
          console.error("Failed to parse barscanAnalysis:", e);
        }
      }

      // If wine intelligence already exists, return it
      if (currentAnalysis.wineIntelligence) {
        return res.json({
          visitId,
          wineIntelligence: currentAnalysis.wineIntelligence,
          fullAnalysis: currentAnalysis,
        });
      }

      // Build context for AI
      const menuText = currentAnalysis.menuText || currentAnalysis._stageContext?.menuText || "";
      const accountName = visit.accountName;
      
      // Extract any wine SKUs from existing analysis (e.g., recommendedProducts or brandSpotlight)
      let wineSkus: string[] = [];
      try {
        // Check brandSpotlightByCategory for wine brands
        const wineSpotlight = currentAnalysis.brandSpotlightByCategory?.wine;
        if (wineSpotlight && Array.isArray(wineSpotlight)) {
          wineSkus = wineSpotlight.map((b: any) => b.brandName).filter(Boolean);
        }
        // Also check recommendedProducts
        if (currentAnalysis.recommendedProducts && Array.isArray(currentAnalysis.recommendedProducts)) {
          const wineProducts = currentAnalysis.recommendedProducts
            .filter((p: any) => p.category?.toLowerCase() === 'wine')
            .map((p: any) => p.skuName)
            .filter(Boolean);
          wineSkus = [...wineSkus, ...wineProducts];
        }
      } catch (e) {
        console.log("Could not extract wine SKUs:", e);
      }

      console.log(`[WINE INTELLIGENCE] Generating for visit ${visitId}, account: ${accountName}`);

      // Generate Wine Intelligence Report using OpenAI
      const wineIntelligence = await generateWineIntelligenceReport({
        accountName,
        menuText,
        wineSkus,
        existingAnalysis: currentAnalysis,
      });

      // Update analysis with wine intelligence
      currentAnalysis.wineIntelligence = wineIntelligence;
      
      // Save updated analysis
      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(currentAnalysis));
      console.log(`[WINE INTELLIGENCE] Saved to visit ${visitId}`);

      res.json({
        visitId,
        wineIntelligence,
        fullAnalysis: currentAnalysis,
      });
    } catch (error: any) {
      console.error("Wine Intelligence generation error:", error);
      res.status(500).json({ error: error.message || "Wine Intelligence generation failed" });
    }
  });

  // Note: /api/reports/generate-all is now handled by report-routes.ts
  // The duplicate route was removed to prevent double generation

  // News RSS Feed endpoint - fetches industry news from F&B sources
  app.get("/api/news", async (req, res) => {
    try {
      // F&B industry RSS feeds to aggregate
      const rssFeeds = [
        { url: "https://www.beveragedaily.com/rss/News", source: "Beverage Daily", color: "#0EA5E9" },
        { url: "https://www.thedrinksbusiness.com/feed/", source: "The Drinks Business", color: "#8B5CF6" },
        { url: "https://www.barmagazine.co.uk/feed/", source: "Bar Magazine", color: "#F59E0B" },
      ];
      
      const allNews: Array<{
        id: string;
        title: string;
        description: string;
        link: string;
        pubDate: string;
        source: string;
        sourceColor: string;
        imageUrl: string | null;
      }> = [];
      
      // Helper function to extract image URL from RSS item
      const extractImageUrl = (item: string, description: string): string | null => {
        // Try media:content
        const mediaContentMatch = item.match(/<media:content[^>]*url=["']([^"']+)["'][^>]*>/i);
        if (mediaContentMatch) return mediaContentMatch[1];
        
        // Try media:thumbnail
        const mediaThumbnailMatch = item.match(/<media:thumbnail[^>]*url=["']([^"']+)["'][^>]*>/i);
        if (mediaThumbnailMatch) return mediaThumbnailMatch[1];
        
        // Try enclosure
        const enclosureMatch = item.match(/<enclosure[^>]*url=["']([^"']+)["'][^>]*type=["']image[^"']*["'][^>]*>/i) ||
                              item.match(/<enclosure[^>]*type=["']image[^"']*["'][^>]*url=["']([^"']+)["'][^>]*>/i);
        if (enclosureMatch) return enclosureMatch[1];
        
        // Try image tag
        const imageMatch = item.match(/<image>[\s\S]*?<url>(.*?)<\/url>[\s\S]*?<\/image>/i);
        if (imageMatch) return imageMatch[1];
        
        // Try to find image in description (often contains img tags)
        const descImgMatch = description.match(/<img[^>]*src=["']([^"']+)["'][^>]*>/i);
        if (descImgMatch) return descImgMatch[1];
        
        // Try content:encoded
        const contentEncoded = item.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/i);
        if (contentEncoded) {
          const contentImgMatch = contentEncoded[1].match(/<img[^>]*src=["']([^"']+)["'][^>]*>/i);
          if (contentImgMatch) return contentImgMatch[1];
        }
        
        return null;
      };
      
      // Fetch and parse RSS feeds (with timeout and error handling)
      for (const feed of rssFeeds) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          
          const response = await fetch(feed.url, { 
            signal: controller.signal,
            headers: { 
              "User-Agent": "Spirit Sales Companion/1.0",
              "Accept": "application/rss+xml, application/xml, text/xml"
            }
          });
          clearTimeout(timeout);
          
          if (!response.ok) continue;
          
          const text = await response.text();
          
          // Simple XML parsing for RSS items
          const items = text.match(/<item[\s\S]*?<\/item>/g) || [];
          
          for (const item of items.slice(0, 5)) {
            const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>|<title>(.*?)<\/title>/);
            const descMatch = item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>|<description>(.*?)<\/description>/);
            const linkMatch = item.match(/<link>(.*?)<\/link>/);
            const pubDateMatch = item.match(/<pubDate>(.*?)<\/pubDate>/);
            
            const title = (titleMatch?.[1] || titleMatch?.[2] || "").trim();
            const rawDescription = descMatch?.[1] || descMatch?.[2] || "";
            const description = rawDescription.replace(/<[^>]*>/g, "").trim().slice(0, 200);
            const link = (linkMatch?.[1] || "").trim();
            const pubDate = pubDateMatch?.[1] || new Date().toISOString();
            
            // Extract image URL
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
          // Continue with other feeds
        }
      }
      
      // Sort by date (newest first) and limit results
      allNews.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
      
      res.json(allNews.slice(0, 20));
    } catch (error: any) {
      console.error("News feed error:", error);
      res.status(500).json({ error: "Failed to fetch news" });
    }
  });

  // Messages API - fetches messages sent TO the user from User Messages table in Airtable
  // These are one-way messages from org admins (via Softr) to sales reps on the iOS app
  app.get("/api/messages", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      
      console.log(`[Messages API] Request received - userId: ${userId}, companyId: ${companyId}`);
      
      if (!userId) {
        console.log(`[Messages API] No userId in session, returning 401`);
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      // companyId is required for multi-tenant data isolation
      if (!companyId) {
        console.error(`[Messages API] SECURITY: User ${userId} has no companyId, blocking message access`);
        return res.status(403).json({ error: "Company association required to access messages" });
      }

      console.log(`[Messages API] Fetching messages for user ${userId} in company ${companyId}`);
      
      // Fetch messages where this user is the Target User (inbox)
      // Pass companyId for multi-tenant data isolation
      const messages = await storage.getMessagesForUser(userId, companyId);
      console.log(`[Messages API] Got ${messages.length} messages from storage`);
      
      // Transform UserMessage to the format expected by the frontend (AdminMessage-like)
      const transformedMessages = messages.map(msg => ({
        id: msg.id,
        title: msg.userName || 'Team Message', // Use sender's name as title
        content: msg.content,
        linkUrl: null,
        linkText: null,
        priority: 'normal' as const,
        targetType: 'user' as const,
        targetCompanyId: msg.companyId,
        targetUserId: msg.targetUserId,
        expiresAt: null,
        createdAt: msg.createdAt,
        isRead: msg.isRead,
      }));
      
      res.json(transformedMessages);
    } catch (error: any) {
      console.error("Error fetching user messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // User Messages API - get messages sent by the current user
  app.get("/api/user-messages", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const messages = await storage.getUserMessages(userId);
      res.json(messages);
    } catch (error: any) {
      console.error("Error fetching user messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Send a new message from user to teammate
  app.post("/api/user-messages", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      const userName = req.session.user?.name;
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { content, targetUserId, targetUserName } = req.body;
      if (!content || typeof content !== 'string' || content.trim().length === 0) {
        return res.status(400).json({ error: "Message content is required" });
      }

      const message = await storage.createUserMessage({
        content: content.trim(),
        userId,
        userName: userName ?? null,
        companyId: companyId ?? null,
        companyName: companyName ?? null,
        targetUserId: targetUserId || null,
        targetUserName: targetUserName || null,
      });
      
      res.json(message);
    } catch (error: any) {
      console.error("Error sending user message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // Get teammates in the same company for messaging
  app.get("/api/teammates", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;
      
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      if (!companyId) {
        return res.json([]); // No company, no teammates
      }

      const teammates = await storage.getTeammates(companyId, userId);
      res.json(teammates);
    } catch (error: any) {
      console.error("Error fetching teammates:", error);
      res.status(500).json({ error: "Failed to fetch teammates" });
    }
  });

  // Action Items API
  app.get("/api/action-items", async (req, res) => {
    try {
      const userId = req.session.user?.userId;
      
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const items = await storage.getActionItemsByUser(userId);
      res.json(items);
    } catch (error: any) {
      console.error("Error fetching action items:", error);
      res.status(500).json({ error: "Failed to fetch action items" });
    }
  });

  app.get("/api/visits/:id/action-items", async (req, res) => {
    try {
      const items = await storage.getActionItemsByVisit(req.params.id);
      res.json(items);
    } catch (error: any) {
      console.error("Error fetching action items for visit:", error);
      res.status(500).json({ error: "Failed to fetch action items" });
    }
  });

  app.patch("/api/action-items/:id", async (req, res) => {
    try {
      const { status } = req.body;
      // Normalize status to lowercase for consistency
      const normalizedStatus = status?.toLowerCase() === 'complete' ? 'complete' : 'open';
      console.log(`[Action Items] Updating ${req.params.id} status to: ${normalizedStatus}`);
      await storage.updateActionItem(req.params.id, { status: normalizedStatus });
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error updating action item:", error);
      res.status(500).json({ error: "Failed to update action item" });
    }
  });

  // Action Report Generation
  app.post("/api/visits/:id/action-report", async (req, res) => {
    try {
      const { meetingNotes } = req.body;
      const visitId = req.params.id;
      const userId = req.session.user?.userId;

      if (!meetingNotes) {
        return res.status(400).json({ error: "Meeting notes are required" });
      }

      // Get the visit
      const visit = await storage.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Save meeting notes first
      await storage.updateVisitMeetingNotes(visitId, meetingNotes);

      // Get account zone for training data
      const account = await storage.getAccount(visit.accountId);
      const accountZone = account?.zone || undefined;

      // Fetch training data for action report generation
      let trainingDataContext = "";
      try {
        const trainingData = await storage.getTrainingData(accountZone, 'USA');
        if (trainingData.length > 0) {
          trainingDataContext = "TRAINING MATERIALS:\n";
          for (const doc of trainingData) {
            trainingDataContext += `\n--- ${doc.name} (${doc.typeOfDocument || 'General'}) ---\n`;
            if (doc.documentUrl) {
              const { extractTextFromAttachmentURL } = await import("./ai");
              const docText = await extractTextFromAttachmentURL(doc.documentUrl, doc.filename);
              if (docText) {
                trainingDataContext += docText + "\n";
              }
            }
          }
        }
      } catch (trainingError) {
        console.warn('Failed to load training data for action report:', trainingError);
      }

      // Get companyId from session for linking action items
      const companyId = (req.session as any)?.user?.companyId;

      // Fetch pre-digested document intelligence for deeper action report
      let companyIntelligence = "";
      let brandIntelligenceContext = "";
      if (companyId) {
        try {
          const { getCompanyIntelligence, getBrandIntelligenceForCompany } = await import('./document-intelligence');
          companyIntelligence = await getCompanyIntelligence(companyId);
          const brands = await storage.getBrandsByCompany(companyId, accountZone);
          const brandIds = brands.map(b => b.id);
          brandIntelligenceContext = await getBrandIntelligenceForCompany(companyId, brandIds);
          console.log(`[ACTION REPORT] Fetched intelligence: company=${companyIntelligence.length} chars, brands=${brandIntelligenceContext.length} chars`);
        } catch (intellError) {
          console.warn('[ACTION REPORT] Failed to fetch document intelligence:', intellError);
        }
      }

      // Generate action report using AI
      const { generateActionReport } = await import("./ai");
      const actionReport = await generateActionReport(
        meetingNotes,
        visit.barscanAnalysis || "",
        visit.accountName,
        trainingDataContext,
        {
          companyIntelligence,
          brandIntelligence: brandIntelligenceContext,
        }
      );

      // Save action report
      await storage.updateVisitActionReport(visitId, JSON.stringify(actionReport));

      // Create action items in Airtable with AI-generated names and proper linking
      const createdActionItemIds: string[] = [];
      if (actionReport.actionItems && actionReport.actionItems.length > 0) {
        for (const item of actionReport.actionItems) {
          const createdItem = await storage.createActionItem({
            visitId: visitId,
            accountId: visit.accountId,
            userId: userId || null,
            companyId: companyId || null,
            name: item.name || null, // AI-generated title
            description: item.description,
            status: "open",
            dueDate: item.dueDate ? new Date(item.dueDate) : null,
          });
          createdActionItemIds.push(createdItem.id);
        }
      }

      // Generate PDF Action Report and upload to Object Storage with proper structured sections
      try {
        const pdfFilename = `action-report-${visitId}.pdf`;
        
        console.log(`📄 [ACTION REPORT] Generating PDF for visit ${visitId}...`);
        
        // Use dedicated Action Report PDF generator with structured sections (Meeting Score, Summary, Outcomes, Actions, etc.)
        const { publicUrl } = await objectStorage.uploadActionReportPdf(actionReport, visit.accountName, pdfFilename);
        console.log(`✅ Action Report PDF uploaded to Object Storage: ${publicUrl}`);
        
        // Generate text content for "Action Report Content" field
        const reportContent = generateActionReportTextContent(actionReport, visit.accountName);
        
        // Attach the report URL and content to the Reports table (main location)
        await storage.attachActionReportToVisit(visitId, publicUrl, reportContent);
        
        // Also attach to all created action items for easy access
        for (const actionItemId of createdActionItemIds) {
          await storage.attachActionReportToActionItem(actionItemId, publicUrl, reportContent);
        }
      } catch (reportError) {
        console.error('Failed to generate/upload Action Report PDF:', reportError);
      }

      // Generate and store Data Collection & Trend Insights for Action Report
      try {
        console.log(`📊 [DATA INSIGHTS] Generating insights for Action Report ${visitId}...`);
        
        // Extract brands mentioned in action items
        const brandsRecommended: string[] = [];
        if (actionReport.actionItems) {
          for (const item of actionReport.actionItems) {
            // Extract brand mentions from action item descriptions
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
          accountType: 'Restaurant/Bar',
          zone: accountZone || undefined,
          reportType: 'action',
          analysisContent: JSON.stringify(actionReport),
          brandsRecommended,
          menuData: meetingNotes,
        });
        
        await storage.createDataCollectionInsight({
          reportType: 'action',
          reportId: visitId,
          distributorInsights: insights.distributorInsights,
          brandInsights: insights.brandInsights,
          accountId: visit.accountId,
          companyId: companyId || undefined,
        });
        
        console.log(`✅ [DATA INSIGHTS] Insights created for Action Report ${visitId}`);
      } catch (insightError: any) {
        // Log error but don't fail the entire request
        console.error(`❌ [DATA INSIGHTS] Failed to generate Action Report insights: ${insightError.message}`);
      }

      // Compute brand priorities and fetch post-meeting phase data
      let brandPriorities: any[] = [];
      let incentivesPostMeeting: any[] = [];
      let recommendedDocumentsPostMeeting: any[] = [];

      if (companyId) {
        brandPriorities = await storage.computeBrandPriorities({
          companyId,
          zone: accountZone,
          userId,
        });

        incentivesPostMeeting = await storage.getIncentives({
          companyId,
          territory: accountZone,
          userId,
          visibilityMode: 'Show in Post-Meeting',
        });

        const workflowDocs = await storage.getWorkflowDocuments({
          companyBrandIds: brandPriorities.map(bp => bp.brandId),
          territory: accountZone,
          relevantBrandIds: brandPriorities.slice(0, 5).map(bp => bp.brandId),
        });
        recommendedDocumentsPostMeeting = workflowDocs.followUpDocuments;
      }

      res.json({ 
        success: true, 
        actionReport,
        brandPriorities,
        incentivesPostMeeting,
        recommendedDocumentsPostMeeting,
      });
    } catch (error: any) {
      console.error("Error generating action report:", error);
      res.status(500).json({ error: error.message || "Failed to generate action report" });
    }
  });

  // Complete Visit - Marks the visit as completed/locked (can only be done once)
  app.post("/api/visits/:id/complete", async (req, res) => {
    try {
      const visitId = req.params.id;
      
      // Get the visit first to check if already completed
      const visit = await storage.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }
      
      // Check if already completed
      if (visit.isCompleted) {
        return res.status(400).json({ error: "Visit already completed", isCompleted: true });
      }
      
      // Mark the visit as completed
      await storage.completeVisit(visitId);
      
      // Update account's last visit date
      if (visit.accountId) {
        await storage.updateAccountLastVisit(visit.accountId);
      }
      
      res.json({ 
        success: true, 
        message: "Visit completed successfully",
        visitId,
      });
    } catch (error: any) {
      console.error("Error completing visit:", error);
      res.status(500).json({ error: error.message || "Failed to complete visit" });
    }
  });

  // Training Data Cache Refresh (admin endpoint)
  app.post("/api/admin/refresh-training-data", async (req, res) => {
    try {
      const session = req.session as any;
      const userRole = session?.userRole;
      
      // Only admins can refresh training data cache
      if (userRole !== 'admin') {
        return res.status(403).json({ error: "Admin access required" });
      }

      // Access the storage instance and clear cache
      const airtableStorage = storage as any;
      if (typeof airtableStorage.clearTrainingDataCache === 'function') {
        airtableStorage.clearTrainingDataCache();
        res.json({ success: true, message: "Training data cache cleared" });
      } else {
        res.status(500).json({ error: "Cache clearing not available" });
      }
    } catch (error: any) {
      console.error("Error refreshing training data cache:", error);
      res.status(500).json({ error: "Failed to refresh training data cache" });
    }
  });

  // Get training data info (for debugging/admin)
  app.get("/api/training-data", async (req, res) => {
    try {
      const zone = req.query.zone as string | undefined;
      const country = req.query.country as string | undefined;
      
      const trainingData = await storage.getTrainingData(zone, country);
      res.json({ 
        count: trainingData.length, 
        documents: trainingData.map(d => ({
          id: d.id,
          name: d.name,
          type: d.typeOfDocument,
          zones: d.zones,
          country: d.country,
          hasDocument: !!d.documentUrl
        }))
      });
    } catch (error: any) {
      console.error("Error fetching training data:", error);
      res.status(500).json({ error: "Failed to fetch training data" });
    }
  });

  // ===========================================
  // BRAND LIBRARY ENDPOINTS
  // ===========================================

  // Get all brands for the user's company
  app.get("/api/brands", async (req, res) => {
    try {
      const companyId = req.session.user?.companyId;
      const territory = req.session.user?.territory;

      if (!companyId) {
        return res.status(403).json({ error: "No company affiliation found" });
      }

      const brands = await storage.getAllBrandsByCompany(companyId, territory || undefined);
      res.json(brands);
    } catch (error: any) {
      console.error("Error fetching brands:", error);
      res.status(500).json({ error: "Failed to fetch brands" });
    }
  });

  // Get brand library - all brand documents for the user's company
  app.get("/api/brand-library", async (req, res) => {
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
        console.log('[brand-library] No companyId found in session');
        return res.status(403).json({ error: "No company affiliation found" });
      }

      // Get ALL brands for this company (not limited to top 5)
      const brands = await storage.getAllBrandsByCompany(companyId);
      const companyBrandIds = brands.map(b => b.id);

      console.log(`[brand-library] Found ${brands.length} brands for company ${companyId}: ${brands.map(b => b.name).join(', ')}`);

      if (companyBrandIds.length === 0) {
        console.log('[brand-library] No brands found, returning empty array');
        return res.json({ brands: [] });
      }

      // Get filtered brand library (includes documents directly assigned to company)
      const brandLibrary = await storage.getBrandLibrary({
        companyBrandIds,
        companyId,
        territory,
      });

      console.log(`[brand-library] Returning ${brandLibrary.length} brands with documents`);

      res.json({ brands: brandLibrary });
    } catch (error: any) {
      console.error("Error fetching brand library:", error);
      res.status(500).json({ error: "Failed to fetch brand library" });
    }
  });

  // Get workflow documents for a visit (pre-meeting, pitch, follow-up)
  app.get("/api/visits/:id/documents", async (req, res) => {
    try {
      const visitId = req.params.id;
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      const userId = req.session.user?.userId;
      const territory = req.session.user?.territory;

      if (!companyId) {
        return res.status(403).json({ error: "No company affiliation found" });
      }

      // Get the visit to determine account/brand context
      const visit = await storage.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Get account zone for territory filtering
      const account = await storage.getAccount(visit.accountId);
      const accountZone = account?.zone || territory;

      // Compute brand priorities for this context
      const brandPriorities = await storage.computeBrandPriorities({
        companyId,
        zone: accountZone,
        userId,
      });

      const companyBrandIds = brandPriorities.map(bp => bp.brandId);
      const topBrandIds = brandPriorities.slice(0, 5).map(bp => bp.brandId);

      // Get workflow-specific documents
      const workflowDocs = await storage.getWorkflowDocuments({
        companyBrandIds,
        territory: accountZone,
        relevantBrandIds: topBrandIds,
      });

      // Get phase-specific incentives
      const incentivesPreMeeting = await storage.getIncentives({
        companyId,
        companyName,
        territory: accountZone,
        userId,
        visibilityMode: 'Show in Pre-Meeting',
      });

      const incentivesMeeting = await storage.getIncentives({
        companyId,
        companyName,
        territory: accountZone,
        userId,
        visibilityMode: 'Show in Meeting Mode',
      });

      const incentivesPostMeeting = await storage.getIncentives({
        companyId,
        companyName,
        territory: accountZone,
        userId,
        visibilityMode: 'Show in Post-Meeting',
      });

      res.json({
        ...workflowDocs,
        brandPriorities,
        incentivesPreMeeting,
        incentivesMeeting,
        incentivesPostMeeting,
      });
    } catch (error: any) {
      console.error("Error fetching workflow documents:", error);
      res.status(500).json({ error: "Failed to fetch workflow documents" });
    }
  });

  // Get all active incentives for the user's company
  app.get("/api/incentives", async (req, res) => {
    try {
      const companyId = req.session.user?.companyId;
      const companyName = req.session.user?.companyName;
      const territory = req.session.user?.territory;
      const userId = req.session.user?.userId;

      if (!companyId) {
        return res.status(403).json({ error: "No company affiliation found" });
      }

      const incentives = await storage.getIncentives({
        companyId,
        companyName,
        territory,
        userId,
      });

      res.json(incentives);
    } catch (error: any) {
      console.error("Error fetching incentives:", error);
      res.status(500).json({ error: "Failed to fetch incentives" });
    }
  });

  // Get documents linked to a specific incentive
  app.get("/api/incentives/:id/documents", async (req, res) => {
    try {
      const incentiveId = req.params.id;
      
      const documents = await storage.getIncentiveDocuments(incentiveId);

      res.json({ documents });
    } catch (error: any) {
      console.error("Error fetching incentive documents:", error);
      res.status(500).json({ error: "Failed to fetch incentive documents" });
    }
  });

  // Export BARSCAN report as PDF
  app.get("/api/reports/export/:visitId", async (req, res) => {
    try {
      if (!req.session?.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { visitId } = req.params;
      const companyId = req.session.user?.companyId;

      // Fetch the visit
      const visit = await storage.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Verify company ownership
      if (companyId && visit.companyId !== companyId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const sanitizedName = (visit.accountName || 'report').replace(/[^a-zA-Z0-9-_]/g, '_');
      const filename = `BARSCAN_${sanitizedName}_${new Date().toISOString().split('T')[0]}.pdf`;

      // Strategy 1: Try to get already-stored PDF from Airtable
      console.log(`📄 [EXPORT] Checking for stored PDF for visit ${visitId}...`);
      const storedPdfUrl = await storage.getPremeetingReportUrl(visitId);
      
      if (storedPdfUrl) {
        console.log(`✅ [EXPORT] Found stored PDF, redirecting to: ${storedPdfUrl}`);
        // Redirect to the Airtable-hosted PDF URL
        return res.redirect(storedPdfUrl);
      }

      // Strategy 2: Try to regenerate from stored BARSCAN analysis
      console.log(`📄 [EXPORT] No stored PDF found, attempting regeneration...`);
      
      if (!visit.barscanAnalysis) {
        return res.status(400).json({ 
          error: "No report available. Please complete the BARSCAN analysis first." 
        });
      }

      let analysis: any;
      try {
        analysis = JSON.parse(visit.barscanAnalysis);
      } catch (e) {
        return res.status(400).json({ error: "Invalid BARSCAN analysis data" });
      }

      // Generate report content text for PDF
      console.log(`📄 [EXPORT] Generating PDF for visit ${visitId} - ${visit.accountName}...`);
      const reportContent = generateReportContentText(analysis, visit.accountName);

      // Generate styled PDF using HTML + Puppeteer
      try {
        const combinedHtml = generateCombinedBarscanReportHTML(analysis, visit.accountName);
        const { publicUrl } = await objectStorage.uploadStyledHtmlReportPdf(
          combinedHtml, 
          visit.accountName, 
          `export-${visitId}.pdf`
        );
        console.log(`✅ [EXPORT] Styled PDF generated and uploaded: ${publicUrl}`);

        // Redirect to the generated PDF
        const baseUrl = process.env.APP_URL || 
                       (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : '');
        const fullUrl = publicUrl.startsWith('http') ? publicUrl : `${baseUrl}${publicUrl}`;
        return res.redirect(fullUrl);
      } catch (pdfError: any) {
        console.error(`❌ [EXPORT] PDF generation failed: ${pdfError.message}`);
        // Fallback: Return the HTML as a downloadable file
        console.log(`📄 [EXPORT] Falling back to HTML export...`);
        const combinedHtml = generateCombinedBarscanReportHTML(analysis, visit.accountName);
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="${sanitizedName}_report.html"`);
        res.send(combinedHtml);
      }
    } catch (error: any) {
      console.error("❌ [EXPORT] Export failed:", error);
      res.status(500).json({ error: error.message || "Failed to export report" });
    }
  });

  // Submit a bug report
  app.post("/api/bug-reports", async (req, res) => {
    try {
      // Check if user is authenticated
      if (!req.session?.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // Validate request body using Zod schema
      const parseResult = insertBugReportSchema.safeParse(req.body);
      if (!parseResult.success) {
        const errorMessage = parseResult.error.errors.map(e => e.message).join(', ');
        return res.status(400).json({ error: errorMessage });
      }

      const validatedData = parseResult.data;

      // Get user info from session
      const sessionUser = req.session.user;
      const user = {
        id: sessionUser.userId,
        name: sessionUser.name || 'Unknown User',
        email: sessionUser.email || '',
        companyId: sessionUser.companyId || null,
      };

      const bugReport = await storage.createBugReport(validatedData, user);

      res.status(201).json({ 
        success: true, 
        message: "Bug report submitted successfully",
        bugReport 
      });
    } catch (error: any) {
      console.error("Error submitting bug report:", error);
      res.status(500).json({ error: "Failed to submit bug report" });
    }
  });

  // ========================================================
  // STRUCTURED MENU INTELLIGENCE API
  // ========================================================
  
  // Analyze menu and return structured data with SKU matching
  app.post("/api/visits/:id/menu-intelligence", async (req, res) => {
    try {
      const visitId = req.params.id;
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;

      // Require authenticated user with company
      if (!userId || !companyId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Get the visit
      const visit = await storage.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Verify visit belongs to user's company
      if (visit.companyId !== companyId) {
        return res.status(403).json({ error: "Access denied: Visit belongs to a different company" });
      }

      // Get the raw menu text from the visit (stored as menuText in analysis)
      let analysisData: any = {};
      try {
        analysisData = visit.barscanAnalysis ? JSON.parse(visit.barscanAnalysis) : {};
      } catch (parseErr) {
        console.error("[MenuIntel] Failed to parse barscanAnalysis:", parseErr);
      }
      const rawMenuText = analysisData.menuText || analysisData._stageContext?.menuText || '';

      if (!rawMenuText || rawMenuText.length < 50) {
        return res.status(400).json({ 
          error: "No menu text available for this visit",
          hint: "Complete a BARSCAN analysis first to extract menu text"
        });
      }

      // Get approved brands for SKU matching
      const accountDetails = await storage.getAccount(visit.accountId);
      const accountZone = accountDetails?.zone || undefined;
      
      let allCompanyBrands: any[] = [];
      let brandFetchWarning: string | null = null;
      try {
        allCompanyBrands = await storage.getAllBrandsByCompany(companyId, accountZone);
        if (allCompanyBrands.length === 0) {
          brandFetchWarning = "No approved brands configured for your company. SKU matching will be limited.";
        }
      } catch (brandErr: any) {
        brandFetchWarning = `Could not fetch brand catalog: ${brandErr.message}. SKU matching will use generic estimates.`;
        console.warn(`[MenuIntel] ${brandFetchWarning}`);
      }
      
      // Fetch Company Documents to extract pricing data
      let priceListText = "";
      let pricingNote = "";
      try {
        const companyDocs = await storage.getCompanyDocuments(companyId);
        console.log(`[MenuIntel] Fetching pricing from ${companyDocs.length} company documents`);
        
        for (const doc of companyDocs) {
          // Look for price list documents
          const isPriceList = /price|pricing|cost|wholesale|distributor/i.test(doc.title || doc.category || '');
          if (isPriceList && doc.documentUrl) {
            try {
              const response = await fetch(doc.documentUrl);
              if (response.ok) {
                const docBuffer = Buffer.from(await response.arrayBuffer());
                const filename = doc.filename || doc.title || 'document.pdf';
                const docText = await extractTextFromFile(docBuffer, filename);
                priceListText += docText + '\n';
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
      } catch (docErr: any) {
        console.warn(`[MenuIntel] Could not fetch company documents: ${docErr.message}`);
      }
      
      // Parse pricing data and enrich brands
      const priceEntries = parsePriceListText(priceListText);
      
      let baseBrands: ApprovedBrand[] = allCompanyBrands.map(b => ({
        id: b.id,
        name: b.name,
        category: b.category || 'Spirits',
        costPerOz: undefined,
        aliases: []
      }));
      
      // Enrich brands with pricing from price lists
      const approvedBrands = enrichBrandsWithPricing(baseBrands, priceEntries);
      const brandsWithPricing = approvedBrands.filter(b => b.costPerOz !== undefined).length;

      console.log(`[MenuIntel] Starting analysis for visit ${visitId} with ${approvedBrands.length} approved brands (${brandsWithPricing} with pricing)`);

      // Build structured menu with error handling
      let structuredMenu;
      try {
        structuredMenu = await buildStructuredMenu(
          visitId,
          visit.accountId,
          rawMenuText,
          approvedBrands
        );
      } catch (parseErr: any) {
        console.error("[MenuIntel] GPT-5 parsing failed:", parseErr);
        return res.status(500).json({ 
          error: "Menu parsing failed",
          details: parseErr.message?.includes('timeout') ? 'AI service timeout - please retry' : parseErr.message
        });
      }

      // Check for previous visit to generate diff
      let menuDiff = null;
      try {
        const previousVisits = await storage.getVisitsByAccount(visit.accountId);
        const previousVisit = previousVisits
          .filter(v => v.id !== visitId && v.createdAt < visit.createdAt)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

        if (previousVisit?.barscanAnalysis) {
          const prevData = JSON.parse(previousVisit.barscanAnalysis);
          const prevRawText = prevData.menuText || prevData._stageContext?.menuText || '';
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
      } catch (diffErr: any) {
        console.warn(`[MenuIntel] Could not generate diff: ${diffErr.message}`);
        // Don't fail the request, just skip the diff
      }

      res.json({
        success: true,
        visitId,
        accountId: visit.accountId,
        structuredMenu,
        menuDiff,
        metadata: {
          analyzedAt: new Date().toISOString(),
          approvedBrandsCount: approvedBrands.length,
          brandsWithPricing,
          priceEntriesParsed: priceEntries.length,
          rawTextLength: rawMenuText.length,
          warning: brandFetchWarning,
          pricingSource: priceEntries.length > 0 ? "company_price_lists" : "industry_defaults",
          notes: approvedBrands.length === 0 
            ? "Pour cost calculations use industry-standard estimates. Configure approved brands for accurate SKU matching."
            : brandsWithPricing === 0 
              ? "Pour costs use industry-standard estimates. Upload a price list document to enable accurate calculations."
              : `Using pricing data for ${brandsWithPricing} brands from company price lists.`
        }
      });

    } catch (error: any) {
      console.error("[MenuIntel] Error:", error);
      res.status(500).json({ error: error.message || "Menu intelligence analysis failed" });
    }
  });

  // Get structured menu summary for a visit (lightweight)
  app.get("/api/visits/:id/menu-stats", async (req, res) => {
    try {
      const visitId = req.params.id;
      const userId = req.session.user?.userId;
      const companyId = req.session.user?.companyId;

      // Require authenticated user with company
      if (!userId || !companyId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      const visit = await storage.getVisit(visitId);
      if (!visit) {
        return res.status(404).json({ error: "Visit not found" });
      }

      // Verify visit belongs to user's company
      if (visit.companyId !== companyId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Check if we have cached structured data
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
          // Ignore parse errors, fall through to "not available"
        }
      }

      res.json({
        success: false,
        message: "No structured menu data available. Run menu intelligence analysis first."
      });

    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // =====================================================
  // INTELLIGENCE REPORT - WEBHOOK ENDPOINT
  // Triggered by Airtable automation when "Produce Report" checkbox is checked
  // =====================================================
  app.post("/api/internal/intelligence-reports/trigger", async (req, res) => {
    try {
      // Validate Airtable automation secret
      const automationSecret = req.headers['x-airtable-automation-secret'] || req.headers['authorization']?.replace('Bearer ', '');
      
      if (!automationSecret || automationSecret !== process.env.AIRTABLE_AUTOMATION_SECRET) {
        console.warn("[IntelReport] Invalid or missing automation secret");
        return res.status(401).json({ error: "Unauthorized" });
      }

      const { reportId } = req.body;
      
      if (!reportId) {
        return res.status(400).json({ error: "Missing reportId" });
      }

      console.log(`[IntelReport] Processing Intelligence Report: ${reportId}`);

      // Immediately return 202 - processing continues async
      res.status(202).json({ 
        success: true, 
        message: "Intelligence Report generation started",
        reportId 
      });

      // Async processing
      (async () => {
        try {
          // Fetch the Intelligence Report record
          const report = await storage.getIntelligenceReportById(reportId);
          
          if (!report) {
            console.error(`[IntelReport] Report not found: ${reportId}`);
            return;
          }

          if (!report.produceReport) {
            console.log(`[IntelReport] Produce Report not checked, skipping: ${reportId}`);
            return;
          }

          // Get company info
          let companyName = "Unknown Company";
          if (report.companyId) {
            const company = await storage.getCompanyById(report.companyId);
            if (company) {
              companyName = company.name;
            }
          }

          // Determine report focus: User-focused, Account-focused, or Both
          const hasUsers = report.userIds && report.userIds.length > 0;
          const hasAccounts = report.accountIds && report.accountIds.length > 0;
          
          if (!hasUsers && !hasAccounts) {
            console.error(`[IntelReport] Neither users nor accounts specified for report: ${reportId}`);
            await storage.updateIntelligenceReport(reportId, {
              summary: "Error: Please specify either Users for Report or Accounts to analyze.",
              produceReport: false
            });
            return;
          }

          const reportFocus = hasUsers && hasAccounts ? 'both' : hasUsers ? 'user' : 'account';
          console.log(`[IntelReport] Report focus: ${reportFocus} (users: ${report.userIds.length}, accounts: ${report.accountIds.length})`);

          // Fetch users data
          const users: Array<{id: string; name: string; email: string}> = [];
          for (const userId of report.userIds) {
            const user = await storage.getUserById(userId);
            if (user) {
              users.push({
                id: user.id,
                name: user.name || user.email.split('@')[0],
                email: user.email
              });
            }
          }

          // Fetch accounts data (either specified directly or derived from visits)
          const accounts: Array<{id: string; name: string; type: string; zone: string | null}> = [];
          const accountsMap = new Map<string, {id: string; name: string; type: string; zone: string | null}>();
          
          // If accounts are explicitly specified, fetch them
          for (const accountId of report.accountIds) {
            const account = await storage.getAccount(accountId);
            if (account) {
              const accountData = {
                id: account.id,
                name: account.name,
                type: account.type || 'Restaurant/Bar',
                zone: account.zone || null
              };
              accountsMap.set(account.id, accountData);
            }
          }

          // Fetch visits based on report focus
          let visits: Visit[] = [];
          
          if (reportFocus === 'user' || reportFocus === 'both') {
            // Get all visits by the specified users
            const userVisits = await storage.getVisitsForUsers(report.userIds);
            console.log(`[IntelReport] Fetched ${userVisits.length} visits by users`);
            visits.push(...userVisits);
          }
          
          if (reportFocus === 'account' || reportFocus === 'both') {
            // Get all visits for the specified accounts
            const accountVisits = await storage.getVisitsForAccounts(report.accountIds);
            console.log(`[IntelReport] Fetched ${accountVisits.length} visits for accounts`);
            visits.push(...accountVisits);
          }
          
          // Deduplicate visits by ID
          const visitMap = new Map<string, Visit>();
          for (const visit of visits) {
            if (!visitMap.has(visit.id)) {
              visitMap.set(visit.id, visit);
            }
          }
          visits = Array.from(visitMap.values());
          console.log(`[IntelReport] Total unique visits: ${visits.length}`);

          // If user-focused, derive accounts from visits
          if (reportFocus === 'user') {
            for (const visit of visits) {
              if (visit.accountId && !accountsMap.has(visit.accountId)) {
                const account = await storage.getAccount(visit.accountId);
                if (account) {
                  accountsMap.set(account.id, {
                    id: account.id,
                    name: account.name,
                    type: account.type || 'Restaurant/Bar',
                    zone: account.zone || null
                  });
                }
              }
            }
          }
          
          accounts.push(...Array.from(accountsMap.values()));

          if (visits.length === 0) {
            console.error(`[IntelReport] No visits found for report: ${reportId}`);
            await storage.updateIntelligenceReport(reportId, {
              summary: "No visit history found. Generate some BARSCAN reports first, then try again.",
              produceReport: false
            });
            return;
          }
          
          // Build visit data with user names
          const visitData: IntelligenceReportInput['visitData'] = [];
          for (const visit of visits) {
            let userName: string | null = null;
            if (visit.userId) {
              const user = await storage.getUserById(visit.userId);
              if (user) {
                userName = user.name || user.email.split('@')[0];
              }
            }
            
            visitData.push({
              accountId: visit.accountId,
              accountName: visit.accountName,
              visitId: visit.id,
              visitDate: visit.createdAt?.toISOString().split('T')[0] || 'Unknown',
              userName,
              hasMenuAnalysis: !!(visit.menuUrls || visit.foodMenuFilename || visit.cocktailMenuFilename),
              hasBarscanAnalysis: !!visit.barscanAnalysis
            });
          }

          // Extract brand mentions from visits' barscan analyses
          const brandMentions: IntelligenceReportInput['brandMentions'] = [];
          const cocktailPrices: IntelligenceReportInput['cocktailPrices'] = [];
          const menuStats: IntelligenceReportInput['menuStats'] = [];

          for (const visit of visits) {
            if (visit.barscanAnalysis) {
              try {
                const analysis = JSON.parse(visit.barscanAnalysis);
                
                // Extract recommended products/brands
                if (analysis.recommendedProducts && Array.isArray(analysis.recommendedProducts)) {
                  for (const product of analysis.recommendedProducts) {
                    if (product.skuName) {
                      brandMentions.push({
                        brandName: product.skuName,
                        category: product.category || 'Unknown',
                        accountId: visit.accountId,
                        accountName: visit.accountName
                      });
                    }
                  }
                }

                // Extract cocktail pricing from structured menu
                if (analysis._structuredMenu?.items) {
                  const cocktails = analysis._structuredMenu.items.filter(
                    (item: any) => item.category === 'cocktail' && item.price
                  );
                  for (const cocktail of cocktails) {
                    cocktailPrices.push({
                      name: cocktail.name,
                      price: cocktail.price,
                      accountName: visit.accountName
                    });
                  }

                  // Build menu stats
                  const items = analysis._structuredMenu.items;
                  const cocktailItems = items.filter((i: any) => i.category === 'cocktail');
                  const avgPrice = cocktailItems.length > 0 
                    ? cocktailItems.reduce((sum: number, i: any) => sum + (i.price || 0), 0) / cocktailItems.length
                    : null;

                  menuStats.push({
                    accountName: visit.accountName,
                    cocktailCount: cocktailItems.length,
                    wineCount: items.filter((i: any) => i.category === 'wine').length,
                    beerCount: items.filter((i: any) => i.category === 'beer').length,
                    avgCocktailPrice: avgPrice
                  });
                }
              } catch (parseErr) {
                // Ignore parse errors
              }
            }
          }

          // Collect action items from all visits
          const actionItems: IntelligenceReportInput['actionItems'] = [];
          for (const visit of visits) {
            try {
              const visitActionItems = await storage.getActionItemsByVisit(visit.id);
              for (const item of visitActionItems) {
                let userName: string | null = null;
                if (item.userId) {
                  const user = await storage.getUserById(item.userId);
                  if (user) {
                    userName = user.name || user.email.split('@')[0];
                  }
                }
                actionItems.push({
                  description: item.description,
                  status: item.status,
                  accountName: visit.accountName,
                  userName,
                  dueDate: item.dueDate ? new Date(item.dueDate).toISOString().split('T')[0] : null
                });
              }
            } catch (actionErr) {
              // Ignore action item fetch errors
            }
          }

          console.log(`[IntelReport] Collected data - Accounts: ${accounts.length}, Visits: ${visitData.length}, Brands: ${brandMentions.length}, ActionItems: ${actionItems.length}`);

          // Fetch pre-digested document intelligence for deeper insights
          let companyIntelligence = "";
          let brandIntelligenceContext = "";
          if (report.companyId) {
            try {
              const { getCompanyIntelligence, getBrandIntelligenceForCompany } = await import('./document-intelligence');
              companyIntelligence = await getCompanyIntelligence(report.companyId);
              const brands = await storage.getBrandsByCompany(report.companyId);
              const brandIds = brands.map(b => b.id);
              brandIntelligenceContext = await getBrandIntelligenceForCompany(report.companyId, brandIds);
              console.log(`[IntelReport] Fetched document intelligence: company=${companyIntelligence.length} chars, brands=${brandIntelligenceContext.length} chars`);
            } catch (intellError) {
              console.warn('[IntelReport] Failed to fetch document intelligence:', intellError);
            }
          }

          // Generate the AI report
          const aiInput: IntelligenceReportInput = {
            reportId: report.id,
            reportName: report.name,
            companyName,
            reportFocus,
            accounts,
            users,
            visitData,
            brandMentions,
            cocktailPrices,
            menuStats,
            actionItems,
            companyIntelligence,
            brandIntelligence: brandIntelligenceContext,
          };

          const aiResult = await generateIntelligenceReport(aiInput);
          console.log(`[IntelReport] AI analysis complete for: ${reportId}`);

          // Build the full report data structure for HTML generation
          const reportData = {
            metadata: {
              reportId: report.id,
              reportName: report.name,
              companyName,
              generatedAt: new Date().toISOString(),
              accountCount: accounts.length,
              userCount: users.length
            },
            ...aiResult
          };

          // Generate HTML
          const html = generateIntelligenceReportHTML(reportData);

          // Convert to PDF and upload (objectStorage.uploadReportAsPdf returns full URL)
          let pdfUrl: string | null = null;
          try {
            const pdfFilename = `intelligence-report-${report.id}.pdf`;
            const { publicUrl } = await objectStorage.uploadReportAsPdf(html, pdfFilename);
            
            // publicUrl already contains the full URL (built in uploadPdfBuffer using APP_URL/REPLIT_DOMAINS)
            pdfUrl = publicUrl;
            console.log(`[IntelReport] PDF generated and uploaded: ${pdfUrl}`);
          } catch (pdfError: any) {
            console.error(`[IntelReport] PDF generation failed: ${pdfError.message}`);
          }

          // Update the Intelligence Report record
          await storage.updateIntelligenceReport(reportId, {
            summary: aiResult.executiveSummary.slice(0, 5000),
            rawSystemData: JSON.stringify(reportData).slice(0, 50000),
            produceReport: false // Uncheck so it doesn't re-run
          });

          // Attach PDF if available
          if (pdfUrl) {
            await storage.attachIntelligenceReportFile(reportId, pdfUrl);
          }

          console.log(`[IntelReport] Successfully completed Intelligence Report: ${reportId}`);

        } catch (asyncError: any) {
          console.error(`[IntelReport] Async processing error: ${asyncError.message}`);
          
          // Try to update the report with error status
          try {
            await storage.updateIntelligenceReport(reportId, {
              summary: `Error generating report: ${asyncError.message}`,
              produceReport: false
            });
          } catch (updateErr) {
            console.error(`[IntelReport] Failed to update error status: ${updateErr}`);
          }
        }
      })();

    } catch (error: any) {
      console.error("[IntelReport] Webhook error:", error);
      res.status(500).json({ error: error.message || "Failed to process request" });
    }
  });

  // =====================================================
  // DOCUMENT INTELLIGENCE - WEBHOOK ENDPOINTS
  // Triggered by Airtable automation when "Add to Analysis" checkbox is checked
  // Uses 60-second debounce to batch multiple document uploads
  // =====================================================
  
  app.post("/api/internal/document-intelligence/company", async (req, res) => {
    try {
      const automationSecret = req.headers['x-airtable-automation-secret'] || req.headers['authorization']?.replace('Bearer ', '');
      
      if (!automationSecret || automationSecret !== process.env.AIRTABLE_AUTOMATION_SECRET) {
        console.warn("[DocIntel] Invalid or missing automation secret for company docs");
        return res.status(401).json({ error: "Unauthorized" });
      }

      console.log("[DocIntel] Company document analysis webhook triggered");
      
      const { triggerCompanyDocumentAnalysis } = await import('./document-intelligence');
      triggerCompanyDocumentAnalysis();
      
      res.status(202).json({ 
        success: true, 
        message: "Company document analysis queued with 60s debounce" 
      });
    } catch (error: any) {
      console.error("[DocIntel] Company webhook error:", error);
      res.status(500).json({ error: error.message || "Failed to process request" });
    }
  });

  app.post("/api/internal/document-intelligence/brand", async (req, res) => {
    try {
      const automationSecret = req.headers['x-airtable-automation-secret'] || req.headers['authorization']?.replace('Bearer ', '');
      
      if (!automationSecret || automationSecret !== process.env.AIRTABLE_AUTOMATION_SECRET) {
        console.warn("[DocIntel] Invalid or missing automation secret for brand docs");
        return res.status(401).json({ error: "Unauthorized" });
      }

      console.log("[DocIntel] Brand document analysis webhook triggered");
      
      const { triggerBrandDocumentAnalysis } = await import('./document-intelligence');
      triggerBrandDocumentAnalysis();
      
      res.status(202).json({ 
        success: true, 
        message: "Brand document analysis queued with 60s debounce" 
      });
    } catch (error: any) {
      console.error("[DocIntel] Brand webhook error:", error);
      res.status(500).json({ error: error.message || "Failed to process request" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
