# Spirit Sales Companion - AI-Powered Pitch Assistant

## Overview
Spirit Sales Companion is a mobile-first web application designed for liquor sales professionals. It analyzes restaurant menus to generate AI-powered pitch recommendations and pour cost analysis, providing data-driven insights. The application integrates account management, document uploads, and AI analysis to deliver personalized recommendations and profitability insights, empowering sales teams with actionable information during account visits. The business vision is to revolutionize how liquor sales are conducted by leveraging AI for efficiency and increased sales.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
**Framework:** React 18 with TypeScript (Vite).
**Routing:** Wouter.
**State Management:** TanStack Query for server state, React hooks for local state, session storage for temporary data.
**UI/UX:** shadcn/ui (Radix UI primitives) with Tailwind CSS, mobile-first design, Material Design inspiration, dark mode support.

### Backend
**Framework:** Express.js with TypeScript (ESM modules).
**API Design:** RESTful endpoints for accounts, company documents, visits, and AI analysis.
**File Upload:** Multer for menu uploads (PDF, JPG, PNG, max 10MB).
**Storage:** In-memory storage (MemStorage) with an `IStorage` interface, designed for future migration to PostgreSQL + Drizzle ORM.

### Data Schema
**Database:** PostgreSQL via Neon serverless driver.
**ORM:** Drizzle ORM.
**Tables:** `accounts`, `company_documents`, `visits`, `pitch_recommendations`, `pour_cost_analysis`.
**Design:** One-to-many relationships, array columns, decimal precision for financial data, UUIDs for primary keys.

### Multi-Region Support
Supports Costa Rica (Spanish UI) and Florida (English UI) with distinct spirit portfolios. Location is managed via localStorage and React Context, with location-specific data filtering at the database level and AI localization.

### Account-Centric Architecture (NEW)
Accounts now capture comprehensive Google Places API data on creation for rich AI-powered reports:
- **Duplicate Prevention:** Unique accounts enforced via Google Place ID. POST `/api/accounts/check` verifies before creation.
- **Google Places Data:** Full address components, coordinates, phone, business hours, rating, review count, price level, business status, categories, and photos stored per account.
- **Account Media:** Files uploaded via POST `/api/accounts/:id/upload-media` are stored in object storage and linked to accounts for use in all reports.
- **Airtable Fields:** Google Place ID, Formatted Address, Street Address, City, State, Zip Code, Country, Latitude, Longitude, Phone, Business Hours, Google Rating, Google Review Count, Price Level, Business Status, Google Types, Google Photos, Media URLs.

### BARSCAN V2 Methodology
Enhanced AI analysis for pitch generation, including account profiling, comprehensive sections covering report metadata, beverage program analysis, opportunity mapping, product recommendations, and pour cost analysis. Integrates Brand Analytics (zone-based filtering, Paid Intensity) and Brand Documents (Airtable) for accurate Brand Spotlight sections. Features a redesigned 4-tab summary page with share functionality.

### Airtable Report Sync
When reports are generated, data is automatically synced back to Airtable:
- **Premeeting Report** (attachment field): PDF report file uploaded to object storage (converted from HTML using Puppeteer)
- **Report Content** (long text field): Summarized text content of the full report
- **Uploaded Content** (attachment field): Menu files (PDFs, images) uploaded during visit creation are stored here for reference

This enables Airtable automations to access report data for workflows, notifications, or integrations.

### Progressive BARSCAN Generation
BARSCAN analysis is generated in 4 sequential stages with focused AI prompts for each stage:
- **Stage 1 (Overview):** Metadata, account snapshot, venue details, menu style, reviews, beverage analysis
- **Stage 2 (Tactics):** Sales tactics, pitch focus, opening lines, strategic questions  
- **Stage 3 (Analysis):** Opportunity map, recommended products, competition analysis, pour cost analysis
- **Stage 4 (Prep & Brands):** Pre-meeting checklist, deal structure, follow-up plan, custom cocktails, brand spotlight, incentives, shareable summary

Each stage requires the user to tap "Next" to proceed, with locked tabs for incomplete stages. Stage context is preserved in `_stageContext` and `_currentStage` fields. API endpoints: `/api/visits/:id/progressive-analyze` (stage 1), `/api/visits/:id/barscan/stage2`, `/stage3`, `/stage4`.

