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
  type BrandDocument,
  type BrandFeedbackRecord,
  type TrainingData,
  type Company,
  type PreferredBrandSetting,
  type Incentive,
  type BrandPriority,
  type AdminMessage,
  type UserMessage,
  type InsertUserMessage,
  type Teammate,
  type BrandIntelligence,
  type InsertBrandIntelligence,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Accounts
  getAccounts(companyId?: string): Promise<Account[]>;
  getAccount(id: string): Promise<Account | undefined>;
  getAccountByPlaceId(placeId: string): Promise<Account | undefined>; // For duplicate prevention
  createAccount(account: InsertAccount): Promise<Account>;
  updateAccount(id: string, updates: Partial<Omit<Account, 'id'>>): Promise<void>;
  updateAccountLastVisit(id: string): Promise<void>;
  updateAccountMedia(id: string, mediaUrls: string[]): Promise<void>; // For media uploads
  updateAccountSocialIntelligence(id: string, socialData: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    twitter?: string;
    youtube?: string;
    yelp?: string;
    socialIntelligence?: string;
  }): Promise<void>; // For social intelligence data

  // Company Documents
  getCompanyDocuments(companyId?: string, includeSecret?: boolean): Promise<CompanyDocument[]>;
  getCompanyDocument(id: string): Promise<CompanyDocument | undefined>;
  getCompanyDocumentsByCategory(category: string, companyId?: string, includeSecret?: boolean): Promise<CompanyDocument[]>;
  createCompanyDocument(doc: InsertCompanyDocument): Promise<CompanyDocument>;
  deleteCompanyDocument(id: string): Promise<void>;

  // Visits
  getVisits(): Promise<Visit[]>;
  getVisitsByAccount(accountId: string): Promise<Visit[]>;
  getVisit(id: string): Promise<Visit | undefined>;
  createVisit(visit: InsertVisit, userId?: string, companyId?: string): Promise<Visit>;
  deleteVisit(id: string): Promise<void>;

  // Pitch Recommendations
  getPitchRecommendationsByVisit(visitId: string): Promise<PitchRecommendation[]>;
  createPitchRecommendation(recommendation: InsertPitchRecommendation): Promise<PitchRecommendation>;

  // Pour Cost Analysis
  getPourCostAnalysisByVisit(visitId: string): Promise<PourCostAnalysis[]>;
  createPourCostAnalysis(analysis: InsertPourCostAnalysis): Promise<PourCostAnalysis>;

  // Brands
  getBrandsByCompany(companyId: string, zone?: string): Promise<Brand[]>;
  getAllBrandsByCompany(companyId: string, zone?: string): Promise<Brand[]>;
  
  // Brand Documents
  getBrandDocumentsForBrands(brandIds: string[]): Promise<Map<string, BrandDocument[]>>;
  
  // Brand Feedback Bank
  createBrandFeedbackRecord(record: Omit<BrandFeedbackRecord, 'id'>): Promise<BrandFeedbackRecord>;

  // Action Items
  getActionItemsByUser(userId: string): Promise<ActionItem[]>;
  getActionItemsByVisit(visitId: string): Promise<ActionItem[]>;
  createActionItem(item: InsertActionItem): Promise<ActionItem>;
  updateActionItem(id: string, updates: Partial<Omit<ActionItem, 'id'>>): Promise<void>;
  
  // Visit Updates
  updateVisitMeetingNotes(visitId: string, meetingNotes: string): Promise<void>;
  updateVisitActionReport(visitId: string, actionReport: string): Promise<void>;
  updateVisitBarscanAnalysis(visitId: string, barscanAnalysis: string, reportContent?: string): Promise<void>;
  completeVisit(visitId: string): Promise<void>; // Mark visit as completed (locked)
  
  // Report Document Attachments
  attachInitialReportToVisit(visitId: string, reportUrl: string): Promise<void>;
  attachPremeetingReportToVisit(visitId: string, reportUrl: string, reportContent: string): Promise<void>;
  attachActionReportToVisit(visitId: string, reportUrl: string, reportContent: string): Promise<void>;
  attachActionReportToActionItem(actionItemId: string, reportUrl: string, reportContent: string): Promise<void>;
  attachUploadedContentToVisit(visitId: string, menuUrls: string[]): Promise<void>;
  
  // Training Data (Crunch Training Data from Airtable)
  getTrainingData(zone?: string, country?: string): Promise<TrainingData[]>;
  
  // Companies & Preferred Brand Mode
  getCompanyById(companyId: string): Promise<Company | null>;
  getPreferredBrandSettings(companyId: string): Promise<PreferredBrandSetting[]>;
  
  // Incentives
  getIncentives(options: {
    companyId: string;
    companyName?: string | null;
    territory?: string | null;
    userId?: string | null;
    visibilityMode?: string;
    companyBrandIds?: string[];
  }): Promise<Incentive[]>;
  
  // Brand Priority Scoring
  computeBrandPriorities(options: {
    companyId: string;
    zone?: string | null;
    userId?: string | null;
  }): Promise<BrandPriority[]>;
  
  // Workflow Documents
  getWorkflowDocuments(options: {
    companyBrandIds: string[];
    territory?: string | null;
    relevantBrandIds?: string[];
  }): Promise<{
    preMeetingDocuments: BrandDocument[];
    pitchDocuments: BrandDocument[];
    followUpDocuments: BrandDocument[];
  }>;
  
  // Incentive Documents
  getIncentiveDocuments(incentiveId: string): Promise<BrandDocument[]>;
  
  // Admin Messages
  getAdminMessages(options: {
    companyId?: string;
    userId?: string;
  }): Promise<AdminMessage[]>;
  
  // User Messages (two-way chat)
  getUserMessages(userId: string): Promise<UserMessage[]>;
  getMessagesForUser(userId: string, companyId: string): Promise<UserMessage[]>; // Messages sent TO the user (inbox), requires companyId for multi-tenant isolation
  createUserMessage(message: InsertUserMessage): Promise<UserMessage>;
  
  // Teammates (users in same company for messaging)
  getTeammates(companyId: string, excludeUserId?: string): Promise<Teammate[]>;
  
  // Brand Intelligence - pre-analyzed brand knowledge for AI reports
  getBrandIntelligence(brandId: string, companyId: string): Promise<BrandIntelligence | null>;
  getBrandIntelligenceForCompany(companyId: string): Promise<BrandIntelligence[]>;
  saveBrandIntelligence(intelligence: InsertBrandIntelligence): Promise<BrandIntelligence>;
  updateBrandIntelligence(id: string, intelligence: Partial<InsertBrandIntelligence>): Promise<BrandIntelligence>;
}

