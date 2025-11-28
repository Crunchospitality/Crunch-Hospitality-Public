import { storage } from './airtable-storage';
import { analyzeAccountChanges } from './ai';
import { generateIntelligenceReportHTML } from './reportGenerator';
import { ObjectStorageService } from './objectStorage';
import type { Account, InsertIntelligenceReport } from '@shared/schema';

interface AccountChange {
  accountId: string;
  accountName: string;
  companyId: string | null;
  changeType: 'menu' | 'staff' | 'hours' | 'closure' | 'reopening' | 'general';
  changeSummary: string;
  oldValue: string | null;
  newValue: string | null;
  confidence: number;
}

interface ScanResult {
  scanId: string;
  timestamp: Date;
  accountsScanned: number;
  changesDetected: AccountChange[];
  errors: Array<{ accountId: string; accountName: string; error: string }>;
  duration: number;
}

interface AccountSnapshot {
  website: string | null;
  instagram: string | null;
  facebook: string | null;
  lastVisit: string | null;
  zone: string | null;
  type: string;
  scannedAt: string;
}

export class IntelligenceScanner {
  private objectStorage: ObjectStorageService;

  constructor() {
    this.objectStorage = new ObjectStorageService();
  }

  async runBiweeklyScan(companyId?: string): Promise<ScanResult> {
    const startTime = Date.now();
    const scanId = `SCAN-${Date.now()}`;
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🔍 INTELLIGENCE SCAN STARTED: ${scanId}`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log(`${'='.repeat(60)}\n`);

    const changesDetected: AccountChange[] = [];
    const errors: Array<{ accountId: string; accountName: string; error: string }> = [];

    try {
      // Fetch all accounts
      const accounts = await storage.getAllAccountsForScanning();
      console.log(`📊 Found ${accounts.length} accounts to scan`);

      // Filter by company if specified
      const accountsToScan = companyId 
        ? accounts.filter(a => a.companyId === companyId)
        : accounts;

      console.log(`📋 Scanning ${accountsToScan.length} accounts${companyId ? ` for company ${companyId}` : ''}\n`);

      // Process accounts in batches to avoid rate limiting
      const batchSize = 5;
      for (let i = 0; i < accountsToScan.length; i += batchSize) {
        const batch = accountsToScan.slice(i, i + batchSize);
        console.log(`\n--- Processing batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(accountsToScan.length / batchSize)} ---`);

        // Process batch concurrently
        const batchResults = await Promise.allSettled(
          batch.map(account => this.scanAccount(account))
        );

        // Collect results
        for (let j = 0; j < batchResults.length; j++) {
          const result = batchResults[j];
          const account = batch[j];

          if (result.status === 'fulfilled' && result.value) {
            changesDetected.push(...result.value);
          } else if (result.status === 'rejected') {
            errors.push({
              accountId: account.id,
              accountName: account.name,
              error: result.reason?.message || 'Unknown error',
            });
          }
        }

        // Add delay between batches to respect rate limits
        if (i + batchSize < accountsToScan.length) {
          await this.delay(1000);
        }
      }

      const duration = Date.now() - startTime;

      console.log(`\n${'='.repeat(60)}`);
      console.log(`✅ SCAN COMPLETE: ${scanId}`);
      console.log(`Duration: ${(duration / 1000).toFixed(2)}s`);
      console.log(`Accounts scanned: ${accountsToScan.length}`);
      console.log(`Changes detected: ${changesDetected.length}`);
      console.log(`Errors: ${errors.length}`);
      console.log(`${'='.repeat(60)}\n`);

      // Create Intelligence Report records for each change
      if (changesDetected.length > 0) {
        await this.createIntelligenceReports(changesDetected, scanId);
      }

      return {
        scanId,
        timestamp: new Date(),
        accountsScanned: accountsToScan.length,
        changesDetected,
        errors,
        duration,
      };

    } catch (error: any) {
      console.error('❌ Scan failed:', error.message);
      throw error;
    }
  }

  private async scanAccount(account: Account): Promise<AccountChange[]> {
    console.log(`  🔄 Scanning: ${account.name} (${account.id})`);
    const changes: AccountChange[] = [];

    try {
      // Get the previous snapshot from the last Intelligence Report
      const previousReport = await storage.getLatestIntelligenceReportForAccount(account.id);
      let previousSnapshot: AccountSnapshot | null = null;

      if (previousReport?.rawSystemData) {
        try {
          previousSnapshot = JSON.parse(previousReport.rawSystemData);
        } catch (e) {
          console.log(`    ⚠️ Could not parse previous snapshot for ${account.name}`);
        }
      }

      // Create current snapshot
      const currentSnapshot: AccountSnapshot = {
        website: account.website || null,
        instagram: account.instagram || null,
        facebook: account.facebook || null,
        lastVisit: account.lastVisit?.toISOString() || null,
        zone: account.zone || null,
        type: account.type,
        scannedAt: new Date().toISOString(),
      };

      // If this is the first scan, just record the baseline (no changes to report)
      if (!previousSnapshot) {
        console.log(`    📝 First scan for ${account.name} - recording baseline`);
        return [];
      }

      // Use AI to analyze changes between snapshots
      const analysisResult = await analyzeAccountChanges(
        account,
        previousSnapshot,
        currentSnapshot
      );

      if (analysisResult && analysisResult.changes && analysisResult.changes.length > 0) {
        for (const change of analysisResult.changes) {
          changes.push({
            accountId: account.id,
            accountName: account.name,
            companyId: account.companyId || null,
            changeType: change.type || 'general',
            changeSummary: change.summary || 'Change detected',
            oldValue: change.oldValue || null,
            newValue: change.newValue || null,
            confidence: change.confidence || 0.5,
          });
        }
        console.log(`    ✨ ${changes.length} change(s) detected for ${account.name}`);
      } else {
        console.log(`    ✓ No changes for ${account.name}`);
      }

      return changes;

    } catch (error: any) {
      console.log(`    ❌ Error scanning ${account.name}: ${error.message}`);
      throw error;
    }
  }

  private async createIntelligenceReports(changes: AccountChange[], scanId: string): Promise<void> {
    console.log(`\n📄 Creating ${changes.length} Intelligence Report record(s)...`);

    for (const change of changes) {
      try {
        // Create the Intelligence Report record
        const reportData: InsertIntelligenceReport = {
          name: `${change.accountName} - ${this.capitalizeChangeType(change.changeType)} Change`,
          accountId: change.accountId,
          companyId: change.companyId,
          changeSummary: change.changeSummary,
          oldValue: change.oldValue,
          newValue: change.newValue,
          rawSystemData: JSON.stringify({
            scanId,
            changeType: change.changeType,
            confidence: change.confidence,
            detectedAt: new Date().toISOString(),
          }),
        };

        const report = await storage.createIntelligenceReport(reportData);
        console.log(`  ✅ Created report: ${report.id} for ${change.accountName}`);

        // Generate HTML report and upload
        const htmlContent = generateIntelligenceReportHTML({
          scanId,
          accountName: change.accountName,
          changeType: change.changeType,
          changeSummary: change.changeSummary,
          oldValue: change.oldValue,
          newValue: change.newValue,
          confidence: change.confidence,
          timestamp: new Date().toISOString(),
        });

        // Upload to Object Storage
        const filename = `intelligence-report-${change.accountId}-${Date.now()}.html`;
        const uploadResult = await this.objectStorage.uploadReportDocument(htmlContent, filename);

        if (uploadResult && uploadResult.publicUrl) {
          // Attach to Airtable record
          await storage.attachIntelligenceReportDocument(report.id, uploadResult.publicUrl);
          console.log(`  📎 Attached HTML report for ${change.accountName}`);
        }

      } catch (error: any) {
        console.error(`  ❌ Failed to create report for ${change.accountName}:`, error.message);
      }
    }
  }

  private capitalizeChangeType(type: string): string {
    return type.charAt(0).toUpperCase() + type.slice(1);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const intelligenceScanner = new IntelligenceScanner();

// Multi-user Intelligence Report generation for webhook trigger
interface MultiUserReportOptions {
  recordId: string;
  companyId: string;
  userIds: string[];
  previousData: string;
  storage: any;
  objectStorage: any;
}

interface UserAccountData {
  userId: string;
  userName: string;
  accounts: Array<{
    id: string;
    name: string;
    type: string;
    zone: string | null;
    website: string | null;
    instagram: string | null;
    lastVisit: string | null;
    intelligence: {
      websiteStatus: string;
      recentNews: string[];
      googleReviews: string | null;
      changes: string[];
    };
  }>;
}

interface ReportResult {
  summary: string;
  updatedData: string;
  rawData: any;
  htmlReport: string;
}

export async function generateMultiUserIntelligenceReport(options: MultiUserReportOptions): Promise<ReportResult> {
  const { recordId, companyId, userIds, previousData, storage } = options;
  
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🔍 GENERATING MULTI-USER INTELLIGENCE REPORT`);
  console.log(`Record: ${recordId}`);
  console.log(`Company: ${companyId}`);
  console.log(`Users: ${userIds.length}`);
  console.log(`${'='.repeat(60)}\n`);

  const allUserData: UserAccountData[] = [];
  let totalAccounts = 0;
  let totalChanges = 0;

  // Parse previous data for comparison
  let previousDataParsed: any = {};
  if (previousData) {
    try {
      previousDataParsed = JSON.parse(previousData);
    } catch (e) {
      console.log('No valid previous data to compare');
    }
  }

  // Process each user
  for (const userId of userIds) {
    console.log(`\n📊 Processing user: ${userId}`);
    
    try {
      // Get user details
      const user = await storage.getUserById(userId);
      const userName = user?.name || userId;
      
      // Get accounts for this user
      const accounts = await storage.getAccountsByUserId(userId);
      console.log(`  Found ${accounts.length} accounts for ${userName}`);
      totalAccounts += accounts.length;

      const accountsWithIntel: UserAccountData['accounts'] = [];

      for (const account of accounts) {
        console.log(`    🔄 Gathering intel for: ${account.name}`);
        
        // Gather intelligence data
        const intelligence = await gatherAccountIntelligence(account, previousDataParsed[account.id]);
        
        if (intelligence.changes.length > 0) {
          totalChanges += intelligence.changes.length;
        }

        accountsWithIntel.push({
          id: account.id,
          name: account.name,
          type: account.type || 'Unknown',
          zone: account.zone || null,
          website: account.website || null,
          instagram: account.instagram || null,
          lastVisit: account.lastVisit ? new Date(account.lastVisit).toLocaleDateString() : null,
          intelligence,
        });
      }

      allUserData.push({
        userId,
        userName,
        accounts: accountsWithIntel,
      });

    } catch (error: any) {
      console.error(`  ❌ Error processing user ${userId}: ${error.message}`);
    }
  }

  // Generate summary
  const summary = generateReportSummary(allUserData, totalAccounts, totalChanges, !!previousData);

  // Generate updated data JSON for storage
  const updatedData: Record<string, any> = {};
  for (const userData of allUserData) {
    for (const account of userData.accounts) {
      updatedData[account.id] = {
        name: account.name,
        website: account.website,
        lastVisit: account.lastVisit,
        scannedAt: new Date().toISOString(),
        intelligence: account.intelligence,
      };
    }
  }

  // Generate HTML report
  const htmlReport = generateMultiUserHTML(allUserData, summary, previousData);

  console.log(`\n✅ Report generation complete`);
  console.log(`  Total users: ${allUserData.length}`);
  console.log(`  Total accounts: ${totalAccounts}`);
  console.log(`  Changes detected: ${totalChanges}`);

  return {
    summary,
    updatedData: JSON.stringify(updatedData, null, 2),
    rawData: {
      generatedAt: new Date().toISOString(),
      recordId,
      companyId,
      userCount: userIds.length,
      accountCount: totalAccounts,
      changeCount: totalChanges,
      userData: allUserData,
    },
    htmlReport,
  };
}

