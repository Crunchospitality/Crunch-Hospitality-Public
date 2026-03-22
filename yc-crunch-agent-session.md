# Crunch Hospitality — AI Sales Intelligence for Beverage Distribution

## Project Summary

Crunch Hospitality replaces the most broken part of liquor sales: walking into a restaurant cold, guessing what to pitch, and hoping your product knowledge is sharper than the buyer's indifference.

The product is a mobile-first AI tool for beverage distributor sales reps. A rep photographs or uploads a restaurant menu. Within minutes, the system produces a full account brief — matched product recommendations, pour cost analysis, sales tactics, competitive gaps, and a shareable PDF report — all calibrated to the specific brands that distributor carries.

This is not a demo. Reps use it in the field. The output changes the quality of the sales conversation.

---

## What This Session Shows

Real product development under commercial pressure: designing an AI workflow that produces structured, actionable sales intelligence from unstructured menu data, iterating the UX until it works one-handed in a restaurant parking lot, and building the infrastructure to support a multi-tenant SaaS business underneath it.

The work spanned AI pipeline architecture, Vision OCR, billing, multi-region localization, mobile performance optimization, and field-driven feature iteration — shipped in production, not a sandbox.

---

## Core Build

**6-Stage AI Pipeline (BARSCAN V2)**

Every report runs through a sequential 6-stage AI pipeline. Each stage generates focused output, saves state, and gates progression. Context carries forward across all stages. Reps control the pace.

| Stage | Output |
|---|---|
| 1 — Overview | Account snapshot, venue profile, menu analysis |
| 2 — Tactics | Sales tactics, strategic questions, opening lines |
| 3 — Analysis | Product recommendations, opportunity map, pour cost, competitive presence |
| 4 — Wine Deep Dive | Program summary, gap analysis, list architecture, BTG margin, tactical SKU suggestions |
| 5 — Prep | Pre-meeting checklist, deal structure, custom cocktail concept |
| 6 — Brand Spotlight | Featured brand content by category, incentives, PDF generation |

17 GPT-5.2 API calls are integrated across the full pipeline. PDF export only triggers after Stage 6 — ensuring the report is never partial.

**Menu Intelligence**

Menus upload as PDF, JPG, or PNG. Multi-page PDFs are rendered page-by-page through the Vision API. The system extracts dish names, ingredients, price points, and existing spirit brands from unstructured menu layouts — then matches extracted items against the distributor's SKU catalog and runs automated pour cost calculations using uploaded wholesale price lists. Tested at 8,000+ characters extracted per menu.

**Account Intelligence**

Every account captures Google Places data at creation. A background Puppeteer scraper pulls the account's website and Instagram — bio, follower count, recent content tone — and feeds it into report context. Prior visit history (up to 90 days, 3 visits) is summarized and injected at Stage 1, giving the AI continuity across the relationship, not just a snapshot of today.

**Commercial Infrastructure**

- Multi-tenant: multiple distributor companies, fully isolated data, brand portfolios, and user bases
- Stripe billing: monthly/annual subscriptions, per-seat pricing, credit pack purchases, and webhook-driven entitlement
- Airtable as CRM layer: 18 tables covering users, accounts, brands, documents, incentives, reports, and messaging
- Role-based access: rep vs. admin permissions, one-way messaging system with three-layer security
- AI document pre-digestion: Airtable webhook triggers batch-process brand and company documents, storing AI summaries that inject into every report automatically

**Multi-Region Support**

Two operating zones — Costa Rica and Florida — with localized UI (Spanish/English), territory-filtered brand portfolios, and a 50-state seasonal intelligence module that injects buyer behavior context by region and month into every report.

---

## My Role

I led product direction, the BARSCAN workflow architecture, brand and commercial strategy, and all feature prioritization. I defined what the AI produces, how reps interact with it in the field, and how the business model is structured. Every major product decision — report structure, billing model, mobile UX, AI output format — came from me.

---

## How It Was Built

