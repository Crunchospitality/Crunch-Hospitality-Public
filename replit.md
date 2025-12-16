# Spirit Sales Companion - AI-Powered Pitch Assistant

## Overview
Spirit Sales Companion is a mobile-first web application for liquor sales professionals. It analyzes restaurant menus to generate AI-powered pitch recommendations and pour cost analysis, providing data-driven insights. The application integrates account management, document uploads, and AI analysis to deliver personalized recommendations and profitability insights, empowering sales teams with actionable information during account visits. The business vision is to revolutionize how liquor sales are conducted by leveraging AI for efficiency and increased sales.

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

### Account-Centric Architecture
Accounts capture comprehensive Google Places API data on creation for rich AI-powered reports, including duplicate prevention and media uploads.

### BARSCAN V2 Methodology
Enhanced AI analysis for pitch generation, covering account profiling, beverage program analysis, opportunity mapping, product recommendations, and pour cost analysis. Integrates Brand Analytics and Brand Documents for Brand Spotlight sections. Features a redesigned 6-tab summary page with share functionality.

### Unified Report Workflow
The application uses a single, unified report generation workflow through the Summary page. After uploading menus in AccountDetail:
- User uploads menus → navigates directly to Summary page (`/visit/:id`)
- Summary page displays the progressive 6-stage BARSCAN workflow
- AccountDetail only shows "New Visit" and "History" tabs (no separate Reports tab)
- All report generation and viewing happens through the Summary page's tab-based interface

### Airtable Report Sync
Generated reports automatically sync data back to Airtable, including PDF reports, summarized text content, and uploaded menu files.

### Progressive BARSCAN Generation
BARSCAN analysis is generated in 6 sequential stages with focused AI prompts. Each stage requires user progression and context preservation:
- **Stage 1 (Overview):** Account snapshot, venue profile, menu analysis
- **Stage 2 (Tactics):** Sales tactics, strategic questions, opening lines
- **Stage 3 (Analysis):** Opportunity mapping, product recommendations, competition analysis, pour cost
- **Stage 4 (Wine Deep Dive):** Comprehensive wine program analysis including program summary, gap analysis, list architecture & pricing, competitor presence, tactical sales recommendations, and meeting prep notes
- **Stage 5 (Prep):** Pre-meeting checklist, deal structure, custom cocktails, shareable summary
- **Stage 6 (Brand Spotlight):** Featured brand content by category, incentives section, PDF generation

**PDF Generation:** The final PDF report is ONLY generated after Stage 6 (Brand Spotlight) completes to ensure all content is included and avoid premature partial reports.

### Account History Integration
Reports now incorporate prior visit data to provide contextual insights for sales reps. The `server/account-history.ts` module fetches and summarizes up to 3 prior completed visits (within 90 days) for each account. History context includes:
- **Visit summaries:** Key findings, products recommended, and meeting outcomes
- **Menu changes:** Comparison between current and prior menus highlighting additions, removals, and price changes
- **Media references:** Links to photos and documents from previous visits
- **Token management:** History context is capped at ~2,500 tokens to prevent AI context overflow

The history context is injected at Stage 1 and persisted through all subsequent stages via `stageContext`, ensuring AI has access to historical data throughout the workflow. The final PDF includes a "Prior Visit History" section when meaningful history exists.

### Visit Deduplication & Data Validation
The system deduplicates visits created within short intervals and detects corrupted barscanAnalysis data, ensuring data integrity and user-friendly error handling.

### Meeting Mode & Action Items
Enables sales reps to document meeting outcomes, generate AI-driven action reports, and track action items, displayed on the Home screen.

### Brand Library & Workflow Documents
Centralized document management via Airtable for sales materials, integrated into the sales workflow and accessible via a dedicated Brand Library page.

### Crunch Training Data Integration
Incorporates zone-specific training materials and sales methodologies from Airtable into AI analysis, providing context for recommendations and strategies.

### Master System Prompt & AI Data Priority
AI adheres to a strict data priority stack (Company-Specific Training Data to Runtime Data) and "no-fabrication" rules, using only verified product and pricing information.

### Preferred Brand Mode & Priority System
Companies can configure brand prioritization in recommendations using "Simple Mode" or "Advanced Mode" via Airtable, ensuring credible and zone-appropriate suggestions.

### Brand Spotlight (Paid Placement)
A separate feature for paid brand partnerships, organized by category, providing overviews, SKUs, pricing, account fit, menu pairings, and pitch strategies.

### Incentives System
Manages incentive visibility across sales workflow phases, allowing AI to highlight incentives in recommendations based on Airtable configurations.

### Intelligence Reports (Progress Assessment)
On-demand progress assessment reports for distributors and brands, triggered by Airtable automation. Supports three modes:

- **User-focused:** Analyzes all visits/reports created by specified sales reps to assess their activity, patterns, and performance
- **Account-focused:** Analyzes all visits/reports for specified accounts to understand relationship progression and history
- **Combined:** Provides both perspectives together

Reports aggregate visit data, action items (created/completed), brand mentions, cocktail pricing, and menu statistics. AI analyzes patterns, trends, wins, risks, and generates actionable recommendations. The system automatically deduplicates visits when both user and account filters are applied, and derives account context from visits for user-focused reports.

