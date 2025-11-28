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
