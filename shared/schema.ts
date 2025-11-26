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
  companyId: text("company_id"), // Airtable linked record ID to Companies table
  userId: text("user_id"), // Airtable linked record ID to Users table (sales rep)
});

export const companyDocuments = pgTable("company_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  category: text("category").notNull(),
  filename: text("filename").notNull(),
  companyId: text("company_id"), // Airtable linked record ID to Companies table
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  isSecret: integer("is_secret").notNull().default(0), // 1 if document is secret (admin only)
  documentUrl: text("document_url"), // URL to the document attachment in Airtable
});

export const visits = pgTable("visits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  accountId: varchar("account_id").notNull().references(() => accounts.id),
  accountName: text("account_name").notNull(),
  foodMenuFilename: text("food_menu_filename"),
  cocktailMenuFilename: text("cocktail_menu_filename"),
  additionalDocsFilename: text("additional_docs_filename"),
  pitchSummary: text("pitch_summary"),
  barscanAnalysis: text("barscan_analysis"), // Stores complete BARSCAN JSON analysis
  meetingNotes: text("meeting_notes"), // Sales rep's notes from the meeting
  actionReport: text("action_report"), // AI-generated action report JSON
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Action Items - to-do items generated from action reports
export const actionItems = pgTable("action_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitId: varchar("visit_id").notNull().references(() => visits.id),
  accountId: varchar("account_id").notNull().references(() => accounts.id),
  userId: text("user_id"), // Airtable linked record ID to Users table (sales rep)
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

// Brand Feedback Bank type - analytics tracking for brand performance
export type BrandFeedbackRecord = {
  id: string;
  brandId: string; // Link to Brands table (single record)
  paidIntensity: number; // Copied from Brand at time of report creation
  reportId: string; // Link to Reports table (single record)
  accountId: string; // Link to Accounts table (single record)
  zone: string; // Zone used for the report
  country: string; // Country (from account or report)
  wasShownInReport: boolean; // Always true for records we create
  positionInReport: number; // 1-5, position in sorted brand list
};

// Brand Document type - product catalogs, price lists, marketing materials linked to brands
export type BrandDocument = {
  id: string;
  name: string; // Document name/title
  brandId: string; // Link to Brands table (single record)
  brandName: string | null; // Resolved brand name for display
  type: string; // Type of Document (e.g., "Price List", "Product Catalog", "Marketing")
  uploadedAt: Date;
  documentUrl: string | null; // URL to the document attachment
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