export class MemStorage implements IStorage {
  private accounts: Map<string, Account>;
  private companyDocuments: Map<string, CompanyDocument>;
  private visits: Map<string, Visit>;
  private pitchRecommendations: Map<string, PitchRecommendation>;
  private pourCostAnalyses: Map<string, PourCostAnalysis>;
  private actionItems: Map<string, ActionItem>;

  constructor() {
    this.accounts = new Map();
    this.companyDocuments = new Map();
    this.visits = new Map();
    this.pitchRecommendations = new Map();
    this.pourCostAnalyses = new Map();
    this.actionItems = new Map();
  }

  async getAccounts(companyId?: string): Promise<Account[]> {
    let accounts = Array.from(this.accounts.values());
    
    // Filter by companyId if provided
    if (companyId) {
      accounts = accounts.filter(a => a.companyId === companyId);
    }
    
    return accounts.sort((a, b) => {
      if (!a.lastVisit) return 1;
      if (!b.lastVisit) return -1;
      return new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime();
    });
  }

  async getAccount(id: string): Promise<Account | undefined> {
    return this.accounts.get(id);
  }

  async getAccountByPlaceId(placeId: string): Promise<Account | undefined> {
    const accounts = Array.from(this.accounts.values());
    for (const account of accounts) {
      if (account.googlePlaceId === placeId) {
        return account;
      }
    }
    return undefined;
  }

