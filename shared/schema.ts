import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(),
  companyId: text("company_id"), // Airtable linked record ID to Companies table
  active: integer("active").notNull().default(1),
  canAccessApp: integer("can_access_app").notNull().default(1), // Checkbox field from Airtable "Can Access App?"
});

export const accounts = pgTable("accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(),
  website: text("website"),
  instagram: text("instagram"),
  facebook: text("facebook"),
  zone: text("zone"), // Geographic zone (e.g., "South FL", "Central FL")
  lastVisit: timestamp("last_visit"),
  createdAt: timestamp("created_at"), // Airtable "Created" automatic field
  updatedAt: timestamp("updated_at"), // Airtable "Last Modified" automatic field
  companyId: text("company_id"), // Airtable linked record ID to Companies table
  userId: text("user_id"), // Airtable linked record ID to Users table (sales rep)
  
  // Google Places API Data - captured on account creation for AI reports
  googlePlaceId: text("google_place_id"), // Unique Google Place ID for duplicate prevention
  googleMapsUrl: text("google_maps_url"), // Direct link to Google Maps
  
  // Address Components
  formattedAddress: text("formatted_address"), // Full address string
  streetAddress: text("street_address"),
  city: text("city"),
  state: text("state"),
  zipCode: text("zip_code"),
  country: text("country"),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  
  // Contact & Hours
  phone: text("phone"),
  businessHours: text("business_hours"), // JSON string of hours per day
  
  // Business Info
  googleRating: decimal("google_rating", { precision: 2, scale: 1 }), // e.g., 4.5
  googleReviewCount: integer("google_review_count"),
  priceLevel: integer("price_level"), // 1-4 scale from Google
  businessStatus: text("business_status"), // OPERATIONAL, CLOSED_TEMPORARILY, CLOSED_PERMANENTLY
  
  // Categories & Photos
  googleTypes: text("google_types"), // JSON array of Google place types (bar, restaurant, etc.)
  googlePhotos: text("google_photos"), // JSON array of photo references/URLs
  
  // Account Media (user uploads)
  mediaUrls: text("media_urls"), // JSON array of uploaded media URLs for reports
  
  // Social Media Intelligence (auto-scraped)
  tiktok: text("tiktok"), // TikTok handle
  twitter: text("twitter"), // Twitter/X handle
  youtube: text("youtube"), // YouTube channel
  yelp: text("yelp"), // Yelp business ID
  socialIntelligence: text("social_intelligence"), // JSON of scraped social data
  socialScrapedAt: timestamp("social_scraped_at"), // When social data was last scraped
});

export const companyDocuments = pgTable("company_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  category: text("category").notNull(),
  filename: text("filename").notNull(),
  companyId: text("company_id"), // Airtable linked record ID to Companies table
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  isSecret: integer("is_secret").notNull().default(0), // 1 if document is secret (admin only)
  visibleToReps: integer("visible_to_reps").notNull().default(0), // 1 if visible to reps (checkbox in Airtable)
  documentUrl: text("document_url"), // URL to the document attachment in Airtable
});

export const visits = pgTable("visits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  accountId: varchar("account_id").notNull().references(() => accounts.id),
  accountName: text("account_name").notNull(),
  companyId: text("company_id"), // Airtable linked record ID to Companies table
  userId: text("user_id"), // Airtable linked record ID to Users table (sales rep)
  foodMenuFilename: text("food_menu_filename"),
  cocktailMenuFilename: text("cocktail_menu_filename"),
  additionalDocsFilename: text("additional_docs_filename"),
  menuUrls: text("menu_urls"), // JSON array of uploaded menu file URLs
  pitchSummary: text("pitch_summary"),
  barscanAnalysis: text("barscan_analysis"), // Stores complete BARSCAN JSON analysis (legacy)
  meetingNotes: text("meeting_notes"), // Sales rep's notes from the meeting
  actionReport: text("action_report"), // AI-generated action report JSON
  isCompleted: integer("is_completed").notNull().default(0), // 1 if visit is completed (locked)
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at"), // Airtable "Last Modified Time" field
});

// Report Type enum - 6 individual deep-analysis reports
export const ReportType = {
  OVERVIEW: 'overview',
  ANALYSIS: 'analysis',
  TACTICS: 'tactics',
  WINE: 'wine',
  PREPARATION: 'preparation',
  BRAND_SPOTLIGHT: 'brand-spotlight',
} as const;

export type ReportTypeValue = typeof ReportType[keyof typeof ReportType];

// Report Status enum
export const ReportStatus = {
  PENDING: 'pending',
  GENERATING: 'generating',
  COMPLETED: 'completed',
  ERROR: 'error',
} as const;

export type ReportStatusValue = typeof ReportStatus[keyof typeof ReportStatus];

// Visit Reports - individual deep-analysis reports for each visit
export type VisitReport = {
  id: string;
  visitId: string;
  accountId: string;
  reportType: ReportTypeValue;
  status: ReportStatusValue;
  content: string | null; // JSON string of report content
  errorMessage: string | null;
  generatedAt: Date | null;
  createdAt: Date;
};

