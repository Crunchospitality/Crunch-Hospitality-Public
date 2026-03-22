# Crunch Hospitality — AI Sales Intelligence for Beverage Distribution

**TL;DR:** AI-generated sales intelligence from restaurant menus. Built for a $200B+ industry that still runs on gut instinct and spreadsheets.

---

## What We Built

Crunch Hospitality is a mobile-first AI tool for beverage distributor sales reps. A rep photographs or uploads a restaurant menu on-site. Within minutes, the system produces a full account brief — matched product recommendations, pour cost analysis, competitive gap map, sales tactics, and a shareable PDF — calibrated to the exact brands that distributor carries.

The product is in use. The output changes the quality of the sales conversation.

---

## The AI Pipeline

Every report runs through BARSCAN V2: a 6-stage sequential AI pipeline on GPT-5.2 where each stage generates focused output, saves state, and gates progression. Context — including prior visit history and seasonal intelligence — carries forward across all stages.

| Stage | Output |
|---|---|
| 1 — Overview | Account snapshot, venue classification, menu analysis |
| 2 — Tactics | Sales tactics, strategic questions, opening lines |
| 3 — Analysis | Product recommendations, opportunity map, pour cost, competitive presence |
| 4 — Wine Deep Dive | Program summary, BTG margin analysis, gap analysis, tactical SKU suggestions |
| 5 — Prep | Pre-meeting checklist, deal structure, custom cocktail concept |
| 6 — Brand Spotlight | Featured brand content by category, incentive visibility, PDF generation |

17 GPT-5.2 API calls across the full pipeline. PDF export triggers only after Stage 6 — the report is never partial.

Stage 1 embeds WSET Level 4 knowledge: a venue classification framework (fine dining, cocktail bars, casual dining, nightlife, hotels) with real-world pricing benchmarks per category — craft cocktail pricing by venue tier, BTG wine pricing bands, bottle service ranges — trained on actual bar menus from Miami accounts.

---

## Menu Intelligence

Menus upload as PDF, JPG, or PNG. Multi-page PDFs are rendered page-by-page at 200 DPI using `pdftoppm`, then processed individually through Vision API and recombined. The system automatically detects price lists and catalogs by filename keywords (`price`, `wholesale`, `catalog`, `sku`) and applies extended extraction: 30 pages at 6,000 tokens per page instead of the standard 10 pages at 4,000.

Menu parsing uses GPT-5.2 function calling with a strict output schema — every item extracted with name, price, category (`cocktail`, `wine`, `beer`, `spirits`, `rtd`, `food`), subcategory, spirit ingredients by brand name, and all ingredients. Wine pricing is handled precisely: the parser distinguishes BTG from bottle prices across every format restaurants use (`$16/$60`, `16|60`, `Glass 16 Bottle 60`, stacked single-line pairs) and correctly ignores bin numbers that visually resemble prices.

Extracted items are matched against the distributor's SKU catalog. Pour cost is calculated automatically: price list documents are parsed for brand name, bottle size (50ml through 1.75L, all standard formats), and wholesale price, then converted to cost-per-oz and crossed against the menu's selling prices.

---

## Intelligence Layers

**Account intelligence** — Google Places data captured at account creation. A background scraper pulls website HTML and Instagram profiles — follower count, bio, post count, recent captions and hashtags — and injects it into the AI context for each report.

**Visit history** — Prior visit data (up to 3 visits, 90-day window) is summarized and injected at Stage 1 with a hard cap of 2,500 tokens. The system compares current menu text against prior visit menus to detect additions, removals, and price changes, surfacing them in the report.

**Document intelligence** — Brand and company documents are pre-digested via Airtable webhook with a 60-second debounce window to batch concurrent admin uploads. AI summaries are stored back in Airtable and automatically injected into every subsequent report — reps get institutional knowledge without reading a deck.

**Seasonal intelligence** — All 50 US states mapped to 7 regional buyer behavior patterns. Tourist markets (Las Vegas, New Orleans, Nashville, Hawaii, Miami) handled separately. Monthly receptiveness levels, best pitch categories, and categories to avoid are injected per-stage based on account location and current month.

---

## Commercial Infrastructure

- **Multi-tenant SaaS** — fully isolated data, brand portfolios, and user bases per distributor company
- **Stripe billing** — subscription checkout (monthly/annual), per-seat add-ons, usage-based credit pack purchases; webhook-driven entitlement with usage tracked per user and company back to Airtable
- **Usage tracking** — every `Report Generated`, `Action Report`, and `Credit Pack Purchased` event written to Airtable with company, user, and credit count for billing reconciliation
- **Role-based access** — rep vs. admin permissions; one-way admin-to-rep messaging with route-level auth, input validation, and in-code authorization checks
- **Multi-region** — Costa Rica and Florida operating zones with localized UI, territory-filtered brand portfolios, and region-aware AI output

---

## Technical Build

**Stack:** React 18 + TypeScript (Vite) · Express.js · PostgreSQL (Neon + Drizzle ORM) · OpenAI GPT-5.2 · Stripe · Airtable (18 tables) · Google Places API · Puppeteer · Cloud Object Storage

**Scale:** 60,000+ lines of TypeScript · 21 server modules · 47 REST API endpoints

**Hard problems solved:**

*AI context overflow* — Visit history capped at 2,500 tokens (10,000 chars) and summarized before injection. Accumulated raw history degrades output quality and blows the context window; structured summarization maintains signal without the noise.

*PDF OCR at scale* — Multi-page PDFs can't be passed as a single blob. Pages render individually at 200 DPI through Vision API with per-page prompts tuned to document type (menu vs. price catalog). Extraction tested at 8,000+ characters per multi-page menu.

*Wine price parsing* — Restaurant wine lists use inconsistent dual-pricing formats. The parser handles every real-world format and has explicit rules to distinguish bin numbers from prices — a subtle problem that causes silent extraction errors if missed.

*Mobile performance on cellular* — Airtable queries cached in-memory with 5-minute TTL and targeted invalidation on every write operation. Without this the app was too slow for field use on LTE.

*Report integrity* — Visit deduplication on rapid submission. `barscanAnalysis` fields validated on load — corrupted or incomplete structures surface to the user instead of rendering broken UI silently.

**Iterations driven by field use:**

The original design had a separate Reports tab. After watching reps use it mid-visit, the entire flow collapsed into a single progressive Summary page. Pour cost analysis was added when reps needed margin data to defend premium SKU pitches to price-sensitive buyers. The Wine Deep Dive became a standalone stage after wine-heavy hotel and fine dining accounts proved to be a recurring use case the general analysis stage couldn't serve with enough depth.

---

## My Role

I led product direction, BARSCAN workflow architecture, commercial strategy, and all feature prioritization. I defined what the AI produces, how reps interact with it in the field, and how the business model is structured. Every major decision — report architecture, billing model, mobile UX, AI output schema — came from me.

---

## Outcome

The average beverage sales rep covers 8–12 accounts per day with almost no preparation time. BARSCAN compresses 30–45 minutes of research into a rep-ready brief generated on-site from a menu photo. That changes both the quality of the pitch and the confidence behind it.

The beverage distribution market processes hundreds of billions in annual sales through a rep model that is almost entirely analog. Crunch Hospitality is infrastructure for that workflow — the first time these reps have had a real data layer at the point of sale. The commercial pull from distributors is immediate once they see it work.
