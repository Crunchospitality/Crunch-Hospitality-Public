# Crunch Hospitality — AI Sales Intelligence for Beverage Distribution

**TL;DR:** AI-generated sales intelligence from restaurant menus. Built for a $200B+ industry that still runs on gut instinct and spreadsheets.

---

## What We Built

Crunch Hospitality replaces the most broken part of liquor sales: walking into a restaurant cold, guessing what to pitch, and hoping your product knowledge is sharper than the buyer's indifference.

A rep photographs or uploads a restaurant menu. Within minutes, the system produces a full account brief — matched product recommendations, pour cost analysis, competitive gap map, sales tactics, and a shareable PDF — all calibrated to the specific brands that distributor carries.

The product is in use. The output changes the quality of the sales conversation.

---

## The AI Pipeline

Every report runs through a 6-stage sequential AI pipeline built on GPT-5.2. Each stage generates focused output, saves state, and gates progression. Context carries forward. Reps control the pace.

| Stage | Output |
|---|---|
| 1 — Overview | Account snapshot, venue profile, menu analysis |
| 2 — Tactics | Sales tactics, strategic questions, opening lines |
| 3 — Analysis | Product recommendations, opportunity map, pour cost, competitive presence |
| 4 — Wine Deep Dive | Program summary, gap analysis, BTG margin, tactical SKU suggestions |
| 5 — Prep | Pre-meeting checklist, deal structure, custom cocktail concept |
| 6 — Brand Spotlight | Featured brand content by category, incentives, PDF generation |

17 GPT-5.2 API calls across the full pipeline. PDF export triggers only after Stage 6 — the report is never partial.

---

## Intelligence Layer

**Menu scanning** — Multi-page PDFs are rendered page-by-page through Vision API. The system extracts dish names, ingredients, price points, and existing spirits from unstructured layouts, then matches items against the distributor's SKU catalog and runs automated pour cost calculations from uploaded wholesale price lists. Tested at 8,000+ characters extracted per document.

**Account intelligence** — Google Places data captured at account creation. Background Puppeteer scraping pulls website and Instagram data — follower count, bio, content tone — and feeds it into report context. Prior visit history (up to 90 days) is summarized and injected at Stage 1, giving the AI relationship continuity, not just a snapshot.

**Document intelligence** — Brand and company documents are pre-digested via Airtable webhook. AI summaries are stored and automatically injected into every report. Reps get institutional knowledge without reading a deck.

---

## Technical Build

**Stack:** React 18 + TypeScript (Vite) · Express.js · PostgreSQL (Neon + Drizzle ORM) · OpenAI GPT-5.2 · Stripe · Airtable · Google Places API · Puppeteer · Cloud Object Storage

**Scale:** 60,000+ lines of TypeScript · 21 server modules · 47 REST API endpoints · 18 Airtable tables

**Hard problems solved:**

*AI context overflow* — Visit history capped at ~2,500 tokens and summarized before injection. Without this, accumulated history degrades output quality and blows the context window.

*Menu OCR reliability* — Multi-page PDFs can't be passed as a single blob. Pages render individually through Vision API and recombine. This was the difference between partial extraction and complete menu intelligence.

*Mobile performance on cellular* — Airtable queries cached in-memory with 5-minute TTL and targeted invalidation per write. Without this the app was too slow for field use on LTE.

*Data integrity* — Visit deduplication on rapid submission. barscanAnalysis fields validated on load — corrupted structures surface to the user instead of rendering broken UI silently.

**Iterations driven by field use:**

The original design had a separate Reports tab. After watching reps use it mid-visit, the entire flow collapsed into a single progressive Summary page — fewer taps, faster on-site. Pour cost analysis was added when reps needed margin data to defend premium SKU pitches. The Wine Deep Dive became a standalone stage after wine-heavy accounts proved to be a recurring, high-value use case the general flow couldn't serve well enough.

---

## Commercial Infrastructure

- **Multi-tenant SaaS** — fully isolated data, brand portfolios, and user bases per distributor company
- **Stripe billing** — monthly/annual subscriptions, per-seat pricing, usage-based credit packs, webhook-driven entitlement
- **Multi-region** — Costa Rica and Florida zones with localized UI, territory-filtered portfolios, and a 50-state seasonal intelligence module injecting buyer behavior context by region and month
- **Role-based access** — rep vs. admin permissions, one-way admin messaging with three-layer security

---

## My Role

I led product direction, BARSCAN workflow architecture, commercial strategy, and all feature prioritization. I defined what the AI produces, how reps interact with it in the field, and how the business model is structured. Every major decision — report architecture, billing model, mobile UX, AI output format — came from me.

---

## Outcome

The average beverage sales rep covers 8–12 accounts per day with almost no preparation time. The BARSCAN system compresses 30–45 minutes of research into a rep-ready brief generated on-site from a menu photo.

The beverage distribution market processes hundreds of billions in annual sales through a rep model that is almost entirely analog. Crunch Hospitality is infrastructure for that workflow — the first time these reps have had a data layer at the point of sale. The commercial pull from distributors is immediate and obvious once they see it work.