async function gatherAccountIntelligence(account: any, previousData: any): Promise<{
  websiteStatus: string;
  recentNews: string[];
  googleReviews: string | null;
  changes: string[];
}> {
  const changes: string[] = [];
  let websiteStatus = 'Unknown';
  const recentNews: string[] = [];
  let googleReviews: string | null = null;

  // Check website status if available
  if (account.website) {
    try {
      const response = await fetch(account.website, { 
        method: 'HEAD',
        signal: AbortSignal.timeout(5000)
      });
      websiteStatus = response.ok ? 'Online' : `Error (${response.status})`;
    } catch (e: any) {
      websiteStatus = 'Unreachable';
    }

    // Compare with previous
    if (previousData?.intelligence?.websiteStatus && previousData.intelligence.websiteStatus !== websiteStatus) {
      changes.push(`Website status changed: ${previousData.intelligence.websiteStatus} → ${websiteStatus}`);
    }
  }

  // Compare basic fields with previous data
  if (previousData) {
    if (previousData.website !== account.website && account.website) {
      changes.push(`Website updated: ${previousData.website || 'None'} → ${account.website}`);
    }
    if (previousData.lastVisit !== (account.lastVisit?.toISOString ? account.lastVisit.toISOString() : account.lastVisit)) {
      changes.push(`New visit recorded`);
    }
  }

  // Note: In production, you would integrate:
  // - Google Places API for reviews
  // - News API for recent articles
  // - Social media APIs for updates
  // For now, we'll note that these require API keys
  googleReviews = 'Requires Google Places API integration';
  recentNews.push('News scanning requires News API integration');

  return {
    websiteStatus,
    recentNews,
    googleReviews,
    changes,
  };
}

