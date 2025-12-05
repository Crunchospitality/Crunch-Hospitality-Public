import express, { Request, Response } from 'express';
import { generateReport, generateAllReports } from './report-generator';
import { generateCombinedBarscanReportHTML } from './reportGenerator';
import { storage } from './airtable-storage';
import { ObjectStorageService } from './objectStorage';
import { ReportType, ReportStatus } from '@shared/schema';
import type { ReportTypeValue } from '@shared/schema';
import { 
  generateStage1Overview, 
  generateStage2Tactics, 
  generateStage3Analysis, 
  generateStage4PrepAndBrands,
  type StageOptions 
} from './ai';

const objectStorage = new ObjectStorageService();

const router = express.Router();

router.get('/visit/:visitId', async (req: Request, res: Response) => {
  try {
    const { visitId } = req.params;
    const reports = await storage.getVisitReports(visitId);
    
    const reportSummary = [
      ReportType.OVERVIEW,
      ReportType.TACTICS,
      ReportType.ANALYSIS,
      ReportType.WINE,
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
    
    // After generating a report, check if all 5 reports are now complete
    // If so, generate the combined PDF and sync to Airtable
    try {
      const allReports = await storage.getVisitReports(visitId);
      const completedReports = allReports.filter(r => r.status === ReportStatus.COMPLETED);
      
      if (completedReports.length === 5) {
        console.log(`[GENERATE INDIVIDUAL] All 5 reports complete for visit ${visitId}. Generating combined PDF...`);
        
        // Get visit and account for the report
        const visit = await storage.getVisit(visitId);
        const account = await storage.getAccount(accountId);
        const accountName = visit?.accountName || account?.name || 'Unknown Account';
        
        // Combine all report content into a single analysis object
        const combinedAnalysis: any = {};
        for (const r of completedReports) {
          try {
            const content = JSON.parse(r.content || '{}');
            Object.assign(combinedAnalysis, content);
          } catch (e) {
            // Ignore parse errors
          }
        }
        
        // Generate report content text for Airtable
        const reportContent = generateReportContentText(combinedAnalysis, accountName);
        console.log(`[GENERATE INDIVIDUAL] Generated Report Content: ${reportContent.length} chars`);
        
        // Update barscanAnalysis with combined content
        await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(combinedAnalysis), reportContent);
        console.log(`[GENERATE INDIVIDUAL] Report Content synced to Airtable`);
        
        // Generate PDF
        const pdfFilename = `premeeting-report-${visitId}.pdf`;
        const { publicUrl } = await objectStorage.uploadCombinedReportPdf(
          reportContent,
          accountName,
          pdfFilename
        );
        console.log(`✅ [GENERATE INDIVIDUAL] PDF uploaded: ${publicUrl}`);
        
        // Attach PDF to Airtable
        await storage.attachPremeetingReportToVisit(visitId, publicUrl, reportContent);
        console.log(`✅ [GENERATE INDIVIDUAL] Premeeting Report attached to Airtable`);
      }
    } catch (pdfError: any) {
      console.error(`[GENERATE INDIVIDUAL] PDF/sync error (non-fatal): ${pdfError.message}`);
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
    console.log('[GENERATE-ALL PROGRESSIVE] ============================================');
    console.log('[GENERATE-ALL PROGRESSIVE] Request received at /api/reports/generate-all');
    console.log('[GENERATE-ALL PROGRESSIVE] Request body:', JSON.stringify(req.body, null, 2));
    console.log('[GENERATE-ALL PROGRESSIVE] Starting full report generation with progressive stages...');
    const { visitId, accountId, companyId, userId } = req.body;
    
    if (!visitId || !accountId) {
      return res.status(400).json({ error: 'visitId and accountId are required' });
    }
    
    console.log(`[GENERATE-ALL PROGRESSIVE] visitId=${visitId}, accountId=${accountId}`);
    
    // Get visit and account data
    const visit = await storage.getVisit(visitId);
    if (!visit) {
      return res.status(404).json({ error: 'Visit not found' });
    }
    
    const account = await storage.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }
    
    const accountName = visit.accountName || account.name || 'Unknown Account';
    // Get menu text from barscanAnalysis or visit data
    let cocktailMenuText = '';
    if (visit.barscanAnalysis) {
      try {
        const existingAnalysis = JSON.parse(visit.barscanAnalysis);
        cocktailMenuText = existingAnalysis.menuText || existingAnalysis._stageContext?.menuText || '';
      } catch (e) {
        // Ignore parse errors
      }
    }
    
    // Fetch brands for the company
    let brands: any[] = [];
    let brandInformation = '';
    const zoneForQuery = account.zone || undefined;
    if (companyId) {
      brands = await storage.getAllBrandsByCompany(companyId, zoneForQuery);
      if (brands.length > 0) {
        brandInformation = `APPROVED BRANDS LIST:\n${brands.map(b => `- ${b.name} (${b.category || 'General'})`).join('\n')}`;
      }
    }
    
    // Fetch incentives
    const activeIncentives = companyId ? await storage.getIncentives({
      companyId,
      territory: account.zone || undefined,
      userId,
    }) : [];
    
    // Build base stage options matching StageOptions interface
    const baseStageOptions: StageOptions = {
      accountName,
      accountWebsite: account.website || null,
      accountInstagram: account.instagram || null,
      accountFacebook: null,
      cocktailMenuText,
      wineListText: null,
      foodMenuText: null,
      companyDocsContext: '',
      brandInformation,
      trainingDataContext: '',
      accountZone: account.zone || null,
      approvedBrandsList: brands.map(b => ({ id: b.id, name: b.name, category: b.category || 'General', zones: b.zone || [] })),
      brands,
      hasPaidBrands: brands.some((b: any) => b.paidIntensity > 1),
    };
    
    console.log(`[GENERATE-ALL PROGRESSIVE] Running Stage 1 (Overview)...`);
    const stage1Result = await generateStage1Overview(baseStageOptions);
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 1 complete - accountSnapshot: ${stage1Result.accountSnapshot?.substring(0, 50)}...`);
    
    console.log(`[GENERATE-ALL PROGRESSIVE] Running Stage 2 (Tactics)...`);
    const stage2Result = await generateStage2Tactics({
      ...baseStageOptions,
      priorStages: stage1Result,
    });
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 2 complete - strategicQuestions: ${stage2Result.strategicQuestions?.length || 0}`);
    
    console.log(`[GENERATE-ALL PROGRESSIVE] Running Stage 3 (Analysis)...`);
    const stage3Result = await generateStage3Analysis({
      ...baseStageOptions,
      priorStages: { ...stage1Result, ...stage2Result },
    });
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 3 complete - recommendedProducts: ${stage3Result.recommendedProducts?.length || 0}`);
    
    // Build paid brands info for Stage 4
    const paidBrands = brands.filter((b: any) => b.paidIntensity > 1);
    let brandSpotlightInfo = '';
    if (paidBrands.length > 0) {
      for (const brand of paidBrands) {
        brandSpotlightInfo += `\n=== SPOTLIGHT: ${brand.name} ===\n`;
        brandSpotlightInfo += `Category: ${brand.category || 'Spirits'}\n`;
      }
    }
    
    console.log(`[GENERATE-ALL PROGRESSIVE] Running Stage 4 (Prep & Brands)...`);
    const stage4Result = await generateStage4PrepAndBrands({
      ...baseStageOptions,
      priorStages: { ...stage1Result, ...stage2Result, ...stage3Result },
      incentives: activeIncentives,
      hasPaidBrands: paidBrands.length > 0,
      brandSpotlightInfo,
    });
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 4 complete - preMeetingChecklist: ${stage4Result.preMeetingChecklist?.length || 0}`);
    
    // Combine all stages into final analysis
    const finalAnalysis: any = {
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
      _currentStage: 4,
    };
    
    // Preserve menu text
    if (cocktailMenuText) {
      finalAnalysis.menuText = cocktailMenuText;
    }
    
    // Create individual report records for status tracking
    const now = new Date().toISOString();
    finalAnalysis._visitReports = [
      {
        id: `${visitId}-overview`,
        visitId,
        reportType: 'overview',
        status: 'completed',
        generatedAt: now,
        content: JSON.stringify({
          accountSnapshot: finalAnalysis.accountSnapshot,
          aboutAccount: finalAnalysis.aboutAccount,
          menuStyle: finalAnalysis.menuStyle,
          reviewsAndFeedback: finalAnalysis.reviewsAndFeedback,
          currentBeverageAnalysis: finalAnalysis.currentBeverageAnalysis,
        }),
      },
      {
        id: `${visitId}-tactics`,
        visitId,
        reportType: 'tactics',
        status: 'completed',
        generatedAt: now,
        content: JSON.stringify({
          salesTactics: finalAnalysis.salesTactics,
          strategicQuestions: finalAnalysis.strategicQuestions,
        }),
      },
      {
        id: `${visitId}-analysis`,
        visitId,
        reportType: 'analysis',
        status: 'completed',
        generatedAt: now,
        content: JSON.stringify({
          opportunityMap: finalAnalysis.opportunityMap,
          recommendedProducts: finalAnalysis.recommendedProducts,
          competitionAnalysis: finalAnalysis.competitionAnalysis,
          pourCostAnalysis: finalAnalysis.pourCostAnalysis,
        }),
      },
      {
        id: `${visitId}-preparation`,
        visitId,
        reportType: 'preparation',
        status: 'completed',
        generatedAt: now,
        content: JSON.stringify({
          preMeetingChecklist: finalAnalysis.preMeetingChecklist,
          dealStructure: finalAnalysis.dealStructure,
          followUpPlan: finalAnalysis.followUpPlan,
          customCocktails: finalAnalysis.customCocktails,
          shareableSummary: finalAnalysis.shareableSummary,
        }),
      },
      {
        id: `${visitId}-brand_spotlight`,
        visitId,
        reportType: 'brand_spotlight',
        status: 'completed',
        generatedAt: now,
        content: JSON.stringify({
          brandSpotlightByCategory: finalAnalysis.brandSpotlightByCategory,
          incentivesSection: finalAnalysis.incentivesSection,
          brandSpecials: finalAnalysis.brandSpecials,
        }),
      },
    ];
    console.log(`[GENERATE-ALL PROGRESSIVE] Created ${finalAnalysis._visitReports.length} report records`);
    
    // Debug output
    console.log(`[GENERATE-ALL PROGRESSIVE] Final analysis has:`);
    console.log(`  - accountSnapshot: ${!!finalAnalysis.accountSnapshot}`);
    console.log(`  - recommendedProducts: ${finalAnalysis.recommendedProducts?.length || 0}`);
    console.log(`  - opportunityMap: ${finalAnalysis.opportunityMap?.length || 0}`);
    console.log(`  - strategicQuestions: ${finalAnalysis.strategicQuestions?.length || 0}`);
    
    // Generate report content text
    const reportContent = generateReportContentText(finalAnalysis, accountName);
    console.log(`[GENERATE-ALL PROGRESSIVE] Generated Report Content: ${reportContent.length} chars`);
    
    // Save to Airtable
    await storage.updateVisitBarscanAnalysis(visitId, JSON.stringify(finalAnalysis), reportContent);
    console.log('[GENERATE-ALL PROGRESSIVE] Report Content synced to Airtable successfully');
    
    // Generate PDF using pdf-lib (reliable on Replit) and upload to Airtable
    let pdfUrl: string | null = null;
    try {
      console.log(`📄 [GENERATE-ALL PROGRESSIVE] Generating PDF with pdf-lib for ${accountName}...`);
      
      const pdfFilename = `premeeting-report-${visitId}.pdf`;
      
      // Use the new pdf-lib method that works reliably on Replit
      const { publicUrl } = await objectStorage.uploadCombinedReportPdf(
        reportContent,
        accountName,
        pdfFilename
      );
      
      pdfUrl = publicUrl;
      console.log(`✅ [GENERATE-ALL PROGRESSIVE] PDF uploaded: ${pdfUrl}`);
      
      // Attach PDF to Airtable (pdfUrl is now a full public URL)
      await storage.attachPremeetingReportToVisit(visitId, pdfUrl, reportContent);
      console.log(`✅ [GENERATE-ALL PROGRESSIVE] Premeeting Report attached to Airtable`);
      
    } catch (pdfError: any) {
      console.error(`❌ [GENERATE-ALL PROGRESSIVE] PDF generation failed: ${pdfError.message}`);
      console.error(pdfError.stack);
    }
    
    res.json({ 
      visitId, 
      complete: true,
      reportContentLength: reportContent.length, 
      pdfUrl,
      message: "All reports generated successfully with progressive stages",
    });
  } catch (error: any) {
    console.error('[GENERATE-ALL PROGRESSIVE] Error:', error);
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
