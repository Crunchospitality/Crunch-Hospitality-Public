import express, { Request, Response } from 'express';
import { generateReport, generateAllReports } from './report-generator';
import { generateCombinedBarscanReportHTML } from './reportGenerator';
import { storage } from './airtable-storage';
import { ObjectStorageService } from './objectStorage';
import { ReportType, ReportStatus } from '@shared/schema';
import type { ReportTypeValue } from '@shared/schema';

const objectStorage = new ObjectStorageService();

const router = express.Router();

router.get('/visit/:visitId', async (req: Request, res: Response) => {
  try {
    const { visitId } = req.params;
    const reports = await storage.getVisitReports(visitId);
    
    const reportSummary = [
      ReportType.OVERVIEW,
      ReportType.ANALYSIS,
      ReportType.TACTICS,
      ReportType.PREPARATION,
      ReportType.BRAND_SPOTLIGHT,
    ].map(type => {
      const report = reports.find(r => r.reportType === type);
      return {
        reportType: type,
        status: report?.status || ReportStatus.PENDING,
        generatedAt: report?.generatedAt || null,
        hasContent: !!report?.content,
      };
    });
    
    res.json({ visitId, reports: reportSummary });
  } catch (error: any) {
    console.error('Error getting visit reports:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/visit/:visitId/:reportType', async (req: Request, res: Response) => {
  try {
    const { visitId, reportType } = req.params;
    
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType as ReportTypeValue)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(', ')}` });
    }
    
    const report = await storage.getVisitReport(visitId, reportType);
    
    if (!report) {
      return res.json({
        visitId,
        reportType,
        status: ReportStatus.PENDING,
        content: null,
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
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error getting report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/:reportType/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportType, reportId } = req.params;
    
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType as ReportTypeValue)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(', ')}` });
    }
    
    const report = await storage.getReportById(reportId);
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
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
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error getting report by ID:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/generate/:reportType', async (req: Request, res: Response) => {
  try {
    const { reportType } = req.params;
    const { visitId, accountId, companyId, userId } = req.body;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId are required' });
    }
    
    const validTypes = Object.values(ReportType);
    if (!validTypes.includes(reportType as ReportTypeValue)) {
      return res.status(400).json({ error: `Invalid report type. Must be one of: ${validTypes.join(', ')}` });
    }
    
    const report = await generateReport(
      visitId,
      accountId,
      reportType as ReportTypeValue,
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
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/generate-all', async (req: Request, res: Response) => {
  try {
    console.log('[GENERATE-ALL] Starting full report generation...');
    const { visitId, accountId, companyId, userId } = req.body;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId are required' });
    }
    
    console.log(`[GENERATE-ALL] visitId=${visitId}, accountId=${accountId}`);
    
    const reports = await generateAllReports(visitId, accountId, companyId, userId);
    console.log(`[GENERATE-ALL] Generated ${reports.length} reports`);
    
    const parsedReports = reports.map(report => {
      let parsedContent = null;
      if (report.content) {
        try {
          parsedContent = JSON.parse(report.content);
        } catch (e) {
          parsedContent = report.content;
        }
      }
      return {
        ...report,
        content: parsedContent,
      };
    });
    
    const combinedAnalysis: any = {};
    for (const report of parsedReports) {
      if (report.content && typeof report.content === 'object') {
        Object.assign(combinedAnalysis, report.content);
      }
    }
    
    const visit = await storage.getVisit(visitId);
    const accountName = visit?.accountName || 'Unknown Account';
    
    const reportContent = generateReportContentText(combinedAnalysis, accountName);
    console.log(`[GENERATE-ALL] Generated Report Content: ${reportContent.length} chars`);
    
    if (reportContent && reportContent.length > 100) {
      console.log('[GENERATE-ALL] Syncing Report Content to Airtable...');
      await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis), reportContent);
      console.log('[GENERATE-ALL] Report Content synced to Airtable successfully');
    } else {
      console.log('[GENERATE-ALL] Report Content too short, skipping Airtable sync');
    }
    
    // Generate PDF and upload to Airtable
    let pdfUrl: string | null = null;
    try {
      console.log(`📄 [GENERATE-ALL] Generating PDF for ${accountName}...`);
      
      // Debug: Log what keys are in combinedAnalysis for HTML generation
      const analysisKeys = Object.keys(combinedAnalysis);
      console.log(`📄 [GENERATE-ALL] combinedAnalysis has ${analysisKeys.length} keys: ${analysisKeys.slice(0, 15).join(', ')}...`);
      console.log(`📄 [GENERATE-ALL] Has accountSnapshot: ${!!combinedAnalysis.accountSnapshot}`);
      console.log(`📄 [GENERATE-ALL] Has salesTactics: ${!!combinedAnalysis.salesTactics}`);
      console.log(`📄 [GENERATE-ALL] Has recommendedProducts: ${!!(combinedAnalysis.recommendedProducts?.length)}`);
      
      const combinedHtml = generateCombinedBarscanReportHTML(combinedAnalysis, accountName);
      console.log(`📄 [GENERATE-ALL] Generated HTML: ${combinedHtml.length} chars`);
      
      // Debug: Check if HTML has actual content
      const hasContent = combinedHtml.length > 3000;
      console.log(`📄 [GENERATE-ALL] HTML has sufficient content: ${hasContent}`);
      
      const pdfFilename = `premeeting-report-${visitId}.pdf`;
      const { publicUrl: objectPath } = await objectStorage.uploadReportAsPdf(combinedHtml, pdfFilename);
      
      const baseUrl = process.env.APP_URL || 
                     (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : null);
      
      if (baseUrl) {
        pdfUrl = `${baseUrl}${objectPath}`;
      } else {
        pdfUrl = objectPath;
      }
      
      console.log(`✅ [GENERATE-ALL] PDF uploaded: ${pdfUrl}`);
      
      // Attach PDF to Airtable
      await storage.attachPremeetingReportToVisit(visitId, pdfUrl, reportContent);
      console.log(`✅ [GENERATE-ALL] Premeeting Report attached to Airtable`);
      
    } catch (pdfError: any) {
      console.error(`❌ [GENERATE-ALL] PDF generation failed: ${pdfError.message}`);
      console.error(pdfError.stack);
    }
    
    res.json({ visitId, reports: parsedReports, reportContentLength: reportContent.length, pdfUrl });
  } catch (error: any) {
    console.error('[GENERATE-ALL] Error:', error);
    res.status(500).json({ error: error.message });
  }
});

