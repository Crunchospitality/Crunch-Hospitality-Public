# Spirit Sales Companion - AI-Powered Pitch Assistant

## Overview

Spirit Sales Companion is a mobile-first web application designed for liquor sales professionals. The app analyzes restaurant menus (food and cocktail) and generates AI-powered pitch recommendations and pour cost analysis to help sales teams make informed, data-driven pitches to their accounts.

**Core Functionality:**
- Account management for tracking customer visits
- Document upload system for menus and company materials
- AI-powered analysis using OpenAI to generate personalized pitch recommendations
- Pour cost analysis for profitability insights
- Mobile-optimized interface with bottom navigation

**Target Users:** Field sales representatives in the liquor distribution industry who need quick, actionable insights while visiting accounts.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework:** React 18 with TypeScript, built using Vite for development and production builds.

**Routing:** Wouter (lightweight client-side routing)
- Simple page-based routing without complex nested routes
- Session storage for passing data between upload and summary views

**State Management:**
- TanStack Query (React Query) for server state management
- Local component state with React hooks
- Session storage for temporary visit data

**UI Framework:** shadcn/ui (Radix UI primitives) with Tailwind CSS
- Material Design-inspired mobile-first components
- Custom design system based on productivity apps (Linear, Notion, Asana)
- Inter/Work Sans typography via Google Fonts
- Dark mode support with CSS custom properties

**Key Design Decisions:**
- Mobile-first with fixed bottom navigation for thumb-friendly operation
- Minimum 48px tap targets for mobile usability
- Responsive breakpoint at 768px (tablet/desktop)
- Single-column layout on mobile, two-column on larger screens

### Backend Architecture

**Server Framework:** Express.js with TypeScript (ESM modules)

**API Design:** RESTful endpoints with conventional HTTP methods
- `/api/accounts` - Account CRUD operations
- `/api/company-documents` - Document management
- `/api/visits` - Visit tracking and analysis endpoint
- `/api/visits/analyze` - Main AI analysis endpoint accepting multipart form data

**File Upload:** Multer middleware for handling menu uploads
- 10MB file size limit
- Files stored in local `uploads/` directory
- Supports PDF, JPG, PNG formats

**Storage Layer:** In-memory storage implementation (MemStorage)
- Implements IStorage interface for easy database migration
- Uses Map structures for data persistence during runtime
- **Migration Path:** Designed to be replaced with PostgreSQL + Drizzle ORM

**Key Architectural Decisions:**
- Separation of storage interface from implementation allows future database integration
- Server-side file storage (currently local, can migrate to cloud storage)
- Express middleware for request logging and JSON body parsing

### Data Schema (Drizzle ORM)

**Database Setup:** PostgreSQL via Neon serverless driver
- Connection pooling with `@neondatabase/serverless`
- Drizzle ORM for type-safe queries
- Schema defined in `shared/schema.ts` for type sharing

**Core Tables:**
1. **accounts** - Customer accounts (id, name, type, lastVisit)
2. **company_documents** - Internal sales materials (product catalogs, guides)
3. **visits** - Visit records with uploaded menu filenames
4. **pitch_recommendations** - AI-generated product recommendations per visit
5. **pour_cost_analysis** - Profitability analysis per cocktail/spirit combination

**Design Rationale:**
- One-to-many relationships (visit → recommendations, visit → pour cost items)
- Array columns for multi-value fields (keyPoints, pairingSuggestions)
- Decimal precision for financial calculations (prices, costs, percentages)
- UUIDs for primary keys via `gen_random_uuid()`

### External Dependencies

**AI Services:**
- **OpenAI API** (GPT models) - Menu text extraction and pitch generation
  - Used for: Analyzing menu content, generating pitch recommendations, pour cost calculations
  - API key required via `OPENAI_API_KEY` environment variable
  - Client instantiation in `server/ai.ts`

**Database:**
- **PostgreSQL** (via Neon serverless)
  - Connection string via `DATABASE_URL` environment variable
  - Drizzle ORM for schema management and queries
  - Migration files in `/migrations` directory

**Third-Party UI Libraries:**
- **Radix UI** - Accessible component primitives (dialogs, dropdowns, tabs, etc.)
- **Lucide React** - Icon library for UI elements
- **TanStack Query** - Server state synchronization and caching
- **React Hook Form** with Zod resolvers - Form validation
- **Tailwind CSS** - Utility-first styling with custom design tokens

**Development Tools:**
- **Vite** - Build tool with HMR and dev server
- **TypeScript** - Type safety across client/server/shared code
- **ESBuild** - Production server bundling
- **tsx** - TypeScript execution for development server

**Key Integration Points:**
- OpenAI API calls made from server-side only (API key security)
- Multer handles file uploads before AI processing
- Session storage bridges upload → summary pages (temporary data)
- Query client manages cache invalidation after mutations

## Multi-Region Support

**Location System:**
- Two regions: Costa Rica (Spanish UI) and Florida (English UI)
- Each region has its own spirit portfolio (company documents)
- Location stored in localStorage and React Context
- Route guard redirects to location selection if not set