**Stack:** React 18 + TypeScript (Vite), Express.js, PostgreSQL (Neon + Drizzle ORM), Airtable, Stripe, OpenAI GPT-5.2, Google Places API, Puppeteer, Cloud Object Storage

**Scale:** 60,000+ lines of TypeScript, 21 server modules, 47 REST API endpoints, 108 npm dependencies

**Hard problems solved:**

*AI context overflow* — Prior visit history is capped at ~2,500 tokens, summarized before injection. Full history without this blows the context window and degrades output quality.

*Mobile performance on cellular* — Airtable queries are cached in-memory with a 5-minute TTL and targeted invalidation on every write. Without this, the app was too slow for field use on LTE.

*Menu OCR reliability* — Multi-page PDFs can't be passed as a single blob. Pages are rendered individually through Vision API and recombined. This was the difference between partial extraction and complete menu intelligence.

*Visit deduplication* — Reps sometimes trigger duplicate visits by tapping twice. The system detects and merges visits created within short intervals, preventing split report history.

*Report corruption detection* — barscanAnalysis fields are validated on load. Corrupted or incomplete structures are flagged and surfaced to the user instead of rendering broken UI silently.

**Product iteration driven by field use:**

The original design had a separate Reports tab. After watching reps use it, the entire flow collapsed into a single Summary page with a progressive 6-tab layout. Fewer taps, faster mid-visit. Pour cost analysis was added when reps needed margin data to defend premium SKU pitches. The Wine Deep Dive became a standalone stage after wine-heavy accounts proved to be a recurring, high-value use case requiring deeper analysis than the general product flow provided.

---

## Outcome

Crunch Hospitality turns unstructured menu data into structured commercial insight — fast enough to use before walking into an account.

The average beverage sales rep covers 8–12 accounts per day with minimal preparation time. The BARSCAN system compresses what would take 30–45 minutes of research into a focused, rep-ready brief generated on-site. That changes both the quality of the pitch and the rep's confidence in delivering it.

The system is in use. The output is real. The commercial model — SaaS subscriptions plus usage-based credit packs — is already structured for distributor-level enterprise sales.

This is a tool built for a market that is large, underserved by software, and commercially motivated to pay for anything that increases close rates and placement velocity.

---

## Shorter Version (Compact Upload)

**Crunch Hospitality** is an AI-powered mobile sales tool for beverage distribution. Sales reps photograph a restaurant menu on-site. The system returns a full pre-meeting brief: matched product recommendations, pour cost analysis, competitive gap mapping, and sales tactics — all calibrated to the distributor's brand portfolio. A shareable PDF is generated at the end.

**Technical core:** 6-stage sequential AI pipeline using GPT-5.2 Vision OCR for menu extraction, function-calling for SKU matching, and automated pour cost calculations from wholesale price lists. 60,000+ lines of TypeScript, 47 REST API endpoints, 17 OpenAI API calls, Stripe billing, 18-table Airtable CRM layer, Puppeteer social scraping, Google Places enrichment, multi-region support.

**What was iterated:** Report UX collapsed from multi-tab to progressive single-page after field testing. Pour cost analysis added when reps needed margin data for premium pitches. Wine deep dive built as a standalone stage after wine-heavy accounts proved to be a recurring high-value pattern.

**Outcome:** Reps go from raw menu to structured commercial insight in minutes. The product is in use. The business model — SaaS subscriptions plus usage-based credit packs — is structured for distributor-level enterprise sales.

---

## Recommended Final Edit for Maximum YC Impact

Replace the Outcome section's last paragraph with:

> The beverage distribution market processes hundreds of billions in annual sales through a rep model that is almost entirely analog. Crunch Hospitality is infrastructure for that workflow — the first time these reps have had a data layer at the point of sale. We built it because no one else has, and because the commercial pull from distributors is immediate and obvious once they see it work.

Add this line to the top of the Project Summary:

> **TL;DR:** AI-generated sales intelligence from restaurant menus. Built for a $200B+ industry that still runs on gut instinct and spreadsheets.