function generateReportContentText(analysis: any, accountName: string): string {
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
  
  if (analysis.strategicQuestions?.length) {
    sections.push('=== STRATEGIC QUESTIONS ===');
    toArray(analysis.strategicQuestions).forEach((q: any) => {
      if (typeof q === 'string') sections.push(`  - ${q}`);
      else if (q.question) sections.push(`  - ${q.question}${q.rationale ? ` (${q.rationale})` : ''}`);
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
  
  if (toArray(analysis.customCocktails).length) {
    sections.push('=== CUSTOM COCKTAIL SUGGESTIONS ===');
    toArray(analysis.customCocktails).forEach((cocktail: any) => {
      sections.push(`  ${cocktail.name || 'Cocktail'}:`);
      if (cocktail.recipe) sections.push(`    Recipe: ${cocktail.recipe}`);
      if (cocktail.inspiration) sections.push(`    Inspiration: ${cocktail.inspiration}`);
    });
    sections.push('');
  }
  
  if (toArray(analysis.incentives).length) {
    sections.push('=== ACTIVE INCENTIVES ===');
    toArray(analysis.incentives).forEach((inc: any) => {
      if (typeof inc === 'string') sections.push(`  - ${inc}`);
      else sections.push(`  - ${inc.name || inc.title}: ${inc.description || inc.details || ''}`);
    });
    sections.push('');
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
    if (ds.discountTiers?.length) {
      sections.push('Discount Tiers:');
      toArray(ds.discountTiers).forEach((tier: string) => sections.push(`  - ${tier}`));
    }
    sections.push('');
  }
  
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
  
  if (analysis.shareableSummary) {
    sections.push('=== SHAREABLE SUMMARY ===');
    toArray(analysis.shareableSummary).forEach((item: string) => sections.push(`  - ${item}`));
    sections.push('');
  }
  
  return sections.join('\n');
}

router.get('/export/:visitId', async (req: Request, res: Response) => {
  try {
    const { visitId } = req.params;
    
    const visit = await storage.getVisit(visitId);
    if (!visit) {
      return res.status(404).json({ error: 'Visit not found' });
    }
    
    const account = await storage.getAccount(visit.accountId);
    const reports = await storage.getVisitReports(visitId);
    
    const exportData = {
      exportedAt: new Date().toISOString(),
      visit: {
        id: visit.id,
        accountName: visit.accountName,
        createdAt: visit.createdAt,
      },
      account: account ? {
        name: account.name,
        address: account.formattedAddress,
        phone: account.phone,
        website: account.website,
        type: account.type,
        googleRating: account.googleRating,
        googleReviewCount: account.googleReviewCount,
      } : null,
      reports: reports.map(report => {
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
          content: parsedContent,
        };
      }),
    };
    
    const jsonContent = JSON.stringify(exportData, null, 2);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${(visit.accountName || 'report').replace(/[^a-zA-Z0-9]/g, '_')}-barscan-export.json"`);
    res.setHeader('Content-Length', Buffer.byteLength(jsonContent));
    res.send(jsonContent);
  } catch (error: any) {
    console.error('Error exporting reports:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/overview', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.OVERVIEW,
      companyId as string,
      userId as string | undefined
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
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating overview report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/analysis', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.ANALYSIS,
      companyId as string,
      userId as string | undefined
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
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating analysis report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/tactics', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.TACTICS,
      companyId as string,
      userId as string | undefined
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
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating tactics report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/preparation', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.PREPARATION,
      companyId as string,
      userId as string | undefined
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
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating preparation report:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/brand-spotlight', async (req: Request, res: Response) => {
  try {
    const { visitId, accountId, companyId, userId } = req.query;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId query params are required' });
    }
    
    const report = await generateReport(
      visitId as string,
      accountId as string,
      ReportType.BRAND_SPOTLIGHT,
      companyId as string,
      userId as string | undefined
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
      content: parsedContent,
    });
  } catch (error: any) {
    console.error('Error generating brand spotlight report:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