export type InsertVisitReport = {
  visitId: string;
  accountId: string;
  reportType: ReportTypeValue;
  status?: ReportStatusValue;
  content?: string | null;
  errorMessage?: string | null;
};

// Social Intelligence Types
export type SocialMediaLinks = {
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
  twitter: string | null;
  youtube: string | null;
  yelp: string | null;
};

export type InstagramPost = {
  imageUrl: string | null;
  caption: string | null;
  hashtags: string[];
  likes: number | null;
  comments: number | null;
  postedAt: string | null;
};

export type InstagramProfile = {
  handle: string;
  bio: string | null;
  followerCount: number | null;
  followingCount: number | null;
  postCount: number | null;
  isVerified: boolean;
  profilePicUrl: string | null;
  recentPosts: InstagramPost[];
  scrapedAt: Date;
};

export type SocialIntelligence = {
  links: SocialMediaLinks;
  instagram: InstagramProfile | null;
  aestheticAnalysis: string | null;
  contentThemes: string[];
  postingFrequency: string | null;
  lastScraped: Date;
};

// Overview Report Content Structure
export type OverviewReportContent = {
  venueName: string;
  address: string;
  website: string | null;
  venueType: string;
  concept: string;
  cuisine: string | null;
  priceTier: string | null;
  operatingHours: string | null;
  keyPeople: {
    owner: string | null;
    chef: string | null;
    beverageDirector: string | null;
    barManager: string | null;
    leadBartender: string | null;
  };
  latestNews: string[];
  googleReviews: {
    rating: number | null;
    reviewCount: number | null;
    summary: string;
  };
  socialMedia: {
    instagram: string | null;
    recentContent: string | null;
  };
  neighborhoodTrends?: {
    cocktailTrends: string;
    flavorProfiles: string;
    marketPosition: string;
  };
  competitiveBenchmark?: {
    pricingAnalysis: string;
    pricingOpportunity: string;
    competitorWeaknesses: string;
  };
  culturalAlignment?: {
    venueIdentity: string;
    brandFitOpportunity: string;
    guestExpectations: string;
  };
  aiOpportunityRadar?: {
    topOpportunities: string[];
    quickWins: string[];
    strategicPlays: string[];
  };
  aiSummary: {
    whoTheyAre: string;
    whoRunsIt: string;
    knownFor: string;
    guestFeedback: string;
    importantContext: string;
    quickTake: string;
  };
};

// Analysis Report Content Structure
export type AnalysisReportContent = {
  menuDataAvailable?: boolean;
  spiritCategoryUsage: {
    mostUsed: { category: string; count: number; percentage: number }[];
    leastUsed: { category: string; count: number; percentage: number }[];
    missingCategories: string[];
  };
  brandUsage: {
    mostUsedBrands: { brand: string; count: number }[];
    overRelianceWarnings: string[];
  };
  pourCostProfitability: {
    topProfitable: {
      cocktailName: string;
      menuPrice?: number;
      price?: number;
      estimatedCost?: number;
      pourCostPercent: number;
      explanation: string;
    }[];
    leastProfitable: {
      cocktailName: string;
      menuPrice?: number;
      price?: number;
      estimatedCost?: number;
      pourCostPercent: number;
      explanation: string;
    }[];
  };
  profitUpliftSimulation?: {
    topOpportunity: {
      cocktailName: string;
      currentMargin: number;
      projectedMargin: number;
      marginIncrease: number;
      weeklyVolume: string;
      weeklyUplift: string;
      annualUplift: string;
      howToAchieve: string;
    };
    totalPortfolioUplift: {
      estimatedWeeklyIncrease: string;
      estimatedAnnualIncrease: string;
      assumptionNotes: string;
    };
  };
  highCostOptimization?: {
    highPourCostItems: {
      cocktailName: string;
      currentPourCost: number;
      targetPourCost: number;
      optimizationStrategy: string;
    }[];
  };
  skuConsolidation?: {
    currentSkuCount: string;
    recommendedReductions: {
      category: string;
      currentSkus: number;
      recommendedSkus: number;
      consolidationStrategy: string;
      efficiencyGain: string;
    }[];
    totalEfficiencyGain: string;
  };
  serviceSpeedInsights?: {
    slowBuilds: string[];
    speedOptimizations: {
      strategy: string;
      timeReduction: string;
      peakNightImpact: string;
    }[];
  };
  competitorComparison?: {
    competitorBrands: string[];
    differentiationOpportunity: string;
    storytellingAdvantage: string;
  };
  opportunities: {
    marginImprovements: string[];
    menuSimplifications: string[];
    brandSubstitutions: { current: string; suggested: string; reason: string; estimatedSavings?: string }[];
  };
};