### Visit Deduplication & Data Validation
The system handles edge cases in visit history:
- **Deduplication:** `getVisitsByAccount` groups visits created within 5 minutes into sessions and returns only the most complete record (scored by barscanAnalysis fields, completion status, etc.). This prevents duplicate entries from historical data or race conditions.
- **Corrupted Data Detection:** Summary page detects corrupted barscanAnalysis (e.g., "[object Object]") and shows a user-friendly error message instead of infinite loading.
- **Timestamp Resilience:** Deduplication logic safely handles visits with missing/invalid timestamps, ensuring no visits are silently dropped.

### Meeting Mode & Action Items
Enables sales reps to document meeting outcomes and generate AI-driven action items. This includes a meeting notes page, AI-generated action reports (summarizing outcomes, comparing to planned pitches, identifying opportunities), and a system for tracking action items in Airtable, displayed on the Home screen.

### Brand Library & Workflow Documents
Centralized document management via Airtable for sales materials, categorized and filtered by brand, category, and territory. Documents are integrated into the sales workflow (Pre-Meeting Prep, Pitch Support, Follow-Up Material) and accessible via a dedicated Brand Library page and workflow-specific API endpoints.

### Crunch Training Data Integration
Incorporates zone-specific training materials and sales methodologies from Airtable into AI analysis. Training data is fetched, cached, and filtered by zone to provide context for AI recommendations and strategies, influencing BARSCAN and Action Report generation.

### Master System Prompt & AI Data Priority
AI data priority stack (highest to lowest): Company-Specific Training Data, Company Plan Features, Preferred Brand Logic, Brand Documents, Crunch Global Training Data, Public Data & Menu Files, Runtime Data. AI adheres to strict "no-fabrication" rules, only using verified product and pricing information.

### Preferred Brand Mode & Priority System
Companies can configure brand prioritization in recommendations using "Simple Mode" (equal priority for preferred brands) or "Advanced Mode" (configurable priority levels, zone eligibility, seasonal ranges via Airtable). AI rules ensure credible, zone-appropriate recommendations.

### Brand Spotlight (Paid Placement)
A separate feature for paid brand partnerships, organized by category (Spirits, Wine, Beer, RTD, N/A). Each brand block includes an overview, SKUs, pricing, account fit, menu pairings, and pitch strategy.

### Incentives System
Manages incentive visibility across different sales workflow phases (Pre-Meeting, Meeting Mode, Post-Meeting) and allows AI to highlight incentives in recommendations. Incentives are configured in Airtable with visibility modes, priority boosts, territory filtering, and date ranges, influencing brand priority scoring.

### Intelligence Reports (Progress Assessment)
On-demand progress assessment reports for distributors and brands, analyzing multiple accounts' performance. Triggered by Airtable automation when "Produce Report" checkbox is checked.
- **Airtable Table:** Intelligence Reports with fields: Name, Companies, Users for Report, Accounts, Summary, Intelligence Report (attachment), Produced, Raw System Data, Produce Report (checkbox), Usage
- **Data Aggregated:** Visit history across selected accounts, brand mentions from BARSCAN analyses, cocktail pricing from structured menus, account performance trends
- **AI Analysis:** GPT-5 generates executive summary, per-account progress, brand performance metrics, cocktail pricing insights, distributor insights, risks/gaps, and recommendations
- **Output:** PDF report uploaded to Airtable attachment field, summary stored in text field
- **Trigger:** POST `/api/internal/intelligence-reports/trigger` with `reportId` in body, authenticated via `X-Airtable-Automation-Secret` header
- **Types:** `IntelligenceReport`, `InsertIntelligenceReport`, `IntelligenceReportContent` in shared/schema.ts
- **Environment:** Set `APP_URL` (e.g., `https://app.crunchospitality.com`) in production for Airtable PDF attachments; uses `REPLIT_DEV_DOMAIN` in development

