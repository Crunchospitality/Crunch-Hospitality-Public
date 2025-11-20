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