function generateReportSummary(userData: UserAccountData[], totalAccounts: number, totalChanges: number, hasPreviousData: boolean): string {
  const lines: string[] = [];
  
  lines.push(`Intelligence Report - ${new Date().toLocaleDateString()}`);
  lines.push('');
  lines.push(`Coverage: ${userData.length} sales rep(s), ${totalAccounts} accounts`);
  
  if (!hasPreviousData) {
    lines.push('');
    lines.push('This is the first report for this record. No previous data available for comparison.');
    lines.push('Future reports will show changes detected since this scan.');
  } else {
    lines.push('');
    lines.push(`Changes detected: ${totalChanges}`);
  }

  lines.push('');
  lines.push('Users included:');
  for (const user of userData) {
    lines.push(`  - ${user.userName}: ${user.accounts.length} accounts`);
  }

  return lines.join('\n');
}

function generateMultiUserHTML(userData: UserAccountData[], summary: string, previousData: string): string {
  const tabs = userData.map((user, index) => 
    `<button class="tab-btn ${index === 0 ? 'active' : ''}" onclick="showTab('user-${index}')">${escapeHtml(user.userName)}</button>`
  ).join('');

  const tabContents = userData.map((user, index) => {
    const accountCards = user.accounts.map(account => `
      <div class="account-card">
        <h3>${escapeHtml(account.name)}</h3>
        <div class="account-meta">
          <span class="badge">${escapeHtml(account.type)}</span>
          ${account.zone ? `<span class="badge zone">${escapeHtml(account.zone)}</span>` : ''}
          ${account.lastVisit ? `<span class="last-visit">Last visit: ${account.lastVisit}</span>` : ''}
        </div>
        
        <div class="intel-section">
          <h4>Intelligence Gathered</h4>
          <ul>
            <li><strong>Website:</strong> ${account.website ? `<a href="${escapeHtml(account.website)}" target="_blank">${escapeHtml(account.website)}</a>` : 'Not provided'}</li>
            <li><strong>Status:</strong> ${escapeHtml(account.intelligence.websiteStatus)}</li>
            <li><strong>Google Reviews:</strong> ${escapeHtml(account.intelligence.googleReviews || 'N/A')}</li>
          </ul>
          
          ${account.intelligence.changes.length > 0 ? `
            <div class="changes">
              <h4>Changes Detected</h4>
              <ul>
                ${account.intelligence.changes.map(c => `<li>${escapeHtml(c)}</li>`).join('')}
              </ul>
            </div>
          ` : '<p class="no-changes">No changes detected since last report</p>'}
        </div>
      </div>
    `).join('');

    return `
      <div id="user-${index}" class="tab-content ${index === 0 ? 'active' : ''}">
        <h2>${escapeHtml(user.userName)}</h2>
        <p>${user.accounts.length} accounts</p>
        <div class="accounts-grid">
          ${accountCards}
        </div>
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Intelligence Report - ${new Date().toLocaleDateString()}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; color: #333; line-height: 1.6; }
    .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
    header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; margin-bottom: 20px; border-radius: 10px; }
    header h1 { margin-bottom: 10px; }
    .summary { background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; white-space: pre-line; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .tabs { display: flex; gap: 5px; margin-bottom: 20px; flex-wrap: wrap; }
    .tab-btn { padding: 10px 20px; border: none; background: #e0e0e0; cursor: pointer; border-radius: 5px 5px 0 0; font-size: 14px; transition: all 0.2s; }
    .tab-btn:hover { background: #d0d0d0; }
    .tab-btn.active { background: white; font-weight: bold; }
    .tab-content { display: none; background: white; padding: 20px; border-radius: 0 8px 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .tab-content.active { display: block; }
    .accounts-grid { display: grid; gap: 20px; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); }
    .account-card { border: 1px solid #e0e0e0; border-radius: 8px; padding: 15px; background: #fafafa; }
    .account-card h3 { color: #333; margin-bottom: 10px; }
    .account-meta { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 15px; }
    .badge { background: #667eea; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; }
    .badge.zone { background: #28a745; }
    .last-visit { color: #666; font-size: 12px; }
    .intel-section { margin-top: 15px; }
    .intel-section h4 { color: #667eea; margin-bottom: 8px; font-size: 14px; }
    .intel-section ul { list-style: none; font-size: 14px; }
    .intel-section li { padding: 4px 0; }
    .changes { background: #fff3cd; padding: 10px; border-radius: 5px; margin-top: 10px; }
    .changes h4 { color: #856404; }
    .changes ul { list-style: disc; margin-left: 20px; }
    .no-changes { color: #28a745; font-style: italic; font-size: 14px; margin-top: 10px; }
    a { color: #667eea; }
    ${!previousData ? '.no-previous { background: #d1ecf1; border: 1px solid #bee5eb; color: #0c5460; padding: 15px; border-radius: 5px; margin-bottom: 20px; }' : ''}
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Intelligence Report</h1>
      <p>Generated: ${new Date().toLocaleString()}</p>
    </header>
    
    ${!previousData ? '<div class="no-previous"><strong>First Report:</strong> This is the initial scan. No previous data available for comparison. Future reports will highlight changes.</div>' : ''}
    
    <div class="summary">
      <strong>Summary</strong>
      ${escapeHtml(summary)}
    </div>
    
    <div class="tabs">
      ${tabs}
    </div>
    
    ${tabContents}
  </div>
  
  <script>
    function showTab(tabId) {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
      document.getElementById(tabId).classList.add('active');
      event.target.classList.add('active');
    }
  </script>
</body>
</html>`;
}

function escapeHtml(text: string | null): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
