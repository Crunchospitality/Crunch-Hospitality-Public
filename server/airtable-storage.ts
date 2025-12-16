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
  type ActionItem,
  type InsertActionItem,
  type Brand,
  type BrandFeedbackRecord,
  type BrandDocument,
  type TrainingData,
  type Company,
  type PreferredBrandSetting,
  type Incentive,
  type CompanyIncentive,
  type BrandPriority,
  type BugReport,
  type InsertBugReport,
  type IntelligenceReport,
  type InsertIntelligenceReport,
  type AdminMessage,
  type UserMessage,
  type InsertUserMessage,
  type Teammate,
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
      // Verify connection and table accessibility
      await this.base('Accounts').select({ maxRecords: 1 }).firstPage();
      console.log('✓ Airtable connection successful - Accounts table accessible');
      
      await this.base('Reports').select({ maxRecords: 1 }).firstPage();
      console.log('✓ Reports table accessible');
      
      console.log('\nIMPORTANT: Before creating visits, ensure your Airtable Reports table has:');
      console.log('  • "Account" field (Link to Accounts table)');
      console.log('  • "Report Data" field (Long text)');
      console.log('  • "Company" field (Link to Companies table) - if required');
      console.log('  • "Sales Rep" field (Link to Users table) - if required');
      console.log('\nSee AIRTABLE_SETUP.md for complete setup guide.\n');
      
    } catch (error: any) {
      console.error('\n⚠️  Airtable Connection Error:');
      console.error(error.message);
      console.error('\nPlease check:');
      console.error('1. AIRTABLE_PAT has access to the base');
      console.error('2. Accounts and Reports tables exist');
      console.error('3. See AIRTABLE_SETUP.md for complete setup guide\n');
    }
  }

  // In-memory cache for accounts (5 minute TTL)
  private accountsCache: Map<string, { accounts: Account[], timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  
  // Accounts
  async getAccounts(companyId?: string): Promise<Account[]> {
    const cacheKey = companyId || 'all';
    const cached = this.accountsCache.get(cacheKey);
    
    // Return cached data if still valid
    if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
      console.log(`[getAccounts] Cache HIT for ${cacheKey} (${cached.accounts.length} accounts)`);
      return cached.accounts;
    }
    
    const startTime = Date.now();
    const accounts: Account[] = [];

    await this.base('Accounts')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const account = this.mapAirtableRecordToAccount(record);
          accounts.push(account);
        });
        fetchNextPage();
      });

    // Filter by companyId in memory (Airtable formulas don't work well with linked record IDs)
    let filteredAccounts = accounts;
    if (companyId) {
      filteredAccounts = accounts.filter(a => a.companyId === companyId);
    }

    const sortedAccounts = filteredAccounts.sort((a, b) => {
      if (!a.lastVisit) return 1;
      if (!b.lastVisit) return -1;
      return new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime();
    });

    // Cache the results
    this.accountsCache.set(cacheKey, { accounts: sortedAccounts, timestamp: Date.now() });
    
    const duration = Date.now() - startTime;
    console.log(`[getAccounts] Cache MISS - Fetched ${sortedAccounts.length} accounts for ${cacheKey} in ${duration}ms`);

    return sortedAccounts;
  }
  
  // Invalidate accounts cache
  invalidateAccountsCache() {
    this.accountsCache.clear();
    console.log('[getAccounts] Cache invalidated');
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
    const fields: any = {
      'Name': account.name,
      'Type of Est': account.type,
      'Website': account.website || '',
      'Instagram': account.instagram || '',
      'Facebook': account.facebook || '',
    };
    
    // Link to Company if provided (linked record field expects array of IDs)
    if (account.companyId) {
      fields['Company'] = [account.companyId];
    }
    
    // Link to User (sales rep) if provided (linked record field expects array of IDs)
    if (account.userId) {
      fields['User'] = [account.userId];
    }
    
    // Zone field
    if (account.zone) {
      fields['Zone'] = account.zone;
    }
    
    // Google Places API Data - all new fields for rich account data
    if (account.googlePlaceId) fields['Google Place ID'] = account.googlePlaceId;
    if (account.googleMapsUrl) fields['Google Maps URL'] = account.googleMapsUrl;
    
    // Address Components
    if (account.formattedAddress) fields['Formatted Address'] = account.formattedAddress;
    if (account.streetAddress) fields['Street Address'] = account.streetAddress;
    if (account.city) fields['City'] = account.city;
    if (account.state) fields['State'] = account.state;
    if (account.zipCode) fields['Zip Code'] = account.zipCode;
    if (account.country) fields['Country'] = account.country;
    if (account.latitude) fields['Latitude'] = parseFloat(String(account.latitude));
    if (account.longitude) fields['Longitude'] = parseFloat(String(account.longitude));
    
    // Contact & Hours
    if (account.phone) fields['Phone'] = account.phone;
    if (account.businessHours) fields['Business Hours'] = account.businessHours;
    
    // Business Info
    if (account.googleRating) fields['Google Rating'] = parseFloat(String(account.googleRating));
    if (account.googleReviewCount) fields['Google Review Count'] = account.googleReviewCount;
    if (account.priceLevel) fields['Price Level'] = account.priceLevel;
    if (account.businessStatus) fields['Business Status'] = account.businessStatus;
    
    // Categories & Photos (stored as JSON strings)
    if (account.googleTypes) fields['Google Types'] = account.googleTypes;
    if (account.googlePhotos) fields['Google Photos'] = account.googlePhotos;
    
    // Account Media
    if (account.mediaUrls) fields['Media URLs'] = account.mediaUrls;
    
    try {
      const record = await this.base('Accounts').create(fields);
      console.log(`✅ Created account with Google data: ${account.name} (Place ID: ${account.googlePlaceId || 'none'})`);
      this.invalidateAccountsCache(); // Invalidate cache on create
      return this.mapAirtableRecordToAccount(record);
    } catch (error: any) {
      // Handle unknown fields gracefully - keep removing unknown fields until it works
      if (error.message?.includes('Unknown field name')) {
        let currentFields = { ...fields };
        let lastError = error;
        const removedFields: string[] = [];
        
        // Keep trying to remove unknown fields until it succeeds or we can't find more
        for (let attempts = 0; attempts < 20; attempts++) {
          const unknownFieldMatch = lastError.message?.match(/"([^"]+)"/);
          const unknownField = unknownFieldMatch ? unknownFieldMatch[1] : null;
          
          if (!unknownField) break;
          
          console.warn(`⚠️ Unknown field "${unknownField}" in Accounts table, removing...`);
          removedFields.push(unknownField);
          delete currentFields[unknownField];
          
          try {
            const record = await this.base('Accounts').create(currentFields);
            if (removedFields.length > 0) {
              console.log(`✅ Account created after removing fields: ${removedFields.join(', ')}`);
              console.log(`   To enable these fields, add them to your Airtable Accounts table.`);
            }
            this.invalidateAccountsCache(); // Invalidate cache on create
            return this.mapAirtableRecordToAccount(record);
          } catch (retryError: any) {
            if (retryError.message?.includes('Unknown field name')) {
              lastError = retryError;
              continue;
            }
            // Different error, throw it
            throw retryError;
          }
        }
        
        // If we still can't create, try with minimal fields
        console.warn('Retrying with minimal fields only after removing:', removedFields);
        const minimalFields: any = {
          'Name': account.name,
          'Type of Est': account.type,
        };
        if (account.companyId) minimalFields['Company'] = [account.companyId];
        if (account.userId) minimalFields['User'] = [account.userId];
        const record = await this.base('Accounts').create(minimalFields);
        this.invalidateAccountsCache(); // Invalidate cache on create
        return this.mapAirtableRecordToAccount(record);
      }
      throw error;
    }
  }

  async updateAccount(id: string, updates: Partial<Omit<Account, 'id'>>): Promise<void> {
    const fields: any = {};
    
    if (updates.name !== undefined) fields['Name'] = updates.name;
    if (updates.type !== undefined) fields['Type of Est'] = updates.type;
    if (updates.website !== undefined) fields['Website'] = updates.website || '';
    if (updates.instagram !== undefined) fields['Instagram'] = updates.instagram || '';
    if (updates.facebook !== undefined) fields['Facebook'] = updates.facebook || '';
    
    // Only include Zone if provided
    if (updates.zone !== undefined) {
      fields['Zone'] = updates.zone || '';
    }

    try {
      await this.base('Accounts').update(id, fields);
      this.invalidateAccountsCache(); // Invalidate cache on update
    } catch (error: any) {
      // If Zone field doesn't exist, retry without it
      if (error.message?.includes('Zone') && fields['Zone'] !== undefined) {
        console.warn('Zone field not found in Accounts table, updating without it');
        delete fields['Zone'];
        await this.base('Accounts').update(id, fields);
        this.invalidateAccountsCache(); // Invalidate cache on update
      } else {
        throw error;
      }
    }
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

  async getAccountByPlaceId(placeId: string): Promise<Account | undefined> {
    try {
      const records = await this.base('Accounts')
        .select({
          filterByFormula: `{Google Place ID} = "${placeId}"`,
          maxRecords: 1,
        })
        .firstPage();

      if (records.length > 0) {
        return this.mapAirtableRecordToAccount(records[0]);
      }
      return undefined;
    } catch (error: any) {
      console.warn('Error checking for duplicate account by Place ID:', error.message);
      return undefined;
    }
  }

  async updateAccountMedia(id: string, mediaUrls: string[]): Promise<void> {
    try {
      await this.base('Accounts').update(id, {
        'Media URLs': JSON.stringify(mediaUrls),
      });
      console.log(`✅ Updated media URLs for account ${id}`);
    } catch (error: any) {
      if (error.message?.includes('Unknown field name')) {
        console.warn('⚠️ "Media URLs" field not found in Accounts table. Skipping media update.');
      } else {
        console.error('Error updating account media:', error.message);
        throw error;
      }
    }
  }

  async updateAccountSocialIntelligence(id: string, socialData: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    twitter?: string;
    youtube?: string;
    yelp?: string;
    socialIntelligence?: string;
  }): Promise<void> {
    console.log(`📱 [SOCIAL UPDATE] Starting social intelligence update for account ${id}`);
    console.log(`📱 [SOCIAL UPDATE] Input data:`, JSON.stringify(socialData, null, 2));
    
    const fields: any = {};
    
    // Only save if we have a value (don't overwrite with empty strings)
    if (socialData.instagram) {
      fields['Instagram'] = socialData.instagram;
      console.log(`📱 [SOCIAL UPDATE] Will save Instagram: ${socialData.instagram}`);
    }
    if (socialData.facebook) {
      fields['Facebook'] = socialData.facebook;
      console.log(`📱 [SOCIAL UPDATE] Will save Facebook: ${socialData.facebook}`);
    }
    if (socialData.tiktok) {
      fields['TikTok'] = socialData.tiktok;
      console.log(`📱 [SOCIAL UPDATE] Will save TikTok: ${socialData.tiktok}`);
    }
    if (socialData.twitter) {
      fields['Twitter'] = socialData.twitter;
      console.log(`📱 [SOCIAL UPDATE] Will save Twitter: ${socialData.twitter}`);
    }
    if (socialData.youtube) {
      fields['YouTube'] = socialData.youtube;
      console.log(`📱 [SOCIAL UPDATE] Will save YouTube: ${socialData.youtube}`);
    }
    if (socialData.yelp) {
      fields['Yelp'] = socialData.yelp;
      console.log(`📱 [SOCIAL UPDATE] Will save Yelp: ${socialData.yelp}`);
    }
    if (socialData.socialIntelligence) {
      fields['Social Intelligence'] = socialData.socialIntelligence;
    }
    fields['Social Scraped At'] = new Date().toISOString();
    
    console.log(`📱 [SOCIAL UPDATE] Fields to update:`, Object.keys(fields).join(', '));
    
    // Keep retrying while removing unknown fields
    let attemptsLeft = 5;
    while (attemptsLeft > 0 && Object.keys(fields).length > 0) {
      try {
        await this.base('Accounts').update(id, fields);
        console.log(`✅ [SOCIAL UPDATE] Successfully saved social intelligence for account ${id}`);
        return;
      } catch (error: any) {
        if (error.message?.includes('Unknown field name')) {
          const unknownFieldMatch = error.message?.match(/"([^"]+)"/);
          const unknownField = unknownFieldMatch ? unknownFieldMatch[1] : null;
          if (unknownField) {
            console.warn(`⚠️ [SOCIAL UPDATE] Field "${unknownField}" not found in Airtable Accounts table. Removing and retrying.`);
            delete fields[unknownField];
            attemptsLeft--;
          } else {
            console.error(`❌ [SOCIAL UPDATE] Unknown field error but couldn't parse field name:`, error.message);
            break;
          }
        } else {
          console.error(`❌ [SOCIAL UPDATE] Error saving social intelligence:`, error.message);
          break;
        }
      }
    }
  }

  // Company Documents - Persist to Airtable
  // includeSecret: if false (default), filters out secret documents; if true, includes all
  async getCompanyDocuments(companyId?: string, includeSecret: boolean = false): Promise<CompanyDocument[]> {
    const documents: CompanyDocument[] = [];
    let totalRecords = 0;
    let filteredOut = 0;
    let matchedCompany = 0;

    console.log(`\n========================================`);
    console.log(`[COMPANY DOCS] Fetching documents`);
    console.log(`[COMPANY DOCS] Expected companyId: "${companyId}"`);
    console.log(`[COMPANY DOCS] Type: ${typeof companyId}`);
    console.log(`========================================`);

    await this.base('Company Documents')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        totalRecords += records.length;
        records.forEach((record) => {
          const doc = this.mapAirtableRecordToCompanyDocument(record);
          
          // Filter by company if provided
          if (companyId && doc.companyId !== companyId) {
            filteredOut++;
            // Log first few mismatches for debugging
            if (filteredOut <= 5) {
              console.log(`[COMPANY DOCS] FILTERED OUT: "${doc.title}"`);
              console.log(`  - doc.companyId: "${doc.companyId}" (type: ${typeof doc.companyId})`);
              console.log(`  - expected: "${companyId}" (type: ${typeof companyId})`);
              console.log(`  - match: ${doc.companyId === companyId}`);
            }
            return;
          }
          
          if (companyId && doc.companyId === companyId) {
            matchedCompany++;
            console.log(`[COMPANY DOCS] MATCHED: "${doc.title}" - companyId="${doc.companyId}"`);
          }
          
          // Filter out documents not visible to reps
          if (doc.visibleToReps !== 1) {
            filteredOut++;
            console.log(`[COMPANY DOCS] Filtered out (visibleToReps=false): ${doc.title}`);
            return;
          }
          
          // Filter out secret documents unless includeSecret is true
          if (!includeSecret && doc.isSecret === 1) {
            filteredOut++;
            console.log(`[COMPANY DOCS] Filtered out secret doc: ${doc.title}`);
            return;
          }
          
          documents.push(doc);
        });
        fetchNextPage();
      });

    console.log(`[COMPANY DOCS] SUMMARY: ${totalRecords} total, ${documents.length} returned, ${filteredOut} filtered out, ${matchedCompany} matched company`);
    console.log(`========================================\n`);

    return documents.sort((a, b) => 
      new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }

  async getCompanyDocument(id: string): Promise<CompanyDocument | undefined> {
    try {
      const record = await this.base('Company Documents').find(id);
      return this.mapAirtableRecordToCompanyDocument(record);
    } catch (error) {
      return undefined;
    }
  }

  async getCompanyDocumentsByCategory(category: string, companyId?: string, includeSecret: boolean = false): Promise<CompanyDocument[]> {
    const allDocs = await this.getCompanyDocuments(companyId, includeSecret);
    return allDocs.filter(doc => doc.category === category);
  }

  async createCompanyDocument(doc: InsertCompanyDocument): Promise<CompanyDocument> {
    const fields: any = {
      'Title': doc.title,
      'Category': doc.category,
      'Filename': doc.filename,
      'Uploaded At': new Date().toISOString(),
    };

    // Link to Company if provided (linked record field expects array of IDs)
    if (doc.companyId) {
      fields['Company'] = [doc.companyId];
    }

    const record = await this.base('Company Documents').create(fields);
    return this.mapAirtableRecordToCompanyDocument(record);
  }

  async deleteCompanyDocument(id: string): Promise<void> {
    await this.base('Company Documents').destroy(id);
  }

  // In-memory cache for visits (5 minute TTL)
  private visitsCache: { visits: Visit[], timestamp: number } | null = null;
  
  // Visits (mapped to Reports table)
  async getVisits(): Promise<Visit[]> {
    // Return cached data if still valid
    if (this.visitsCache && (Date.now() - this.visitsCache.timestamp) < this.CACHE_TTL) {
      console.log(`[getVisits] Cache HIT (${this.visitsCache.visits.length} visits)`);
      return this.visitsCache.visits;
    }
    
    const startTime = Date.now();
    const visitRecords: any[] = [];

    // Use promise wrapper to ensure ALL pages are fetched before continuing
    await new Promise<void>((resolve, reject) => {
      this.base('Reports')
        .select({
          view: 'Grid view',
        })
        .eachPage(
          (records, fetchNextPage) => {
            visitRecords.push(...records);
            fetchNextPage();
          },
          (err) => {
            if (err) {
              console.error('[getVisits] Error fetching pages:', err);
              reject(err);
            } else {
              resolve();
            }
          }
        );
    });

    // Map all records to visits (async)
    const visits = await Promise.all(
      visitRecords.map(record => this.mapAirtableRecordToVisit(record))
    );

    // Sort by date
    const sortedVisits = visits.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    
    // Cache the results
    this.visitsCache = { visits: sortedVisits, timestamp: Date.now() };
    
    const duration = Date.now() - startTime;
    console.log(`[getVisits] Cache MISS - Fetched ${sortedVisits.length} visits in ${duration}ms`);

    return sortedVisits;
  }
  
  // Invalidate visits cache
  invalidateVisitsCache() {
    this.visitsCache = null;
    console.log('[getVisits] Cache invalidated');
  }

  async getVisitsByAccount(accountId: string): Promise<Visit[]> {
    // If no accountId provided, return empty array
    if (!accountId) {
      console.log(`[getVisitsByAccount] No accountId provided, returning empty`);
      return [];
    }

    console.log(`[getVisitsByAccount] Fetching visits for account: ${accountId}`);

    try {
      const visitRecords: any[] = [];
      let totalRecordsChecked = 0;
      
      // Fetch all reports and filter client-side to avoid formula complexity
      // This is more reliable than Airtable formulas which can have edge cases
      // Use promise wrapper to ensure ALL pages are fetched before continuing
      await new Promise<void>((resolve, reject) => {
        this.base('Reports')
          .select({
            view: 'Grid view',
          })
          .eachPage(
            (records, fetchNextPage) => {
              records.forEach((record) => {
                totalRecordsChecked++;
                const accountIds = record.fields['Account'];
                // Check if this report is linked to the requested account
                if (Array.isArray(accountIds) && accountIds.includes(accountId)) {
                  visitRecords.push(record);
                }
              });
              fetchNextPage();
            },
            (err) => {
              if (err) {
                console.error('[getVisitsByAccount] Error fetching pages:', err);
                reject(err);
              } else {
                resolve();
              }
            }
          );
      });
      
      console.log(`[getVisitsByAccount] Checked ${totalRecordsChecked} records, found ${visitRecords.length} matching visits`);
      
      // Map all records to visits (async)
      const visits = await Promise.all(
        visitRecords.map(record => this.mapAirtableRecordToVisit(record))
      );

      // Deduplicate visits: group by timestamp (within 5 minutes) and keep the most complete one
      // This handles cases where multiple records were created for the same visit session
      const deduplicatedVisits = this.deduplicateVisits(visits);

      return deduplicatedVisits.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (error) {
      console.error('Error fetching visits by account:', error);
      return [];
    }
  }

  private getVisitTimestamp(visit: Visit): number {
    // Safely get timestamp from visit, returns 0 for invalid/missing dates
    if (!visit.createdAt) return 0;
    const timestamp = new Date(visit.createdAt).getTime();
    return isNaN(timestamp) ? 0 : timestamp;
  }

  private deduplicateVisits(visits: Visit[]): Visit[] {
    if (visits.length <= 1) return visits;

    // Separate visits with valid timestamps from those without
    const withTimestamp: Visit[] = [];
    const withoutTimestamp: Visit[] = [];
    
    for (const visit of visits) {
      const timestamp = this.getVisitTimestamp(visit);
      if (timestamp > 0) {
        withTimestamp.push(visit);
      } else {
        withoutTimestamp.push(visit);
      }
    }

    // Sort visits with timestamps by createdAt ascending
    const sorted = [...withTimestamp].sort(
      (a, b) => this.getVisitTimestamp(a) - this.getVisitTimestamp(b)
    );

    const groups: Visit[][] = [];
    let currentGroup: Visit[] = [];

    for (const visit of sorted) {
      if (currentGroup.length === 0) {
        currentGroup.push(visit);
      } else {
        const lastVisit = currentGroup[currentGroup.length - 1];
        const timeDiff = this.getVisitTimestamp(visit) - this.getVisitTimestamp(lastVisit);
        
        // If within 5 minutes (300000ms), consider it part of the same session
        if (timeDiff < 300000) {
          currentGroup.push(visit);
        } else {
          groups.push(currentGroup);
          currentGroup = [visit];
        }
      }
    }
    
    if (currentGroup.length > 0) {
      groups.push(currentGroup);
    }

    // From each group, pick the visit with the most complete data
    // IMPORTANT: Always keep at least one visit per group - don't filter out based on score
    const deduped: Visit[] = [];
    for (const group of groups) {
      if (group.length === 1) {
        // Single item - ALWAYS keep it (user created this visit, it should appear)
        deduped.push(group[0]);
      } else {
        // Multiple items - pick the best one (the one with highest score)
        const best = group.reduce((best, current) => {
          const bestScore = this.getVisitCompletenessScore(best);
          const currentScore = this.getVisitCompletenessScore(current);
          return currentScore > bestScore ? current : best;
        });
        deduped.push(best);
      }
    }

    // Add back visits without timestamps (each as its own entry - can't dedupe without timestamp)
    for (const visit of withoutTimestamp) {
      deduped.push(visit);
    }

    return deduped;
  }

  private getVisitCompletenessScore(visit: Visit): number {
    let score = 0;
    
    // Check barscanAnalysis - most important indicator
    if (visit.barscanAnalysis) {
      try {
        const analysis = JSON.parse(visit.barscanAnalysis);
        // Corrupted data like "[object Object]" won't parse correctly
        if (analysis && typeof analysis === 'object') {
          score += 10;
          // More fields = more complete
          if (analysis.accountSnapshot) score += 5;
          if (analysis.aboutAccount) score += 3;
          if (analysis.menuStyle) score += 2;
          if (analysis.opportunityMap) score += 3;
          if (analysis.recommendedProducts) score += 3;
          if (analysis.pourCostAnalysis) score += 3;
          if (analysis._currentStage) score += analysis._currentStage;
        }
      } catch {
        // Invalid JSON, score stays low
      }
    }
    
    if (visit.pitchSummary) score += 2;
    if (visit.menuUrls) score += 1;
    if (visit.isCompleted) score += 5;
    
    return score;
  }

  async getVisit(id: string): Promise<Visit | undefined> {
    try {
      const record = await this.base('Reports').find(id);
      return await this.mapAirtableRecordToVisit(record);
    } catch (error) {
      return undefined;
    }
  }

  async createVisit(visit: InsertVisit, userId?: string, companyId?: string): Promise<Visit> {
    // Verify the account exists in Airtable before creating the visit
    if (!visit.accountId) {
      throw new Error('Cannot create visit: accountId is required');
    }
    
    const account = await this.getAccount(visit.accountId);
    if (!account) {
      throw new Error(
        `Cannot create visit: Account with ID "${visit.accountId}" not found in Airtable. Please ensure the account exists first.`
      );
    }

    // Use canonical account name from Airtable, not client-provided value
    const canonicalAccountName = account.name;

    // Create the report in Airtable
    // Note: 'Name' field is computed/formula in Airtable, so we don't set it
    const fields: any = {
      'Account': [visit.accountId], // Linked record to Accounts table
    };

    // Prioritize Company and Sales Rep from session parameters, fallback to account
    const finalCompanyId = companyId || account.companyId;
    const finalUserId = userId || account.userId;
    
    if (finalCompanyId) {
      fields['Company'] = [finalCompanyId];
    }
    if (finalUserId) {
      fields['Sales Rep'] = [finalUserId];
    }

    // Try to store all the data in a Report Data field with canonical account name
    try {
      fields['Report Data'] = JSON.stringify({
        accountName: canonicalAccountName, // Store canonical account name from Airtable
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
      this.invalidateVisitsCache(); // Invalidate cache on create
      return await this.mapAirtableRecordToVisit(record);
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

  async deleteVisit(id: string): Promise<void> {
    try {
      // Delete related action items first
      try {
        const actionItemRecords: any[] = [];
        await this.base('Action Items')
          .select({
            filterByFormula: `FIND('${id}', ARRAYJOIN({Reports}))`,
          })
          .eachPage((records, fetchNextPage) => {
            actionItemRecords.push(...records);
            fetchNextPage();
          });
        
        // Delete action items in batches of 10
        for (let i = 0; i < actionItemRecords.length; i += 10) {
          const batch = actionItemRecords.slice(i, i + 10).map(r => r.id);
          if (batch.length > 0) {
            await this.base('Action Items').destroy(batch);
          }
        }
        console.log(`Deleted ${actionItemRecords.length} action items for visit ${id}`);
      } catch (error) {
        console.warn('Could not delete action items (table may not exist):', error);
      }

      // Delete the visit/report record itself
      await this.base('Reports').destroy(id);
      this.invalidateVisitsCache(); // Invalidate cache on delete
      console.log(`Deleted visit/report ${id}`);
    } catch (error: any) {
      console.error('Error deleting visit:', error);
      throw new Error(`Failed to delete report: ${error.message || 'Unknown error'}`);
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

  // Visit Reports - individual deep-analysis reports stored in memory (backed by Airtable Reports table)
  private visitReportsCache: Map<string, any[]> = new Map();

  async getVisitReports(visitId: string): Promise<any[]> {
    const cached = this.visitReportsCache.get(visitId);
    if (cached) return cached;
    
    // Try to load from Airtable Reports table's Report Data field
    try {
      const visit = await this.getVisit(visitId);
      if (visit?.barscanAnalysis) {
        const analysis = JSON.parse(visit.barscanAnalysis);
        if (analysis._visitReports) {
          this.visitReportsCache.set(visitId, analysis._visitReports);
          return analysis._visitReports;
        }
      }
    } catch (e) {
      console.warn('Could not load visit reports from barscan:', e);
    }
    
    return [];
  }

  async saveVisitReport(report: any): Promise<void> {
    const visitId = report.visitId;
    const existing = await this.getVisitReports(visitId);
    
    // Update or add report
    const index = existing.findIndex(r => r.reportType === report.reportType);
    if (index >= 0) {
      existing[index] = report;
    } else {
      existing.push(report);
    }
    
    this.visitReportsCache.set(visitId, existing);
    
    // Persist to Airtable by updating the barscanAnalysis field
    try {
      const visit = await this.getVisit(visitId);
      if (visit) {
        let analysis: any = {};
        if (visit.barscanAnalysis) {
          try {
            analysis = JSON.parse(visit.barscanAnalysis);
          } catch (e) {}
        }
        analysis._visitReports = existing;
        await this.updateVisitBarscanAnalysis(visitId, JSON.stringify(analysis));
      }
    } catch (e) {
      console.warn('Could not persist visit reports to Airtable:', e);
    }
  }

  async getVisitReport(visitId: string, reportType: string): Promise<any | null> {
    const reports = await this.getVisitReports(visitId);
    return reports.find(r => r.reportType === reportType) || null;
  }

  async getReportById(reportId: string): Promise<any | null> {
    for (const [visitId, reports] of Array.from(this.visitReportsCache.entries())) {
      const report = reports.find((r: any) => r.id === reportId);
      if (report) {
        return report;
      }
    }
    
    try {
      const allVisits = await this.getVisits();
      for (const visit of allVisits) {
        if (visit.barscanAnalysis) {
          try {
            const analysis = JSON.parse(visit.barscanAnalysis);
            if (analysis._visitReports) {
              const report = analysis._visitReports.find((r: any) => r.id === reportId);
              if (report) {
                this.visitReportsCache.set(visit.id, analysis._visitReports);
                return report;
              }
            }
          } catch (e) {
          }
        }
      }
    } catch (e) {
      console.warn('Could not search visits for report:', e);
    }
    
    return null;
  }

  // Brands - returns top 5 brands for AI analysis
  async getBrandsByCompany(companyId: string, zone?: string): Promise<Brand[]> {
    const brands = await this.getAllBrandsByCompany(companyId, zone);
    // Sort by Paid Intensity (highest to lowest) and take top 5 for AI analysis
    const sortedBrands = brands.sort((a, b) => b.paidIntensity - a.paidIntensity);
    return sortedBrands.slice(0, 5);
  }
  
  // Get ALL brands for a company (used by Brand Library)
  async getAllBrandsByCompany(companyId: string, zone?: string): Promise<Brand[]> {
    const allBrands: Brand[] = [];

    console.log(`[getAllBrandsByCompany] Looking for brands with companyId=${companyId}, zone=${zone}`);

    // Fetch all active brands and filter by company in JavaScript
    // (Airtable's ARRAYJOIN doesn't work well with linked record IDs)
    await this.base('Brands')
      .select({
        view: 'Grid view',
        filterByFormula: `{Active?} = TRUE()`, // Only filter by active
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          // Check if this brand is linked to the target company
          const companyLinks = record.fields['Companies'] as string[] | undefined;
          const isLinkedToCompany = Array.isArray(companyLinks) && companyLinks.includes(companyId);
          
          if (isLinkedToCompany) {
            // Check zone filter if specified
            if (zone) {
              const brandZones = record.fields['Zone'] as string[] | undefined;
              const matchesZone = !brandZones || brandZones.length === 0 || 
                (Array.isArray(brandZones) && brandZones.some(z => 
                  z.toLowerCase().includes(zone.toLowerCase()) || 
                  zone.toLowerCase().includes(z.toLowerCase())
                ));
              if (!matchesZone) {
                return; // Skip this brand - doesn't match zone
              }
            }
            
            const brand = this.mapAirtableRecordToBrand(record);
            allBrands.push(brand);
          }
        });
        fetchNextPage();
      });

    console.log(`[getAllBrandsByCompany] Found ${allBrands.length} brands for company ${companyId}`);
    if (allBrands.length > 0) {
      console.log(`[getAllBrandsByCompany] Brand names: ${allBrands.map(b => b.name).join(', ')}`);
    }

    return allBrands.sort((a, b) => b.paidIntensity - a.paidIntensity);
  }
  
  // Brand Feedback Bank
  async createBrandFeedbackRecord(record: Omit<BrandFeedbackRecord, 'id'>): Promise<BrandFeedbackRecord> {
    const fields: any = {
      'Name': record.name, // "Brand Name - Account Name - Date"
      'Brands': [record.brandId], // Link to Brands table
      'Paid Intensity': record.paidIntensity,
      'Reports': [record.reportId], // Link to Reports table
      'Accounts': [record.accountId], // Link to Accounts table
      'Zone': record.zone,
      'Country': record.country,
      'Was Shown in Report': record.wasShownInReport,
      '# Position in the Report': record.positionInReport,
      'Description of the Feedback': record.descriptionOfFeedback, // AI summary - MOST IMPORTANT
    };

    const airtableRecord = await this.base('Brand Feedback Bank').create(fields);

    return {
      id: (airtableRecord as any).id,
      ...record,
    };
  }

  // Brand Documents - product catalogs, price lists, marketing materials
  async getBrandDocuments(): Promise<BrandDocument[]> {
    const documents: BrandDocument[] = [];

    await this.base('Brand Documents')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const doc = this.mapAirtableRecordToBrandDocument(record);
          documents.push(doc);
        });
        fetchNextPage();
      });

    return documents;
  }

  async getBrandDocumentsByBrandId(brandId: string): Promise<BrandDocument[]> {
    const documents: BrandDocument[] = [];

    // Filter by brand ID in the linked Brands field
    const filterFormula = `FIND("${brandId}", ARRAYJOIN({Brands}))`;

    await this.base('Brand Documents')
      .select({
        view: 'Grid view',
        filterByFormula: filterFormula,
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const doc = this.mapAirtableRecordToBrandDocument(record);
          documents.push(doc);
        });
        fetchNextPage();
      });

    return documents;
  }

  async getBrandDocumentsForBrands(brandIds: string[]): Promise<Map<string, BrandDocument[]>> {
    const documentsByBrand = new Map<string, BrandDocument[]>();
    
    // Initialize empty arrays for each brand
    for (const brandId of brandIds) {
      documentsByBrand.set(brandId, []);
    }

    // Fetch all brand documents in one query (more efficient than per-brand)
    const allDocuments: BrandDocument[] = [];
    await this.base('Brand Documents')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const doc = this.mapAirtableRecordToBrandDocument(record);
          allDocuments.push(doc);
        });
        fetchNextPage();
      });

    // Group documents by brand ID
    for (const doc of allDocuments) {
      if (brandIds.includes(doc.brandId)) {
        const existing = documentsByBrand.get(doc.brandId) || [];
        existing.push(doc);
        documentsByBrand.set(doc.brandId, existing);
      }
    }

    return documentsByBrand;
  }

  // Brand Library - unified document library with smart filtering
  async getBrandLibrary(options: {
    companyBrandIds: string[];
    companyId?: string; // Company ID to check for directly assigned documents
    territory?: string | null;
    intendedUseFilter?: string[]; // Filter by specific intended uses
  }): Promise<{ brandName: string; brandId: string; documents: BrandDocument[] }[]> {
    const { companyBrandIds, companyId, territory, intendedUseFilter } = options;
    
    console.log(`[getBrandLibrary] Starting with ${companyBrandIds.length} company brand IDs, companyId=${companyId}, territory=${territory}`);
    console.log(`[getBrandLibrary] Company brand IDs: ${companyBrandIds.join(', ')}`);
    
    // Get brand names for display - fetch all brands and create a lookup map
    const brandMap = new Map<string, string>();
    await this.base('Brands')
      .select({ view: 'Grid view' })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          brandMap.set(record.id, (record.fields['Name'] as string) || 'Unknown Brand');
        });
        fetchNextPage();
      });
    
    console.log(`[getBrandLibrary] Loaded ${brandMap.size} brands into lookup map`);
    
    // Fetch all brand documents
    const allDocuments: BrandDocument[] = [];
    await this.base('Brand Documents')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const doc = this.mapAirtableRecordToBrandDocument(record);
          allDocuments.push(doc);
        });
        fetchNextPage();
      });

    console.log(`[getBrandLibrary] Fetched ${allDocuments.length} total brand documents from Airtable`);
    
    // Debug: Log first few documents to see their structure
    if (allDocuments.length > 0) {
      console.log(`[getBrandLibrary] Sample document: name="${allDocuments[0].name}", brandId="${allDocuments[0].brandId}", companyIds=[${allDocuments[0].companyIds.join(', ')}], visibleToReps=${allDocuments[0].visibleToReps}, category="${allDocuments[0].category}"`);
    }

    // Filter documents based on criteria with detailed logging
    let filteredOutByBrandAndCompany = 0;
    let filteredOutByVisibility = 0;
    let filteredOutByTerritory = 0;
    let filteredOutByIntendedUse = 0;
    let includedByCompanyDirect = 0;
    
    const filteredDocs = allDocuments.filter(doc => {
      // 1. Must belong to one of the company's brands OR be directly assigned to the company
      const belongsToCompanyBrand = companyBrandIds.includes(doc.brandId);
      const directlyAssignedToCompany = companyId && doc.companyIds.includes(companyId);
      
      if (!belongsToCompanyBrand && !directlyAssignedToCompany) {
        filteredOutByBrandAndCompany++;
        if (filteredOutByBrandAndCompany <= 3) {
          console.log(`[getBrandLibrary] Doc "${doc.name}" filtered out: brandId "${doc.brandId}" not in company brands and not directly assigned to company`);
        }
        return false;
      }
      
      if (directlyAssignedToCompany && !belongsToCompanyBrand) {
        includedByCompanyDirect++;
        console.log(`[getBrandLibrary] Doc "${doc.name}" included via direct company assignment (companyIds=[${doc.companyIds.join(', ')}])`);
      }
      
      // 2. Must be visible to reps
      if (!doc.visibleToReps) {
        filteredOutByVisibility++;
        console.log(`[getBrandLibrary] Doc "${doc.name}" filtered out: visibleToReps=false`);
        return false;
      }
      
      // 3. Territory visibility: empty means visible to all, otherwise must match
      if (doc.territoryVisibility.length > 0 && territory) {
        // Check if user's territory is in the document's visibility list
        if (!doc.territoryVisibility.some(t => 
          t.toLowerCase() === territory.toLowerCase() ||
          territory.toLowerCase().includes(t.toLowerCase()) ||
          t.toLowerCase().includes(territory.toLowerCase())
        )) {
          filteredOutByTerritory++;
          console.log(`[getBrandLibrary] Doc "${doc.name}" filtered out: territory "${territory}" not in visibility list [${doc.territoryVisibility.join(', ')}]`);
          return false;
        }
      }
      
      // 4. Filter by intended use if specified
      if (intendedUseFilter && intendedUseFilter.length > 0) {
        if (!doc.intendedUse.some(use => intendedUseFilter.includes(use))) {
          filteredOutByIntendedUse++;
          return false;
        }
      }
      
      return true;
    });
    
    console.log(`[getBrandLibrary] Filtering results: ${filteredDocs.length} passed (${includedByCompanyDirect} via direct company assignment), filtered out: brand/company=${filteredOutByBrandAndCompany}, visibility=${filteredOutByVisibility}, territory=${filteredOutByTerritory}, intendedUse=${filteredOutByIntendedUse}`);

    // Resolve brand names
    filteredDocs.forEach(doc => {
      doc.brandName = brandMap.get(doc.brandId) || null;
    });

    // Category priority order for sorting
    const categoryOrder = [
      'Brand Presentation',
      'Sell Sheet',
      'Pricing Sheet',
      'Brand Playbook',
      'Recipe / Cocktail Menu',
      'Training Video',
      'Training PDF',
      'Incentive Flyer',
      'POS Material',
      'Seasonal Push',
      'Other'
    ];

    // Group by brand and sort
    // Documents without a brandId (directly assigned to company) go under 'company-direct' key
    const groupedByBrand = new Map<string, BrandDocument[]>();
    for (const doc of filteredDocs) {
      const groupKey = doc.brandId || 'company-direct';
      const existing = groupedByBrand.get(groupKey) || [];
      existing.push(doc);
      groupedByBrand.set(groupKey, existing);
    }

    // Sort documents within each brand
    groupedByBrand.forEach((docs: BrandDocument[], brandId: string) => {
      docs.sort((a: BrandDocument, b: BrandDocument) => {
        // First by category priority
        const catA = categoryOrder.indexOf(a.category);
        const catB = categoryOrder.indexOf(b.category);
        const priorityA = catA === -1 ? categoryOrder.length : catA;
        const priorityB = catB === -1 ? categoryOrder.length : catB;
        if (priorityA !== priorityB) return priorityA - priorityB;
        
        // Then by upload date (newest first)
        return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
      });
    });

    // Convert to array format with brand info
    const result: { brandName: string; brandId: string; documents: BrandDocument[] }[] = [];
    groupedByBrand.forEach((docs: BrandDocument[], groupKey: string) => {
      // Handle documents directly assigned to company (no brandId)
      const brandName = groupKey === 'company-direct' 
        ? 'Company Documents' 
        : (brandMap.get(groupKey) || 'Unknown Brand');
      result.push({
        brandName,
        brandId: groupKey,
        documents: docs,
      });
    });

    // Sort brands alphabetically
    result.sort((a, b) => a.brandName.localeCompare(b.brandName));

    return result;
  }

  // Get workflow-specific documents (pre-meeting, pitch, follow-up)
  async getWorkflowDocuments(options: {
    companyBrandIds: string[];
    companyId?: string;
    territory?: string | null;
    relevantBrandIds?: string[]; // Specific brands for this account/visit
  }): Promise<{
    preMeetingDocuments: BrandDocument[];
    pitchDocuments: BrandDocument[];
    followUpDocuments: BrandDocument[];
  }> {
    const { companyBrandIds, companyId, territory, relevantBrandIds } = options;
    const targetBrandIds = relevantBrandIds && relevantBrandIds.length > 0 
      ? relevantBrandIds 
      : companyBrandIds;

    // Pre-meeting: Pre-Meeting Prep, Product Knowledge, Brand Story
    const preMeetingLibrary = await this.getBrandLibrary({
      companyBrandIds: targetBrandIds,
      companyId,
      territory,
      intendedUseFilter: ['Pre-Meeting Prep', 'Product Knowledge', 'Brand Story'],
    });

    // Pitch: Pitch Support, Sales Activation Tools
    const pitchLibrary = await this.getBrandLibrary({
      companyBrandIds: targetBrandIds,
      companyId,
      territory,
      intendedUseFilter: ['Pitch Support', 'Sales Activation Tools'],
    });

    // Follow-up: Follow-Up Material, Incentive Education
    const followUpLibrary = await this.getBrandLibrary({
      companyBrandIds: targetBrandIds,
      companyId,
      territory,
      intendedUseFilter: ['Follow-Up Material', 'Incentive Education'],
    });

    // Flatten to document arrays
    const preMeetingDocuments = preMeetingLibrary.flatMap(b => b.documents);
    const pitchDocuments = pitchLibrary.flatMap(b => b.documents);
    const followUpDocuments = followUpLibrary.flatMap(b => b.documents);

    return {
      preMeetingDocuments,
      pitchDocuments,
      followUpDocuments,
    };
  }

  // Get documents linked to a specific incentive
  async getIncentiveDocuments(incentiveId: string): Promise<BrandDocument[]> {
    const documents: BrandDocument[] = [];

    const filterFormula = `FIND("${incentiveId}", ARRAYJOIN({Incentives}))`;

    await this.base('Brand Documents')
      .select({
        view: 'Grid view',
        filterByFormula: filterFormula,
      })
      .eachPage((records, fetchNextPage) => {
        records.forEach((record) => {
          const doc = this.mapAirtableRecordToBrandDocument(record);
          // Only include visible documents
          if (doc.visibleToReps) {
            documents.push(doc);
          }
        });
        fetchNextPage();
      });

    return documents;
  }

  private mapAirtableRecordToBrandDocument(record: any): BrandDocument {
    // Parse Uploaded Date
    let uploadedAt = new Date();
    if (record.fields['Uploaded Date']) {
      try {
        uploadedAt = new Date(record.fields['Uploaded Date']);
      } catch (e) {
        console.warn(`Invalid Uploaded Date for brand document ${record.id}`);
      }
    }

    // Extract linked Brand ID
    const brandIds = record.fields['Brands'];
    const brandId = (Array.isArray(brandIds) && brandIds.length > 0) ? brandIds[0] : '';

    // Extract linked Company IDs (documents can be directly assigned to companies)
    // Airtable linked records return an array of record ID strings directly
    const companyIdsField = record.fields['Companies'];
    const companyIds: string[] = Array.isArray(companyIdsField) ? companyIdsField : [];
    
    // Debug logging for brand document mapping
    console.log(`[mapBrandDoc] ${record.id}: name="${record.fields['Name']}", brandId="${brandId}", Companies field=${JSON.stringify(companyIdsField)}, companyIds=[${companyIds.join(', ')}]`);

    // Extract File attachment URL (try multiple possible field names)
    let fileUrl: string | null = null;
    const fileAttachments = record.fields['File / Link'] || record.fields['File'] || record.fields['Training Document'] || record.fields['Document'] || record.fields['Attachment'];
    if (Array.isArray(fileAttachments) && fileAttachments.length > 0) {
      fileUrl = fileAttachments[0].url || null;
    }

    // Extract Intended Use (multi-select array)
    const intendedUse = record.fields['Intended Use'];
    const intendedUseArray: string[] = Array.isArray(intendedUse) ? intendedUse : [];

    // Extract Territory Visibility (multi-select array, optional)
    const territoryVisibility = record.fields['Territory Visibility'];
    const territoryVisibilityArray: string[] = Array.isArray(territoryVisibility) ? territoryVisibility : [];

    // Extract Incentives (linked record, optional)
    const incentiveLinks = record.fields['Incentives'];
    const incentiveId = (Array.isArray(incentiveLinks) && incentiveLinks.length > 0) ? incentiveLinks[0] : null;

    return {
      id: record.id,
      name: record.fields['Name'] || 'Untitled Document',
      brandId: brandId,
      brandName: null, // Will be resolved when needed
      companyIds: companyIds,
      category: record.fields['Document Category'] || record.fields['Type of Document'] || 'Other',
      intendedUse: intendedUseArray,
      territoryVisibility: territoryVisibilityArray,
      visibleToReps: record.fields['Visible to Reps?'] === true,
      incentiveId: incentiveId,
      notes: record.fields['Notes'] || null,
      uploadedAt: uploadedAt,
      fileUrl: fileUrl,
    };
  }

  // =============================================================================
  // NEW: Preferred Brand Settings & Company Methods
  // =============================================================================

  // Fetch company with new preferred brand mode fields
  async getCompanyById(companyId: string): Promise<Company | null> {
    try {
      const record = await this.base('Companies').find(companyId);
      return this.mapAirtableRecordToCompany(record);
    } catch (error) {
      console.error(`Error fetching company ${companyId}:`, error);
      return null;
    }
  }

  private mapAirtableRecordToCompany(record: any): Company {
    // "Preferred Brand Config Enabled" checkbox determines if Advanced mode is used
    const preferredBrandConfigEnabled = record.fields['Preferred Brand Config Enabled'] === true;
    
    // Derive mode from checkbox - when enabled, use Advanced mode (Preferred Brand Settings table)
    const preferredBrandMode = preferredBrandConfigEnabled ? 'Advanced' : 'Simple';
    
    // "Preferred Brands" linked field - brands that naturally appear in reports (EXCEPT Brand Spotlight)
    const preferredBrandsSimple = record.fields['Preferred Brands'] || record.fields['Preferred Brands (Simple)'] || [];
    const preferredBrandsSimpleNames = record.fields['Preferred Brands Names'] || record.fields['Preferred Brands (Simple) Names'] || [];

    return {
      id: record.id,
      name: record.fields['Company Name'] || record.fields['Name'] || 'Unknown Company',
      preferredBrandConfigEnabled,
      preferredBrandMode,
      preferredBrandsSimple: Array.isArray(preferredBrandsSimple) ? preferredBrandsSimple : [],
      preferredBrandsSimpleNames: Array.isArray(preferredBrandsSimpleNames) ? preferredBrandsSimpleNames : [],
      active: record.fields['Active?'] !== false,
      country: record.fields['Country'] || null,
    };
  }

  // Preferred Brand Settings - for Advanced mode priority configuration
  async getPreferredBrandSettings(companyId: string): Promise<PreferredBrandSetting[]> {
    const settings: PreferredBrandSetting[] = [];
    const now = new Date();

    try {
      const filterFormula = `AND(
        FIND("${companyId}", ARRAYJOIN({Company})),
        {Active} = TRUE()
      )`;

      await this.base('Preferred Brand Settings')
        .select({
          view: 'Grid view',
          filterByFormula: filterFormula,
        })
        .eachPage((records, fetchNextPage) => {
          records.forEach((record) => {
            const setting = this.mapAirtableRecordToPreferredBrandSetting(record);
            
            if (setting.active && this.isPreferredBrandSettingActive(setting, now)) {
              settings.push(setting);
            }
          });
          fetchNextPage();
        });
    } catch (error: any) {
      // Table may not exist yet - return empty array
      console.log('Preferred Brand Settings table not configured or fields missing:', error.message);
    }

    return settings;
  }

  private isPreferredBrandSettingActive(setting: PreferredBrandSetting, now: Date): boolean {
    // Check date range if specified
    if (setting.startDate && now < setting.startDate) return false;
    if (setting.endDate && now > setting.endDate) return false;
    
    // Check seasonal program if specified
    // DO NOT APPLY SEASONAL PROGRAMMING WHEN SELECTION IS "NOT ENABLED" or empty
    if (setting.seasonOrProgram && 
        setting.seasonOrProgram.toLowerCase() !== 'not enabled' &&
        setting.seasonOrProgram.toLowerCase() !== 'none' &&
        setting.seasonOrProgram.trim() !== '') {
      
      const currentSeason = this.getCurrentSeasonOrQuarter(now);
      const settingSeason = setting.seasonOrProgram.toUpperCase().trim();
      
      // Match current quarter/season to the setting
      if (!this.seasonMatches(currentSeason, settingSeason)) {
        return false;
      }
    }
    
    return true;
  }

  private getCurrentSeasonOrQuarter(date: Date): string {
    const month = date.getMonth(); // 0-11
    
    // Q1: Jan-Mar (months 0-2)
    // Q2: Apr-Jun (months 3-5)
    // Q3: Jul-Sep (months 6-8)
    // Q4/OND: Oct-Dec (months 9-11)
    
    if (month >= 0 && month <= 2) return 'Q1';
    if (month >= 3 && month <= 5) return 'Q2';
    if (month >= 6 && month <= 8) return 'Q3';
    return 'Q4'; // Oct-Dec, also known as OND
  }

  private seasonMatches(currentSeason: string, settingSeason: string): boolean {
    // Direct match
    if (currentSeason === settingSeason) return true;
    
    // OND is equivalent to Q4 (October, November, December)
    if (settingSeason === 'OND' && currentSeason === 'Q4') return true;
    if (settingSeason === 'Q4' && currentSeason === 'Q4') return true;
    
    // Handle multi-quarter settings like "Q1-Q2" or "Q1, Q2"
    const settingParts = settingSeason.split(/[-,\s]+/).map(s => s.trim().toUpperCase());
    if (settingParts.includes(currentSeason)) return true;
    if (currentSeason === 'Q4' && settingParts.includes('OND')) return true;
    
    return false;
  }

  private mapAirtableRecordToPreferredBrandSetting(record: any): PreferredBrandSetting {
    const priority = record.fields['Priority'] || 'Medium';
    
    const priorityScoreMap: Record<string, number> = {
      'Low': 1,
      'Medium': 2,
      'High': 3,
      'Distributor Priority Push': 4,
    };

    const companyIds = record.fields['Company'];
    const companyId = (Array.isArray(companyIds) && companyIds.length > 0) ? companyIds[0] : '';

    const brandIds = record.fields['Brand'];
    const brandId = (Array.isArray(brandIds) && brandIds.length > 0) ? brandIds[0] : '';
    
    const brandNames = record.fields['Brand Name'] || record.fields['Brand (Name)'];
    const brandName = (Array.isArray(brandNames) && brandNames.length > 0) ? brandNames[0] : null;

    let startDate: Date | null = null;
    let endDate: Date | null = null;
    
    if (record.fields['Start Date']) {
      try { startDate = new Date(record.fields['Start Date']); } catch (e) { /* ignore */ }
    }
    if (record.fields['End Date']) {
      try { endDate = new Date(record.fields['End Date']); } catch (e) { /* ignore */ }
    }

    return {
      id: record.id,
      companyId,
      brandId,
      brandName,
      priority: priority as 'Low' | 'Medium' | 'High' | 'Distributor Priority Push',
      priorityScore: priorityScoreMap[priority] || 2,
      seasonOrProgram: record.fields['Seasonal Program'] || record.fields['Season / Program'] || null,
      startDate,
      endDate,
      active: record.fields['Active'] === true || record.fields['Active?'] === true,
    };
  }

  // =============================================================================
  // NEW: Incentives with Visibility Mode & Priority Boost
  // =============================================================================

  async getIncentives(options: {
    companyId: string;
    companyName?: string | null;
    territory?: string | null;
    userId?: string | null;
    visibilityMode?: string | null; // Filter by visibility mode
    companyBrandIds?: string[]; // Optional: brand IDs belonging to company for validation
  }): Promise<Incentive[]> {
    const { companyId, companyName, territory, userId, visibilityMode, companyBrandIds } = options;
    const incentives: Incentive[] = [];
    const now = new Date();

    try {
      // Fetch all incentives and filter in code to handle varying field names
      await this.base('Incentives')
        .select({
          view: 'Grid view',
        })
        .eachPage((records, fetchNextPage) => {
          if (records.length > 0) {
            console.log('[getIncentives] First record field names:', Object.keys(records[0].fields));
            console.log('[getIncentives] Filtering for companyId:', companyId, 'companyName:', companyName);
          }
          
          records.forEach((record) => {
            // Check if Active field is true (handle both "Active" and "Active?" field names)
            const isActive = record.fields['Active'] === true || record.fields['Active?'] === true;
            if (!isActive) {
              console.log(`[getIncentives] Skipping inactive incentive: ${record.fields['Name']}`);
              return;
            }
            
            // Check company match - field could be "Company", "Companies", or "Companies (from Brands)" (lookup field)
            // "Companies (from Brands)" is a lookup field that may return company IDs or names
            const directCompanyIds = record.fields['Company'] || record.fields['Companies'] || [];
            const lookupCompanyValues = record.fields['Companies (from Brands)'] || [];
            const brandLinks = record.fields['Brands'] || [];
            
            const directIdList = Array.isArray(directCompanyIds) ? directCompanyIds : [directCompanyIds];
            const lookupList = Array.isArray(lookupCompanyValues) ? lookupCompanyValues : [lookupCompanyValues];
            const hasBrandLinks = (Array.isArray(brandLinks) && brandLinks.length > 0) || (brandLinks && !Array.isArray(brandLinks));
            
            // Check if company matches by ID (direct link) or by lookup field value (could be ID or name)
            const hasDirectMatch = directIdList.length > 0 && directIdList.includes(companyId);
            // Lookup field might contain IDs OR names, so check both
            const hasLookupIdMatch = lookupList.length > 0 && lookupList.includes(companyId);
            const hasLookupNameMatch = lookupList.length > 0 && companyName && 
              lookupList.some((val: string) => 
                val.toLowerCase() === companyName.toLowerCase()
              );
            
            // Extract brand IDs for validation
            const incentiveBrandIds = Array.isArray(brandLinks) ? brandLinks : (brandLinks ? [brandLinks] : []);
            
            // Secure company matching:
            // 1. If direct company link matches, include
            // 2. If lookup matches (by ID or name), include  
            // 3. If no direct company link but has brand links, validate brand belongs to company
            if (directIdList.length > 0) {
              // Has direct company link - require match
              if (!hasDirectMatch) {
                console.log(`[getIncentives] Direct company mismatch for ${record.fields['Name']}: expected ${companyId}, got: ${directIdList.join(',')}`);
                return;
              }
            } else if (lookupList.length > 0) {
              // No direct link but has lookup - check lookup OR validate brand belongs to company
              if (!hasLookupIdMatch && !hasLookupNameMatch) {
                if (hasBrandLinks && companyBrandIds && companyBrandIds.length > 0) {
                  // Validate that at least one linked brand belongs to the company
                  const hasValidBrand = incentiveBrandIds.some((brandId: string) => companyBrandIds.includes(brandId));
                  if (hasValidBrand) {
                    console.log(`[getIncentives] Including brand-linked incentive: ${record.fields['Name']} (brand validated against company)`);
                  } else {
                    console.log(`[getIncentives] Brand not in company portfolio for ${record.fields['Name']}, skipping`);
                    return;
                  }
                } else if (hasBrandLinks && !companyBrandIds) {
                  // No brand list to validate against - include but log warning
                  console.log(`[getIncentives] Including brand-linked incentive: ${record.fields['Name']} (no brand list for validation)`);
                } else {
                  console.log(`[getIncentives] Lookup mismatch for ${record.fields['Name']}: expected ${companyId}/${companyName}, got: ${lookupList.join(',')}`);
                  return;
                }
              }
            } else if (!hasBrandLinks) {
              // No company field and no brand links found - skip
              console.log(`[getIncentives] No company/brand association found for ${record.fields['Name']}, skipping`);
              return;
            }
            
            const incentive = this.mapAirtableRecordToIncentive(record);
            
            if (!this.isIncentiveActive(incentive, now)) {
              console.log(`[getIncentives] Date range inactive for ${incentive.name}`);
              return;
            }
            if (territory && !this.incentiveMatchesTerritory(incentive, territory)) {
              console.log(`[getIncentives] Territory mismatch for ${incentive.name}`);
              return;
            }
            if (userId && !this.incentiveMatchesRep(incentive, userId)) {
              console.log(`[getIncentives] Rep mismatch for ${incentive.name}`);
              return;
            }
            if (visibilityMode && !incentive.visibilityMode.includes(visibilityMode)) {
              console.log(`[getIncentives] Visibility mode mismatch for ${incentive.name}`);
              return;
            }
            
            console.log(`[getIncentives] Including incentive: ${incentive.name}`);
            incentives.push(incentive);
          });
          fetchNextPage();
        });
        
      console.log(`[getIncentives] Returning ${incentives.length} incentives for company ${companyId}`);
    } catch (error: any) {
      // Table may not exist yet or fields missing - return empty array
      console.log('Incentives table not configured or fields missing:', error.message);
    }

    return incentives;
  }

  private isIncentiveActive(incentive: Incentive, now: Date): boolean {
    if (!incentive.active) return false;
    if (incentive.startDate && now < incentive.startDate) return false;
    if (incentive.endDate && now > incentive.endDate) return false;
    return true;
  }

  private incentiveMatchesTerritory(incentive: Incentive, territory: string): boolean {
    if (incentive.territories.length === 0) return true;
    return incentive.territories.some(t => 
      t.toLowerCase() === territory.toLowerCase() ||
      t.toLowerCase().includes(territory.toLowerCase()) ||
      territory.toLowerCase().includes(t.toLowerCase())
    );
  }

  private incentiveMatchesRep(incentive: Incentive, userId: string): boolean {
    if (incentive.eligibleReps.length === 0) return true;
    return incentive.eligibleReps.includes(userId);
  }

  private mapAirtableRecordToIncentive(record: any): Incentive {
    const companyIds = record.fields['Company'];
    const companyId = (Array.isArray(companyIds) && companyIds.length > 0) ? companyIds[0] : '';

    const brandIds = record.fields['Brands'] || record.fields['Brand'];
    const brandId = (Array.isArray(brandIds) && brandIds.length > 0) ? brandIds[0] : null;
    
    const brandNames = record.fields['Brand Name'] || record.fields['Brand (Name)'];
    const brandName = (Array.isArray(brandNames) && brandNames.length > 0) ? brandNames[0] : null;

    const visibilityMode = record.fields['Visibility Mode'] || [];
    const territories = record.fields['Territories'] || record.fields['Territory'] || [];
    const eligibleReps = record.fields['Eligible Reps'] || [];
    const documentIds = record.fields['Brand Documents'] || record.fields['Documents'] || [];

    let startDate: Date | null = null;
    let endDate: Date | null = null;
    
    if (record.fields['Start Date']) {
      try { startDate = new Date(record.fields['Start Date']); } catch (e) { /* ignore */ }
    }
    if (record.fields['End Date']) {
      try { endDate = new Date(record.fields['End Date']); } catch (e) { /* ignore */ }
    }

    return {
      id: record.id,
      name: record.fields['Name'] || 'Untitled Incentive',
      description: record.fields['Description'] || null,
      brandId,
      brandName,
      companyId,
      startDate,
      endDate,
      active: record.fields['Active?'] !== false,
      visibilityMode: Array.isArray(visibilityMode) ? visibilityMode : [],
      requiredPriorityBoost: record.fields['Required Priority Boost'] === true,
      territories: Array.isArray(territories) ? territories : [],
      eligibleReps: Array.isArray(eligibleReps) ? eligibleReps : [],
      documentIds: Array.isArray(documentIds) ? documentIds : [],
    };
  }

  // =============================================================================
  // Company Incentives (from "Company Incentives" table - trade programs)
  // =============================================================================

  async getCompanyIncentives(options: {
    companyId: string;
    companyName?: string | null;
    territory?: string | null;
    userId?: string | null;
  }): Promise<CompanyIncentive[]> {
    const { companyId, companyName, territory, userId } = options;
    const incentives: CompanyIncentive[] = [];
    const now = new Date();

    try {
      await this.base('Company Incentives')
        .select({
          view: 'Grid view',
        })
        .eachPage((records, fetchNextPage) => {
          if (records.length > 0) {
            console.log('[getCompanyIncentives] First record field names:', Object.keys(records[0].fields));
          }
          
          records.forEach((record) => {
            const incentive = this.mapAirtableRecordToCompanyIncentive(record);
            
            // Check if Active
            if (!incentive.active) {
              return;
            }
            
            // Check company match via "Companies (from Brands)" lookup
            const hasCompanyMatch = incentive.companyIds.length === 0 || 
              incentive.companyIds.includes(companyId) ||
              (companyName && incentive.companyIds.some(c => 
                c.toLowerCase().includes(companyName.toLowerCase()) ||
                companyName.toLowerCase().includes(c.toLowerCase())
              ));
            
            if (!hasCompanyMatch) {
              return;
            }
            
            // Check date range
            if (!this.isCompanyIncentiveActive(incentive, now)) {
              return;
            }
            
            // Check territory match
            if (territory && incentive.territories.length > 0) {
              const territoryMatch = incentive.territories.some(t =>
                t.toLowerCase() === territory.toLowerCase() ||
                t.toLowerCase().includes(territory.toLowerCase()) ||
                territory.toLowerCase().includes(t.toLowerCase())
              );
              if (!territoryMatch) {
                return;
              }
            }
            
            // Check eligible reps
            if (userId && incentive.eligibleReps.length > 0 && !incentive.eligibleReps.includes(userId)) {
              return;
            }
            
            console.log(`[getCompanyIncentives] Including: ${incentive.name}`);
            incentives.push(incentive);
          });
          fetchNextPage();
        });
        
      console.log(`[getCompanyIncentives] Returning ${incentives.length} company incentives`);
    } catch (error: any) {
      console.log('Company Incentives table not configured or fields missing:', error.message);
    }

    return incentives;
  }

  private isCompanyIncentiveActive(incentive: CompanyIncentive, now: Date): boolean {
    if (!incentive.active) return false;
    if (incentive.startDate && now < incentive.startDate) return false;
    if (incentive.endDate && now > incentive.endDate) return false;
    return true;
  }

  private mapAirtableRecordToCompanyIncentive(record: any): CompanyIncentive {
    const brandIds = record.fields['Brands'] || [];
    const brandNames = record.fields['Brand Descriptions'] || record.fields['Brand Name'] || [];
    const companyIds = record.fields['Companies (from Brands)'] || [];
    const territories = record.fields['Territories'] || [];
    const eligibleReps = record.fields['Eligible Reps'] || [];
    const visibilityMode = record.fields['Visibility Mode'] || [];

    let startDate: Date | null = null;
    let endDate: Date | null = null;
    
    if (record.fields['Start Date'] || record.fields['$ Start Date']) {
      try { 
        startDate = new Date(record.fields['Start Date'] || record.fields['$ Start Date']); 
      } catch (e) { /* ignore */ }
    }
    if (record.fields['End Date']) {
      try { endDate = new Date(record.fields['End Date']); } catch (e) { /* ignore */ }
    }

    return {
      id: record.id,
      name: record.fields['Company Incentive'] || record.fields['Name'] || 'Untitled Incentive',
      incentiveType: record.fields['Incentive Type'] || null,
      description: record.fields['Description'] || null,
      brandIds: Array.isArray(brandIds) ? brandIds : [],
      brandNames: Array.isArray(brandNames) ? brandNames : (brandNames ? [brandNames] : []),
      companyIds: Array.isArray(companyIds) ? companyIds : (companyIds ? [companyIds] : []),
      territories: Array.isArray(territories) ? territories : [],
      startDate,
      endDate,
      bonusAmount: record.fields['Bonus Amount'] || null,
      active: record.fields['Active'] === true || record.fields['Active?'] === true,
      priority: record.fields['Priority'] || null,
      visibilityMode: Array.isArray(visibilityMode) ? visibilityMode : [],
      requiredPriorityBoost: record.fields['Required Priority Boost'] === true,
      eligibleReps: Array.isArray(eligibleReps) ? eligibleReps : [],
    };
  }

  // =============================================================================
  // NEW: Brand Priority Scoring Helper
  // =============================================================================

  async computeBrandPriorities(options: {
    companyId: string;
    zone?: string | null;
    userId?: string | null;
  }): Promise<BrandPriority[]> {
    const { companyId, zone, userId } = options;
    
    const company = await this.getCompanyById(companyId);
    if (!company) {
      console.error(`Company ${companyId} not found`);
      return [];
    }

    const priorityMap = new Map<string, BrandPriority>();

    if (company.preferredBrandMode === 'Simple') {
      const brands = await this.getBrandsByCompany(companyId, zone || undefined);
      const preferredSet = new Set(company.preferredBrandsSimple);
      
      for (const brand of brands) {
        const isPreferred = preferredSet.has(brand.id);
        priorityMap.set(brand.id, {
          brandId: brand.id,
          brandName: brand.name,
          baseScore: isPreferred ? 1 : 0,
          incentiveBoost: 0,
          totalScore: isPreferred ? 1 : 0,
          activeIncentiveIds: [],
          paidIntensity: brand.paidIntensity,
        });
      }
    } else {
      const brands = await this.getBrandsByCompany(companyId, zone || undefined);
      const settings = await this.getPreferredBrandSettings(companyId);
      const settingsMap = new Map<string, PreferredBrandSetting>();
      
      for (const setting of settings) {
        settingsMap.set(setting.brandId, setting);
      }
      
      for (const brand of brands) {
        const setting = settingsMap.get(brand.id);
        const baseScore = setting ? setting.priorityScore : 0;
        
        priorityMap.set(brand.id, {
          brandId: brand.id,
          brandName: brand.name,
          baseScore,
          incentiveBoost: 0,
          totalScore: baseScore,
          activeIncentiveIds: [],
          paidIntensity: brand.paidIntensity,
        });
      }
    }

    const incentives = await this.getIncentives({
      companyId,
      territory: zone,
      userId,
    });

    for (const incentive of incentives) {
      if (!incentive.brandId || !incentive.requiredPriorityBoost) continue;
      
      const existing = priorityMap.get(incentive.brandId);
      if (existing) {
        existing.incentiveBoost += 1;
        existing.totalScore = existing.baseScore + existing.incentiveBoost;
        existing.activeIncentiveIds.push(incentive.id);
      }
    }

    const priorities = Array.from(priorityMap.values());
    priorities.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return b.paidIntensity - a.paidIntensity;
    });

    return priorities;
  }

  // Helper methods to map Airtable records to our types
  private mapAirtableRecordToAccount(record: any): Account {
    // Parse Last Visit if present
    let lastVisit = null;
    if (record.fields['Last Visit']) {
      try {
        lastVisit = new Date(record.fields['Last Visit']);
      } catch (e) {
        console.warn(`Invalid Last Visit date for account ${record.id}`);
      }
    }

    // Parse Created date (Airtable automatic field)
    let createdAt = null;
    if (record.fields['Created']) {
      try {
        createdAt = new Date(record.fields['Created']);
      } catch (e) {
        console.warn(`Invalid Created date for account ${record.id}`);
      }
    }

    // Parse Last Modified date (Airtable automatic field)
    let updatedAt = null;
    if (record.fields['Last Modified']) {
      try {
        updatedAt = new Date(record.fields['Last Modified']);
      } catch (e) {
        console.warn(`Invalid Last Modified date for account ${record.id}`);
      }
    }

    // Extract Company and User (sales rep) linked record IDs
    const companyIds = record.fields['Company'];
    const companyId = (Array.isArray(companyIds) && companyIds.length > 0) ? companyIds[0] : null;
    
    const userIds = record.fields['User'];
    const userId = (Array.isArray(userIds) && userIds.length > 0) ? userIds[0] : null;

    return {
      id: record.id,
      name: record.fields['Name'] || '',
      type: record.fields['Type of Est'] || 'Restaurant',
      website: record.fields['Website'] || null,
      instagram: record.fields['Instagram'] || null,
      facebook: record.fields['Facebook'] || null,
      zone: record.fields['Zone'] || null,
      lastVisit: lastVisit,
      createdAt: createdAt,
      updatedAt: updatedAt,
      companyId: companyId,
      userId: userId,
      
      // Google Places API Data
      googlePlaceId: record.fields['Google Place ID'] || null,
      googleMapsUrl: record.fields['Google Maps URL'] || null,
      
      // Address Components
      formattedAddress: record.fields['Formatted Address'] || null,
      streetAddress: record.fields['Street Address'] || null,
      city: record.fields['City'] || null,
      state: record.fields['State'] || null,
      zipCode: record.fields['Zip Code'] || null,
      country: record.fields['Country'] || null,
      latitude: record.fields['Latitude'] || null,
      longitude: record.fields['Longitude'] || null,
      
      // Contact & Hours
      phone: record.fields['Phone'] || null,
      businessHours: record.fields['Business Hours'] || null,
      
      // Business Info
      googleRating: record.fields['Google Rating'] || null,
      googleReviewCount: record.fields['Google Review Count'] || null,
      priceLevel: record.fields['Price Level'] || null,
      businessStatus: record.fields['Business Status'] || null,
      
      // Categories & Photos
      googleTypes: record.fields['Google Types'] || null,
      googlePhotos: record.fields['Google Photos'] || null,
      
      // Account Media
      mediaUrls: record.fields['Media URLs'] || null,
      
      // Social Media Intelligence
      tiktok: record.fields['TikTok'] || null,
      twitter: record.fields['Twitter'] || null,
      youtube: record.fields['YouTube'] || null,
      yelp: record.fields['Yelp'] || null,
      socialIntelligence: record.fields['Social Intelligence'] || null,
      socialScrapedAt: record.fields['Social Scraped At'] ? new Date(record.fields['Social Scraped At']) : null,
    };
  }

  private mapAirtableRecordToCompanyDocument(record: any): CompanyDocument & { isSecret: number } {
    // Debug: Log all available fields for this record
    console.log(`mapAirtableRecordToCompanyDocument: Record ${record.id} fields:`, Object.keys(record.fields));
    
    // Parse Uploaded Date timestamp (Airtable field name)
    let uploadedAt = new Date();
    if (record.fields['Uploaded Date']) {
      try {
        uploadedAt = new Date(record.fields['Uploaded Date']);
      } catch (e) {
        console.warn(`Invalid Uploaded Date for document ${record.id}`);
      }
    }

    // Extract Company linked record ID - field is named "Companies" (plural)
    const companyIds = record.fields['Companies'] || record.fields['Company'];
    const companyId = (Array.isArray(companyIds) && companyIds.length > 0) ? companyIds[0] : null;
    console.log(`  Companies field: ${JSON.stringify(companyIds)} → companyId: ${companyId}`);

    // Extract Document attachment URL - field is named "Company Document"
    const documentAttachments = record.fields['Company Document'] || record.fields['Document'] || record.fields['Documents'] || record.fields['File'];
    let documentUrl: string | null = null;
    if (Array.isArray(documentAttachments) && documentAttachments.length > 0) {
      documentUrl = documentAttachments[0].url || null;
      console.log(`  Company Document attachment found: ${documentUrl?.substring(0, 80)}...`);
    } else {
      console.log(`  No document attachment found. Tried: Company Document, Document, Documents, File. Raw value:`, record.fields['Company Document']);
    }

    // Check if document is secret (checkbox field) - using "Visible to Reps?" as the primary checkbox
    // Note: User confirmed there's no separate "Secret?" field, #2 checkbox is the visibility one
    const secretValue = record.fields['Secret?'] ?? record.fields['Secret'] ?? false;
    const isSecret = secretValue === true ? 1 : 0;
    console.log(`  Secret?: ${secretValue} → isSecret: ${isSecret}`);
    
    // Check if visible to reps (checkbox field) - field is "Visible to Reps?"
    const visibleValue = record.fields['Visible to Reps?'] ?? record.fields['Visible to Reps'] ?? true; // Default to visible if not set
    const visibleToReps = visibleValue === true ? 1 : 0;
    console.log(`  Visible to Reps?: ${visibleValue} → visibleToReps: ${visibleToReps}`);

    // Use Filename as the document title (display name)
    // Fall back to Title field if Filename is empty
    const filename = record.fields['Filename'] || record.fields['File Name'] || '';
    const title = filename || record.fields['Title'] || record.fields['Name'] || 'Untitled Document';
    console.log(`  Title: ${title}, Filename: ${filename}`);

    return {
      id: record.id,
      title: title,
      category: record.fields['Type'] || record.fields['Category'] || '', // Try both field names
      filename: filename,
      companyId: companyId,
      uploadedAt: uploadedAt,
      isSecret: isSecret,
      visibleToReps: visibleToReps,
      documentUrl: documentUrl,
    };
  }

  private async mapAirtableRecordToVisit(record: any): Promise<Visit> {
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
    
    // Get company ID from the linked Company field
    const companyIds = record.fields['Company'];
    const companyId = (Array.isArray(companyIds) && companyIds.length > 0) ? companyIds[0] : null;
    
    // Get user ID (sales rep) from the linked Sales Rep field
    const userIds = record.fields['Sales Rep'];
    const userId = (Array.isArray(userIds) && userIds.length > 0) ? userIds[0] : null;
    
    // Get account name from Report Data, or fetch from linked Account as fallback
    let accountName = reportData.accountName || '';
    if (!accountName && accountId) {
      try {
        const account = await this.getAccount(accountId);
        if (account) {
          accountName = account.name;
        }
      } catch (e) {
        console.warn(`Could not fetch account name for visit ${record.id}:`, e);
      }
    }

    // Use Airtable's immutable createdTime for accurate timestamps
    // This is available in record._rawJson.createdTime (ISO string)
    let createdAt: Date;
    if (record._rawJson?.createdTime) {
      createdAt = new Date(record._rawJson.createdTime);
    } else if (record.fields['Created At']) {
      createdAt = new Date(record.fields['Created At']);
    } else {
      createdAt = new Date();
    }

    return {
      id: record.id,
      accountId: accountId,
      accountName: accountName,
      companyId: companyId,
      userId: userId,
      foodMenuFilename: reportData.foodMenuFilename || null,
      cocktailMenuFilename: reportData.cocktailMenuFilename || null,
      additionalDocsFilename: reportData.additionalDocsFilename || null,
      menuUrls: reportData.menuUrls || null,
      pitchSummary: reportData.pitchSummary || null,
      barscanAnalysis: reportData.barscanAnalysis || null,
      meetingNotes: reportData.meetingNotes || record.fields['Meeting Notes'] || null,
      actionReport: reportData.actionReport || null,
      isCompleted: reportData.isCompleted === true || record.fields['Visit Completed'] === true ? 1 : 0,
      createdAt: createdAt,
      updatedAt: record.fields['Last Modified Time'] ? new Date(record.fields['Last Modified Time']) : null,
    };
  }

  // Infer spirit category from brand name when Airtable Category field is empty
  private inferCategoryFromBrandName(rawCategory: string | null, brandName: string): string | null {
    // If we have a valid category that's not too generic, use it
    if (rawCategory) {
      const cat = rawCategory.toLowerCase().trim();
      // If category is generic like "Spirits" or "Beverage", try to infer from brand name
      if (cat !== 'spirits' && cat !== 'beverage' && cat !== 'alcohol' && cat !== 'general') {
        return rawCategory;
      }
    }
    
    // Try to infer category from brand name
    const name = brandName.toLowerCase();
    
    // Agave spirits
    if (name.includes('tequila') || name.includes('mezcal') || name.includes('sotol') || 
        name.includes('raicilla') || name.includes('bacanora') || name.includes('agave')) {
      return 'Tequila/Mezcal';
    }
    
    // Whiskey/Bourbon
    if (name.includes('whiskey') || name.includes('whisky') || name.includes('bourbon') || 
        name.includes('scotch') || name.includes('rye')) {
      return 'Whiskey';
    }
    
    // Brandy/Cognac
    if (name.includes('brandy') || name.includes('cognac') || name.includes('armagnac') || 
        name.includes('calvados') || name.includes('grappa') || name.includes('pisco')) {
      return 'Brandy/Cognac';
    }
    
    // Gin
    if (name.includes('gin')) {
      return 'Gin';
    }
    
    // Rum
    if (name.includes('rum') || name.includes('rhum') || name.includes('cachaca') || name.includes('cachaça')) {
      return 'Rum';
    }
    
    // Vodka
    if (name.includes('vodka') || name.includes('soju') || name.includes('aquavit')) {
      return 'Vodka';
    }
    
    // Aperitifs/Amari
    if (name.includes('amaro') || name.includes('aperol') || name.includes('campari') || 
        name.includes('vermouth') || name.includes('bitter') || name.includes('aperitif')) {
      return 'Aperitif/Amaro';
    }
    
    // Liqueurs
    if (name.includes('liqueur') || name.includes('muyu') || name.includes('chartreuse') || 
        name.includes('cointreau') || name.includes('triple sec') || name.includes('curacao')) {
      return 'Liqueur';
    }
    
    // Wine
    if (name.includes('wine') || name.includes('champagne') || name.includes('prosecco') || 
        name.includes('cava') || name.includes('rosé') || name.includes('rose')) {
      return 'Wine';
    }
    
    // RTD
    if (name.includes('rtd') || name.includes('ready to drink') || name.includes('seltzer') || 
        name.includes('canned')) {
      return 'RTD';
    }
    
    // Return the raw category if we couldn't infer, or null
    return rawCategory;
  }

  private mapAirtableRecordToBrand(record: any): Brand {
    // Extract attachment fields (Airtable attachments are arrays with url and filename)
    const brandTrainingDocs = record.fields['Brand Training Docs'];
    const zonePromotions = record.fields['Zone Promotions'];

    // Extract linked record IDs
    const companies = record.fields['Companies'] || [];
    const users = record.fields['Users'] || [];
    const reports = record.fields['Reports'] || [];

    // Extract multi-select zone field
    const zone = record.fields['Zone'] || [];

    // Try multiple field names for category (Airtable may use different names)
    const rawCategory = record.fields['Category'] || record.fields['Type'] || record.fields['Spirit Type'] || record.fields['Subcategory'] || null;
    const brandName = record.fields['Name'] || '';
    
    // If category is missing or generic, try to infer from brand name
    const category = this.inferCategoryFromBrandName(rawCategory, brandName);
    
    // Log for debugging category mapping issues
    if (!rawCategory && category) {
      console.log(`[Brand Category] Inferred category "${category}" for brand "${brandName}" (no category field)`);
    } else if (rawCategory) {
      console.log(`[Brand Category] Brand "${brandName}" has category "${rawCategory}"`);
    }

    return {
      id: record.id,
      name: brandName,
      active: record.fields['Active?'] === true,
      category: category,
      zone: Array.isArray(zone) ? zone : [],
      paidIntensity: record.fields['Paid Intensity'] || 0,
      brandTrainingDocs: Array.isArray(brandTrainingDocs) ? 
        brandTrainingDocs.map((att: any) => ({ url: att.url, filename: att.filename })) : null,
      zonePromotions: Array.isArray(zonePromotions) ? 
        zonePromotions.map((att: any) => ({ url: att.url, filename: att.filename })) : null,
      companies: Array.isArray(companies) ? companies : [],
      users: Array.isArray(users) ? users : [],
      reports: Array.isArray(reports) ? reports : [],
      website: record.fields['Website'] || null,
      instagram: record.fields['Instagram'] || null,
    };
  }

  // Action Items
  async getActionItemsByUser(userId: string): Promise<ActionItem[]> {
    const items: ActionItem[] = [];
    
    console.log(`[Action Items] Fetching for user: ${userId}`);
    
    try {
      // Fetch all action items and filter client-side for debugging
      let totalRecords = 0;
      await this.base('Action Items')
        .select({
          maxRecords: 100,
        })
        .eachPage((records, fetchNextPage) => {
          totalRecords += records.length;
          records.forEach((record) => {
            const fields = record.fields;
            const salesRepLinks = fields['Sales Rep'] as string[] | undefined;
            
            console.log(`[Action Items] Record ${record.id}: Sales Rep=${JSON.stringify(salesRepLinks)}, looking for ${userId}`);
            
            // Check if this item belongs to the user
            if (salesRepLinks && salesRepLinks.includes(userId)) {
              items.push(this.mapAirtableRecordToActionItem(record));
            }
          });
          fetchNextPage();
        });
      
      console.log(`[Action Items] Found ${items.length} items for user out of ${totalRecords} total`);
    } catch (error) {
      console.error('Error fetching action items by user:', error);
    }
    
    return items;
  }

  async getActionItemsByVisit(visitId: string): Promise<ActionItem[]> {
    const items: ActionItem[] = [];
    
    console.log(`[Action Items] Fetching for visit: ${visitId}`);
    
    try {
      // Fetch all action items and filter client-side by Reports linked record ID
      // ARRAYJOIN returns display names, not IDs, so we must filter by checking the actual linked record array
      let totalRecords = 0;
      await this.base('Action Items')
        .select({
          maxRecords: 200,
        })
        .eachPage((records, fetchNextPage) => {
          totalRecords += records.length;
          records.forEach((record) => {
            const fields = record.fields;
            const reportLinks = (fields['Reports'] || fields['Report']) as string[] | undefined;
            
            // Check if this item belongs to the visit by matching linked record ID
            if (reportLinks && reportLinks.includes(visitId)) {
              items.push(this.mapAirtableRecordToActionItem(record));
            }
          });
          fetchNextPage();
        });
      
      console.log(`[Action Items] Found ${items.length} items for visit out of ${totalRecords} total`);
    } catch (error) {
      console.error('Error fetching action items by visit:', error);
    }
    
    return items;
  }

  async createActionItem(item: InsertActionItem): Promise<ActionItem> {
    // Coerce status to capitalized Airtable values (Open/Complete)
    const status = item.status?.toLowerCase() === 'complete' ? 'Complete' : 'Open';
    
    const fields: any = {
      'Description': item.description,
      'Status': status,
    };

    // Set Action Name if provided (AI-generated title)
    if (item.name) {
      fields['Action Name'] = item.name;
    }

    // Link to Reports if provided (uses plural 'Reports' field name)
    if (item.visitId) {
      fields['Reports'] = [item.visitId];
    }

    // Link to Sales Rep if provided
    if (item.userId) {
      fields['Sales Rep'] = [item.userId];
    }

    // Link to Accounts if provided
    if (item.accountId) {
      fields['Accounts'] = [item.accountId];
    }

    // Set Due Date if provided - format as ISO date string for Airtable
    if (item.dueDate) {
      // Convert to ISO date string (YYYY-MM-DD) which Airtable expects
      const date = item.dueDate instanceof Date ? item.dueDate : new Date(item.dueDate);
      if (!isNaN(date.getTime())) {
        fields['Due Date'] = date.toISOString().split('T')[0];
      }
    }

    // Try to create with Company field, retry without if field doesn't exist
    if (item.companyId) {
      fields['Company'] = [item.companyId];
    }

    try {
      const record = await this.base('Action Items').create(fields);
      return this.mapAirtableRecordToActionItem(record);
    } catch (error: any) {
      // If Company field doesn't exist, retry without it
      if (error.message?.includes('Unknown field name') && error.message?.includes('Company')) {
        console.warn('⚠️ "Company" field not found in Action Items table, creating without it');
        delete fields['Company'];
        const record = await this.base('Action Items').create(fields);
        return this.mapAirtableRecordToActionItem(record);
      }
      throw error;
    }
  }

  async updateActionItem(id: string, updates: Partial<Omit<ActionItem, 'id'>>): Promise<void> {
    const fields: any = {};

    if (updates.status !== undefined) {
      // Use "Complete" checkbox field - true for complete, false for open
      const isComplete = updates.status === 'complete';
      fields['Complete'] = isComplete;
      console.log(`[Action Items] Setting Complete checkbox to: ${isComplete} (input was: ${updates.status})`);
    }
    if (updates.description !== undefined) {
      fields['Description'] = updates.description;
    }
    if (updates.dueDate !== undefined) {
      fields['Due Date'] = updates.dueDate;
    }

    console.log(`[Action Items] Updating ${id} with fields:`, JSON.stringify(fields));
    try {
      await this.base('Action Items').update(id, fields);
      console.log(`[Action Items] Update successful for ${id}`);
    } catch (error: any) {
      console.error(`[Action Items] Update failed for ${id}:`, error.message);
      console.error(`[Action Items] Error details:`, error.error, error.statusCode);
      throw error;
    }
  }

  async updateVisitMeetingNotes(visitId: string, meetingNotes: string): Promise<void> {
    // Get current Report Data and update it
    try {
      const record = await this.base('Reports').find(visitId);
      let reportData: any = {};
      
      if (record.fields['Report Data']) {
        try {
          reportData = JSON.parse(record.fields['Report Data'] as string);
        } catch (e) {
          console.warn('Failed to parse existing Report Data');
        }
      }

      reportData.meetingNotes = meetingNotes;

      await this.base('Reports').update(visitId, {
        'Report Data': JSON.stringify(reportData),
        'Meeting Notes': meetingNotes, // Also store in dedicated field if exists
      });
      this.invalidateVisitsCache(); // Invalidate cache on update
    } catch (error) {
      console.error('Error updating meeting notes:', error);
      throw error;
    }
  }

  async updateVisitActionReport(visitId: string, actionReport: string): Promise<void> {
    // Get current Report Data and update it
    try {
      const record = await this.base('Reports').find(visitId);
      let reportData: any = {};
      
      if (record.fields['Report Data']) {
        try {
          reportData = JSON.parse(record.fields['Report Data'] as string);
        } catch (e) {
          console.warn('Failed to parse existing Report Data');
        }
      }

      reportData.actionReport = actionReport;

      await this.base('Reports').update(visitId, {
        'Report Data': JSON.stringify(reportData),
      });
      this.invalidateVisitsCache(); // Invalidate cache on update
    } catch (error) {
      console.error('Error updating action report:', error);
      throw error;
    }
  }

  async updateVisitBarscanAnalysis(visitId: string, barscanAnalysis: string, reportContent?: string): Promise<void> {
    // Get current Report Data and update the barscanAnalysis field
    console.log(`📝 [AIRTABLE] updateVisitBarscanAnalysis called for ${visitId}`);
    console.log(`📝 [AIRTABLE] barscanAnalysis size: ${barscanAnalysis.length} chars`);
    console.log(`📝 [AIRTABLE] reportContent provided: ${reportContent ? 'YES (' + reportContent.length + ' chars)' : 'NO'}`);
    
    try {
      const record = await this.base('Reports').find(visitId);
      let reportData: any = {};
      
      if (record.fields['Report Data']) {
        try {
          reportData = JSON.parse(record.fields['Report Data'] as string);
        } catch (e) {
          console.warn('Failed to parse existing Report Data');
        }
      }

      // Strip only REGENERABLE large data from barscanAnalysis before storing
      // IMPORTANT: Keep stage results (stage1Result, etc.) as they're needed for progressive workflow
      let strippedAnalysis = barscanAnalysis;
      try {
        const analysisObj = JSON.parse(barscanAnalysis);
        if (analysisObj._stageContext?.stageOptions) {
          // Strip only the large regenerable text blobs from stageOptions
          const opts = analysisObj._stageContext.stageOptions;
          delete opts.companyDocsContext;
          delete opts.brandInformation;
          delete opts.trainingDataContext;
          delete opts.cocktailMenuText;
          delete opts.wineListText;
          delete opts.foodMenuText;
        }
        strippedAnalysis = JSON.stringify(analysisObj);
        console.log(`📝 [AIRTABLE] Stripped analysis size: ${strippedAnalysis.length} chars`);
      } catch (e) {
        console.warn('Could not strip stageContext from analysis:', e);
      }

      // Check if we need to use object storage for large reports
      const MAX_AIRTABLE_SIZE = 80000; // Leave buffer below 100k limit
      let reportDataString: string;
      
      if (strippedAnalysis.length > MAX_AIRTABLE_SIZE) {
        console.log(`📦 [OBJECT STORAGE] Report too large for Airtable (${strippedAnalysis.length} chars), storing in object storage...`);
        
        // Import object storage and save full analysis there
        const { ObjectStorageService } = await import('./objectStorage');
        const objectStorage = new ObjectStorageService();
        const storageKey = `barscan-analysis/${visitId}-${Date.now()}.json`;
        
        try {
          // Upload full analysis to object storage
          const storagePath = await objectStorage.uploadBuffer(
            Buffer.from(strippedAnalysis, 'utf-8'),
            storageKey,
            'application/json'
          );
          
          console.log(`📦 [OBJECT STORAGE] Saved full analysis to: ${storagePath}`);
          
          // Store only a MINIMAL reference in Airtable - full data is in object storage
          // Airtable has a 100k char limit, so we must be very conservative
          const analysisObj = JSON.parse(strippedAnalysis);
          const lightweightAnalysis = {
            _storageKey: storagePath,
            _storedAt: new Date().toISOString(),
            _fullSize: strippedAnalysis.length,
            _currentStage: analysisObj._currentStage,
            _requiresHydration: true, // Flag to indicate full data must be fetched from storage
            // Keep ONLY minimal metadata for list views - no stage results
            _stageContext: analysisObj._stageContext ? {
              // Only keep completion flags, not full stage data
              stage1Result: analysisObj._stageContext.stage1Result ? true : undefined,
              stage2Result: analysisObj._stageContext.stage2Result ? true : undefined,
              stage3Result: analysisObj._stageContext.stage3Result ? true : undefined,
              stage4Result: analysisObj._stageContext.stage4Result ? true : undefined,
              stage5Result: analysisObj._stageContext.stage5Result ? true : undefined,
              stage6Result: analysisObj._stageContext.stage6Result ? true : undefined,
              stageOptions: analysisObj._stageContext.stageOptions ? {
                accountName: analysisObj._stageContext.stageOptions.accountName,
                accountZone: analysisObj._stageContext.stageOptions.accountZone,
              } : undefined,
              // Exclude: menuText, companyDocsContext, brandInformation, trainingDataContext, full stage results
            } : undefined,
            // Keep ONLY essential top-level display data for list views
            accountName: analysisObj.accountName,
            isCompleted: analysisObj.isCompleted,
            // Full stage results must be fetched from object storage via _storageKey
          };
          
          reportData.barscanAnalysis = JSON.stringify(lightweightAnalysis);
          reportDataString = JSON.stringify(reportData);
          console.log(`📝 [AIRTABLE] Lightweight analysis for Airtable: ${reportDataString.length} chars`);
        } catch (storageError) {
          console.error('Failed to save to object storage, falling back to truncation:', storageError);
          // Fallback: truncate menuText aggressively
          const analysisObj = JSON.parse(strippedAnalysis);
          if (analysisObj.menuText) {
            analysisObj.menuText = analysisObj.menuText.substring(0, 5000) + '... [truncated]';
          }
          if (analysisObj._stageContext?.menuText) {
            analysisObj._stageContext.menuText = analysisObj._stageContext.menuText.substring(0, 5000) + '... [truncated]';
          }
          reportData.barscanAnalysis = JSON.stringify(analysisObj);
          reportDataString = JSON.stringify(reportData);
        }
      } else {
        reportData.barscanAnalysis = strippedAnalysis;
        reportDataString = JSON.stringify(reportData);
      }

      const fields: any = {
        'Report Data': reportDataString,
      };
      
      // Also store Report Content (full text of the report) if provided
      if (reportContent) {
        fields['Report Content'] = reportContent;
        console.log(`📝 [AIRTABLE] Adding Report Content field to update`);
      }

      console.log(`📝 [AIRTABLE] Updating Airtable with fields: ${Object.keys(fields).join(', ')} (${reportDataString.length} chars)`);
      await this.base('Reports').update(visitId, fields);
      this.invalidateVisitsCache(); // Invalidate cache on update
      console.log(`✅ Updated BARSCAN analysis for visit ${visitId}`);
    } catch (error: any) {
      // Handle unknown field gracefully
      if (error.message?.includes('Unknown field name') && error.message?.includes('Report Content')) {
        console.warn('⚠️ "Report Content" field not found in Reports table. Skipping full text storage.');
        // Retry without Report Content
        const record = await this.base('Reports').find(visitId);
        let reportData: any = {};
        if (record.fields['Report Data']) {
          try { reportData = JSON.parse(record.fields['Report Data'] as string); } catch (e) {}
        }
        reportData.barscanAnalysis = barscanAnalysis;
        
        // Check size and potentially use object storage
        const reportDataString = JSON.stringify(reportData);
        if (reportDataString.length > 80000) {
          // Save to object storage
          const { ObjectStorageService } = await import('./objectStorage');
          const objectStorage = new ObjectStorageService();
          const storageKey = `barscan-analysis/${visitId}-${Date.now()}.json`;
          await objectStorage.uploadBuffer(
            Buffer.from(barscanAnalysis, 'utf-8'),
            storageKey,
            'application/json'
          );
          reportData.barscanAnalysis = JSON.stringify({ _storageKey: storageKey });
        }
        
        await this.base('Reports').update(visitId, { 'Report Data': JSON.stringify(reportData) });
        this.invalidateVisitsCache(); // Invalidate cache on update
      } else {
        console.error('Error updating BARSCAN analysis:', error);
        throw error;
      }
    }
  }

  async completeVisit(visitId: string): Promise<void> {
    // Mark the visit as completed in Report Data JSON and optionally in a checkbox field
    try {
      const record = await this.base('Reports').find(visitId);
      let reportData: any = {};
      
      if (record.fields['Report Data']) {
        try {
          reportData = JSON.parse(record.fields['Report Data'] as string);
        } catch (e) {
          console.warn('Failed to parse existing Report Data');
        }
      }

      reportData.isCompleted = true;

      const fields: any = {
        'Report Data': JSON.stringify(reportData),
      };

      // Try to set the checkbox field if it exists
      try {
        fields['Visit Completed'] = true;
      } catch (e) {
        // Field may not exist, that's ok
      }

      await this.base('Reports').update(visitId, fields);
      this.invalidateVisitsCache(); // Invalidate cache on completion
      console.log(`✅ Visit ${visitId} marked as completed`);
    } catch (error) {
      console.error('Error completing visit:', error);
      throw error;
    }
  }

  async attachInitialReportToVisit(visitId: string, reportUrl: string): Promise<void> {
    try {
      const fields: any = {
        'Initial Report': [{ url: reportUrl }],
      };
      await this.base('Reports').update(visitId, fields);
      console.log(`✅ Attached Initial Report to visit ${visitId}`);
    } catch (error: any) {
      if (error.message?.includes('Unknown field name')) {
        console.warn('⚠️ "Initial Report" attachment field not found in Reports table. Skipping attachment upload.');
      } else {
        console.error('Error attaching Initial Report to visit:', error);
      }
    }
  }

  async attachPremeetingReportToVisit(visitId: string, reportUrl: string, reportContent: string): Promise<void> {
    console.log(`\n--- Airtable: attachPremeetingReportToVisit ---`);
    console.log(`📋 Visit ID: ${visitId}`);
    console.log(`📋 Report URL: ${reportUrl}`);
    console.log(`📋 Report Content length: ${reportContent.length} chars`);
    
    // Truncate report content if it exceeds Airtable's 100K limit
    const maxContentLength = 95000; // Leave some buffer below 100K
    let truncatedContent = reportContent;
    if (reportContent.length > maxContentLength) {
      truncatedContent = reportContent.substring(0, maxContentLength) + '\n\n[Content truncated due to length limits]';
      console.log(`⚠️ Report content truncated from ${reportContent.length} to ${truncatedContent.length} chars`);
    }
    
    try {
      const fields: any = {
        'Premeeting Report': [{ url: reportUrl }],
        'Premeeting Report (URL)': reportUrl,
        'Report Content': truncatedContent,
      };
      console.log(`📋 Calling Airtable update for Reports table...`);
      console.log(`📋 Fields: Premeeting Report = [attachment], Premeeting Report (URL) = "${reportUrl}", Report Content = [${truncatedContent.length} chars]`);
      
      await this.base('Reports').update(visitId, fields);
      console.log(`✅ SUCCESS: Saved Premeeting Report (attachment + URL) to visit ${visitId}`);
    } catch (error: any) {
      console.error(`❌ Airtable update failed:`, error.message);
      console.error(`❌ Error details:`, error);
      
      if (error.message?.includes('Unknown field name')) {
        // Handle missing fields gracefully - try with available fields
        console.warn('⚠️ Some fields not found. Attempting fallback updates...');
        
        // Try without the new URL field (for backwards compatibility)
        if (error.message?.includes('Premeeting Report (URL)')) {
          console.warn('⚠️ "Premeeting Report (URL)" field not found. Saving attachment and content only.');
          try {
            await this.base('Reports').update(visitId, {
              'Premeeting Report': [{ url: reportUrl }] as any,
              'Report Content': truncatedContent,
            });
            console.log(`✅ Saved Premeeting Report (attachment + content) to visit ${visitId}`);
            return;
          } catch (fallbackErr: any) {
            console.warn('⚠️ Fallback without URL field also failed:', fallbackErr.message);
          }
        }
        
        // Try without legacy attachment field (new setup without attachment)
        if (error.message?.includes('Premeeting Report') && !error.message?.includes('Premeeting Report (URL)')) {
          console.warn('⚠️ "Premeeting Report" attachment field not found. Saving URL and content only.');
          try {
            await this.base('Reports').update(visitId, {
              'Premeeting Report (URL)': reportUrl,
              'Report Content': truncatedContent,
            });
            console.log(`✅ Saved Premeeting Report (URL + content) to visit ${visitId}`);
            return;
          } catch (fallbackErr: any) {
            console.warn('⚠️ Fallback without attachment also failed:', fallbackErr.message);
          }
        }
        
        // Try without Report Content field
        if (error.message?.includes('Report Content')) {
          console.warn('⚠️ "Report Content" field not found. Saving attachment and URL only.');
          try {
            await this.base('Reports').update(visitId, {
              'Premeeting Report': [{ url: reportUrl }] as any,
              'Premeeting Report (URL)': reportUrl,
            });
            console.log(`✅ Saved Premeeting Report (attachment + URL) to visit ${visitId}`);
            return;
          } catch (fallbackErr: any) {
            console.warn('⚠️ Fallback without content also failed:', fallbackErr.message);
          }
        }
        
        // Last resort: try just the URL field
        try {
          await this.base('Reports').update(visitId, {
            'Premeeting Report (URL)': reportUrl,
          });
          console.log(`✅ Saved Premeeting Report (URL only) to visit ${visitId}`);
        } catch (urlErr: any) {
          // Final fallback: try just the attachment
          try {
            await this.base('Reports').update(visitId, {
              'Premeeting Report': [{ url: reportUrl }] as any,
            });
            console.log(`✅ Saved Premeeting Report (attachment only) to visit ${visitId}`);
          } catch (attachErr: any) {
            console.error('❌ Could not save report in any format:', attachErr.message);
          }
        }
      } else {
        console.error('Error saving Premeeting Report to visit:', error);
      }
    }
  }

  async getPremeetingReportUrl(visitId: string): Promise<string | null> {
    try {
      const record = await this.base('Reports').find(visitId);
      // First try the new URL field
      const urlField = record.fields['Premeeting Report (URL)'] as string | undefined;
      if (urlField) {
        return urlField;
      }
      // Fallback to old attachment field for backwards compatibility
      const attachments = record.fields['Premeeting Report'];
      if (Array.isArray(attachments) && attachments.length > 0) {
        const attachment = attachments[0] as any;
        return attachment.url || null;
      }
      return null;
    } catch (error: any) {
      console.warn(`⚠️ Could not fetch Premeeting Report for visit ${visitId}:`, error.message);
      return null;
    }
  }

  async attachActionReportToActionItem(actionItemId: string, reportUrl: string, reportContent: string): Promise<void> {
    console.log(`\n--- Airtable: attachActionReportToActionItem ---`);
    console.log(`📋 Action Item ID: ${actionItemId}`);
    console.log(`📋 Report URL: ${reportUrl}`);
    console.log(`📋 Report Content length: ${reportContent.length} chars`);
    
    // Truncate content if too long for Airtable (100k limit for long text)
    const MAX_CONTENT_LENGTH = 90000;
    const truncatedContent = reportContent.length > MAX_CONTENT_LENGTH 
      ? reportContent.substring(0, MAX_CONTENT_LENGTH) + '\n\n[Content truncated due to length...]'
      : reportContent;
    
    try {
      const fields: any = {
        'Action Report': [{ url: reportUrl }],
        'Action Report Content': truncatedContent,
      };
      await this.base('Action Items').update(actionItemId, fields);
      console.log(`✅ Attached Action Report (PDF + content) to action item ${actionItemId}`);
    } catch (error: any) {
      if (error.message?.includes('Unknown field name')) {
        // Try without the content field if it doesn't exist
        if (error.message?.includes('Action Report Content')) {
          console.warn('⚠️ "Action Report Content" field not found. Saving attachment only.');
          try {
            await this.base('Action Items').update(actionItemId, {
              'Action Report': [{ url: reportUrl }] as any,
            });
            console.log(`✅ Attached Action Report (attachment only) to action item ${actionItemId}`);
            return;
          } catch (fallbackErr: any) {
            console.warn('⚠️ Fallback without content field also failed:', fallbackErr.message);
          }
        }
        console.warn('⚠️ "Action Report" attachment field not found in Action Items table. Skipping attachment upload.');
      } else {
        console.error('Error attaching Action Report to action item:', error);
      }
    }
  }

  async attachUploadedContentToVisit(visitId: string, menuUrls: string[]): Promise<void> {
    if (!menuUrls || menuUrls.length === 0) {
      return;
    }
    
    try {
      // Format URLs as Airtable attachment objects
      const attachments = menuUrls.map(url => ({ url }));
      
      const fields: any = {
        'Uploaded Content': attachments,
      };
      await this.base('Reports').update(visitId, fields);
      console.log(`✅ Attached ${menuUrls.length} menu files to Uploaded Content for visit ${visitId}`);
    } catch (error: any) {
      if (error.message?.includes('Unknown field name')) {
        console.warn('⚠️ "Uploaded Content" attachment field not found in Reports table. Skipping menu file attachment.');
      } else {
        console.error('Error attaching Uploaded Content to visit:', error);
      }
    }
  }

  async attachActionReportToVisit(visitId: string, reportUrl: string, reportContent: string): Promise<void> {
    console.log(`\n--- Airtable: attachActionReportToVisit ---`);
    console.log(`📋 Visit ID: ${visitId}`);
    console.log(`📋 Report URL: ${reportUrl}`);
    console.log(`📋 Report Content length: ${reportContent.length} chars`);
    
    // Truncate content if too long for Airtable (100k limit for long text)
    const MAX_CONTENT_LENGTH = 90000;
    const truncatedContent = reportContent.length > MAX_CONTENT_LENGTH 
      ? reportContent.substring(0, MAX_CONTENT_LENGTH) + '\n\n[Content truncated due to length...]'
      : reportContent;
    
    try {
      const fields: any = {
        'Action Report': [{ url: reportUrl }],
        'Action Report Content': truncatedContent,
      };
      await this.base('Reports').update(visitId, fields);
      console.log(`✅ Attached Action Report (PDF + content) to visit/report ${visitId}`);
    } catch (error: any) {
      if (error.message?.includes('Unknown field name')) {
        // Try without the content field if it doesn't exist
        if (error.message?.includes('Action Report Content')) {
          console.warn('⚠️ "Action Report Content" field not found in Reports table. Saving attachment only.');
          try {
            await this.base('Reports').update(visitId, {
              'Action Report': [{ url: reportUrl }] as any,
            });
            console.log(`✅ Attached Action Report (attachment only) to visit/report ${visitId}`);
            return;
          } catch (fallbackErr: any) {
            console.warn('⚠️ Fallback without content field also failed:', fallbackErr.message);
          }
        }
        console.warn('⚠️ "Action Report" attachment field not found in Reports table. Skipping attachment upload.');
      } else {
        console.error('Error attaching Action Report to visit:', error);
      }
    }
  }

  private mapAirtableRecordToActionItem(record: any): ActionItem {
    // Get linked record IDs - check both 'Reports' and 'Report' for compatibility
    const reportIds = record.fields['Reports'] || record.fields['Report'];
    const visitId = (Array.isArray(reportIds) && reportIds.length > 0) ? reportIds[0] : '';
    
    // Account is derived from the linked Report, not stored directly on Action Items
    const accountId = '';
    
    const userIds = record.fields['Sales Rep'];
    const userId = (Array.isArray(userIds) && userIds.length > 0) ? userIds[0] : null;

    const companyIds = record.fields['Company'];
    const companyId = (Array.isArray(companyIds) && companyIds.length > 0) ? companyIds[0] : null;

    // Parse dates
    let dueDate = null;
    if (record.fields['Due Date']) {
      try {
        dueDate = new Date(record.fields['Due Date']);
      } catch (e) {
        console.warn(`Invalid Due Date for action item ${record.id}`);
      }
    }

    let createdAt = new Date();
    if (record.fields['Created At']) {
      try {
        createdAt = new Date(record.fields['Created At']);
      } catch (e) {
        console.warn(`Invalid Created At for action item ${record.id}`);
      }
    }

    // Map status from "Complete" checkbox field (true/false)
    const completeCheckbox = record.fields['Complete'] as boolean | undefined;
    const status = completeCheckbox === true ? 'complete' : 'open';

    return {
      id: record.id,
      visitId: visitId,
      accountId: accountId,
      userId: userId,
      companyId: companyId,
      name: record.fields['Action Name'] || null,
      description: record.fields['Description'] || '',
      status: status,
      dueDate: dueDate,
      createdAt: createdAt,
    };
  }

  // Training Data - Crunch Training Data from Airtable
  // Cache for training data to avoid fetching on every AI call
  private trainingDataCache: Map<string, { data: TrainingData[], timestamp: number }> = new Map();
  private readonly TRAINING_DATA_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  async getTrainingData(zone?: string, country?: string): Promise<TrainingData[]> {
    const cacheKey = `${zone || 'all'}-${country || 'all'}`;
    const cached = this.trainingDataCache.get(cacheKey);
    
    // Return cached data if still valid
    if (cached && Date.now() - cached.timestamp < this.TRAINING_DATA_CACHE_TTL) {
      console.log(`Using cached training data for zone=${zone}, country=${country}`);
      return cached.data;
    }

    console.log(`Fetching fresh training data for zone=${zone}, country=${country}`);
    const trainingData: TrainingData[] = [];

    try {
      await this.base('Crunch Training Data')
        .select({
          view: 'Grid view',
        })
        .eachPage((records, fetchNextPage) => {
          records.forEach((record) => {
            const data = this.mapAirtableRecordToTrainingData(record);
            
            // Filter by zone if provided (zones is an array, check if any match)
            // If no zone provided, include all. If zone provided, include if zones array contains it OR if zones array is empty (applies to all)
            if (zone && data.zones.length > 0 && !data.zones.includes(zone)) {
              return; // Skip if zone doesn't match any in the zones array
            }
            
            // Filter by country if provided
            if (country && data.country && data.country !== country) {
              return; // Skip if country doesn't match
            }
            
            trainingData.push(data);
          });
          fetchNextPage();
        });

      // Cache the results
      this.trainingDataCache.set(cacheKey, { data: trainingData, timestamp: Date.now() });
      console.log(`Cached ${trainingData.length} training data records for zone=${zone}, country=${country}`);
      
      return trainingData;
    } catch (error: any) {
      console.error('Error fetching training data:', error.message);
      // Return empty array if table doesn't exist or other error
      return [];
    }
  }

  private mapAirtableRecordToTrainingData(record: any): TrainingData {
    // Get document URL from attachment field if present
    let documentUrl: string | null = null;
    const attachments = record.fields['Filename'];
    if (Array.isArray(attachments) && attachments.length > 0) {
      documentUrl = attachments[0].url || null;
    }

    // Zone is a multi-select field in Airtable, returns as array
    const zoneField = record.fields['Zone'];
    const zones: string[] = Array.isArray(zoneField) ? zoneField : (zoneField ? [zoneField] : []);

    return {
      id: record.id,
      name: record.fields['Name'] || '',
      filename: Array.isArray(attachments) && attachments.length > 0 
        ? attachments[0].filename || '' 
        : '',
      country: record.fields['Country'] || null,
      zones: zones,
      typeOfDocument: record.fields['Type of Document'] || null,
      documentUrl: documentUrl,
      content: null, // Will be populated when document is fetched and parsed
    };
  }

  // Clear training data cache (useful for admin refresh)
  clearTrainingDataCache(): void {
    this.trainingDataCache.clear();
    console.log('Training data cache cleared');
  }

  // Bug Reports
  async createBugReport(
    bugReport: InsertBugReport,
    user: { id: string; name: string; email: string; companyId?: string | null }
  ): Promise<BugReport> {
    try {
      const fields: any = {
        'Name': bugReport.title,
        'Bug Description': bugReport.description,
        'Feature Area': bugReport.category || 'Other',
        'Status': 'New',
        'Severity': bugReport.priority || 'Medium',
        'Platform': 'Web App',
      };

      // Link to User (Reported By) if user has an ID
      if (user.id) {
        fields['Reported By'] = [user.id];
      }

      // Link to Company if user has a company
      if (user.companyId) {
        fields['Companies'] = [user.companyId];
      }

      const record = await this.base('Bug Reports').create(fields) as any;
      
      console.log(`Bug report created: ${record.id} by ${user.email}`);
      
      return this.mapAirtableRecordToBugReport(record);
    } catch (error: any) {
      console.error('Error creating bug report:', error.message);
      throw new Error(`Failed to create bug report: ${error.message}`);
    }
  }

  private mapAirtableRecordToBugReport(record: any): BugReport {
    // Get linked User ID if present
    const userLinks = record.fields['Reported By'];
    const userId = Array.isArray(userLinks) && userLinks.length > 0 ? userLinks[0] : null;

    // Get linked Company ID if present
    const companyLinks = record.fields['Companies'];
    const companyId = Array.isArray(companyLinks) && companyLinks.length > 0 ? companyLinks[0] : null;

    return {
      id: record.id,
      title: record.fields['Name'] || '',
      description: record.fields['Bug Description'] || '',
      category: record.fields['Feature Area'] || 'General',
      status: record.fields['Status'] || 'Open',
      priority: record.fields['Severity'] || 'Medium',
      submittedBy: '', // Will be resolved from linked record
      submittedByEmail: '',
      userId: userId,
      companyId: companyId,
      createdAt: record.fields['Date Reported'] ? new Date(record.fields['Date Reported']) : new Date(),
    };
  }

  // Data Collection & Trend Insights - Create record for every report generated
  async createDataCollectionInsight(data: {
    reportType: 'premeeting' | 'action';
    reportId: string;
    distributorInsights: string;
    brandInsights: string;
    accountId?: string;
    companyId?: string;
  }): Promise<{ id: string } | null> {
    try {
      // Map report type to display name
      const reportTypeDisplay = {
        'premeeting': 'Premeeting',
        'action': 'Action',
      }[data.reportType] || data.reportType;

      const fields: any = {
        'Report Type': reportTypeDisplay,
        'Report ID': data.reportId,
        'Distributor Insights': data.distributorInsights,
        'Brand Insights': data.brandInsights,
      };

      // Link to appropriate report table based on type
      if (data.reportType === 'premeeting' && data.reportId) {
        fields['Premeeting Report'] = [data.reportId];
      } else if (data.reportType === 'action' && data.reportId) {
        fields['Action Report'] = [data.reportId];
      }

      // Link to Account
      if (data.accountId) {
        fields['Account Link'] = [data.accountId];
      }

      // Link to Company if provided
      if (data.companyId) {
        fields['Company Link'] = [data.companyId];
      }

      const record = await this.base('Data Collection & Trend Insights').create(fields);
      console.log(`✅ Created Data Collection & Trend Insights record: ${(record as any).id}`);
      
      return { id: (record as any).id };
    } catch (error: any) {
      // Handle case where table doesn't exist yet
      if (error.message?.includes('Could not find table') || error.message?.includes('NOT_FOUND')) {
        console.warn('⚠️ Data Collection & Trend Insights table not found in Airtable. Skipping insight creation.');
        return null;
      }
      console.error(`❌ Failed to create Data Collection insight: ${error.message}`);
      return null;
    }
  }

  // =====================================================
  // USER LOOKUP METHODS
  // =====================================================

  async getUserById(userId: string): Promise<{ id: string; name: string | null; email: string } | null> {
    try {
      const record = await this.base('Users').find(userId) as any;
      return {
        id: record.id,
        name: record.fields['Name'] || null,
        email: record.fields['Email'] || '',
      };
    } catch (error: any) {
      if (error.statusCode === 404) {
        return null;
      }
      console.error(`Error fetching user ${userId}:`, error.message);
      return null;
    }
  }

  // =====================================================
  // INTELLIGENCE REPORT METHODS
  // Progress assessment reports for selected accounts
  // =====================================================

  async getIntelligenceReportById(reportId: string): Promise<IntelligenceReport | null> {
    try {
      const record = await this.base('Intelligence Reports').find(reportId) as any;
      return this.mapAirtableRecordToIntelligenceReport(record);
    } catch (error: any) {
      if (error.statusCode === 404 || error.message?.includes('NOT_FOUND')) {
        return null;
      }
      console.error(`Error fetching Intelligence Report ${reportId}:`, error.message);
      throw error;
    }
  }

  async getIntelligenceReportsPendingGeneration(): Promise<IntelligenceReport[]> {
    try {
      const records = await this.base('Intelligence Reports')
        .select({
          filterByFormula: '{Produce Report} = TRUE()',
          maxRecords: 10,
        })
        .firstPage();

      return records.map((record: any) => this.mapAirtableRecordToIntelligenceReport(record));
    } catch (error: any) {
      if (error.message?.includes('Could not find table') || error.message?.includes('NOT_FOUND')) {
        console.warn('⚠️ Intelligence Reports table not found in Airtable.');
        return [];
      }
      console.error('Error fetching pending Intelligence Reports:', error.message);
      return [];
    }
  }

  async updateIntelligenceReport(
    reportId: string,
    updates: {
      summary?: string;
      rawSystemData?: string;
      reportUrl?: string;
      produceReport?: boolean;
    }
  ): Promise<IntelligenceReport | null> {
    try {
      const fields: any = {};
      
      if (updates.summary !== undefined) {
        fields['Summary'] = updates.summary;
      }
      if (updates.rawSystemData !== undefined) {
        fields['Raw System Data'] = updates.rawSystemData;
      }
      if (updates.produceReport !== undefined) {
        fields['Produce Report'] = updates.produceReport;
      }

      const record = await this.base('Intelligence Reports').update(reportId, fields) as any;
      console.log(`✅ Updated Intelligence Report: ${reportId}`);
      
      return this.mapAirtableRecordToIntelligenceReport(record);
    } catch (error: any) {
      console.error(`Error updating Intelligence Report ${reportId}:`, error.message);
      throw error;
    }
  }

  async attachIntelligenceReportFile(reportId: string, fileUrl: string): Promise<void> {
    try {
      await this.base('Intelligence Reports').update(reportId, {
        'Intelligence Report': [{ url: fileUrl }] as any,
      } as any);
      console.log(`✅ Attached report file to Intelligence Report: ${reportId}`);
    } catch (error: any) {
      console.error(`Error attaching file to Intelligence Report ${reportId}:`, error.message);
      throw error;
    }
  }

  async getVisitsForAccounts(accountIds: string[]): Promise<Visit[]> {
    if (!accountIds || accountIds.length === 0) {
      return [];
    }

    try {
      const allVisits: Visit[] = [];
      
      // Fetch all reports and filter client-side by linked account IDs
      // This is more reliable than ARRAYJOIN formulas which return display names, not IDs
      console.log(`[getVisitsForAccounts] Fetching visits for ${accountIds.length} accounts`);
      
      await new Promise<void>((resolve, reject) => {
        this.base('Reports')
          .select({
            maxRecords: 500,
          })
          .eachPage(
            async (records, fetchNextPage) => {
              for (const record of records) {
                const linkedAccounts = record.fields['Account'] as string[] | undefined;
                // Check if this report is linked to any of the requested accounts
                if (linkedAccounts && accountIds.some(id => linkedAccounts.includes(id))) {
                  const visit = await this.mapAirtableRecordToVisit(record as any);
                  allVisits.push(visit);
                }
              }
              fetchNextPage();
            },
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
      });

      console.log(`[getVisitsForAccounts] Found ${allVisits.length} visits`);
      return allVisits.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error: any) {
      console.error('Error fetching visits for accounts:', error.message);
      return [];
    }
  }

  async getVisitsForUsers(userIds: string[]): Promise<Visit[]> {
    if (!userIds || userIds.length === 0) {
      return [];
    }

    try {
      const allVisits: Visit[] = [];
      
      // Fetch all reports and filter client-side by linked Sales Rep IDs
      // This is more reliable than ARRAYJOIN formulas which return display names, not IDs
      console.log(`[getVisitsForUsers] Fetching visits for ${userIds.length} users`);
      
      await new Promise<void>((resolve, reject) => {
        this.base('Reports')
          .select({
            maxRecords: 500,
          })
          .eachPage(
            async (records, fetchNextPage) => {
              for (const record of records) {
                const linkedUsers = record.fields['Sales Rep'] as string[] | undefined;
                // Check if this report is linked to any of the requested users
                if (linkedUsers && userIds.some(id => linkedUsers.includes(id))) {
                  const visit = await this.mapAirtableRecordToVisit(record as any);
                  allVisits.push(visit);
                }
              }
              fetchNextPage();
            },
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
      });

      console.log(`[getVisitsForUsers] Found ${allVisits.length} visits`);
      return allVisits.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error: any) {
      console.error('Error fetching visits for users:', error.message);
      return [];
    }
  }

  async getRecommendationsForVisits(visitIds: string[]): Promise<PitchRecommendation[]> {
    if (!visitIds || visitIds.length === 0) {
      return [];
    }

    try {
      const allRecs: PitchRecommendation[] = [];

      // Pitch recommendations are stored in visit's barscanAnalysis JSON
      // Use existing method to extract them
      for (const visitId of visitIds) {
        const recs = await this.getPitchRecommendationsByVisit(visitId);
        allRecs.push(...recs);
      }

      return allRecs;
    } catch (error: any) {
      console.error('Error fetching recommendations for visits:', error.message);
      return [];
    }
  }

  private mapAirtableRecordToIntelligenceReport(record: any): IntelligenceReport {
    const fields = record.fields;

    // Get linked company ID
    const companyLinks = fields['Companies'];
    const companyId = Array.isArray(companyLinks) && companyLinks.length > 0 ? companyLinks[0] : null;

    // Get linked user IDs
    const userLinks = fields['Users for Report'];
    const userIds = Array.isArray(userLinks) ? userLinks : [];

    // Get linked account IDs
    const accountLinks = fields['Accounts'];
    const accountIds = Array.isArray(accountLinks) ? accountLinks : [];

    // Get usage link
    const usageLinks = fields['Usage'];
    const usageId = Array.isArray(usageLinks) && usageLinks.length > 0 ? usageLinks[0] : null;

    // Get report attachment URL
    const attachments = fields['Intelligence Report'];
    const reportUrl = Array.isArray(attachments) && attachments.length > 0 ? attachments[0].url : null;

    return {
      id: record.id,
      name: fields['Name'] || '',
      companyId,
      userIds,
      accountIds,
      summary: fields['Summary'] || null,
      reportUrl,
      produced: fields['Produced'] ? new Date(fields['Produced']) : null,
      rawSystemData: fields['Raw System Data'] || null,
      produceReport: fields['Produce Report'] === true,
      usageId,
    };
  }

  // Admin Messages - fetches messages from "Messages" table in Airtable
  async getAdminMessages(options: {
    companyId?: string;
    userId?: string;
  }): Promise<AdminMessage[]> {
    try {
      const messages: AdminMessage[] = [];
      const now = new Date();

      await this.base('Messages')
        .select({
          view: 'Grid view',
          filterByFormula: `OR({Target Type} = 'all', {Target Type} = '')`,
        })
        .eachPage((records, fetchNextPage) => {
          for (const record of records) {
            const fields = record.fields as any;
            
            // Check if message has expired
            const expiresAt = fields['Expires At'] ? new Date(fields['Expires At']) : null;
            if (expiresAt && expiresAt < now) {
              continue; // Skip expired messages
            }

            // Check target type and filter accordingly
            const targetType = (fields['Target Type'] || 'all').toLowerCase();
            
            // Get linked company/user IDs
            const targetCompanyLinks = fields['Target Company'];
            const targetCompanyId = Array.isArray(targetCompanyLinks) && targetCompanyLinks.length > 0 
              ? targetCompanyLinks[0] : null;
            const targetUserLinks = fields['Target User'];
            const targetUserId = Array.isArray(targetUserLinks) && targetUserLinks.length > 0 
              ? targetUserLinks[0] : null;

            // Filter based on target type
            if (targetType === 'company' && options.companyId) {
              if (targetCompanyId !== options.companyId) {
                continue; // Skip if not targeted at this company
              }
            } else if (targetType === 'user' && options.userId) {
              if (targetUserId !== options.userId) {
                continue; // Skip if not targeted at this user
              }
            } else if (targetType !== 'all' && targetType !== '') {
              // For company/user targeted messages without matching IDs, skip
              if (targetType === 'company' && !options.companyId) continue;
              if (targetType === 'user' && !options.userId) continue;
            }

            const message: AdminMessage = {
              id: record.id,
              title: fields['Title'] || 'Message',
              content: fields['Content'] || '',
              linkUrl: fields['Link URL'] || null,
              linkText: fields['Link Text'] || null,
              priority: (fields['Priority'] || 'normal').toLowerCase() as 'low' | 'normal' | 'high',
              targetType: targetType as 'all' | 'company' | 'user',
              targetCompanyId,
              targetUserId,
              expiresAt,
              createdAt: fields['Created'] ? new Date(fields['Created']) : new Date(),
            };

            messages.push(message);
          }
          fetchNextPage();
        });

      // Sort by priority (high first) then by date (newest first)
      const priorityOrder = { high: 0, normal: 1, low: 2 };
      messages.sort((a, b) => {
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return b.createdAt.getTime() - a.createdAt.getTime();
      });

      return messages;
    } catch (error: any) {
      // Table might not exist yet - return empty array
      if (error.message?.includes('Could not find table') || error.statusCode === 404) {
        console.log('Messages table not found in Airtable - admin messages feature not configured');
        return [];
      }
      console.error('Error fetching admin messages:', error.message);
      return [];
    }
  }

  // User Messages - fetch messages sent BY a specific user (outbox)
  async getUserMessages(userId: string): Promise<UserMessage[]> {
    try {
      const messages: UserMessage[] = [];

      await this.base('User Messages')
        .select({
          view: 'Grid view',
          filterByFormula: `FIND("${userId}", ARRAYJOIN({User}))`,
          sort: [{ field: 'Created', direction: 'desc' }],
        })
        .eachPage((records, fetchNextPage) => {
          for (const record of records) {
            const fields = record.fields as any;
            
            const userLinks = fields['User'];
            const msgUserId = Array.isArray(userLinks) && userLinks.length > 0 ? userLinks[0] : null;
            
            const companyLinks = fields['Company'];
            const companyId = Array.isArray(companyLinks) && companyLinks.length > 0 ? companyLinks[0] : null;

            // Get target user info
            const targetUserLinks = fields['Target User'];
            const targetUserId = Array.isArray(targetUserLinks) && targetUserLinks.length > 0 ? targetUserLinks[0] : null;

            const message: UserMessage = {
              id: record.id,
              content: fields['Message'] || '',
              userId: msgUserId || userId,
              userName: fields['User Name'] || null,
              companyId,
              companyName: fields['Company Name'] || null,
              targetUserId,
              targetUserName: fields['Target User Name'] || null,
              createdAt: fields['Created'] ? new Date(fields['Created']) : new Date(),
              isRead: fields['Read'] === true,
            };

            messages.push(message);
          }
          fetchNextPage();
        });

      return messages;
    } catch (error: any) {
      if (error.message?.includes('Could not find table') || error.statusCode === 404) {
        console.log('User Messages table not found in Airtable - user messaging feature not configured');
        return [];
      }
      console.error('Error fetching user messages:', error.message);
      return [];
    }
  }

  // User Messages - fetch messages sent TO a specific user (inbox/notifications)
  // Airtable schema: Message (long text), Title (single line), Users (linked to Users table - target recipient),
  // User Name (single line - sender name), Company (linked), Read (checkbox), Created (date)
  async getMessagesForUser(userId: string, companyId: string): Promise<UserMessage[]> {
    // SECURITY: Both userId and companyId are REQUIRED for multi-tenant data isolation
    // Throw errors to surface misconfigurations rather than silently returning empty
    if (!companyId) {
      const error = new Error('SECURITY: companyId is required for getMessagesForUser - multi-tenant isolation violation');
      console.error(`[User Messages]`, error.message);
      throw error;
    }
    if (!userId) {
      const error = new Error('SECURITY: userId is required for getMessagesForUser');
      console.error(`[User Messages]`, error.message);
      throw error;
    }
    
    try {
      const messages: UserMessage[] = [];
      console.log(`[User Messages] Fetching messages for user: ${userId}, company: ${companyId}`);

      // SECURITY: Strict validation of Airtable record ID format
      // Airtable record IDs are system-generated: exactly "rec" + 14 alphanumeric chars (17 total)
      // Reject any ID that doesn't match this format to prevent injection of metacharacters
      const validateAirtableId = (value: string, fieldName: string): string => {
        if (!value || typeof value !== 'string') {
          throw new Error(`SECURITY: ${fieldName} is required`);
        }
        // Strict validation: Airtable IDs are exactly "rec" + 14 alphanumeric chars
        // This prevents injection of { } , " and other metacharacters
        if (!/^rec[a-zA-Z0-9]{10,20}$/.test(value)) {
          console.error(`[User Messages] SECURITY: Invalid ${fieldName} format: ${value}`);
          throw new Error(`SECURITY: Invalid ${fieldName} format - must be valid Airtable record ID`);
        }
        return value;
      };
      
      const safeUserId = validateAirtableId(userId, 'userId');
      const safeCompanyId = validateAirtableId(companyId, 'companyId');

      // SECURITY STRATEGY:
      // 1. Query-level filter reduces data transfer but cannot guarantee exact matching
      //    due to Airtable's ARRAYJOIN truncation at 100k chars and substring matching
      // 2. PRIMARY SECURITY: In-code loop validation below performs EXACT match verification
      //    for both userId and companyId on each record before including it in results
      // 3. This two-layer approach ensures security even if Airtable filter has edge cases
      //
      // The query filter acts as a performance optimization to reduce unnecessary data transfer,
      // while the in-code validation is the authoritative security gate that performs exact matching.
      const filterFormula = `AND(LEN(ARRAYJOIN({Company})) > 0, FIND("${safeCompanyId}", ARRAYJOIN({Company})), FIND("${safeUserId}", ARRAYJOIN({Users})))`;
      console.log(`[User Messages] Using filter formula: ${filterFormula}`);
      
      await this.base('User Messages')
        .select({
          view: 'Grid view',
          filterByFormula: filterFormula,
          sort: [{ field: 'Created', direction: 'desc' }],
        })
        .eachPage((records, fetchNextPage) => {
          console.log(`[User Messages] Found ${records.length} filtered records matching user and company`);
          
          for (const record of records) {
            const fields = record.fields as any;
            
            // Target user (recipient) - this is the linked Users field
            const userLinks = fields['Users'];
            const linkedUserIds = Array.isArray(userLinks) ? userLinks : [];
            
            // Log the first record's structure for debugging
            if (messages.length === 0 && records.length > 0) {
              console.log(`[User Messages] Sample record fields:`, Object.keys(fields));
              console.log(`[User Messages] Users field value:`, userLinks);
              console.log(`[User Messages] Looking for userId:`, userId);
            }
            
            // Check if this message is for the current user
            // Airtable linked records store the record IDs directly
            if (!linkedUserIds.includes(userId)) {
              continue; // Skip messages not for this user
            }
            
            // Company link - REQUIRED for multi-tenant data isolation
            const companyLinks = fields['Company'];
            const msgCompanyId = Array.isArray(companyLinks) && companyLinks.length > 0 ? companyLinks[0] : null;
            
            // SECURITY: Strictly enforce company matching for multi-tenant isolation
            // Only allow messages that explicitly belong to the user's company
            // Reject messages with no company (msgCompanyId null) or mismatched company
            if (!msgCompanyId || msgCompanyId !== companyId) {
              if (!msgCompanyId) {
                console.log(`[User Messages] Skipping message ${record.id} - no company assigned`);
              } else {
                console.log(`[User Messages] Skipping message - company mismatch: ${msgCompanyId} !== ${companyId}`);
              }
              continue; // Skip messages from other companies or with no company
            }

            const message: UserMessage = {
              id: record.id,
              content: fields['Message'] || '',
              userId: '', // Sender ID not stored separately - admin sent via Softr
              userName: fields['Title'] || fields['User Name'] || 'Admin', // Title field is the message title
              companyId: msgCompanyId,
              companyName: null, // Not stored separately
              targetUserId: userId,
              targetUserName: null,
              createdAt: fields['Created'] ? new Date(fields['Created']) : new Date(),
              isRead: fields['Read'] === true,
            };

            messages.push(message);
          }
          fetchNextPage();
        });

      return messages;
    } catch (error: any) {
      if (error.message?.includes('Could not find table') || error.statusCode === 404) {
        console.log('User Messages table not found in Airtable - user messaging feature not configured');
        return [];
      }
      console.error('Error fetching messages for user:', error.message);
      return [];
    }
  }

  // Create a new user message in Airtable
  async createUserMessage(message: InsertUserMessage): Promise<UserMessage> {
    try {
      const fields: any = {
        'Message': message.content,
        'User Name': message.userName || '',
        'Company Name': message.companyName || '',
      };

      // Link to User record if we have userId
      if (message.userId) {
        fields['User'] = [message.userId];
      }

      // Link to Company record if we have companyId
      if (message.companyId) {
        fields['Company'] = [message.companyId];
      }

      // Link to Target User if specified
      if (message.targetUserId) {
        fields['Target User'] = [message.targetUserId];
        fields['Target User Name'] = message.targetUserName || '';
      }

      const record = await this.base('User Messages').create(fields) as any;

      return {
        id: record.id,
        content: message.content,
        userId: message.userId,
        userName: message.userName,
        companyId: message.companyId,
        companyName: message.companyName,
        targetUserId: message.targetUserId || null,
        targetUserName: message.targetUserName || null,
        createdAt: new Date(),
        isRead: false,
      };
    } catch (error: any) {
      console.error('Error creating user message:', error.message);
      throw new Error('Failed to send message');
    }
  }

  // Get teammates (users in the same company) for messaging
  async getTeammates(companyId: string, excludeUserId?: string): Promise<Teammate[]> {
    try {
      const teammates: Teammate[] = [];

      await this.base('Users')
        .select({
          view: 'Grid view',
          filterByFormula: `FIND("${companyId}", ARRAYJOIN({Company}))`,
        })
        .eachPage((records, fetchNextPage) => {
          for (const record of records) {
            // Skip the current user if excludeUserId is provided
            if (excludeUserId && record.id === excludeUserId) {
              continue;
            }

            const fields = record.fields as any;
            teammates.push({
              id: record.id,
              name: fields['Name'] || fields['Email'] || 'Unknown',
              email: fields['Email'] || '',
            });
          }
          fetchNextPage();
        });

      // Sort alphabetically by name
      teammates.sort((a, b) => a.name.localeCompare(b.name));

      return teammates;
    } catch (error: any) {
      console.error('Error fetching teammates:', error.message);
      return [];
    }
  }

  // =====================================================
  // DOCUMENT INTELLIGENCE METHODS
  // For pre-analyzing documents marked with "Add to Analysis"
  // =====================================================

  async getAllBrands(): Promise<Brand[]> {
    const brands: Brand[] = [];
    
    await this.base('Brands')
      .select({ view: 'Grid view' })
      .eachPage((records, fetchNextPage) => {
        for (const record of records) {
          const fields = record.fields as any;
          
          const brandTrainingDocs = Array.isArray(fields['Brand Training Docs'])
            ? fields['Brand Training Docs'].map((att: any) => ({ url: att.url, filename: att.filename }))
            : null;
          const zonePromotions = Array.isArray(fields['Zone Promotions'])
            ? fields['Zone Promotions'].map((att: any) => ({ url: att.url, filename: att.filename }))
            : null;
            
          brands.push({
            id: record.id,
            name: fields['Name'] || 'Unknown Brand',
            active: fields['Active'] !== false,
            category: fields['Category'] || null,
            zone: Array.isArray(fields['Zone']) ? fields['Zone'] : [],
            paidIntensity: fields['Paid Intensity'] || 0,
            brandTrainingDocs,
            zonePromotions,
            companies: Array.isArray(fields['Companies']) ? fields['Companies'] : [],
            users: Array.isArray(fields['Users']) ? fields['Users'] : null,
            reports: Array.isArray(fields['Reports']) ? fields['Reports'] : null,
            website: fields['Website'] || null,
            instagram: fields['Instagram'] || null,
          });
        }
        fetchNextPage();
      });
    
    return brands;
  }

  async getCompanyDocumentsForAnalysis(): Promise<(CompanyDocument & { addToAnalysis?: boolean })[]> {
    const documents: (CompanyDocument & { addToAnalysis?: boolean })[] = [];
    
    console.log('[DocIntel] Fetching company documents with "Add to Analysis" checked...');
    
    await this.base('Company Documents')
      .select({
        view: 'Grid view',
        filterByFormula: '{Add to Analysis} = TRUE()',
      })
      .eachPage((records, fetchNextPage) => {
        for (const record of records) {
          const doc = this.mapAirtableRecordToCompanyDocument(record);
          documents.push({
            ...doc,
            addToAnalysis: true,
          });
        }
        fetchNextPage();
      });
    
    console.log(`[DocIntel] Found ${documents.length} company documents marked for analysis`);
    return documents;
  }

  async getBrandDocumentsForAnalysis(): Promise<(BrandDocument & { addToAnalysis?: boolean })[]> {
    const documents: (BrandDocument & { addToAnalysis?: boolean })[] = [];
    
    console.log('[DocIntel] Fetching brand documents with "Add to Analysis" checked...');
    
    await this.base('Brand Documents')
      .select({
        view: 'Grid view',
        filterByFormula: '{Add to Analysis} = TRUE()',
      })
      .eachPage((records, fetchNextPage) => {
        for (const record of records) {
          const doc = this.mapAirtableRecordToBrandDocument(record);
          documents.push({
            ...doc,
            addToAnalysis: true,
          });
        }
        fetchNextPage();
      });
    
    console.log(`[DocIntel] Found ${documents.length} brand documents marked for analysis`);
    return documents;
  }

  async updateCompanyDocumentIntelligence(
    documentId: string, 
    data: { analyzedIntelligence: string; analysisDate: Date; addToAnalysis: boolean }
  ): Promise<void> {
    try {
      // Airtable date fields expect YYYY-MM-DD format
      const dateStr = data.analysisDate.toISOString().split('T')[0];
      const fields: any = {
        'Analyzed Intelligence': data.analyzedIntelligence,
        'Analysis Date': dateStr,
        'Add to Analysis': data.addToAnalysis,
      };

      await this.base('Company Documents').update(documentId, fields);
      console.log(`[DocIntel] Updated company document ${documentId} with intelligence`);
    } catch (error: any) {
      console.error(`[DocIntel] Error updating company document ${documentId}:`, error.message);
      throw error;
    }
  }

  async updateBrandDocumentIntelligence(
    documentId: string, 
    data: { analyzedIntelligence: string; analysisDate: Date; addToAnalysis: boolean }
  ): Promise<void> {
    try {
      // Airtable date fields expect YYYY-MM-DD format
      const dateStr = data.analysisDate.toISOString().split('T')[0];
      const fields: any = {
        'Analyzed Intelligence': data.analyzedIntelligence,
        'Analysis Date': dateStr,
        'Add to Analysis': data.addToAnalysis,
      };

      await this.base('Brand Documents').update(documentId, fields);
      console.log(`[DocIntel] Updated brand document ${documentId} with intelligence`);
    } catch (error: any) {
      console.error(`[DocIntel] Error updating brand document ${documentId}:`, error.message);
      throw error;
    }
  }

  async getCompanyDocumentsWithIntelligence(companyId: string): Promise<(CompanyDocument & { analyzedIntelligence?: string | null })[]> {
    const documents: (CompanyDocument & { analyzedIntelligence?: string | null })[] = [];
    
    await this.base('Company Documents')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        for (const record of records) {
          const fields = record.fields as any;
          const companyIds = fields['Companies'] || fields['Company'];
          const docCompanyId = (Array.isArray(companyIds) && companyIds.length > 0) ? companyIds[0] : null;
          
          if (docCompanyId === companyId && fields['Analyzed Intelligence']) {
            const doc = this.mapAirtableRecordToCompanyDocument(record);
            documents.push({
              ...doc,
              analyzedIntelligence: fields['Analyzed Intelligence'] || null,
            });
          }
        }
        fetchNextPage();
      });
    
    return documents;
  }

  async getBrandDocumentsWithIntelligence(brandIds: string[]): Promise<(BrandDocument & { analyzedIntelligence?: string | null })[]> {
    const documents: (BrandDocument & { analyzedIntelligence?: string | null })[] = [];
    const brandIdSet = new Set(brandIds);
    
    await this.base('Brand Documents')
      .select({
        view: 'Grid view',
      })
      .eachPage((records, fetchNextPage) => {
        for (const record of records) {
          const fields = record.fields as any;
          const docBrandIds = fields['Brands'];
          const docBrandId = (Array.isArray(docBrandIds) && docBrandIds.length > 0) ? docBrandIds[0] : '';
          
          if (brandIdSet.has(docBrandId) && fields['Analyzed Intelligence']) {
            const doc = this.mapAirtableRecordToBrandDocument(record);
            documents.push({
              ...doc,
              analyzedIntelligence: fields['Analyzed Intelligence'] || null,
            });
          }
        }
        fetchNextPage();
      });
    
    return documents;
  }
}

export const storage = new AirtableStorage();
