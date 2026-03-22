# Built an AI sales intelligence engine for beverage distributors

## Project

Crunch Hospitality is an AI-powered mobile sales tool for beverage distributor reps. A rep uploads or photographs a restaurant or hotel menu, and the system generates a full account brief: product recommendations, pour cost analysis, competitive gaps, sales tactics, and a shareable PDF report — calibrated to the exact brands that distributor carries.

## Why This Matters

Beverage distribution is relationship-driven and almost entirely analog. Reps walk into accounts with little preparation and rely on instinct instead of data. Crunch turns unstructured menu data into structured sales intelligence in minutes, on-site, from a phone.

## What I Built

I led product direction, workflow design, and commercialization. The core engine is BARSCAN V2: a 6-stage sequential AI pipeline built on GPT-5.2 that analyzes a menu and produces a rep-ready account brief. Stages cover account and venue profiling, sales tactics and opening angles, product recommendations and opportunity mapping, pour cost analysis, wine program gap analysis, pre-meeting prep, and brand spotlight content — with a full PDF generated at the end.

17 GPT-5.2 API calls across the pipeline. Reports only generate after the full sequence completes — the output is never partial.

Stage 1 embeds WSET Level 4 industry knowledge: venue classification by type (fine dining, cocktail bar, casual, nightlife, hotel), pricing benchmarks by category and tier, and real cocktail menu training data from Miami accounts. The AI starts from a calibrated baseline, not a blank slate.

## Technical Highlights

**Menu ingestion** — Menus upload as PDF, JPG, or PNG. Multi-page PDFs are rendered page-by-page at 200 DPI using `pdftoppm`, processed through Vision API individually, then recombined. The system detects price list documents by filename keywords (`wholesale`, `sku`, `catalog`) and applies extended extraction: 30 pages at 6,000 tokens per page instead of the standard 10 pages at 4,000.

**Wine price parsing** — Restaurants format by-the-glass and bottle prices inconsistently: `16/60`, `$16 | $60`, `Glass 16 Bottle 60`, stacked single-line pairs. The parser handles all real-world formats and has explicit rules to ignore bin numbers that visually resemble prices. Getting this wrong causes silent extraction errors.

**Pour cost** — Price list documents are parsed to extract brand name, bottle size (50ml through 1.75L), and wholesale price, then converted to cost-per-oz and crossed against the menu's selling prices. Reps get margin data automatically — no spreadsheet.

**AI context management** — Visit history, scraped website and Instagram data, internal brand documents, and seasonal buyer behavior by region all feed the report. History is hard-capped at 2,500 tokens and summarized before injection. The system also diffs current menus against prior visit menus to surface additions, removals, and price changes.

**Surrounding infrastructure** — Multi-tenant SaaS with fully isolated data per distributor. Stripe billing: subscriptions, per-seat add-ons, usage-based credit packs. Every report generation event tracked back to Airtable for billing reconciliation. 18 Airtable tables, 47 REST API endpoints, 60,000+ lines of TypeScript, role-based access, Airtable webhook-driven document intelligence with 60-second debounce batching.

## Iteration Driven by Field Use

The original design had a separate Reports tab. After watching reps use it mid-visit, the flow collapsed into a single progressive Summary page — fewer taps, faster on-site. Pour cost analysis was added when reps needed margin data to defend premium SKU pitches. The Wine Deep Dive became a standalone stage after wine-heavy accounts proved to be a recurring, high-value use case the general analysis couldn't serve with enough depth.

## Outcome

Crunch compresses 30–45 minutes of account research into a rep-ready brief generated on-site from a menu photo. It is a real commercial tool built for field sales teams. The goal: help beverage reps walk into every account with sharper insight, better recommendations, and a stronger pitch — instead of a guess.
