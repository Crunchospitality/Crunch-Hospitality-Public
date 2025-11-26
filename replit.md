# Spirit Sales Companion - AI-Powered Pitch Assistant

## Overview

Spirit Sales Companion is a mobile-first web application for liquor sales professionals. It analyzes restaurant menus to generate AI-powered pitch recommendations and pour cost analysis, enabling data-driven sales pitches. Its core purpose is to provide sales teams with actionable insights while visiting accounts, integrating account management, document uploads, and AI analysis for personalized recommendations and profitability insights.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend

**Framework:** React 18 with TypeScript (Vite).
**Routing:** Wouter (lightweight client-side routing).
**State Management:** TanStack Query for server state, React hooks for local state, session storage for temporary data.
**UI/UX:** shadcn/ui (Radix UI primitives) with Tailwind CSS. Mobile-first design with fixed bottom navigation, Material Design inspiration, minimum 48px tap targets, and responsive breakpoints.
**Design:** Custom design system inspired by productivity apps, Inter/Work Sans typography, dark mode support.

### Backend

**Framework:** Express.js with TypeScript (ESM modules).
**API Design:** RESTful endpoints for accounts, company documents, visits, and AI analysis.
**File Upload:** Multer middleware for menu uploads (PDF, JPG, PNG, max 10MB) stored locally.
**Storage:** In-memory storage (MemStorage) with an `IStorage` interface, designed for future migration to PostgreSQL + Drizzle ORM.
**Key Decisions:** Separation of storage interface, server-side file storage, Express middleware for logging and JSON parsing.

### Data Schema (Drizzle ORM)

**Database:** PostgreSQL via Neon serverless driver.
**Tables:** `accounts`, `company_documents`, `visits`, `pitch_recommendations`, `pour_cost_analysis`.
**Design:** One-to-many relationships, array columns for multi-value fields, decimal precision for financial data, UUIDs for primary keys.

### Multi-Region Support

**Regions:** Costa Rica (Spanish UI) and Florida (English UI), each with distinct spirit portfolios.
**Location Management:** Location stored in localStorage and React Context, with a route guard for selection.
**Database Scoping:** `accounts` and `company_documents` tables include a `location` field; all queries are location-filtered.
**Translation:** `LocationContext` provides a `t()` function for translations, auto-selecting language based on region.
**AI Localization:** AI analysis accepts a `language` parameter, generating responses and using company documents specific to the location.

### BARSCAN V2 Methodology

**Enhanced Analysis:** Comprehensive AI analysis for pitch generation, including:
- **Account Profiling:** Deeper venue understanding (website, social media, concept, clientele, price tier, menu style).
- **Comprehensive Sections:** 14 detailed sections covering report metadata, account snapshot, beverage program analysis, opportunity mapping, product recommendations, sales tactics, strategic questions, deal structure, pre-meeting checklist, pour cost analysis, competition analysis, custom cocktails, and follow-up plans.
- **Brand Analytics Integration:** Zone-based filtering, Paid Intensity weighting for brand prioritization in recommendations, and `BrandFeedbackRecord` for analytics tracking.
- **Brand Documents:** Product catalogs, price lists, and training materials linked to specific brands in Airtable. These documents are extracted and included in AI context to generate accurate Brand Spotlight sections with product descriptions, wholesale pricing, and menu-specific pairing recommendations.
- **Brand Spotlight:** AI-generated section featuring priority brands (sorted by Paid Intensity) with product catalogs, menu pairings specific to the restaurant being analyzed, and tailored pitch strategies.
- **UI/UX:** Redesigned summary page with a 4-tab interface, professional card-based layout, and share functionality.

### Meeting Mode & Action Items

**Complete Sales Workflow:** After reviewing the BARSCAN analysis, sales reps can continue to Meeting Mode to document their meeting outcomes and generate action items.

**Flow:**
1. **Summary Page:** "Continue to Meeting Mode" button leads to meeting notes entry
2. **Meeting Notes Page:** Large text input for documenting meeting outcomes, buyer reactions, objections, and commitments
3. **Action Report Generation:** AI compares meeting notes against the original BARSCAN analysis to generate:
   - Meeting summary and key outcomes
   - Comparison to planned pitch (products presented, buyer reaction, objections handled)
   - Unexpected opportunities discovered
   - Specific action items with due dates
   - Next steps and follow-up date

**Action Items:**
- Stored in Airtable "Action Items" table linked to Reports, Accounts, and Sales Reps
- Displayed on Home screen in "My Action Items" section with check-off functionality
- Visit cards show badge with pending action item count
- Admin visibility through Softr for management oversight