// Tactics Report Content Structure
export type TacticsReportContent = {
  catalogNote?: string;
  recommendedProducts: {
    productName: string;
    brand: string;
    category?: string;
    abv?: string;
    size?: string;
    wholesalePrice?: string;
    suggestedRetail?: string;
    whyItFits: string;
    cocktailPlugins: string[];
    replacesProduct: string | null;
    marginOpportunity?: string;
  }[];
  dropInReplacements?: {
    targetCocktail: string;
    currentIngredient: string;
    suggestedReplacement: string;
    replacementType: string;
    trainingRequired: string;
    flavorImpact: string;
    marginImpact: string;
  }[];
  batchingImprovements?: {
    cocktailName: string;
    batchableWith: string;
    shelfStability: string;
    volumeCapacity: string;
    laborSavings: string;
    qualityBenefit: string;
  }[];
  speedEfficiencyWins?: {
    strategy: string;
    applicableTo: string[];
    timeSavings: string;
    rushHourImpact: string;
  }[];
  scriptedSalesLines?: {
    situation: string;
    scriptLine: string;
    whyItWorks: string;
  }[];
  bestSubstitutions: {
    currentProduct: string;
    suggestedProduct: string;
    suggestedProductAbv?: string;
    suggestedProductPrice?: string;
    conceptFit: string;
    flavorProfile: string;
    marginBenefit: string;
  }[];
  storytellingPositioning: {
    brandName: string;
    category?: string;
    abv?: string;
    storyBlurb: string;
    keyTalkingPoints: string[];
    idealServe?: string;
  }[];
  noDisruptionSummary?: {
    operationalImpact: string;
    trainingRequired: string;
    implementationEase: string;
  };
};

// Preparation Report Content Structure
export type PreparationReportContent = {
  preparationQuestions: {
    category: string;
    question: string;
  }[];
  roleSpecificTalkingPoints?: {
    owners: {
      focus: string;
      keyPoints: string[];
      avoidTopics: string[];
    };
    barManagers: {
      focus: string;
      keyPoints: string[];
      avoidTopics: string[];
    };
    bartenders: {
      focus: string;
      keyPoints: string[];
      avoidTopics: string[];
    };
    purchasing: {
      focus: string;
      keyPoints: string[];
      avoidTopics: string[];
    };
  };
  meetingSetup?: {
    confirmDecisionMakers: string[];
    tastingNotes: string[];
    menuReadySpecs: string[];
  };
  activationReadiness?: {
    bringToMeeting: string[];
    posMockups: string[];
    signatureCocktailConcepts: string[];
  };
  aiToolsForMeeting?: {
    realTimeTools: string[];
    howToUse: string;
  };
  ideasToOffer: {
    category: string;
    idea: string;
    details: string;
  }[];
};

// Brand Spotlight Report Content Structure
export type BrandSpotlightReportContent = {
  hasPaidBrands: boolean;
  signatureOpportunity?: {
    brandName: string;
    category: string;
    whyThisBrand: string;
    venueAlignment: string;
  };
  featuredBrands: {
    brandName: string;
    category?: string;
    paidIntensity?: number;
    brandOverview?: string;
    accountFit?: string;
    menuPairings?: string[];
    pitchStrategy?: string;
    portfolio: {
      skuName: string;
      abv?: string;
      size?: string;
      price?: string;
      application: string;
      cocktailStyles: string[];
      conceptFit: string;
    }[];
  }[];
  highValueInclusions?: {
    limitedTimeCocktail: string;
    menuInsert: string;
    staffIncentive: string;
    socialAssets: string;
  };
  culturalTieIn?: {
    brandHeritage: string;
    venueStory: string;
    guestResonance: string;
  };
  activationConcepts?: {
    conceptName: string;
    description: string;
    products: string[];
    timing: string;
    guestExperience: string;
  }[];
  resultsGuarantee?: {
    commitment: string;
    metrics: string[];
    roiSummary: string;
    nextSteps: string;
  };
  incentives: {
    incentiveName: string;
    brandName: string;
    summary: string;
    bonus: string;
    validityPeriod: string;
  }[];
};