### Structured Menu Intelligence
Advanced menu parsing and analysis using GPT-5 function calling. Features include structured extraction of menu items, SKU catalog matching, price list integration for costPerOz, automated pour cost calculation, and visit-to-visit menu comparison.

### Price List Document Format
Price list documents should contain "price", "pricing", "cost", or "wholesale" in their titles. The parser extracts brand names, prices, and bottle sizes to calculate `costPerOz` for pour cost calculations. All prices represent wholesale/distributor costs.

### Seasonal Intelligence System
Location-aware seasonal context automatically injected into all BARSCAN stages. The `server/seasonality.ts` module provides:
- **50-state coverage:** All US states mapped to 7 regional patterns (northeast, midwest, west_coast, southeast, southwest, mountain, tourist_market) plus Costa Rica
- **Monthly buyer behavior:** Tracks receptiveness levels, buyer mood, best categories to pitch, and categories to avoid based on current month
- **Regional characteristics:** Peak/low seasons, buying cycles, strong categories, and strategic guidance per region
- **Control state awareness:** Identifies states with less distributor flexibility and longer lead times
- **Tourist market detection:** Special handling for high-tourism cities (Miami, Las Vegas, Nashville, etc.)

Location data (city, state, country) flows from account → StageOptions → AI prompt. Seasonal context is computed at Stage 1 and cached through subsequent stages via `seasonalContextCache`. Non-US/non-Costa Rica locations skip seasonal context gracefully.

### Social Intelligence Gathering
Automatic social media intelligence collection for accounts using Puppeteer, including website link extraction, Instagram profile scraping (bio, followers, posts), and content analysis. Data is gathered in the background upon account creation or manually refreshed, and integrated into BARSCAN reports.

### Wine Intelligence Report
AI-powered wine sales analysis available as a separate tab after Stage 5 completion. It provides sections on wine overview, analysis (BTG margin, category gaps), tactics (SKU suggestions, staff scripts), preparation (opportunities, priority SKUs), and a mini Brand Spotlight for wine brands.

### Brand Spotlight Subtabs
The Brand Spotlight tab now supports category-based subtabs for Spirits and Wine, allowing for organized display of brand-controlled content with Paid Intensity.

### One-Way Messaging System
Enables org admins to send messages to sales reps via Softr. Messages appear as notifications on the iOS app Home screen (MessageSquare icon popover). Features multi-tenant data isolation with three-layer security:
- **Route level:** Requires userId and companyId from session (401/403 if missing)
- **Input validation:** Strict Airtable record ID format validation prevents injection
- **In-code authorization:** Exact matching for userId (array includes) and companyId (strict equality)

**Airtable Schema ("User Messages" table):**
- Message (long text) - message content
- Title (single line text) - message title from admin
- Users (linked to Users table) - target recipient(s)
- Company (linked to Companies table) - company association
- Read (checkbox) - read status
- Created (created date) - timestamp

### Document Intelligence Analysis
Pre-digests documents marked with "Add to Analysis" checkbox in Airtable to deepen report quality. Uses a 60-second debounce to batch multiple document uploads efficiently.

**Webhook Endpoints:**
- `POST /api/internal/document-intelligence/company` - Triggers company document analysis
- `POST /api/internal/document-intelligence/brand` - Triggers brand document analysis

**Flow:**
1. Admin checks "Add to Analysis" on documents in Airtable
2. Airtable automation triggers webhook with 60-second debounce window
3. System fetches all checked documents, extracts text (PDF/images), runs AI analysis
4. Analyzed intelligence stored back in "Analyzed Intelligence" field, checkbox unchecked
5. Pre-digested intelligence automatically injected into BARSCAN, Action, and Intelligence reports

**Airtable Fields Required:**
- `Add to Analysis` (Checkbox) - Triggers analysis when checked
- `Analyzed Intelligence` (Long Text) - Stores AI-generated summary
- `Analysis Date` (Date) - Tracks when analysis was last run

**Company Documents Intelligence:** Stored per company/distributor for contextual company-wide insights.
**Brand Documents Intelligence:** Stored per brand, only for brands the distributor represents, used for richer product recommendations.

## External Dependencies

### AI Services
**OpenAI API:** Used for menu text extraction, pitch generation, and pour cost calculations.
- **GPT-5:** Primary model for all report generation, menu analysis, action reports, and meeting analysis.
- **GPT-5-mini:** Used for lighter classification tasks.

### Database
**PostgreSQL:** Primary database, integrated via Neon serverless and Drizzle ORM.

### Payment Processing
**Stripe:** For subscription billing, credit packs, and seat add-ons (checkout sessions, customer portal, webhooks).

### CRM/Data Management
**Airtable:** Manages users, companies, accounts, reports, company documents, brands, and brand feedback analytics.
- **Caching:** 5-minute in-memory cache for accounts and visits queries to improve mobile loading performance. Cache automatically invalidates on create/update/delete operations.

### UI Libraries
**Radix UI:** Accessible UI component primitives.
**Lucide React:** Icon library.
**TanStack Query:** Server state management and caching.
**React Hook Form (with Zod):** Form validation.
**Tailwind CSS:** Utility-first styling.