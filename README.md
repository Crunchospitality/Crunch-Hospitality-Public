# Crunch Hospitality

AI-powered mobile sales tool for beverage distributor reps. Uploads a restaurant menu, generates a full account brief: product recommendations, pour cost analysis, competitive gaps, sales tactics, and a shareable PDF.

## How It Works

A rep uploads or photographs a restaurant or hotel menu. The BARSCAN V2 pipeline runs a 6-stage sequential AI analysis and produces a rep-ready account brief calibrated to the exact brands that distributor carries.

| Stage | Output |
|---|---|
| 1 — Overview | Account snapshot, venue profile, menu analysis |
| 2 — Tactics | Sales tactics, strategic questions, opening lines |
| 3 — Analysis | Product recommendations, opportunity map, pour cost |
| 4 — Wine Deep Dive | BTG margin analysis, gap analysis, tactical SKU suggestions |
| 5 — Prep | Pre-meeting checklist, deal structure, custom cocktail concept |
| 6 — Brand Spotlight | Featured brand content by category, incentives, PDF generation |

17 GPT-5.2 API calls across the pipeline. Reports only generate after the full sequence completes.

## Tech Stack

**Frontend:** React 18 + TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Wouter

**Backend:** Express.js + TypeScript (ESM), PostgreSQL via Neon + Drizzle ORM, Multer for file uploads

**AI:** OpenAI GPT-5.2 — menu OCR via Vision API (pdftoppm page-by-page rendering), structured extraction via function calling, 6-stage report generation

**Integrations:** Airtable (18 tables — users, accounts, brands, documents, incentives, reports, billing), Stripe (subscriptions + credit packs), Google Places API, Cloud Object Storage

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (Neon recommended)
- Airtable base configured per [AIRTABLE_SETUP.md](./AIRTABLE_SETUP.md)
- API keys listed in `.env.example`

### Installation

```bash
npm install
cp .env.example .env   # fill in your keys
npm run dev
```

The app runs on port 5000 (Express serves both API and Vite frontend).

### Environment Variables

See [`.env.example`](./.env.example) for the full list. Required:

- `OPENAI_API_KEY`
- `AIRTABLE_PAT` + `AIRTABLE_BASE_ID`
- `STRIPE_SECRET_KEY` + `STRIPE_PUBLISHABLE_KEY` + `STRIPE_WEBHOOK_SECRET`
- `GOOGLE_PLACES_API_KEY`
- `DATABASE_URL`

## Project Structure

```
├── client/                   # React frontend
│   └── src/
│       ├── pages/            # 20 route pages
│       ├── components/       # UI components (shadcn/ui base)
│       └── lib/              # Query client, utilities
├── server/                   # Express backend
│   ├── ai.ts                 # All OpenAI calls — 6-stage BARSCAN pipeline
│   ├── airtable-storage.ts   # Airtable integration layer (18 tables)
│   ├── routes.ts             # 47 REST API endpoints
│   ├── menu-intelligence.ts  # Structured menu parsing + pour cost
│   ├── account-history.ts    # Prior visit context + menu diff
│   ├── document-intelligence.ts  # Webhook-triggered doc pre-digestion
│   ├── social-scraper.ts     # Website + Instagram scraping
│   ├── seasonality.ts        # 50-state buyer behavior context
│   ├── stripe-routes.ts      # Billing — subscriptions, credits, seats
│   ├── report-generator.ts   # PDF generation
│   └── usage-tracking.ts     # Per-user credit tracking to Airtable
└── shared/
    └── schema.ts             # Drizzle schema + Zod types
```

## Airtable Setup

See [AIRTABLE_SETUP.md](./AIRTABLE_SETUP.md) for the full table schema and field definitions required to run the app.

## Billing

Stripe handles three purchase modes: base subscription (monthly/annual), per-seat add-ons, and usage-based credit packs. Every report generation event is tracked back to Airtable for reconciliation. See [stripe-routes.ts](./server/stripe-routes.ts).

## Multi-Region Support

Costa Rica and Florida operate as distinct zones with localized UI (Spanish/English), territory-filtered brand portfolios, and regional AI output. A 50-state seasonal intelligence module (see [seasonality.ts](./server/seasonality.ts)) injects buyer behavior context by region and month into every report.

## License

Proprietary — Crunch Hospitality