// Wine Deep Dive Report type - Comprehensive wine analysis for BARSCAN Stage 4
export type WineDeepDiveReport = {
  // Wine Program Summary
  wineProgramSummary: {
    totalWinesListed: number;
    categoryBreakdown: {
      red: number;
      white: number;
      rose: number;
      sparkling: number;
      orange: number;
      fortified: number;
    };
    btgVsBottleRatio: string;
    topRegions: string[];
    topVarietals: string[];
    categoryImbalances: string[];
    topOpportunities: string[];
  };
  // Gap Analysis
  gapAnalysis: {
    missingVarietals: string[];
    missingRegions: string[];
    missingPricePoints: string[];
    missingWineStyles: string[];
    btgGaps: string[];
    distributorOverReliance: string[];
  };
  // List Architecture & Pricing Insights
  listArchitecture: {
    averageGlassPrice: string;
    averageBottleMarkup: string;
    priceLadderClarity: string;
    underpricedSkus: Array<{ sku: string; issue: string; suggestion: string }>;
    overpricedSkus: Array<{ sku: string; issue: string; suggestion: string }>;
    vintageIssues: string[];
    deadZones: string[];
  };
  // Competitor Presence
  competitorPresence: {
    dominantDistributors: string[];
    competitorBrands: Array<{ brand: string; placement: string; strength: string }>;
    overservedCategories: string[];
    crunchAdvantages: string[];
    replacementOpportunities: Array<{ currentSku: string; suggestedSku: string; reason: string }>;
  };
  // Tactical Sales Recommendations
  tacticalRecommendations: {
    fillTheGapPlays: Array<{
      opportunity: string;
      suggestedSku: string;
      placement: string;
      pitch: string;
    }>;
    tradeUpOpportunities: Array<{
      currentSku: string;
      upgradeSku: string;
      benefit: string;
      marginImprovement: string;
    }>;
    portfolioFitSuggestions: Array<{
      sku: string;
      whyItFits: string;
      placement: string;
      pricePoint: string;
    }>;
    seasonalStrategy: {
      summer: string;
      fall: string;
      holiday: string;
      spring: string;
    };
  };
  // Meeting Preparation Notes
  meetingPrep: {
    buyerProfile: string;
    keyQuestions: string[];
    menuMappingNotes: string[];
    supportingMaterials: string[];
    talkingPoints: string[];
  };
};

// Wine Intelligence Report type - AI-generated wine analysis for sales reps
export type WineIntelligenceReport = {
  wineOverview?: {
    programStyle?: string;
    priceTiers?: string;
    guestBehavior?: string;
    neighborhoodPositioning?: string;
  };
  wineAnalysis?: {
    btgMarginMap?: {
      strongMargin?: Array<{ sku: string; reason: string }>;
      weakMargin?: Array<{ sku: string; reason: string; upgradeOption?: string }>;
    };
    categoryGaps?: string[];
    foodPairingAlignment?: Array<{
      dish: string;
      wineStyle: string;
      distributorSku?: string;
    }>;
    seasonalStrategy?: string;
  };
  wineTactics?: {
    dropInSuggestions?: Array<{
      sku: string;
      placement: string;
      replaces?: string;
      marginNote: string;
    }>;
    tradeUpOpportunities?: Array<{
      from: string;
      to: string;
      pitch: string;
    }>;
    sellingScripts?: string[];
  };
  winePrep?: {
    topOpportunities?: string[];
    prioritySkus?: string[];
    heroBottle?: string;
    keyPairings?: string[];
    painPoints?: string[];
  };
  wineBrandSpotlight?: {
    priorityBrands?: Array<{
      name: string;
      skus?: string[];
      incentives?: string[];
    }>;
  };
};

// Action Items - to-do items generated from action reports
export const actionItems = pgTable("action_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitId: varchar("visit_id").notNull().references(() => visits.id),
  accountId: varchar("account_id").notNull().references(() => accounts.id),
  userId: text("user_id"), // Airtable linked record ID to Users table (sales rep)
  companyId: text("company_id"), // Airtable linked record ID to Companies table
  name: text("name"), // AI-generated short title (3-6 words)
  description: text("description").notNull(),
  status: text("status").notNull().default("open"), // 'open' or 'complete'
  dueDate: timestamp("due_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pitchRecommendations = pgTable("pitch_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitId: varchar("visit_id").notNull().references(() => visits.id),
  productName: text("product_name").notNull(),
  category: text("category").notNull(),
  keyPoints: text("key_points").array().notNull(),
  pairingSuggestions: text("pairing_suggestions").array().notNull(),
  insights: text("insights").array(),
});