  async createAccount(insertAccount: InsertAccount): Promise<Account> {
    const id = randomUUID();
    const now = new Date();
    const account: Account = { 
      id, 
      name: insertAccount.name,
      type: insertAccount.type,
      lastVisit: null,
      createdAt: now,
      updatedAt: now,
      website: insertAccount.website || null,
      instagram: insertAccount.instagram || null,
      facebook: insertAccount.facebook || null,
      zone: insertAccount.zone || null,
      companyId: insertAccount.companyId || null,
      userId: insertAccount.userId || null,
      // Google Places API Data
      googlePlaceId: insertAccount.googlePlaceId || null,
      googleMapsUrl: insertAccount.googleMapsUrl || null,
      formattedAddress: insertAccount.formattedAddress || null,
      streetAddress: insertAccount.streetAddress || null,
      city: insertAccount.city || null,
      state: insertAccount.state || null,
      zipCode: insertAccount.zipCode || null,
      country: insertAccount.country || null,
      latitude: insertAccount.latitude || null,
      longitude: insertAccount.longitude || null,
      phone: insertAccount.phone || null,
      businessHours: insertAccount.businessHours || null,
      googleRating: insertAccount.googleRating || null,
      googleReviewCount: insertAccount.googleReviewCount || null,
      priceLevel: insertAccount.priceLevel || null,
      businessStatus: insertAccount.businessStatus || null,
      googleTypes: insertAccount.googleTypes || null,
      googlePhotos: insertAccount.googlePhotos || null,
      mediaUrls: insertAccount.mediaUrls || null,
      // Social Media Intelligence
      tiktok: insertAccount.tiktok || null,
      twitter: insertAccount.twitter || null,
      youtube: insertAccount.youtube || null,
      yelp: insertAccount.yelp || null,
      socialIntelligence: insertAccount.socialIntelligence || null,
      socialScrapedAt: insertAccount.socialScrapedAt || null,
    };
    this.accounts.set(id, account);
    return account;
  }

  async updateAccount(id: string, updates: Partial<Omit<Account, 'id'>>): Promise<void> {
    const account = this.accounts.get(id);
    if (account) {
      const updatedAccount = { ...account, ...updates };
      this.accounts.set(id, updatedAccount);
    }
  }

  async updateAccountLastVisit(id: string): Promise<void> {
    const account = this.accounts.get(id);
    if (account) {
      account.lastVisit = new Date();
      this.accounts.set(id, account);
    }
  }

