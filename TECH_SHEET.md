# Spirit Sales Companion - Technology Stack

## Overview
Mobile-first SaaS application for liquor sales professionals featuring AI-powered menu analysis, pitch generation, and pour cost calculations.

---

## External APIs & Services

### AI / Machine Learning
| Service | Purpose | Model |
|---------|---------|-------|
| **OpenAI API** | Menu text extraction, AI report generation, pitch recommendations, pour cost analysis, meeting summaries | GPT-5 (primary), GPT-5-mini (classification tasks) |

### Payment Processing
| Service | Purpose |
|---------|---------|
| **Stripe** | Subscription billing, credit pack purchases, seat add-ons, customer portal, webhooks |

### Data & CRM
| Service | Purpose |
|---------|---------|
| **Airtable** | Primary CRM backend - manages users, companies, accounts, visits, brands, documents, training data, incentives |

### Location Services
| Service | Purpose |
|---------|---------|
| **Google Places API** | Account search/autocomplete, place details (address, coordinates, business hours, ratings, photos) |

### Cloud Storage
| Service | Purpose |
|---------|---------|
| **Google Cloud Storage** (via Replit Object Storage) | Menu uploads (PDF, images), account media, report exports |

---

## Backend Stack

### Runtime & Framework
| Technology | Version | Purpose |
|------------|---------|---------|
| **Node.js** | 20.x | JavaScript runtime |
| **Express.js** | 4.21 | Web framework & API server |
| **TypeScript** | 5.6 | Type-safe JavaScript |
| **tsx** | 4.20 | TypeScript execution |

### Database & ORM
| Technology | Version | Purpose |
|------------|---------|---------|
| **PostgreSQL** | via Neon | Primary database (production ready) |
| **Drizzle ORM** | 0.39 | Database queries & type-safe schema |
| **Drizzle Zod** | 0.7 | Schema validation |

### Authentication & Sessions
| Technology | Purpose |
|------------|---------|
| **express-session** | Session management |
| **memorystore** | Development session storage |
| **bcryptjs** | Password hashing |
| **passport / passport-local** | Authentication strategies |

### File Processing
| Technology | Purpose |
|------------|---------|
| **Multer** | File upload handling (PDF, JPG, PNG - max 10MB) |
| **pdf-parse** | PDF text extraction |
| **OpenAI Vision** | Image OCR for menu photos |

### Real-time
| Technology | Purpose |
|------------|---------|
| **ws** | WebSocket support |

---

## Frontend Stack

### Core Framework
| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.3 | UI framework |
| **TypeScript** | 5.6 | Type-safe JavaScript |
| **Vite** | 5.4 | Build tool & dev server |

### Routing & State
| Technology | Version | Purpose |
|------------|---------|---------|
| **Wouter** | 3.3 | Client-side routing |
| **TanStack Query** | 5.60 | Server state management & caching |
| **React Hook Form** | 7.55 | Form state management |

### UI Components
| Technology | Purpose |
|------------|---------|
| **shadcn/ui** | Pre-built accessible components |
| **Radix UI** | Headless UI primitives (dialogs, menus, tabs, etc.) |
| **Lucide React** | Icon library |
| **React Icons** | Additional icons (company logos) |

### Styling
| Technology | Version | Purpose |
|------------|---------|---------|
| **Tailwind CSS** | 3.4 | Utility-first CSS |
| **tailwindcss-animate** | - | Animation utilities |
| **class-variance-authority** | - | Component variants |
| **tailwind-merge** | - | Class merging |

### Animation
| Technology | Purpose |
|------------|---------|
| **Framer Motion** | Page transitions & animations |

### Charts & Data Viz
| Technology | Purpose |
|------------|---------|
| **Recharts** | Charts for pour cost analysis & reports |

### Form Validation
| Technology | Purpose |
|------------|---------|
| **Zod** | Runtime validation |
| **@hookform/resolvers** | Form + Zod integration |

### Date Handling
| Technology | Purpose |
|------------|---------|
| **date-fns** | Date formatting & manipulation |
| **react-day-picker** | Date picker component |

### Other UI Libraries
| Technology | Purpose |
|------------|---------|
| **cmdk** | Command palette |
| **vaul** | Drawer component |
| **embla-carousel-react** | Carousel/slider |
| **input-otp** | OTP input fields |
| **react-resizable-panels** | Resizable layouts |
| **next-themes** | Dark/light mode |

---

## Mobile App (Planned)

| Technology | Purpose |
|------------|---------|
| **Capacitor** | Native iOS/Android wrapper |
| **@capacitor/ios** | iOS platform support |

---

## Development & Build Tools

| Technology | Purpose |
|------------|---------|
| **Vite** | Frontend bundler & HMR |
| **esbuild** | Backend bundler |
| **tsx** | TypeScript runner |
| **drizzle-kit** | Database migrations |
| **TypeScript** | Type checking |

---

## Hosting & Infrastructure

| Service | Purpose |
|---------|---------|
| **Replit** | Hosting, deployment, secrets management |
| **Neon** | Serverless PostgreSQL |
| **Google Cloud Storage** | Object storage (via Replit) |

---

## Environment Variables

### Required Secrets
```
OPENAI_API_KEY          # AI report generation
STRIPE_SECRET_KEY       # Payment processing
STRIPE_PUBLISHABLE_KEY  # Client-side Stripe
STRIPE_WEBHOOK_SECRET   # Webhook verification
AIRTABLE_PAT            # Airtable API access
AIRTABLE_BASE_ID        # Airtable database
GOOGLE_PLACES_API_KEY   # Location services
SESSION_SECRET          # Session encryption
```

### Stripe Price IDs
```
STRIPE_PRICE_STANDARD_MONTHLY
STRIPE_PRICE_STANDARD_ANNUAL
STRIPE_PRICE_PRO_MONTHLY
STRIPE_PRICE_PRO_ANNUAL
STRIPE_PRICE_CREDIT_PACK_1000
STRIPE_PRICE_ADDITIONAL_SEAT
```

### Object Storage
```
DEFAULT_OBJECT_STORAGE_BUCKET_ID
PUBLIC_OBJECT_SEARCH_PATHS
PRIVATE_OBJECT_DIR
```

---

## Key Features by Technology

| Feature | Technologies Used |
|---------|-------------------|
| **Menu Analysis** | OpenAI GPT-5, pdf-parse, Vision API |
| **BARSCAN Reports** | OpenAI GPT-5, React, Recharts |
| **Account Management** | Airtable, Google Places API |
| **Subscription Billing** | Stripe, webhooks |
| **File Uploads** | Multer, Google Cloud Storage |
| **Authentication** | express-session, bcryptjs, passport |
| **Real-time Updates** | WebSockets, TanStack Query |
| **Mobile App** | Capacitor (iOS ready) |

---

## API Endpoints Summary

### Core CRUD
- `GET/POST /api/accounts` - Account management
- `GET/POST /api/visits` - Visit tracking
- `GET/POST /api/company-documents` - Document library

### AI Analysis
- `POST /api/visits/:id/progressive-analyze` - Stage 1 BARSCAN
- `POST /api/visits/:id/barscan/stage2` - Tactics
- `POST /api/visits/:id/barscan/stage3` - Analysis
- `POST /api/visits/:id/barscan/stage4` - Prep & Brands
- `POST /api/visits/:id/menu-intelligence` - Structured menu parsing

### Billing
- `POST /api/stripe/create-checkout-session`
- `POST /api/stripe/create-portal-session`
- `POST /api/stripe/webhooks`

### Authentication
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/register`
- `POST /api/auth/forgot-password`

---

*Last Updated: November 2025*