export const pourCostAnalysis = pgTable("pour_cost_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitId: varchar("visit_id").notNull().references(() => visits.id),
  spiritName: text("spirit_name").notNull(),
  wholesalePrice: decimal("wholesale_price", { precision: 10, scale: 2 }).notNull(),
  cocktailName: text("cocktail_name").notNull(),
  cocktailPrice: decimal("cocktail_price", { precision: 10, scale: 2 }).notNull(),
  pourSize: decimal("pour_size", { precision: 4, scale: 2 }).notNull(),
  pourCost: decimal("pour_cost", { precision: 10, scale: 2 }).notNull(),
  pourCostPercentage: decimal("pour_cost_percentage", { precision: 5, scale: 2 }).notNull(),
  status: text("status").notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertAccountSchema = createInsertSchema(accounts).omit({ id: true, lastVisit: true });
export const insertCompanyDocumentSchema = createInsertSchema(companyDocuments).omit({ id: true, uploadedAt: true });
export const insertVisitSchema = createInsertSchema(visits).omit({ id: true, createdAt: true });
export const insertPitchRecommendationSchema = createInsertSchema(pitchRecommendations).omit({ id: true });
export const insertPourCostAnalysisSchema = createInsertSchema(pourCostAnalysis).omit({ id: true });
export const insertActionItemSchema = createInsertSchema(actionItems).omit({ id: true, createdAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type Account = typeof accounts.$inferSelect;

export type InsertCompanyDocument = z.infer<typeof insertCompanyDocumentSchema>;
export type CompanyDocument = typeof companyDocuments.$inferSelect;

export type InsertVisit = z.infer<typeof insertVisitSchema>;
export type Visit = typeof visits.$inferSelect;

export type InsertPitchRecommendation = z.infer<typeof insertPitchRecommendationSchema>;
export type PitchRecommendation = typeof pitchRecommendations.$inferSelect;

export type InsertPourCostAnalysis = z.infer<typeof insertPourCostAnalysisSchema>;
export type PourCostAnalysis = typeof pourCostAnalysis.$inferSelect;

export type InsertActionItem = z.infer<typeof insertActionItemSchema>;
export type ActionItem = typeof actionItems.$inferSelect;

// Brand type - sourced from Airtable Brands table
export type Brand = {
  id: string;
  name: string;
  active: boolean;
  category: string | null;
  zone: string[]; // Multi-select field (e.g., ["South FL", "Central FL", "Statewide"])
  paidIntensity: number; // Percent/number for brand priority (0-100)
  brandTrainingDocs: Array<{ url: string; filename: string }> | null;
  zonePromotions: Array<{ url: string; filename: string }> | null;
  companies: string[]; // Linked record IDs to Companies table
  users: string[] | null; // Linked record IDs to Users table
  reports: string[] | null; // Linked record IDs to Reports table
  website: string | null;
  instagram: string | null;
};

// Brand Intelligence type - pre-analyzed brand knowledge for AI reports
export type BrandIntelligence = {
  id: string;
  brandId: string; // Link to Brands table
  brandName: string;
  companyId: string; // Link to Companies table
  
  // Brand Story & Heritage
  brandStory: string; // Full brand story and heritage
  ownership: string; // Who owns the brand, parent company
  countryOfOrigin: string | null;
  foundedYear: string | null;
  founder: string | null;
  
  // Production & Quality
  productionMethod: string | null; // How it's made, distillation process, aging
  keyIngredients: string | null; // Special ingredients or sourcing
  qualityDifferentiators: string[]; // What makes it unique/premium
  
  // Portfolio & SKUs
  heroProducts: Array<{
    name: string;
    description: string;
    abv: string | null;
    size: string | null;
    tastingNotes: string | null;
    bestFor: string; // Cocktails, sipping, etc.
  }>;
  
  // Sales Talking Points
  talkingPoints: string[]; // Key sales talking points
  targetAccountTypes: string[]; // Best account types (fine dining, sports bar, etc.)
  pricePositioning: string | null; // Premium, mid-tier, value
  competitiveAdvantage: string | null; // Why choose this over competitors
  
  // Pairing & Usage
  signatureCocktails: string[]; // Signature cocktail suggestions
  foodPairings: string[]; // Food pairing recommendations
  
  // Metadata
  sourceDocuments: string[]; // Document IDs used to generate this
  generatedAt: Date;
  lastUpdated: Date;
  version: number; // For tracking updates
};

export type InsertBrandIntelligence = Omit<BrandIntelligence, 'id' | 'generatedAt' | 'lastUpdated' | 'version'>;

// Brand Feedback Bank type - analytics tracking for brand performance
export type BrandFeedbackRecord = {
  id: string;
  name: string; // Auto-generated: "Brand Name - Account Name - Date"
  brandId: string; // Link to Brands table (single record)
  paidIntensity: number; // Copied from Brand at time of report creation
  reportId: string; // Link to Reports table (single record)
  accountId: string; // Link to Accounts table (single record)
  zone: string; // Zone used for the report
  country: string; // Country (from account or report)
  wasShownInReport: boolean; // Always true for records we create
  positionInReport: number; // 1-5, position in sorted brand list
  descriptionOfFeedback: string; // AI-generated summary of how the brand was presented (MOST IMPORTANT)
};

// Document Category enum - single select in Airtable
export const DocumentCategory = {
  SELL_SHEET: 'Sell Sheet',
  PRICING_SHEET: 'Pricing Sheet',
  BRAND_PRESENTATION: 'Brand Presentation',
  RECIPE_COCKTAIL_MENU: 'Recipe / Cocktail Menu',
  TRAINING_VIDEO: 'Training Video',
  TRAINING_PDF: 'Training PDF',
  INCENTIVE_FLYER: 'Incentive Flyer',
  POS_MATERIAL: 'POS Material',
  BRAND_PLAYBOOK: 'Brand Playbook',
  SEASONAL_PUSH: 'Seasonal Push',
  OTHER: 'Other',
} as const;

// Intended Use enum - multi-select in Airtable
export const IntendedUse = {
  PRE_MEETING_PREP: 'Pre-Meeting Prep',
  PITCH_SUPPORT: 'Pitch Support',
  FOLLOW_UP_MATERIAL: 'Follow-Up Material',
  INCENTIVE_EDUCATION: 'Incentive Education',
  PRODUCT_KNOWLEDGE: 'Product Knowledge',
  ONBOARDING: 'Onboarding',
  BRAND_STORY: 'Brand Story',
  SALES_ACTIVATION_TOOLS: 'Sales Activation Tools',
} as const;

// Brand Document type - unified brand library for all brand materials
export type BrandDocument = {
  id: string;
  name: string; // Document name/title
  brandId: string; // Link to Brands table (single record)
  brandName: string | null; // Resolved brand name for display
  companyIds: string[]; // Link to Companies table (can be directly assigned to companies)
  category: string; // Document Category (single select)
  intendedUse: string[]; // Intended Use (multi-select array)
  territoryVisibility: string[]; // Territory Visibility (multi-select, optional)
  visibleToReps: boolean; // Visible to Reps? checkbox
  incentiveId: string | null; // Link to Incentives table (optional)
  notes: string | null; // Notes (long text, optional)
  uploadedAt: Date;
  fileUrl: string | null; // URL to the document attachment (renamed from documentUrl for clarity)
};

// Training Data type - Crunch Training Data from Airtable used for AI context
export type TrainingData = {
  id: string;
  name: string; // Document name/title
  filename: string; // Filename of the document
  country: string | null; // Country filter (e.g., "USA", "Costa Rica")
  zones: string[]; // Zone filter - multi-select field (e.g., ["South FL", "Central FL"])
  typeOfDocument: string | null; // Type of Document (e.g., "Sales Guide", "Product Training")
  documentUrl: string | null; // URL to the document attachment
  content: string | null; // Extracted text content from the document
};

// =============================================================================
// NEW SCHEMA: Preferred Brand Mode & Priority System
// =============================================================================

// Priority score enum for Advanced mode
export const PriorityLevel = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  DISTRIBUTOR_PRIORITY_PUSH: 'Distributor Priority Push',
} as const;

export const PriorityScore = {
  [PriorityLevel.LOW]: 1,
  [PriorityLevel.MEDIUM]: 2,
  [PriorityLevel.HIGH]: 3,
  [PriorityLevel.DISTRIBUTOR_PRIORITY_PUSH]: 4,
} as const;

// Preferred Brand Mode enum for Companies
export const PreferredBrandMode = {
  SIMPLE: 'Simple',
  ADVANCED: 'Advanced',
} as const;

// Plan Tier enum - matches Airtable Plans & Pricing table
export const PlanTier = {
  STANDARD: 'Standard',
  PRO: 'Pro',
  ENTERPRISE: 'Enterprise',
  TITAN: 'Titan',
} as const;

// Plan type - sourced from Airtable Plans & Pricing table
export type Plan = {
  id: string;
  planName: string;
  planTier: string;
  planColor: string | null;
  seatsIncluded: number;
  creditsIncluded: number;
  monthlyPrice: number | null;
  annualPrice: number | null;
  hasProTools: boolean;
  hasEnterpriseTools: boolean;
  hasTitanTools: boolean;
  featuresList: string | null;
};

// Company type - sourced from Airtable Companies table
export type Company = {
  id: string;
  name: string;
  preferredBrandConfigEnabled: boolean; // Checkbox: enables advanced brand-priority configuration
  preferredBrandMode: 'Simple' | 'Advanced'; // Derived: Advanced when preferredBrandConfigEnabled=true
  preferredBrandsSimple: string[]; // "Preferred Brands" linked to Brands table
  preferredBrandsSimpleNames: string[]; // Resolved brand names for display
  active: boolean;
  country: string | null;
  planId?: string | null; // Linked Plan record ID
};

// Preferred Brand Settings type - for Advanced mode priority configuration
export type PreferredBrandSetting = {
  id: string;
  companyId: string; // Link to Companies table
  brandId: string; // Link to Brands table
  brandName: string | null; // Resolved brand name for display
  priority: 'Low' | 'Medium' | 'High' | 'Distributor Priority Push';
  priorityScore: number; // Computed from priority: Low=1, Medium=2, High=3, DPP=4
  seasonOrProgram: string | null; // Optional: seasonal or program identifier
  startDate: Date | null; // Optional: when this priority starts
  endDate: Date | null; // Optional: when this priority ends
  active: boolean;
};

// Incentive Visibility Mode enum - multi-select in Airtable
export const IncentiveVisibilityMode = {
  SHOW_IN_PRE_MEETING: 'Show in Pre-Meeting',
  SHOW_IN_MEETING_MODE: 'Show in Meeting Mode',
  SHOW_IN_POST_MEETING: 'Show in Post-Meeting',
  HIGHLIGHT_IN_RECOMMENDATIONS: 'Highlight in Recommendations',
} as const;

// Company Incentive type - sourced from Airtable "Company Incentives" table (trade programs)
export type CompanyIncentive = {
  id: string;
  name: string; // "Company Incentive" field
  incentiveType: string | null; // "Incentive Type" field
  description: string | null;
  brandIds: string[]; // "Brands" linked field
  brandNames: string[]; // Resolved from "Brand Descriptions" lookup or Brands
  companyIds: string[]; // "Companies (from Brands)" lookup
  territories: string[]; // "Territories" multi-select
  startDate: Date | null;
  endDate: Date | null;
  bonusAmount: string | null; // "Bonus Amount" field
  active: boolean;
  priority: string | null; // "Priority" field
  visibilityMode: string[]; // "Visibility Mode" multi-select
  requiredPriorityBoost: boolean;
  eligibleReps: string[]; // "Eligible Reps" linked field
};

// Incentive type - sourced from Airtable Incentives table (Brand Incentives for paid partnerships)
export type Incentive = {
  id: string;
  name: string;
  description: string | null;
  brandId: string | null; // Link to Brands table (optional)
  brandName: string | null; // Resolved brand name for display
  companyId: string; // Link to Companies table
  startDate: Date | null;
  endDate: Date | null;
  active: boolean;
  visibilityMode: string[]; // Multi-select: Pre-Meeting, Meeting Mode, Post-Meeting, Recommendations
  requiredPriorityBoost: boolean; // If true, adds +1 to brand priority score
  territories: string[]; // Multi-select: territory/zone filtering
  eligibleReps: string[]; // Linked User record IDs (optional filtering)
  documentIds: string[]; // Linked Brand Document record IDs
};

// Brand Priority - computed result for a specific context
export type BrandPriority = {
  brandId: string;
  brandName: string;
  baseScore: number; // Score from Simple mode (1) or Advanced settings
  incentiveBoost: number; // Additional +1 from active incentives with requiredPriorityBoost
  totalScore: number; // baseScore + incentiveBoost
  activeIncentiveIds: string[]; // IDs of active incentives for this brand
  paidIntensity: number; // Original paid intensity for tie-breaking
};

// Workflow Phase enum - for filtering incentives and documents
export const WorkflowPhase = {
  PRE_MEETING: 'pre',
  MEETING: 'meeting',
  POST_MEETING: 'post',
} as const;

// Enhanced BrandDocument type with linked incentives
export type BrandDocumentWithIncentives = BrandDocument & {
  linkedIncentives: Incentive[];
};

// Bug Report enums - matches Airtable single-select options exactly
export const BugReportCategory = {
  LOGIN: 'Login',
  MENU_UPLOAD: 'Menu Upload',
  AI_ANALYSIS: 'AI Analysis',
  REPORT_GENERATION: 'Report Generation',
  BILLING: 'Billing',
  USERS: 'Users',
  BRANDS: 'Brands',
  DASHBOARD: 'Dashboard',
  OTHER: 'Other',
} as const;

export const BugReportPriority = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
} as const;

export const BugReportStatus = {
  NEW: 'New',
  IN_REVIEW: 'In Review',
  IN_PROGRESS: 'In Progress',
  FIXED: 'Fixed',
  CANNOT_REPRODUCE: 'Cannot Reproduce',
  CLOSED: 'Closed',
} as const;

// Bug Report type - for user-submitted bug reports stored in Airtable
export type BugReport = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  submittedBy: string;
  submittedByEmail: string;
  userId: string | null;
  companyId: string | null;
  createdAt: Date;
};

