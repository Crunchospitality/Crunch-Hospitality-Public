import Airtable from 'airtable';
import {
  type Account,
  type InsertAccount,
  type CompanyDocument,
  type InsertCompanyDocument,
  type Visit,
  type InsertVisit,
  type PitchRecommendation,
  type InsertPitchRecommendation,
  type PourCostAnalysis,
  type InsertPourCostAnalysis,
} from "@shared/schema";
import { IStorage, MemStorage } from "./storage";

export class AirtableStorage implements IStorage {
  private base: Airtable.Base;
  private memStorage: MemStorage; // For company documents (local files)

  constructor() {
    if (!process.env.AIRTABLE_PAT) {
      throw new Error("AIRTABLE_PAT environment variable is not set");
    }
    if (!process.env.AIRTABLE_BASE_ID) {
      throw new Error("AIRTABLE_BASE_ID environment variable is not set");
    }

    Airtable.configure({
      apiKey: process.env.AIRTABLE_PAT,
    });

    this.base = Airtable.base(process.env.AIRTABLE_BASE_ID);
    this.memStorage = new MemStorage(); // For company documents (local file storage)
    
    // Validate required Airtable setup on startup
    this.validateAirtableSetup();
  }

  private async validateAirtableSetup(): Promise<void> {
    try {
      // Try to fetch one account to verify connection and basic schema
      const accounts = await this.base('Accounts')
        .select({ maxRecords: 1 })
        .firstPage();
      
      console.log('✓ Airtable connection successful - Accounts table accessible');
      
      // Try to fetch one report to verify Reports table exists
      await this.base('Reports')
        .select({ maxRecords: 1 })
        .firstPage();
      
      console.log('✓ Reports table accessible');
      console.log('\nIMPORTANT: Ensure your Airtable Reports table has a "Report Data" long text field.');
      console.log('See AIRTABLE_SETUP.md for complete setup instructions.\n');
      
    } catch (error: any) {
      console.error('\n⚠️  Airtable Setup Issue:');
      console.error(error.message);
      console.error('\nPlease check:');
      console.error('1. AIRTABLE_PAT has access to the base');
      console.error('2. Accounts and Reports tables exist');
      console.error('3. See AIRTABLE_SETUP.md for full setup guide\n');
    }
  }

