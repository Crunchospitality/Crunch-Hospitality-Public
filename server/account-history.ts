import type { Visit } from "@shared/schema";

type VisitWithExtras = Visit & {
  menuUploads?: string[];
  reportContent?: string;
};

export interface VisitSummary {
  visitId: string;
  visitDate: string;
  accountName: string;
  menuText: string | null;
  hasMenuUploads: boolean;
  menuUploadCount: number;
  reportContentSnippet: string | null;
  keyFindings: string[];
}

export interface AccountHistoryContext {
  accountId: string;
  accountName: string;
  totalPriorVisits: number;
  visitSummaries: VisitSummary[];
  menuChanges: MenuChangesSummary | null;
  contextText: string;
}

export interface MenuChangesSummary {
  hasChanges: boolean;
  addedItems: string[];
  removedItems: string[];
  priceChanges: string[];
  summary: string;
}

const MAX_HISTORY_VISITS = 3;
const MAX_CONTEXT_TOKENS = 2500;
const AVG_CHARS_PER_TOKEN = 4;
const MAX_CONTEXT_CHARS = MAX_CONTEXT_TOKENS * AVG_CHARS_PER_TOKEN;

export async function buildAccountHistoryContext(
  accountId: string,
  accountName: string,
  currentVisitId: string,
  priorVisits: VisitWithExtras[],
  currentMenuText?: string | null
): Promise<AccountHistoryContext> {
  console.log(`[AccountHistory] Building context for account ${accountId}, ${priorVisits.length} prior visits`);
  
  const filteredVisits = priorVisits
    .filter(v => v.id !== currentVisitId)
    .filter(v => v.barscanAnalysis && v.barscanAnalysis !== '{}')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, MAX_HISTORY_VISITS);
  
  console.log(`[AccountHistory] Found ${filteredVisits.length} completed prior visits (max ${MAX_HISTORY_VISITS})`);
  
  const visitSummaries: VisitSummary[] = [];
  
  for (const visit of filteredVisits) {
    const summary = extractVisitSummary(visit);
    visitSummaries.push(summary);
  }
  
  let menuChanges: MenuChangesSummary | null = null;
  if (currentMenuText && visitSummaries.length > 0 && visitSummaries[0].menuText) {
    menuChanges = compareMenuTexts(currentMenuText, visitSummaries[0].menuText);
  }
  
  const contextText = buildContextText(accountName, visitSummaries, menuChanges);
  
  return {
    accountId,
    accountName,
    totalPriorVisits: priorVisits.length - 1,
    visitSummaries,
    menuChanges,
    contextText: truncateToTokenLimit(contextText)
  };
}

function extractVisitSummary(visit: VisitWithExtras): VisitSummary {
  let analysis: any = {};
  try {
    if (visit.barscanAnalysis) {
      analysis = typeof visit.barscanAnalysis === 'string' 
        ? JSON.parse(visit.barscanAnalysis) 
        : visit.barscanAnalysis;
    }
  } catch (e) {
    console.warn(`[AccountHistory] Failed to parse barscanAnalysis for visit ${visit.id}`);
  }
  
  const keyFindings: string[] = [];
  
  if (analysis.accountSnapshot?.primaryOpportunity) {
    keyFindings.push(`Primary Opportunity: ${analysis.accountSnapshot.primaryOpportunity}`);
  }
  
  if (analysis.recommendedProducts && Array.isArray(analysis.recommendedProducts)) {
    const topProducts = analysis.recommendedProducts
      .slice(0, 3)
      .map((p: any) => p.skuName || p.name)
      .filter(Boolean);
    if (topProducts.length > 0) {
      keyFindings.push(`Recommended Products: ${topProducts.join(', ')}`);
    }
  }
  
  if (analysis.opportunityMap && Array.isArray(analysis.opportunityMap)) {
    const topOpps = analysis.opportunityMap
      .slice(0, 2)
      .map((o: any) => o.opportunity || o.title)
      .filter(Boolean);
    if (topOpps.length > 0) {
      keyFindings.push(`Opportunities Identified: ${topOpps.join('; ')}`);
    }
  }
  
  if (analysis.pourCostAnalysis?.cocktails && Array.isArray(analysis.pourCostAnalysis.cocktails)) {
    const highCostItems = analysis.pourCostAnalysis.cocktails
      .filter((c: any) => c.pourCostPercentage && parseFloat(c.pourCostPercentage) > 25)
      .slice(0, 2);
    if (highCostItems.length > 0) {
      keyFindings.push(`High Pour Cost Items: ${highCostItems.map((c: any) => `${c.cocktailName} (${c.pourCostPercentage}%)`).join(', ')}`);
    }
  }
  
  const menuText = analysis.menuText || analysis._stageContext?.menuText || null;
  
  let reportContentSnippet: string | null = null;
  if (visit.reportContent) {
    reportContentSnippet = visit.reportContent.substring(0, 500);
  }
  
  return {
    visitId: visit.id,
    visitDate: formatVisitDate(visit.createdAt instanceof Date ? visit.createdAt.toISOString() : String(visit.createdAt)),
    accountName: visit.accountName,
    menuText,
    hasMenuUploads: Array.isArray(visit.menuUploads) && visit.menuUploads.length > 0,
    menuUploadCount: Array.isArray(visit.menuUploads) ? visit.menuUploads.length : 0,
    reportContentSnippet,
    keyFindings
  };
}

