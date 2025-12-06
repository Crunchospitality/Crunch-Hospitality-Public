# Spirit Sales Companion

AI-powered mobile sales tool for liquor sales professionals. Analyzes restaurant menus to generate intelligent pitch recommendations and pour cost analysis.

## Overview

Spirit Sales Companion is a mobile-first web application that empowers liquor sales teams with data-driven insights during account visits. The platform integrates with Airtable for centralized data management and uses OpenAI to analyze menus and generate personalized sales strategies.

## Key Features

### BARSCAN V2 Analysis
Progressive 6-stage AI-powered analysis workflow:
1. **Overview** - Account snapshot, venue profile, menu analysis
2. **Tactics** - Sales tactics, strategic questions, opening lines
3. **Analysis** - Opportunity mapping, product recommendations, pour cost calculations
4. **Wine Deep Dive** - Comprehensive wine program analysis with gap identification
5. **Prep** - Pre-meeting checklist, deal structure, custom cocktail suggestions
6. **Brand Spotlight** - Featured brand content with PDF report generation

### Core Capabilities
- **Menu Analysis** - Upload PDF/image menus for AI-powered extraction and analysis
- **Pour Cost Calculator** - Profitability analysis using price list data
- **Account Management** - Account lifecycle management with Airtable sync
- **Meeting Mode** - Document meeting outcomes with AI-driven action reports
- **Brand Library** - Access to sales materials and brand documents from Airtable
- **Multi-Region Support** - Costa Rica and Florida zones with distinct spirit portfolios

### Report Generation
- Comprehensive PDF reports generated after Stage 6 completion
- Reports synced back to Airtable with document attachments
- Shareable summary content for each analysis stage

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- Tailwind CSS with shadcn/ui components
- TanStack Query for server state management
- Wouter for client-side routing
- Framer Motion for animations

### Backend
- Express.js with TypeScript (ESM modules)
- In-memory storage with IStorage interface (designed for future database migration)
- Multer for file uploads (PDF, JPG, PNG, max 10MB)
- pdf-lib for PDF generation

### Integrations
- **Airtable** - Primary data store for accounts, visits, documents, and brands
- **OpenAI** - Menu text extraction and AI analysis (via Replit AI Integrations)
- **Replit Object Storage** - File storage for menus and generated reports
- **Google Places API** - Account creation with location data enrichment

## Getting Started

### Prerequisites
- Node.js 18+
- Airtable account with configured base
- Required API keys (see Environment Variables)

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The application runs on port 5000.

### Environment Variables

Required secrets:
- `AIRTABLE_PAT` - Airtable Personal Access Token
- `AIRTABLE_BASE_ID` - Airtable Base ID
- `GOOGLE_PLACES_API_KEY` - Google Places API key

Optional/Auto-configured:
- OpenAI API key is provided via Replit AI Integrations
- Object storage is configured via Replit's built-in Object Storage

### Airtable Configuration

The application expects the following tables in your Airtable base:
- **Accounts** - Account records with fields for name, address, zone, company
- **Visits** - Visit records linked to accounts with BARSCAN analysis data
- **Company Documents** - Brand materials, price lists, training documents
- **Brands** - Brand catalog with SKU information and pricing

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Route pages
│   │   ├── hooks/          # Custom React hooks
│   │   └── lib/            # Utilities and helpers
├── server/                 # Express backend
│   ├── routes.ts           # API endpoints
│   ├── airtable-storage.ts # Airtable integration layer
│   ├── objectStorage.ts    # Replit Object Storage wrapper
│   ├── reportGenerator.ts  # PDF generation
│   └── storage.ts          # Storage interface
├── shared/                 # Shared types and schemas
│   └── schema.ts           # Data types and Zod schemas
└── attached_assets/        # Uploaded files and generated content
```

## API Endpoints

### Accounts
- `GET /api/accounts` - List accounts (filtered by company/zone)
- `POST /api/accounts` - Create new account
- `GET /api/accounts/:id` - Get account details
- `PUT /api/accounts/:id` - Update account

### Visits
- `GET /api/visits/:id` - Get visit with analysis
- `POST /api/visits` - Create new visit
- `POST /api/visits/:id/generate-stage` - Generate BARSCAN stage

### Documents
- `GET /api/company-documents` - List company documents
- `POST /api/upload-menu` - Upload menu for analysis

## Mobile Design

The application is designed with a mobile-first approach featuring:
- iOS-native feel with smooth interactions
- Horizontally scrollable tab navigation with pill-style design
- Bottom navigation bar with safe area support
- Dark theme optimized for field use

## License

Proprietary - Crunch Hospitality