**API Endpoints:**
- `POST /api/visits/:id/action-report` - Generate action report from meeting notes
- `GET /api/action-items` - List user's action items
- `GET /api/visits/:id/action-items` - List action items for a specific visit
- `PATCH /api/action-items/:id` - Update action item status

### Brand Library & Workflow Documents

**Unified Brand Library:** Centralized document management for sales materials, integrated into the sales workflow.

**Airtable "Brand Documents" Table Fields:**
- `Name` - Document name/title
- `File / Link` - Attachment field containing the document (PDF, video, etc.)
- `Document Category` - Type of document (Sell Sheet, Pricing Sheet, Brand Presentation, Recipe/Cocktail Menu, Training Video, Training PDF, Incentive Flyer, POS Material, Brand Playbook, Seasonal Push, Other)
- `Intended Use` - Multi-select: Pre-Meeting Prep, Pitch Support, Follow-Up Material
- `Territory Visibility` - Multi-select for zone filtering; empty = all territories (national docs)
- `Visible to Reps?` - Checkbox to control visibility
- `Incentives` - Link to related incentive record
- `Notes` - Internal notes about the document

**Brand Library Page (`/brand-library`):**
- Accessible from bottom navigation (Library icon)
- Documents grouped by brand, sorted by category
- Filtering by document category
- Cards show category badges with color coding
- Click to open documents in new tab

**Workflow Document Integration:**
- `PreMeetingDocuments` - Collapsible section in Summary page Prep tab, showing "Pre-Meeting Prep" tagged documents
- `PitchDocuments` - Expanded section at top of Meeting Notes page for quick access during meetings
- `FollowUpDocuments` - Collapsible section in Action Report page after Next Steps

**API Endpoints:**
- `GET /api/brand-library` - List all brand documents for user's company, filtered by territory and visibility
- `GET /api/visits/:id/documents` - Get workflow-specific documents (preMeetingDocuments, pitchDocuments, followUpDocuments)

### Crunch Training Data Integration

**Training Data Source:** "Crunch Training Data" tab in Airtable containing zone-specific training materials, best practices, and sales methodologies.

**Airtable Fields:**
- `Name` - Document name/title
- `Filename` - Attachment field containing the training document (PDF, etc.)
- `Country` - Country filter (e.g., "USA")
- `Zone` - Multi-select field for zone filtering (e.g., ["South FL", "Central FL"])
- `Type of Document` - Document category (e.g., "Sales Guide", "Product Training")

**How It Works:**
- Training data is fetched from Airtable and cached server-side (5-minute TTL)
- Zone-based filtering: Documents are matched to accounts based on their zone
- All AI analysis (BARSCAN, Action Reports) includes relevant training context
- AI applies training principles to recommendations, sales tactics, and follow-up strategies

**Cache Management:**
- `POST /api/admin/refresh-training-data` - Admin endpoint to clear training data cache
- `GET /api/training-data?zone=X&country=Y` - Debug endpoint to view available training data

### Master System Prompt & AI Data Priority (NEW)

**Data Priority Stack (Highest to Lowest):**
1. **Company-Specific Training Data** - Company portfolio, pricing, brand messaging, sales strategy (HIGHEST PRIORITY)
2. **Company Plan Features** - Plan gating for Preferred Brands and advanced features
3. **Preferred Brand Logic** - Simple or Advanced mode based on company configuration
4. **Brand Documents** - Product catalogs, SKUs, cocktail applications, positioning
5. **Crunch Global Training Data** - Industry knowledge, pour cost formulas, sales methodology (SUPPORTIVE ONLY)
6. **Public Data & Menu Files** - Venue menus, website, reviews, social media
7. **Runtime Data** - Zone, distributor area, brand availability

**No-Fabrication Rules:**
- AI NEVER invents brands, SKUs, incentives, prices, or seasonal programs
- Only uses products from company portfolio with EXACT names and prices
- Clearly states uncertainty when data is missing

### Preferred Brand Mode & Priority System

**Brand Priority Modes:** Companies can configure how brands are prioritized in recommendations:
- **Simple Mode:** All brands from "Preferred Brands (Simple)" field get equal priority (score=1). Non-preferred brands get score=0. Basic bias in recommendations without forcing inappropriate fits.
- **Advanced Mode:** Uses "Preferred Brand Settings" table with configurable priority levels (Low=1, Medium=2, High=3, Distributor Priority Push=4), zone eligibility, and seasonal date ranges.

