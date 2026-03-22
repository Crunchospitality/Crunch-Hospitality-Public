# Built an AI sales intelligence engine for beverage distributors

## Project

Crunch Hospitality is an AI-powered mobile sales tool for beverage distributor reps that turns a photo of a restaurant menu into a full account brief, including product recommendations, pour cost analysis, competitive gaps, sales tactics, and a shareable PDF report calibrated to the exact brands the distributor carries.

## Why This Matters

Beverage distribution is relationship-driven and still largely analog. Reps often walk into accounts with little preparation and rely on instinct instead of structured data. Crunch turns unstructured menu data into structured sales intelligence in minutes, on-site, from a phone.

## What I Built

I led product direction, workflow design, and commercialization. The core engine is BARSCAN V2, a 6-stage sequential AI pipeline built on GPT-5.2 that analyzes a menu and produces a rep-ready account brief. The stages cover account and venue profiling, sales tactics and opening angles, product recommendations and opportunity mapping, pour cost analysis, wine program gap analysis, pre-meeting prep, and brand spotlight content, with a full PDF generated at the end.

The system makes 17 GPT-5.2 API calls across the pipeline. Reports are only generated after the full sequence completes, so the output is never partial.

Stage 1 embeds WSET Level 4 industry knowledge: venue classification by type, pricing benchmarks by category and tier, and cocktail menu training data from Miami accounts. The AI starts from a calibrated baseline, not a blank slate.

## Technical Highlights

**Menu ingestion** — Menus upload as PDF, JPG, or PNG. Multi-page PDFs are rendered page by page at 200 DPI using `pdftoppm`, processed individually through vision models, and then recombined. The system also detects price list documents by filename keywords like `wholesale`, `sku`, and `catalog`, and applies a deeper extraction workflow.

**Wine price parsing** — Restaurants format by-the-glass and bottle prices inconsistently: `16/60`, `$16 | $60`, `Glass 16 Bottle 60`, and stacked single-line pairs. The parser handles these real-world formats and explicitly ignores false positives like bin numbers that resemble prices.

**Pour cost** — Price list documents are parsed to extract brand name, bottle size, and wholesale price, then converted into cost-per-ounce and crossed against menu selling prices. Reps get margin data automatically without using spreadsheets.

**AI context management** — Visit history, scraped website and Instagram data, internal brand documents, and seasonal buyer behavior by region all feed the report. History is token-capped and summarized before injection. The system also diffs current menus against prior visit menus to surface additions, removals, and price changes.

**Surrounding infrastructure** — Multi-tenant SaaS with isolated data per distributor, Stripe billing, role-based access, Airtable reconciliation, webhook-driven document intelligence, 47 REST API endpoints, and 60,000+ lines of TypeScript.

## Iteration Driven by Field Use

The original design had a separate Reports tab. After watching reps use it mid-visit, I collapsed the flow into a single progressive Summary page with fewer taps and faster on-site use. I added pour cost analysis when reps needed margin data to defend premium SKU pitches. I also made Wine Deep Dive a standalone stage after seeing that wine-heavy accounts were a recurring high-value use case that the general analysis could not cover deeply enough.

## Outcome

Crunch compresses 30–45 minutes of account research into a rep-ready brief generated on-site from a menu photo. It is a real commercial tool built for field sales teams. The goal is to help beverage reps walk into every account with sharper insight, better recommendations, and a stronger pitch instead of a guess.