// Zod schema for validating bug report submissions
export const insertBugReportSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  description: z.string().min(1, "Description is required").max(5000, "Description too long"),
  category: z.enum(['Login', 'Menu Upload', 'AI Analysis', 'Report Generation', 'Billing', 'Users', 'Brands', 'Dashboard', 'Other']),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional().default('Medium'),
});

export type InsertBugReport = z.infer<typeof insertBugReportSchema>;

// =====================================================
// INTELLIGENCE REPORT TYPES
// Progress assessment report for selected accounts
// =====================================================

export type IntelligenceReport = {
  id: string;
  name: string;
  companyId: string | null;
  userIds: string[];  // Users for Report - multiple users
  accountIds: string[];  // Accounts - multiple accounts to assess
  summary: string | null;
  reportUrl: string | null;  // URL to the uploaded report attachment
  produced: Date | null;
  rawSystemData: string | null;  // JSON storage for raw data
  produceReport: boolean;
  usageId: string | null;
};

export type InsertIntelligenceReport = {
  name?: string;
  companyId?: string | null;
  userIds?: string[];
  accountIds?: string[];
  summary?: string | null;
  reportUrl?: string | null;
  rawSystemData?: string | null;
};

// Intelligence Report content structure (AI-generated)
export type IntelligenceReportContent = {
  metadata: {
    reportId: string;
    reportName: string;
    companyName: string;
    generatedAt: string;
    accountCount: number;
    userCount: number;
  };
  executiveSummary: string;
  accountProgress: Array<{
    accountId: string;
    accountName: string;
    accountType: string;
    zone: string | null;
    visitCount: number;
    lastVisitDate: string | null;
    visitingReps: string[];
    keyFindings: string[];
    performanceTrend: 'improving' | 'stable' | 'declining' | 'new';
  }>;
  brandPerformance: {
    topBrands: Array<{
      brandName: string;
      category: string;
      mentionCount: number;
      accountsPresent: number;
      insights: string;
    }>;
    placementWins: string[];
    opportunities: string[];
  };
  cocktailPricingInsights: {
    averagePrice: number | null;
    medianPrice: number | null;
    priceRange: { min: number; max: number } | null;
    priceTrends: string;
    highPerformers: Array<{
      name: string;
      price: number;
      accountName: string;
    }>;
  };
  distributorInsights: string[];
  risksAndGaps: string[];
  recommendations: string[];
};