  // Accounts
  async getAccounts(location?: string): Promise<Account[]> {
    const accounts: Account[] = [];
    
    let filterFormula = '';
    if (location) {
      // Map location to company filter if needed
      // For now, fetch all and filter client-side
    }

    await this.base('Accounts')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const account = this.mapAirtableRecordToAccount(record);
          if (!location || account.location === location) {
            accounts.push(account);
          }
        });
        fetchNextPage();
      });

    return accounts.sort((a, b) => {
      if (!a.lastVisit) return 1;
      if (!b.lastVisit) return -1;
      return new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime();
    });
  }

  async getAccount(id: string): Promise<Account | undefined> {
    try {
      const record = await this.base('Accounts').find(id);
      return this.mapAirtableRecordToAccount(record);
    } catch (error) {
      return undefined;
    }
  }

  async createAccount(account: InsertAccount): Promise<Account> {
    const record = await this.base('Accounts').create({
      'Name': account.name,
      'Select': account.type,
      'Website': account.website || '',
      'Instagram': account.instagram || '',
      'Facebook': account.facebook || '',
      // Note: Company and User fields are linked records - will need to be set separately
    });

    return this.mapAirtableRecordToAccount(record);
  }

  async updateAccount(id: string, updates: Partial<Omit<Account, 'id'>>): Promise<void> {
    const fields: any = {};
    
    if (updates.name !== undefined) fields['Name'] = updates.name;
    if (updates.type !== undefined) fields['Select'] = updates.type;
    if (updates.website !== undefined) fields['Website'] = updates.website || '';
    if (updates.instagram !== undefined) fields['Instagram'] = updates.instagram || '';
    if (updates.facebook !== undefined) fields['Facebook'] = updates.facebook || '';

    await this.base('Accounts').update(id, fields);
  }

  async updateAccountLastVisit(id: string): Promise<void> {
    try {
      // Update the account with the current timestamp
      // Note: This requires a "Last Visit" date field in the Accounts table
      await this.base('Accounts').update(id, {
        'Last Visit': new Date().toISOString(),
      });
    } catch (error: any) {
      // If the field doesn't exist, log a warning but don't fail
      // This allows the app to work even without the Last Visit field
      console.warn('Could not update Last Visit field:', error.message);
    }
  }

  // Company Documents - Delegate to MemStorage (local file storage)
  async getCompanyDocuments(location?: string): Promise<CompanyDocument[]> {
    return this.memStorage.getCompanyDocuments(location);
  }

  async getCompanyDocument(id: string): Promise<CompanyDocument | undefined> {
    return this.memStorage.getCompanyDocument(id);
  }

  async getCompanyDocumentsByCategory(category: string, location?: string): Promise<CompanyDocument[]> {
    return this.memStorage.getCompanyDocumentsByCategory(category, location);
  }

  async createCompanyDocument(doc: InsertCompanyDocument): Promise<CompanyDocument> {
    return this.memStorage.createCompanyDocument(doc);
  }

  async deleteCompanyDocument(id: string): Promise<void> {
    return this.memStorage.deleteCompanyDocument(id);
  }

  // Visits (mapped to Reports table)
  async getVisits(): Promise<Visit[]> {
    const visits: Visit[] = [];

    await this.base('Reports')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          visits.push(this.mapAirtableRecordToVisit(record));
        });
        fetchNextPage();
      });

    return visits.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getVisitsByAccount(accountId: string): Promise<Visit[]> {
    const visits: Visit[] = [];

    // If no accountId provided, return empty array
    if (!accountId) {
      return visits;
    }

    try {
      // Fetch all reports and filter client-side to avoid formula complexity
      // This is more reliable than Airtable formulas which can have edge cases
      await this.base('Reports')
        .select({
          view: 'Grid view',
        })
        .eachPage((records, fetchNextPage) => {
          records.forEach((record) => {
            const accountIds = record.fields['Account'];
            // Check if this report is linked to the requested account
            if (Array.isArray(accountIds) && accountIds.includes(accountId)) {
              visits.push(this.mapAirtableRecordToVisit(record));
            }
          });
          fetchNextPage();
        });
    } catch (error) {
      console.error('Error fetching visits by account:', error);
    }

    return visits.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getVisit(id: string): Promise<Visit | undefined> {
    try {
      const record = await this.base('Reports').find(id);
      return this.mapAirtableRecordToVisit(record);
    } catch (error) {
      return undefined;
    }
  }

  async createVisit(visit: InsertVisit): Promise<Visit> {
    // Verify the account exists in Airtable before creating the visit
    if (visit.accountId) {
      const accountExists = await this.getAccount(visit.accountId);
      if (!accountExists) {
        throw new Error(
          `Cannot create visit: Account with ID "${visit.accountId}" not found in Airtable. Please ensure the account exists first.`
        );
      }
    } else {
      throw new Error('Cannot create visit: accountId is required');
    }

    // Create the report in Airtable
    const fields: any = {
      'Name': `Visit - ${visit.accountName} - ${new Date().toISOString().split('T')[0]}`,
      'Account': [visit.accountId], // Linked record to Accounts table
    };

    // Try to store all the data in a Report Data field
    try {
      fields['Report Data'] = JSON.stringify({
        foodMenuFilename: visit.foodMenuFilename,
        cocktailMenuFilename: visit.cocktailMenuFilename,
        additionalDocsFilename: visit.additionalDocsFilename,
        pitchSummary: visit.pitchSummary,
        barscanAnalysis: visit.barscanAnalysis,
      });
    } catch (e) {
      console.warn('Could not stringify report data:', e);
    }

    try {
      const record = await this.base('Reports').create(fields);
      return this.mapAirtableRecordToVisit(record);
    } catch (error: any) {
      console.error('Airtable create visit error:', error);
      
      // Provide helpful error messages for common issues
      if (error.message) {
        if (error.message.includes('Unknown field name') || error.message.includes('Report Data')) {
          throw new Error(
            'Airtable Setup Required: Please add a "Report Data" long text field to your Reports table. See AIRTABLE_SETUP.md for setup instructions.'
          );
        }
        if (error.message.includes('INVALID_VALUE_FOR_COLUMN')) {
          throw new Error(
            `Invalid linked record. Verify that account "${visit.accountId}" exists in the Accounts table.`
          );
        }
      }
      
      throw new Error(`Failed to create report in Airtable: ${error.message || 'Unknown error'}`);
    }
  }

  // Pitch Recommendations - Extract from visit's barscanAnalysis JSON
  async getPitchRecommendationsByVisit(visitId: string): Promise<PitchRecommendation[]> {
    const visit = await this.getVisit(visitId);
    if (!visit || !visit.barscanAnalysis) {
      return [];
    }

    try {
      const analysis = JSON.parse(visit.barscanAnalysis);
      const recommendations: PitchRecommendation[] = [];

      if (analysis.recommendedProducts && Array.isArray(analysis.recommendedProducts)) {
        analysis.recommendedProducts.forEach((product: any, index: number) => {
          recommendations.push({
            id: `${visitId}-rec-${index}`,
            visitId: visitId,
            productName: product.skuName || '',
            category: product.category || 'General',
            keyPoints: Array.isArray(product.keyPoints) ? product.keyPoints : [product.bestUseCase || ''],
            pairingSuggestions: Array.isArray(product.pairingSuggestions) ? product.pairingSuggestions : [],
            insights: product.insights || null,
          });
        });
      }

      return recommendations;
    } catch (error) {
      console.error('Error parsing barscanAnalysis for recommendations:', error);
      return [];
    }
  }

  async createPitchRecommendation(recommendation: InsertPitchRecommendation): Promise<PitchRecommendation> {
    // Pitch recommendations are stored as part of the barscanAnalysis JSON in the visit
    // This method is not used in the current flow, but required by IStorage interface
    return {
      id: `temp-${Date.now()}`,
      ...recommendation,
      insights: recommendation.insights || null,
    };
  }

  // Pour Cost Analysis - Extract from visit's barscanAnalysis JSON
  async getPourCostAnalysisByVisit(visitId: string): Promise<PourCostAnalysis[]> {
    const visit = await this.getVisit(visitId);
    if (!visit || !visit.barscanAnalysis) {
      return [];
    }

    try {
      const analysis = JSON.parse(visit.barscanAnalysis);
      const pourCostItems: PourCostAnalysis[] = [];

      if (analysis.pourCostOpportunities && Array.isArray(analysis.pourCostOpportunities)) {
        analysis.pourCostOpportunities.forEach((item: any, index: number) => {
          pourCostItems.push({
            id: `${visitId}-pour-${index}`,
            visitId: visitId,
            spiritName: item.spiritName || '',
            wholesalePrice: item.wholesalePrice || '0',
            cocktailName: item.cocktailName || '',
            cocktailPrice: item.cocktailPrice || '0',
            pourSize: item.pourSize || '0',
            pourCost: item.pourCost || '0',
            pourCostPercentage: item.pourCostPercentage || '0',
            status: item.profitabilityTag || item.status || 'Unknown',
          });
        });
      }

      return pourCostItems;
    } catch (error) {
      console.error('Error parsing barscanAnalysis for pour cost:', error);
      return [];
    }
  }

  async createPourCostAnalysis(analysis: InsertPourCostAnalysis): Promise<PourCostAnalysis> {
    // Pour cost analysis is stored as part of the barscanAnalysis JSON in the visit
    // This method is not used in the current flow, but required by IStorage interface
    return {
      id: `temp-${Date.now()}`,
      ...analysis,
    };
  }

  // Helper methods to map Airtable records to our types
  private mapAirtableRecordToAccount(record: any): Account {
    // Try to get location from Airtable, default to florida if not present
    let location = record.fields['Location'] || 'florida';
    
    // Normalize location format to match app's enum
    if (location && typeof location === 'string') {
      location = location.toLowerCase().replace(/\s+/g, '-');
      // Ensure it matches one of the valid values
      if (location !== 'costa-rica' && location !== 'florida') {
        location = 'florida'; // Default fallback
      }
    }

    // Parse Last Visit if present
    let lastVisit = null;
    if (record.fields['Last Visit']) {
      try {
        lastVisit = new Date(record.fields['Last Visit']);
      } catch (e) {
        console.warn(`Invalid Last Visit date for account ${record.id}`);
      }
    }

    return {
      id: record.id,
      name: record.fields['Name'] || '',
      type: record.fields['Select'] || 'Restaurant',
      location: location,
      website: record.fields['Website'] || null,
      instagram: record.fields['Instagram'] || null,
      facebook: record.fields['Facebook'] || null,
      lastVisit: lastVisit,
    };
  }

  private mapAirtableRecordToVisit(record: any): Visit {
    let reportData: any = {};
    
    // Safely parse Report Data JSON field
    if (record.fields['Report Data']) {
      try {
        const parsed = JSON.parse(record.fields['Report Data']);
        if (parsed && typeof parsed === 'object') {
          reportData = parsed;
        }
      } catch (e) {
        console.warn(`Invalid JSON in Report Data for record ${record.id}:`, e);
      }
    }

    // Get the account ID from the linked Account field
    const accountIds = record.fields['Account'];
    const accountId = (Array.isArray(accountIds) && accountIds.length > 0) ? accountIds[0] : '';

    return {
      id: record.id,
      accountId: accountId,
      accountName: record.fields['Name'] || '',
      foodMenuFilename: reportData.foodMenuFilename || null,
      cocktailMenuFilename: reportData.cocktailMenuFilename || null,
      additionalDocsFilename: reportData.additionalDocsFilename || null,
      pitchSummary: reportData.pitchSummary || null,
      barscanAnalysis: reportData.barscanAnalysis || null,
      createdAt: record.fields['Created At'] ? new Date(record.fields['Created At']) : new Date(),
    };
  }
}

export const storage = new AirtableStorage();