### Structured Menu Intelligence
Advanced menu parsing and analysis system using GPT-5 function calling:
- **Structured Extraction:** Parses raw menu OCR text into categorized items (cocktails, wines, beers, spirits, rtd, non-alcoholic, food) with prices and ingredients
- **SKU Catalog Matching:** Matches detected spirit ingredients against the company's approved brand catalog with confidence scoring (exact/fuzzy/no_match)
- **Price List Integration:** Automatically extracts pricing data from Company Documents (price lists) to calculate accurate costPerOz for each brand
- **Automated Pour Cost Calculation:** Computes pour cost percentages for cocktails using brand-specific pricing when available, falling back to industry-standard costs when not
- **Visit-to-Visit Diff:** Compares menus across visits with normalized name matching (handles diacritics, whitespace, punctuation) to surface price changes, new/removed items, and spirit substitutions
- **API Endpoints:** POST `/api/visits/:id/menu-intelligence` for full analysis (auth required), GET `/api/visits/:id/menu-stats` for cached stats
- **Types:** `StructuredMenuItem`, `SkuMatch`, `PourCostResult`, `StructuredMenu`, `MenuDiff`, `MenuItemChange` in shared/schema.ts
- **Module:** server/menu-intelligence.ts handles parsing, matching, pour cost calculation, and diff generation
- **Auth & Security:** Both endpoints verify user authentication and company ownership of visits

### Price List Document Format
For best pour cost accuracy, upload Company Documents with titles containing "price", "pricing", "cost", or "wholesale". The parser extracts:
- Brand names from the beginning of each line
- Prices in $XX.XX format
- Bottle sizes (750ml, 1L, etc.) - defaults to 750ml if not specified
- Calculates costPerOz automatically from bottle price / bottle size

**PRICING RULE:** All prices in price sheets represent the wholesale/distributor price given to restaurants and bars. This is the restaurant's cost basis used for pour cost calculations.

Example line format: `Tito's Vodka 750ml $19.99` or `Don Julio Blanco - $45.00`

### Social Intelligence Gathering
Automatic social media intelligence collection for accounts using Puppeteer-based scraping:
- **Website Link Extraction:** Scans business websites for social media links (Instagram, Facebook, TikTok, Twitter, YouTube, Yelp)
- **Instagram Profile Scraping:** Fetches public Instagram data including bio, follower count, post count, verification status, and recent post captions
- **Content Analysis:** Analyzes content themes, posting frequency, and aesthetic patterns from social media activity
- **Automatic Background Scraping:** When an account with a website is created, social intelligence is gathered in the background (non-blocking)
- **Manual Refresh:** POST `/api/accounts/:id/refresh-social` endpoint allows on-demand social data refresh
- **BARSCAN Integration:** Real Instagram data (when available) is included in Overview reports instead of AI guesses
- **Schema Fields:** Accounts store `instagram`, `facebook`, `tiktok`, `twitter`, `youtube`, `yelp` handles plus `socialIntelligence` (JSON) and `socialScrapedAt` timestamp
- **Module:** server/social-scraper.ts handles all web scraping with per-request browser instances to avoid concurrency issues
- **UI:** AccountDetail page shows social links with icons and a "Refresh Social" button

## External Dependencies

### AI Services
**OpenAI API:** Used for menu text extraction, pitch generation, and pour cost calculations. 
- **GPT-5:** Primary model for all report generation (Overview, Analysis, Tactics, Preparation, Brand Spotlight), menu analysis, action reports, and meeting analysis. Upgraded from GPT-4o for improved reasoning and accuracy.
- **GPT-5-mini:** Used for lighter classification tasks. Upgraded from GPT-4o-mini for cost-effective quality.

### Database
**PostgreSQL:** Primary database, integrated via Neon serverless and Drizzle ORM.

### Payment Processing
**Stripe:** For subscription billing, credit packs, and seat add-ons (checkout sessions, customer portal, webhooks).

### CRM/Data Management
**Airtable:** Manages users, companies, accounts, reports, company documents, brands, and brand feedback analytics.

### UI Libraries
**Radix UI:** Accessible UI component primitives.
**Lucide React:** Icon library.
**TanStack Query:** Server state management and caching.
**React Hook Form (with Zod):** Form validation.
**Tailwind CSS:** Utility-first styling.