// =====================================================
// STRUCTURED MENU INTELLIGENCE TYPES
// =====================================================

// Individual menu item extracted and normalized from menu OCR
export type StructuredMenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: number | null;
  priceFormatted: string | null;
  category: 'cocktail' | 'wine' | 'beer' | 'spirits' | 'rtd' | 'non-alcoholic' | 'food' | 'other';
  subcategory: string | null;
  spiritIngredients: string[];
  allIngredients: string[];
  confidence: number;
};

// SKU match result for a menu item ingredient
export type SkuMatch = {
  ingredientName: string;
  matchedSku: string | null;
  matchedBrandId: string | null;
  matchedBrandName: string | null;
  matchType: 'exact' | 'fuzzy' | 'no_match';
  confidence: number;
  costPerOz: number | null;
};

// Pour cost calculation for a single cocktail
export type PourCostResult = {
  cocktailName: string;
  menuPrice: number;
  ingredientCosts: {
    ingredient: string;
    sku: string | null;
    ozUsed: number;
    costPerOz: number;
    totalCost: number;
  }[];
  totalIngredientCost: number;
  pourCostPercent: number;
  profitMargin: number;
  profitabilityTag: 'very-profitable' | 'on-target' | 'high-cost' | 'unknown';
};

// Full structured menu for a visit
export type StructuredMenu = {
  visitId: string;
  accountId: string;
  extractedAt: Date;
  rawTextLength: number;
  items: StructuredMenuItem[];
  itemsByCategory: {
    cocktails: StructuredMenuItem[];
    wines: StructuredMenuItem[];
    beers: StructuredMenuItem[];
    spirits: StructuredMenuItem[];
    rtd: StructuredMenuItem[];
    nonAlcoholic: StructuredMenuItem[];
    food: StructuredMenuItem[];
    other: StructuredMenuItem[];
  };
  skuMatches: SkuMatch[];
  pourCostAnalysis: PourCostResult[];
  stats: {
    totalItems: number;
    itemsWithPrices: number;
    avgCocktailPrice: number | null;
    avgWinePrice: number | null;
    avgBeerPrice: number | null;
    uniqueSpiritsDetected: number;
    matchedToSkuCatalog: number;
    matchConfidenceAvg: number;
  };
};