function compareMenuTexts(currentText: string, priorText: string): MenuChangesSummary {
  const currentLines = currentText.toLowerCase().split('\n').map(l => l.trim()).filter(l => l.length > 3);
  const priorLines = priorText.toLowerCase().split('\n').map(l => l.trim()).filter(l => l.length > 3);
  
  const currentSet = new Set(currentLines);
  const priorSet = new Set(priorLines);
  
  const addedItems: string[] = [];
  const removedItems: string[] = [];
  
  for (const line of currentLines) {
    if (!priorSet.has(line) && looksLikeMenuItem(line)) {
      addedItems.push(capitalizeFirst(line.substring(0, 50)));
    }
  }
  
  for (const line of priorLines) {
    if (!currentSet.has(line) && looksLikeMenuItem(line)) {
      removedItems.push(capitalizeFirst(line.substring(0, 50)));
    }
  }
  
  const priceChanges: string[] = [];
  
  const hasChanges = addedItems.length > 0 || removedItems.length > 0;
  
  let summary = "";
  if (!hasChanges) {
    summary = "No significant menu changes detected since last visit.";
  } else {
    const parts: string[] = [];
    if (addedItems.length > 0) {
      parts.push(`${addedItems.length} new items added`);
    }
    if (removedItems.length > 0) {
      parts.push(`${removedItems.length} items removed`);
    }
    summary = `Menu changes since last visit: ${parts.join(', ')}.`;
  }
  
  return {
    hasChanges,
    addedItems: addedItems.slice(0, 10),
    removedItems: removedItems.slice(0, 10),
    priceChanges,
    summary
  };
}

function looksLikeMenuItem(line: string): boolean {
  if (line.length < 5) return false;
  if (/^(phone|address|email|hours|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i.test(line)) return false;
  if (/^(www\.|http|@|copyright|\d{3}-\d{3})/i.test(line)) return false;
  if (/\$\s*\d/.test(line)) return true;
  if (/martini|mojito|margarita|cocktail|whiskey|vodka|gin|rum|tequila|wine|beer|bourbon/i.test(line)) return true;
  return false;
}

function buildContextText(
  accountName: string,
  summaries: VisitSummary[],
  menuChanges: MenuChangesSummary | null
): string {
  if (summaries.length === 0) {
    return `ACCOUNT HISTORY: This is the first visit to ${accountName}. No prior visit data available.`;
  }
  
  let text = `=== ACCOUNT HISTORY FOR ${accountName.toUpperCase()} ===\n`;
  text += `Prior Visits: ${summaries.length}\n\n`;
  
  for (let i = 0; i < summaries.length; i++) {
    const s = summaries[i];
    text += `--- Visit ${i + 1}: ${s.visitDate} ---\n`;
    
    if (s.keyFindings.length > 0) {
      for (const finding of s.keyFindings) {
        text += `  - ${finding}\n`;
      }
    }
    
    if (s.hasMenuUploads) {
      text += `  - Menu uploads: ${s.menuUploadCount} files\n`;
    }
    
    text += '\n';
  }
  
  if (menuChanges) {
    text += `--- MENU EVOLUTION ---\n`;
    text += menuChanges.summary + '\n';
    
    if (menuChanges.addedItems.length > 0) {
      text += `New Items: ${menuChanges.addedItems.slice(0, 5).join(', ')}\n`;
    }
    if (menuChanges.removedItems.length > 0) {
      text += `Removed: ${menuChanges.removedItems.slice(0, 5).join(', ')}\n`;
    }
  }
  
  text += `\n=== END ACCOUNT HISTORY ===`;
  
  return text;
}

function truncateToTokenLimit(text: string): string {
  if (text.length <= MAX_CONTEXT_CHARS) {
    return text;
  }
  
  console.log(`[AccountHistory] Truncating context from ${text.length} to ${MAX_CONTEXT_CHARS} chars`);
  return text.substring(0, MAX_CONTEXT_CHARS - 50) + '\n...[truncated for brevity]...';
}

function formatVisitDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  } catch {
    return dateStr;
  }
}

function capitalizeFirst(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function getPriorVisitMenuUrls(priorVisits: VisitWithExtras[], limit: number = 3): string[] {
  const urls: string[] = [];
  
  for (const visit of priorVisits) {
    if (visit.menuUploads && Array.isArray(visit.menuUploads)) {
      for (const url of visit.menuUploads) {
        if (url && typeof url === 'string') {
          urls.push(url);
        }
      }
    }
    
    if (urls.length >= limit * 3) break;
  }
  
  return urls.slice(0, limit * 3);
}