  async updateAccountMedia(id: string, mediaUrls: string[]): Promise<void> {
    const account = this.accounts.get(id);
    if (account) {
      account.mediaUrls = JSON.stringify(mediaUrls);
      this.accounts.set(id, account);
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
    const account = this.accounts.get(id);
    if (account) {
      if (socialData.instagram !== undefined) account.instagram = socialData.instagram;
      if (socialData.facebook !== undefined) account.facebook = socialData.facebook;
      if (socialData.tiktok !== undefined) account.tiktok = socialData.tiktok;
      if (socialData.twitter !== undefined) account.twitter = socialData.twitter;
      if (socialData.youtube !== undefined) account.youtube = socialData.youtube;
      if (socialData.yelp !== undefined) account.yelp = socialData.yelp;
      if (socialData.socialIntelligence !== undefined) account.socialIntelligence = socialData.socialIntelligence;
      account.socialScrapedAt = new Date();
      this.accounts.set(id, account);
    }
  }

  async getCompanyDocuments(companyId?: string, includeSecret: boolean = false): Promise<CompanyDocument[]> {
    let docs = Array.from(this.companyDocuments.values());
    if (companyId) {
      docs = docs.filter(doc => doc.companyId === companyId);
    }
    if (!includeSecret) {
      docs = docs.filter(doc => doc.isSecret !== 1);
    }
    return docs.sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }

  async getCompanyDocument(id: string): Promise<CompanyDocument | undefined> {
    return this.companyDocuments.get(id);
  }

  async getCompanyDocumentsByCategory(category: string, companyId?: string, includeSecret: boolean = false): Promise<CompanyDocument[]> {
    const allDocs = await this.getCompanyDocuments(companyId, includeSecret);
    return allDocs.filter((doc) => doc.category === category);
  }

  async createCompanyDocument(insertDoc: InsertCompanyDocument): Promise<CompanyDocument> {
    const id = randomUUID();
    const doc: CompanyDocument = { 
      ...insertDoc,
      companyId: insertDoc.companyId ?? null,
      id, 
      uploadedAt: new Date(),
      isSecret: 0,
      visibleToReps: insertDoc.visibleToReps ?? 0,
      documentUrl: null,
    };
    this.companyDocuments.set(id, doc);
    return doc;
  }

  async deleteCompanyDocument(id: string): Promise<void> {
    this.companyDocuments.delete(id);
  }

  async getVisits(): Promise<Visit[]> {
    return Array.from(this.visits.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getVisitsByAccount(accountId: string): Promise<Visit[]> {
    return Array.from(this.visits.values())
      .filter((visit) => visit.accountId === accountId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getVisit(id: string): Promise<Visit | undefined> {
    return this.visits.get(id);
  }

  async createVisit(insertVisit: InsertVisit, userId?: string, companyId?: string): Promise<Visit> {
    // Note: userId and companyId are accepted for interface compatibility
    const id = randomUUID();
    const visit: Visit = { 
      ...insertVisit, 
      id, 
      createdAt: new Date(),
      updatedAt: null,
      companyId: companyId ?? insertVisit.companyId ?? null,
      userId: userId ?? insertVisit.userId ?? null,
      foodMenuFilename: insertVisit.foodMenuFilename ?? null,
      cocktailMenuFilename: insertVisit.cocktailMenuFilename ?? null,
      additionalDocsFilename: insertVisit.additionalDocsFilename ?? null,
      pitchSummary: insertVisit.pitchSummary ?? null,
      barscanAnalysis: insertVisit.barscanAnalysis ?? null,
      meetingNotes: insertVisit.meetingNotes ?? null,
      actionReport: insertVisit.actionReport ?? null,
      isCompleted: insertVisit.isCompleted ?? 0,
      menuUrls: insertVisit.menuUrls ?? null,
    };
    this.visits.set(id, visit);
    return visit;
  }

  async deleteVisit(id: string): Promise<void> {
    // Delete related action items
    for (const [itemId, item] of Array.from(this.actionItems.entries())) {
      if (item.visitId === id) {
        this.actionItems.delete(itemId);
      }
    }
    // Delete related pitch recommendations
    for (const [recId, rec] of Array.from(this.pitchRecommendations.entries())) {
      if (rec.visitId === id) {
        this.pitchRecommendations.delete(recId);
      }
    }
    // Delete related pour cost analyses
    for (const [analysisId, analysis] of Array.from(this.pourCostAnalyses.entries())) {
      if (analysis.visitId === id) {
        this.pourCostAnalyses.delete(analysisId);
      }
    }
    // Delete the visit itself
    this.visits.delete(id);
  }

  async getPitchRecommendationsByVisit(visitId: string): Promise<PitchRecommendation[]> {
    return Array.from(this.pitchRecommendations.values()).filter(
      (rec) => rec.visitId === visitId
    );
  }

  async createPitchRecommendation(insertRec: InsertPitchRecommendation): Promise<PitchRecommendation> {
    const id = randomUUID();
    const recommendation: PitchRecommendation = { 
      ...insertRec, 
      id,
      insights: insertRec.insights ?? null,
    };
    this.pitchRecommendations.set(id, recommendation);
    return recommendation;
  }

  async getPourCostAnalysisByVisit(visitId: string): Promise<PourCostAnalysis[]> {
    return Array.from(this.pourCostAnalyses.values()).filter(
      (analysis) => analysis.visitId === visitId
    );
  }

  async createPourCostAnalysis(insertAnalysis: InsertPourCostAnalysis): Promise<PourCostAnalysis> {
    const id = randomUUID();
    const analysis: PourCostAnalysis = { ...insertAnalysis, id };
    this.pourCostAnalyses.set(id, analysis);
    return analysis;
  }

  async getBrandsByCompany(companyId: string, zone?: string): Promise<Brand[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async getAllBrandsByCompany(companyId: string, zone?: string): Promise<Brand[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async getBrandDocumentsForBrands(brandIds: string[]): Promise<Map<string, BrandDocument[]>> {
    // MemStorage stub - real implementation in AirtableStorage
    const result = new Map<string, BrandDocument[]>();
    for (const id of brandIds) {
      result.set(id, []);
    }
    return result;
  }
  
  async createBrandFeedbackRecord(record: Omit<BrandFeedbackRecord, 'id'>): Promise<BrandFeedbackRecord> {
    // MemStorage stub - real implementation in AirtableStorage
    const id = randomUUID();
    return { ...record, id };
  }

  async getActionItemsByUser(userId: string): Promise<ActionItem[]> {
    return Array.from(this.actionItems.values())
      .filter(item => item.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getActionItemsByVisit(visitId: string): Promise<ActionItem[]> {
    return Array.from(this.actionItems.values())
      .filter(item => item.visitId === visitId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createActionItem(insertItem: InsertActionItem): Promise<ActionItem> {
    const id = randomUUID();
    const item: ActionItem = {
      ...insertItem,
      id,
      createdAt: new Date(),
      userId: insertItem.userId ?? null,
      companyId: insertItem.companyId ?? null,
      name: insertItem.name ?? null,
      dueDate: insertItem.dueDate ?? null,
      status: insertItem.status ?? 'open',
    };
    this.actionItems.set(id, item);
    return item;
  }

  async updateActionItem(id: string, updates: Partial<Omit<ActionItem, 'id'>>): Promise<void> {
    const item = this.actionItems.get(id);
    if (item) {
      const updatedItem = { ...item, ...updates };
      this.actionItems.set(id, updatedItem);
    }
  }

  async updateVisitMeetingNotes(visitId: string, meetingNotes: string): Promise<void> {
    const visit = this.visits.get(visitId);
    if (visit) {
      visit.meetingNotes = meetingNotes;
      this.visits.set(visitId, visit);
    }
  }

  async updateVisitActionReport(visitId: string, actionReport: string): Promise<void> {
    const visit = this.visits.get(visitId);
    if (visit) {
      visit.actionReport = actionReport;
      this.visits.set(visitId, visit);
    }
  }

  async updateVisitBarscanAnalysis(visitId: string, barscanAnalysis: string, reportContent?: string): Promise<void> {
    const visit = this.visits.get(visitId);
    if (visit) {
      visit.barscanAnalysis = barscanAnalysis;
      // reportContent is stored in Airtable only (not in memory)
      this.visits.set(visitId, visit);
    }
  }

  async completeVisit(visitId: string): Promise<void> {
    const visit = this.visits.get(visitId);
    if (visit) {
      visit.isCompleted = 1;
      this.visits.set(visitId, visit);
    }
  }

  async attachInitialReportToVisit(visitId: string, reportUrl: string): Promise<void> {
    console.log(`MemStorage: attachInitialReportToVisit called for ${visitId} (no-op)`);
  }

  async attachPremeetingReportToVisit(visitId: string, reportUrl: string, reportContent: string): Promise<void> {
    console.log(`MemStorage: attachPremeetingReportToVisit called for ${visitId} (no-op)`);
  }

  async attachActionReportToVisit(visitId: string, reportUrl: string, reportContent: string): Promise<void> {
    console.log(`MemStorage: attachActionReportToVisit called for ${visitId} (no-op)`);
  }

  async attachActionReportToActionItem(actionItemId: string, reportUrl: string, reportContent: string): Promise<void> {
    console.log(`MemStorage: attachActionReportToActionItem called for ${actionItemId} (no-op)`);
  }
  
  async attachUploadedContentToVisit(visitId: string, menuUrls: string[]): Promise<void> {
    console.log(`MemStorage: attachUploadedContentToVisit called for ${visitId} with ${menuUrls.length} URLs (no-op)`);
  }

  async getTrainingData(zone?: string, country?: string): Promise<TrainingData[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async getCompanyById(companyId: string): Promise<Company | null> {
    // MemStorage stub - real implementation in AirtableStorage
    return null;
  }
  
  async getPreferredBrandSettings(companyId: string): Promise<PreferredBrandSetting[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async getIncentives(options: {
    companyId: string;
    companyName?: string | null;
    territory?: string | null;
    userId?: string | null;
    visibilityMode?: string;
    companyBrandIds?: string[];
  }): Promise<Incentive[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async computeBrandPriorities(options: {
    companyId: string;
    zone?: string | null;
    userId?: string | null;
  }): Promise<BrandPriority[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async getWorkflowDocuments(options: {
    companyBrandIds: string[];
    territory?: string | null;
    relevantBrandIds?: string[];
  }): Promise<{
    preMeetingDocuments: BrandDocument[];
    pitchDocuments: BrandDocument[];
    followUpDocuments: BrandDocument[];
  }> {
    // MemStorage stub - real implementation in AirtableStorage
    return {
      preMeetingDocuments: [],
      pitchDocuments: [],
      followUpDocuments: [],
    };
  }
  
  async getIncentiveDocuments(incentiveId: string): Promise<BrandDocument[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async getAdminMessages(options: {
    companyId?: string;
    userId?: string;
  }): Promise<AdminMessage[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async getUserMessages(userId: string): Promise<UserMessage[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async getMessagesForUser(userId: string, companyId: string): Promise<UserMessage[]> {
    // MemStorage stub - real implementation in AirtableStorage
    // Returns messages sent TO the user (inbox)
    // companyId is REQUIRED for multi-tenant isolation - throw if missing
    if (!companyId) {
      throw new Error('SECURITY: companyId is required for getMessagesForUser');
    }
    if (!userId) {
      throw new Error('SECURITY: userId is required for getMessagesForUser');
    }
    // Filter by both userId and companyId for multi-tenant isolation
    // In-memory storage would filter by: msg.targetUserId === userId && msg.companyId === companyId
    return [];
  }
  
  async createUserMessage(message: InsertUserMessage): Promise<UserMessage> {
    // MemStorage stub - real implementation in AirtableStorage
    return {
      id: randomUUID(),
      ...message,
      createdAt: new Date(),
      isRead: false,
    };
  }
  
  async getTeammates(companyId: string, excludeUserId?: string): Promise<Teammate[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  // Brand Intelligence - pre-analyzed brand knowledge
  async getBrandIntelligence(brandId: string, companyId: string): Promise<BrandIntelligence | null> {
    // MemStorage stub - real implementation in AirtableStorage
    return null;
  }
  
  async getBrandIntelligenceForCompany(companyId: string): Promise<BrandIntelligence[]> {
    // MemStorage stub - real implementation in AirtableStorage
    return [];
  }
  
  async saveBrandIntelligence(intelligence: InsertBrandIntelligence): Promise<BrandIntelligence> {
    // MemStorage stub - real implementation in AirtableStorage
    return {
      id: randomUUID(),
      ...intelligence,
      generatedAt: new Date(),
      lastUpdated: new Date(),
      version: 1,
    };
  }
  
  async updateBrandIntelligence(id: string, intelligence: Partial<InsertBrandIntelligence>): Promise<BrandIntelligence> {
    // MemStorage stub - real implementation in AirtableStorage
    throw new Error('Not implemented in MemStorage');
  }
}

export const storage = new MemStorage();