**Airtable "Preferred Brand Settings" Table (for Advanced Mode):**
- `Company` - Link to Companies table
- `Brand` - Link to Brands table
- `Priority` - Single select: Low, Medium, High, Distributor Priority Push
- `Seasonal Program` - Optional program identifier
- `Start Date` / `End Date` - Optional date range for seasonal pushes
- `Active` - Checkbox for enabling/disabling

**Advanced Mode AI Rules:**
- Only recommend brands active in the rep's zone
- Apply stronger bias to high-priority brands
- Emphasize seasonal program brands when active
- Zone eligibility is mandatory - never recommend brands not available in zone
- Must remain credible - don't force inappropriate recommendations

### Brand Spotlight (Paid Placement)

**Separate from Preferred Brand Logic** - Brand Spotlight exists for PAID brand partnerships.

**Category-Based Layout:**
- Spirits, Wine, Beer, RTD, N/A
- Maximum 5 brands per category
- "NO BRAND SPONSORED" when category has no paid brands for zone

**Each Brand Block Includes:**
- Brand overview from Brand Documents
- Relevant SKUs and pricing
- How brand fits this specific Account
- Menu pairings and pitch strategy

### Incentives System

**Incentive Visibility Modes:**
- `Show in Pre-Meeting` - Displayed during report review
- `Show in Meeting Mode` - Quick access during meetings
- `Show in Post-Meeting` - Follow-up recommendations
- `Highlight in Recommendations` - AI emphasizes in analysis

**Airtable "Incentives" Table:**
- `Company` - Link to Companies table
- `Active` - Checkbox for enabling/disabling
- `Brands` - Link to Brands table
- `Visibility Mode` - Multi-select for phase filtering
- `Required Priority Boost` - Checkbox: When true, adds +1 to brand's priority score
- `Territories` - Multi-select for zone-based filtering
- `Eligible Reps` - Link to Users table for rep-specific incentives
- `Start Date` / `End Date` - Date range for activation

**Brand Priority Scoring:**
1. Base score from Simple mode (all 1) or Advanced settings (1-4)
2. +1 incentive boost if brand has active incentive with "Required Priority Boost"
3. Tie-breaking by original Paid Intensity

**API Response Enhancements:**
- `/api/visits/analyze` now includes `brandPriorities`, `incentivesPreMeeting`, `recommendedDocumentsPreMeeting`
- `/api/visits/:id/action-report` includes `brandPriorities`, `incentivesPostMeeting`, `recommendedDocumentsPostMeeting`
- `/api/visits/:id/documents` includes phase-specific incentives for each workflow stage

**Frontend Components:**
- `IncentiveSection` - Collapsible incentive cards with priority boost badges
- `BrandPriorityBadges` - Color-coded brand ranking with incentive boost indicators

## External Dependencies

**AI Services:**
- **OpenAI API:** Used for menu text extraction, pitch generation, and pour cost calculations (GPT models). Accessed server-side for security.

**Database:**
- **PostgreSQL:** Primary database, integrated via Neon serverless and Drizzle ORM.

**Payment Processing:**
- **Stripe:** For subscription billing and credit pack purchases, including checkout sessions, customer portal, and webhook handling.

**CRM/Data Management:**
- **Airtable:** Integrated for managing users, companies, accounts, reports, company documents, brands, and brand feedback analytics.

**UI Libraries:**
- **Radix UI:** Accessible UI component primitives.
- **Lucide React:** Icon library.
- **TanStack Query:** Server state management and caching.
- **React Hook Form (with Zod):** Form validation.
- **Tailwind CSS:** Utility-first styling.

**Development Tools:**
- **Vite:** Frontend build tool.
- **TypeScript:** Type safety.
- **ESBuild:** Production server bundling.
- **tsx:** TypeScript execution for development.

## iOS App Store Deployment

**Native Wrapper:** Capacitor wraps the live web app for App Store distribution.
**Configuration:** `capacitor.config.ts` with bundle ID `com.crunchospitality.spiritsales`.
**Approach:** The iOS app loads the production site at `https://app.crunchospitality.com` in a native shell.
**Build Guide:** See `IOS_BUILD_GUIDE.md` for complete Mac/Xcode instructions.

**Key Commands:**
- `npm run build` - Build production web assets
- `npx cap sync ios` - Sync web assets to iOS project
- `npx cap open ios` - Open in Xcode (Mac only)