// Menu change between visits
export type MenuItemChange = {
  itemName: string;
  changeType: 'added' | 'removed' | 'price_change' | 'ingredient_change';
  previousValue: string | number | null;
  newValue: string | number | null;
  priceDelta: number | null;
  significance: 'high' | 'medium' | 'low';
};

// Full diff between two visits
export type MenuDiff = {
  accountId: string;
  currentVisitId: string;
  previousVisitId: string;
  previousVisitDate: Date;
  changes: MenuItemChange[];
  summary: {
    itemsAdded: number;
    itemsRemoved: number;
    priceIncreases: number;
    priceDecreases: number;
    avgPriceChange: number | null;
    newSpiritsDetected: string[];
    removedSpirits: string[];
  };
  aiInsight: string | null;
};

// Admin Messages - sent from Airtable to users
export type AdminMessage = {
  id: string;
  title: string;
  content: string;
  linkUrl: string | null;
  linkText: string | null;
  priority: 'low' | 'normal' | 'high';
  targetType: 'all' | 'company' | 'user';
  targetCompanyId: string | null;
  targetUserId: string | null;
  expiresAt: Date | null;
  createdAt: Date;
  isRead?: boolean;
};

// User Messages - sent from users to other users in their company
export type UserMessage = {
  id: string;
  content: string;
  userId: string;
  userName: string | null;
  companyId: string | null;
  companyName: string | null;
  targetUserId: string | null;  // Who the message is for (null = team/admins)
  targetUserName: string | null;
  createdAt: Date;
  isRead: boolean;
};

export type InsertUserMessage = Omit<UserMessage, 'id' | 'createdAt' | 'isRead'>;

// Teammate - simplified user for messaging dropdown
export type Teammate = {
  id: string;
  name: string;
  email: string;
};
