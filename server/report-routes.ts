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
        
        // Generate styled PDF using HTML + Puppeteer
        const pdfFilename = `premeeting-report-${visitId}.pdf`;
        const htmlContent = generateCombinedBarscanReportHTML(combinedAnalysis, accountName);
        const { publicUrl } = await objectStorage.uploadStyledHtmlReportPdf(
          htmlContent,
          accountName,
          pdfFilename
        );
        console.log(`✅ [GENERATE INDIVIDUAL] Styled PDF uploaded: ${publicUrl}`);
        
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
      hasPaidBrands: brands.some((b: any) => b.paidIntensity > 0),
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
    
    // Build paid brands info for Stage 4 (any positive Paid Intensity qualifies)
    const paidBrands = brands.filter((b: any) => b.paidIntensity > 0);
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
    console.log(`[GENERATE-ALL PROGRESSIVE] Stage 4 complete - top3SalesObjectives: ${(stage4Result as any).top3SalesObjectives?.length || 0}`);
    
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
      // New Stage 5 Prep fields (per whitepaper)
      quickAccountSnapshot: (stage4Result as any).quickAccountSnapshot,
      top3SalesObjectives: (stage4Result as any).top3SalesObjectives,
      primaryOpportunityHighlights: (stage4Result as any).primaryOpportunityHighlights,
      competitorCheck: (stage4Result as any).competitorCheck,
      buyerProfile: (stage4Result as any).buyerProfile,
      priorReportFollowUp: (stage4Result as any).priorReportFollowUp,
      quickPitches: (stage4Result as any).quickPitches,
      suggestedMeetingFlow: (stage4Result as any).suggestedMeetingFlow,
      // Brand Spotlight fields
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
          quickAccountSnapshot: finalAnalysis.quickAccountSnapshot,
          top3SalesObjectives: finalAnalysis.top3SalesObjectives,
          primaryOpportunityHighlights: finalAnalysis.primaryOpportunityHighlights,
          competitorCheck: finalAnalysis.competitorCheck,
          buyerProfile: finalAnalysis.buyerProfile,
          priorReportFollowUp: finalAnalysis.priorReportFollowUp,
          quickPitches: finalAnalysis.quickPitches,
          suggestedMeetingFlow: finalAnalysis.suggestedMeetingFlow,
        }),
      },
      {
        id: `${visitId}-brand-spotlight`,
        visitId,
        reportType: 'brand-spotlight',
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
    
    // Generate styled PDF using HTML + Puppeteer and upload to Airtable
    let pdfUrl: string | null = null;
    try {
      console.log(`📄 [GENERATE-ALL PROGRESSIVE] Generating styled PDF with Puppeteer for ${accountName}...`);
      
      const pdfFilename = `premeeting-report-${visitId}.pdf`;
      
      // Generate beautiful HTML report and convert to PDF with Puppeteer
      const htmlContent = generateCombinedBarscanReportHTML(finalAnalysis, accountName);
      const { publicUrl } = await objectStorage.uploadStyledHtmlReportPdf(
        htmlContent,
        accountName,
        pdfFilename
      );
      
      pdfUrl = publicUrl;
      console.log(`✅ [GENERATE-ALL PROGRESSIVE] Styled PDF uploaded: ${pdfUrl}`);
      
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
  
  // Enhanced toArray that preserves objects
  const toArray = (val: any): any[] => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') return [val];
    if (typeof val === 'object') return [val]; // Preserve objects as single-item arrays
    return [];
  };
  
  // Helper to format key as readable label
  const formatKey = (key: string): string => {
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).trim();
  };
  
  // Recursive stringify that formats nested structures readably
  // Uses both depth limit and path-based cycle detection for safety
  const stringifyImpl = (val: any, indent: string, depth: number, path: Set<any>): string => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val;
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    
    // Stop at max depth to prevent infinite recursion
    if (depth > 12) {
      if (typeof val === 'object') {
        try { return JSON.stringify(val); } catch { return '[max depth reached]'; }
      }
      return String(val);
    }
    
    // Cycle detection - only check for same object in current path (not siblings)
    if (typeof val === 'object') {
      if (path.has(val)) return '[circular]';
      path = new Set(path); // Clone the path for this branch
      path.add(val);
    }
    
    // Limit indent depth to prevent runaway output width
    const effectiveIndent = indent.length > 80 ? indent.substring(0, 80) : indent;
    
    if (Array.isArray(val)) {
      const lines: string[] = [];
      val.forEach((item, idx) => {
        if (typeof item === 'string') {
          lines.push(`${effectiveIndent}- ${item}`);
        } else if (typeof item === 'number' || typeof item === 'boolean') {
          lines.push(`${effectiveIndent}- ${item}`);
        } else if (typeof item === 'object' && item !== null) {
          // For objects in arrays, emit header then recurse through ALL fields unconditionally
          const primaryKey = item.name || item.title || item.brandName || item.cocktailName || item.sku || item.productName || item.tier || item.category || '';
          const headerLabel = primaryKey || `Item ${idx + 1}`;
          lines.push(`${effectiveIndent}- ${headerLabel}:`);
          
          // ALWAYS recurse through every field - no skipping based on primaryKey
          Object.entries(item).forEach(([k, v]) => {
            if (v === null || v === undefined || v === '') return;
            const label = formatKey(k);
            if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
              lines.push(`${effectiveIndent}    ${label}: ${v}`);
            } else {
              // Always recurse for arrays and objects - no length check
              lines.push(`${effectiveIndent}    ${label}:`);
              const nested = stringifyImpl(v, effectiveIndent + '      ', depth + 1, path);
              if (nested) lines.push(nested);
            }
          });
        }
      });
      return lines.filter(l => l.trim()).join('\n');
    }
    
    if (typeof val === 'object') {
      const lines: string[] = [];
      Object.entries(val).forEach(([k, v]) => {
        if (v === null || v === undefined || v === '') return;
        const label = formatKey(k);
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          lines.push(`${effectiveIndent}${label}: ${v}`);
        } else {
          // Always recurse for arrays and objects - no length check
          lines.push(`${effectiveIndent}${label}:`);
          const nested = stringifyImpl(v, effectiveIndent + '  ', depth + 1, path);
          if (nested) lines.push(nested);
        }
      });
      return lines.filter(l => l.trim()).join('\n');
    }
    
    return String(val);
  };
  
  // Public stringify wrapper that starts with empty path and depth 0
  const stringify = (val: any, indent = ''): string => {
    return stringifyImpl(val, indent, 0, new Set());
  };
  
  sections.push(`BARSCAN REPORT: ${accountName}`);
  sections.push(`Generated: ${new Date().toISOString()}`);
  sections.push('');
  
  if (analysis.accountSnapshot) {
    sections.push('=== ACCOUNT SNAPSHOT ===');
    const snapshotStr = stringify(analysis.accountSnapshot, '');
    sections.push(snapshotStr || '(no data)');
    sections.push('');
  }
  
  // All sections use stringify for complete serialization
  if (analysis.aboutAccount) {
    sections.push('=== VENUE DETAILS ===');
    const venueStr = stringify(analysis.aboutAccount, '');
    sections.push(venueStr || '(no data)');
    sections.push('');
  }
  
  if (analysis.menuStyle) {
    sections.push('=== MENU STYLE ===');
    const menuStyleStr = stringify(analysis.menuStyle, '');
    sections.push(menuStyleStr || '(no data)');
    sections.push('');
  }
  
  // Beverage Analysis (Stage 1 returns currentBeverageAnalysis)
  const ba = analysis.beverageAnalysis || analysis.currentBeverageAnalysis;
  if (ba) {
    sections.push('=== BEVERAGE ANALYSIS ===');
    const baStr = stringify(ba, '');
    sections.push(baStr || '(no data)');
    sections.push('');
  }
  
  if (analysis.salesTactics) {
    sections.push('=== SALES TACTICS ===');
    const tacticsStr = stringify(analysis.salesTactics, '');
    sections.push(tacticsStr || '(no data)');
    sections.push('');
  }
  
  if (analysis.strategicQuestions) {
    sections.push('=== STRATEGIC QUESTIONS ===');
    const questionsStr = stringify(analysis.strategicQuestions, '');
    sections.push(questionsStr || '(no data)');
    sections.push('');
  }
  
  // Opportunity Map (handles Stage 3 array format and legacy object format)
  if (analysis.opportunityMap) {
    sections.push('=== OPPORTUNITY MAP ===');
    const oppStr = stringify(analysis.opportunityMap, '');
    sections.push(oppStr || '(no data)');
    sections.push('');
  }
  
  // Recommended Products (handles Stage 3 ProductFocus format)
  if (analysis.recommendedProducts) {
    sections.push('=== RECOMMENDED PRODUCTS ===');
    const prodStr = stringify(analysis.recommendedProducts, '');
    sections.push(prodStr || '(no data)');
    sections.push('');
  }
  
  // Competition Analysis - use stringify for complete serialization
  if (analysis.competitionAnalysis) {
    sections.push('=== COMPETITION ANALYSIS ===');
    const compStr = stringify(analysis.competitionAnalysis, '');
    sections.push(compStr || '(no data)');
    sections.push('');
  }
  
  // Pour Cost Analysis - use stringify for complete serialization
  if (analysis.pourCostAnalysis) {
    sections.push('=== POUR COST ANALYSIS ===');
    const pcStr = stringify(analysis.pourCostAnalysis, '');
    sections.push(pcStr || '(no data)');
    sections.push('');
  }
  
  // Wine Deep Dive (Stage 4) - use stringify for complete serialization
  // Merge all possible wine data sources
  const wineData = {
    ...(analysis.wineProgramAnalysis || {}),
    ...(analysis.wineDeepDive || {}),
    ...(analysis.wineAnalysis || {}),
  };
  if (Object.keys(wineData).length > 0) {
    sections.push('=== WINE DEEP DIVE ===');
    const wineStr = stringify(wineData, '');
    sections.push(wineStr || '(no data)');
    sections.push('');
  }

  // Brand Spotlight - use stringify for complete serialization
  if (analysis.brandSpotlight) {
    sections.push('=== BRAND SPOTLIGHT ===');
    const spotlightStr = stringify(analysis.brandSpotlight, '');
    sections.push(spotlightStr || '(no data)');
    sections.push('');
  }

  // Brand Spotlight by Category (Stage 6 format) - use stringify for complete serialization
  if (analysis.brandSpotlightByCategory && typeof analysis.brandSpotlightByCategory === 'object') {
    const categoryLabels: Record<string, string> = {
      spirits: 'Spirits',
      wine: 'Wine', 
      beer: 'Beer',
      rtd: 'Ready-to-Drink',
      na: 'Non-Alcoholic',
      cocktails: 'Cocktails',
      whiskey: 'Whiskey',
      lto: 'Limited Time Offers'
    };
    
    for (const [cat, items] of Object.entries(analysis.brandSpotlightByCategory)) {
      // Skip null, undefined, empty strings, and "NO BRAND SPONSORED" markers only
      if (items === null || items === undefined || items === '' || items === "NO BRAND SPONSORED") continue;
      
      const categoryLabel = categoryLabels[cat] || formatKey(cat);
      sections.push(`=== BRAND SPOTLIGHT: ${categoryLabel.toUpperCase()} ===`);
      // Use stringify for all types (arrays, objects, primitives) - even empty arrays
      const categoryStr = stringify(items, '');
      if (categoryStr) {
        sections.push(categoryStr);
      } else {
        sections.push('(no items)');
      }
      sections.push('');
    }
  }
  
  // Incentives - check multiple sources including tiers/benefits structure
  const incentiveData = analysis.incentives || analysis.incentivesSection || analysis.activeIncentives;
  if (incentiveData) {
    sections.push('=== ACTIVE INCENTIVES ===');
    const incentivesStr = stringify(incentiveData, '');
    sections.push(incentivesStr || '(no data)');
    sections.push('');
  }
  
  // Brand Specials - use stringify for complete serialization
  if (analysis.brandSpecials) {
    sections.push('=== BRAND SPECIALS ===');
    const specialsStr = stringify(analysis.brandSpecials, '');
    sections.push(specialsStr || '(no data)');
    sections.push('');
  }
  
  // NEW PREP SECTIONS (per whitepaper)
  // Section 1: Quick Account Snapshot
  if (analysis.quickAccountSnapshot) {
    sections.push('=== QUICK ACCOUNT SNAPSHOT ===');
    const snapshotStr = stringify(analysis.quickAccountSnapshot, '');
    sections.push(snapshotStr || '(no data)');
    sections.push('');
  }
  
  // Section 2: Top 3 Sales Objectives
  if (analysis.top3SalesObjectives) {
    sections.push('=== TODAY\'S TOP 3 SALES OBJECTIVES ===');
    const objectivesStr = stringify(analysis.top3SalesObjectives, '');
    sections.push(objectivesStr || '(no data)');
    sections.push('');
  }
  
  // Section 3: Primary Opportunity Highlights
  if (analysis.primaryOpportunityHighlights) {
    sections.push('=== PRIMARY OPPORTUNITY HIGHLIGHTS ===');
    const highlightsStr = stringify(analysis.primaryOpportunityHighlights, '');
    sections.push(highlightsStr || '(no data)');
    sections.push('');
  }
  
  // Section 4: Competitor Check
  if (analysis.competitorCheck) {
    sections.push('=== COMPETITOR CHECK ===');
    const competitorStr = stringify(analysis.competitorCheck, '');
    sections.push(competitorStr || '(no data)');
    sections.push('');
  }
  
  // Section 5: Buyer Profile
  if (analysis.buyerProfile) {
    sections.push('=== BUYER PROFILE & MEETING APPROACH ===');
    const buyerStr = stringify(analysis.buyerProfile, '');
    sections.push(buyerStr || '(no data)');
    sections.push('');
  }
  
  // Section 6: Prior Report Follow-Up
  if (analysis.priorReportFollowUp) {
    sections.push('=== PRIOR REPORT FOLLOW-UP ITEMS ===');
    const followUpStr = stringify(analysis.priorReportFollowUp, '');
    sections.push(followUpStr || '(no data)');
    sections.push('');
  }
  
  // Section 7: Quick Pitches
  if (analysis.quickPitches) {
    sections.push('=== QUICK PITCHES FOR PORTFOLIO BRANDS ===');
    const pitchesStr = stringify(analysis.quickPitches, '');
    sections.push(pitchesStr || '(no data)');
    sections.push('');
  }
  
  // Section 8: Suggested Meeting Flow
  if (analysis.suggestedMeetingFlow) {
    sections.push('=== SUGGESTED MEETING FLOW ===');
    const flowStr = stringify(analysis.suggestedMeetingFlow, '');
    sections.push(flowStr || '(no data)');
    sections.push('');
  }
  
  // Legacy fields for backwards compatibility
  if (analysis.customCocktails) {
    sections.push('=== CUSTOM COCKTAIL SUGGESTIONS ===');
    const cocktailsStr = stringify(analysis.customCocktails, '');
    sections.push(cocktailsStr || '(no data)');
    sections.push('');
  }
  
  if (analysis.preMeetingChecklist) {
    sections.push('=== PRE-MEETING CHECKLIST (LEGACY) ===');
    const checklistStr = stringify(analysis.preMeetingChecklist, '');
    sections.push(checklistStr || '(no data)');
    sections.push('');
  }
  
  if (analysis.dealStructure) {
    sections.push('=== DEAL STRUCTURE (LEGACY) ===');
    const dsStr = stringify(analysis.dealStructure, '');
    sections.push(dsStr || '(no data)');
    sections.push('');
  }
  
  if (analysis.followUpPlan) {
    sections.push('=== FOLLOW-UP PLAN (LEGACY) ===');
    const followUpStr = stringify(analysis.followUpPlan, '');
    sections.push(followUpStr || '(no data)');
    sections.push('');
  }
  
  if (analysis.shareableSummary) {
    sections.push('=== SHAREABLE SUMMARY (LEGACY) ===');
    const summaryStr = stringify(analysis.shareableSummary, '');
    sections.push(summaryStr || '(no data)');
    sections.push('');
  }
  
  // Stage metadata - use stringify for complete serialization
  if (analysis.metadata) {
    sections.push('=== REPORT METADATA ===');
    const metaStr = stringify(analysis.metadata, '');
    sections.push(metaStr || '(no data)');
    sections.push('');
  }
  
  // Stage context - use stringify for complete serialization (handle before catch-all)
  if (analysis.stageContext) {
    sections.push('=== STAGE CONTEXT ===');
    const stageCtxStr = stringify(analysis.stageContext, '');
    sections.push(stageCtxStr || '(no data)');
    sections.push('');
  }
  
  // Catch-all for any remaining top-level keys not explicitly handled
  // This ensures no data is missed - includes stageContext, menuText, extractedMenuText in handledKeys
  const handledKeys = new Set([
    'accountSnapshot', 'aboutAccount', 'menuStyle', 'beverageAnalysis', 'currentBeverageAnalysis',
    'salesTactics', 'strategicQuestions', 'opportunityMap', 'recommendedProducts',
    'competitionAnalysis', 'pourCostAnalysis', 'wineAnalysis', 'wineDeepDive', 'wineProgramAnalysis',
    'brandSpotlight', 'brandSpotlightByCategory', 'customCocktails', 'incentives', 'incentivesSection',
    'activeIncentives', 'brandSpecials', 'preMeetingChecklist', 'dealStructure', 'followUpPlan',
    'shareableSummary', 'metadata', 'accountProfile', 'venueDetails', 'menuStyleAnalysis',
    'stageContext', 'menuText', 'extractedMenuText', '_stageContext',
    // New Prep fields (per whitepaper)
    'quickAccountSnapshot', 'top3SalesObjectives', 'primaryOpportunityHighlights',
    'competitorCheck', 'buyerProfile', 'priorReportFollowUp', 'quickPitches', 'suggestedMeetingFlow'
  ]);
  
  const remainingKeys = Object.keys(analysis).filter(key => !handledKeys.has(key));
  if (remainingKeys.length > 0) {
    sections.push('=== ADDITIONAL DATA ===');
    for (const key of remainingKeys) {
      const value = analysis[key];
      if (value === null || value === undefined) continue;
      
      // Format key as readable title
      const title = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
      
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        sections.push(`${title}: ${value}`);
      } else {
        // Always stringify arrays and objects, even empty ones
        sections.push(`${title}:`);
        const content = stringify(value, '');
        sections.push(content || '(no data)');
      }
    }
    sections.push('');
  }
  
  // Menu text snapshots if present - use stringify for complete serialization (no truncation)
  if (analysis.menuText || analysis.extractedMenuText) {
    sections.push('=== MENU TEXT ===');
    const menuText = analysis.menuText || analysis.extractedMenuText;
    const menuStr = stringify(menuText, '');
    sections.push(menuStr || '(no data)');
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