**Database Location Scoping:**
- `accounts` table has `location` field (costa-rica/florida)
- `company_documents` table has `location` field
- All GET endpoints filter by location query parameter
- All POST endpoints require and validate location field

**Translation System:**
- `LocationContext` provides `t()` function for translations
- Translations defined in `client/src/lib/translations.ts`
- Language auto-selected based on location (es for Costa Rica, en for Florida)
- UI components use `useTranslation()` hook

**Location Switcher:**
- MapPin dropdown button in Home page header
- `clearLocation()` function clears state and redirects to selection screen
- Prevents cross-region data leakage

**AI Localization:**
- `analyzeMenusAndGeneratePitch()` accepts `language` parameter
- Spanish mode generates all AI responses in Spanish
- Analysis uses location-specific company documents only

## Recent Changes

**Brand Specials Integration (November 25, 2025):**
- Integrated Airtable "Brands" table to display brand promotions in sales reports
- **Brand Type & Schema:**
  - Brand type added to `shared/schema.ts` with fields: name, active, category, zone (multi-select), companies (linked), users, reports, website, Instagram, brand training docs (attachments), zone promotions (attachments)
  - Brands are company-exclusive and zone-specific
- **Backend Implementation:**
  - `getBrandsByCompany(companyId)` method in storage layer queries Airtable for active brands linked to company
  - `extractTextFromAttachmentURL()` helper downloads and extracts text from Airtable attachment URLs
  - Visit analysis endpoint fetches company brands and extracts text from training docs and zone promotions
  - Brand information incorporated into AI pitch generation via updated prompt
  - `brandSpecials` section added to BARSCAN analysis JSON with full brand metadata and attachment URLs
- **Frontend Display:**
  - New "Brand Specials" tab in Summary page (conditionally shown if brands exist)
  - Displays each brand with: category badge, zone tags, website/Instagram links, clickable zone promotion attachments, clickable training document attachments
  - All attachments link directly to Airtable URLs for download/viewing
- **Tenant Isolation:**
  - All brand queries filtered by companyId from user session
  - Cross-tenant brand access prevented
- **Zone Filtering:**
  - Currently shows all company brands (sales rep reviews zone badges to identify relevant promotions)
  - Future enhancement: Filter by account zone when zone field added to Accounts table

**Earlier Changes (November 21, 2025)

**BARSCAN V2 Implementation - Comprehensive Sales Intelligence Platform:**
- Completely overhauled AI analysis to follow comprehensive BARSCAN V2 methodology
- **Enhanced Account Profiling:**
  - Added website, Instagram, Facebook fields to accounts table
  - AI analyzes social media and online presence for deeper venue understanding
  - Venue details: type, concept, clientele, price tier, demographic, seating, atmosphere
  - Menu style classification (Classic/Craft-Culinary/Themed)
  - Guest reviews and feedback integration
- **Complete BARSCAN V2 Analysis Sections (14 total):**
  1. Report Metadata - Account name, country, report ID, created date, version
  2. Account Snapshot - Comprehensive venue overview
  3. About Account - Detailed venue profiling (7 data points)
  4. Menu Style - Classification and justification
  5. Reviews & Feedback - Guest insights and how to use them
  6. Current Beverage Program - Categories, style, pricing, gaps
  7. Opportunity Map - Specific cocktail-level placement opportunities
  8. Recommended Products - Priority SKUs with complete talk tracks
  9. Sales Tactics - Opening lines, positioning, sample phrases, pitch focus
  10. Strategic Questions - Targeted discovery questions (focus on alcoholic program)
  11. Deal Structure - Realistic first-step proposals
  12. Pre-Meeting Checklist - Actionable preparation items
  13. Pour Cost Analysis - Country-specific benchmarks (FL: 20%, CR: 30%), per-cocktail profitability
  14. Competition Analysis - Top competitor brands, substitution opportunities, cost comparisons
  15. Custom Cocktails - 2 signature cocktail recipes tailored to venue
  16. Follow-Up Plan - Post-meeting action steps
  17. Shareable Summary - Ready-to-send recap (3-6 bullets)
- **Frontend Updates:**
  - Summary page redesigned with 4-tab interface (Overview, Tactics, Analysis, Prep)
  - Professional card-based layout for all sections
  - Pour cost analysis with profitability tags
  - Competition analysis with substitution strategies
  - Custom cocktail recipes with complete specs
  - Share functionality for quick summary
  - Upload form includes website/Instagram/Facebook fields
- **Backend Updates:**
  - AI prompt comprehensively rewritten to follow all BARSCAN V2 instructions
  - Account creation/update handles social media fields
  - Country parameter drives pour cost benchmarks
  - Analysis returns complete structured data with all sections
- **Data Model:**
  - Database schema updated with website, instagram, facebook fields
  - Analysis stored as comprehensive JSON structure
  - Metadata tracking (report ID, version, timestamp)

**Multi-Region Implementation (November 20, 2025):**
- Complete location-scoped architecture for Costa Rica and Florida
- Database migrations adding location fields
- FormData normalization for browser compatibility
- Location switcher UI with proper state management

**Earlier Fixes:**
- Fixed company document text extraction
- AI prompts strictly use company products from catalogs