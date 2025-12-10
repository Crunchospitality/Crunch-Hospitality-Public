import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import memorystore from "memorystore";
import connectPgSimple from "connect-pg-simple";
import { registerRoutes } from "./routes";
import { registerAuthRoutes } from "./routes-auth";
import { authenticate } from "./middleware/auth";
import { setupVite, serveStatic, log } from "./vite";
import Airtable from 'airtable';
import stripeRouter from './stripe-routes';
import stripeWebhookRouter from './stripe-webhook';
import reportRouter from './report-routes';

const app = express();

// Health check endpoint - BEFORE any middleware for fast response
// Used by Autoscale deployments to verify the application is ready
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: Date.now() });
});

// Configure session store based on environment
const isProduction = process.env.NODE_ENV === "production";
let sessionStore: session.Store;

if (isProduction && process.env.DATABASE_URL) {
  // Production: Use PostgreSQL-backed session store for horizontal scaling
  try {
    const PgSession = connectPgSimple(session);
    // Append sslmode=require if not already present (required for Neon)
    let connString = process.env.DATABASE_URL;
    if (!connString.includes('sslmode=')) {
      connString += (connString.includes('?') ? '&' : '?') + 'sslmode=require';
    }
    sessionStore = new PgSession({
      conString: connString,
      createTableIfMissing: true,
      tableName: 'user_sessions',
      pruneSessionInterval: 60 * 15, // Prune expired sessions every 15 minutes
      errorLog: (error: Error) => {
        console.error('PostgreSQL session store error:', error);
      },
    });
    console.log("✓ Using PostgreSQL session store for production");
  } catch (error) {
    console.error('Failed to initialize PostgreSQL session store:', error);
    // Fallback to MemoryStore
    const MemoryStore = memorystore(session);
    sessionStore = new MemoryStore({
      checkPeriod: 86400000
    });
    console.warn("⚠️ Falling back to MemoryStore due to PostgreSQL error");
  }
} else {
  // Development: Use MemoryStore for simplicity
  const MemoryStore = memorystore(session);
  sessionStore = new MemoryStore({
    checkPeriod: 86400000 // prune expired entries every 24h
  });
  if (isProduction) {
    console.warn("⚠️  WARNING: Using MemoryStore in production (DATABASE_URL not set)");
  }
}

// Replit apps always use HTTPS (both development webview and published apps)
// Default to secure cookies, but allow override via FORCE_INSECURE_COOKIES for local HTTP testing
const useSecureCookies = process.env.FORCE_INSECURE_COOKIES !== 'true';

// Trust first proxy (Google Frontend for published Replit apps)
// This allows Express to correctly detect HTTPS from X-Forwarded-Proto header
// Required for secure cookies to work behind HTTPS proxy
app.set('trust proxy', 1);

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-please-change-in-production',
  resave: false,
  saveUninitialized: false,
  store: sessionStore,
  cookie: {
    httpOnly: true,
    sameSite: useSecureCookies ? 'none' : 'lax', // 'none' for HTTPS, 'lax' for local HTTP
    secure: useSecureCookies,                     // true for HTTPS (Replit default)
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  }
}));

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}

// Stripe webhook route MUST be registered BEFORE express.json()
// The webhook needs the raw body buffer for signature verification
app.use(
  '/api/stripe/webhook',
  express.raw({ type: 'application/json' }),
  stripeWebhookRouter as any
);

app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));

// Stripe API routes (checkout, portal, billing status) - after JSON middleware
app.use('/api/stripe', stripeRouter);

// Report generation routes (5 individual reports: overview, analysis, tactics, preparation, brand-spotlight)
app.use('/api/reports', reportRouter);

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Initialize Airtable
  const airtable = new Airtable({
    apiKey: process.env.AIRTABLE_PAT,
  });
  const airtableBase = airtable.base(process.env.AIRTABLE_BASE_ID!);

  // Register auth routes (before auth middleware)
  registerAuthRoutes(app, airtableBase);

  // Google Places API - Public routes (no auth required)
  app.get("/api/places/autocomplete", async (req, res) => {
    try {
      const { input } = req.query;
      
      if (!input || typeof input !== 'string' || input.length < 2) {
        return res.json({ predictions: [] });
      }

      const apiKey = process.env.GOOGLE_PLACES_API_KEY;
      if (!apiKey) {
        console.error("GOOGLE_PLACES_API_KEY not configured");
        return res.status(500).json({ error: "Places API not configured" });
      }

      const response = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
        },
        body: JSON.stringify({
          input: input,
          includedPrimaryTypes: ['restaurant', 'bar', 'cafe', 'night_club', 'food'],
          includedRegionCodes: ['us'],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Google Places API error:', errorText);
        return res.status(500).json({ error: "Places search failed" });
      }

      const data = await response.json();
      
      const predictions = (data.suggestions || [])
        .filter((s: any) => s.placePrediction)
        .map((s: any) => ({
          placeId: s.placePrediction.placeId,
          name: s.placePrediction.structuredFormat?.mainText?.text || s.placePrediction.text?.text || '',
          address: s.placePrediction.structuredFormat?.secondaryText?.text || '',
          description: s.placePrediction.text?.text || '',
        }));

      res.json({ predictions });
    } catch (error: any) {
      console.error("Places autocomplete error:", error);
      res.status(500).json({ error: "Places search failed" });
    }
  });

  app.get("/api/places/:placeId", async (req, res) => {
    try {
      const { placeId } = req.params;
      
      const apiKey = process.env.GOOGLE_PLACES_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Places API not configured" });
      }

      const response = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'id,displayName,formattedAddress,websiteUri,googleMapsUri,internationalPhoneNumber,regularOpeningHours,primaryType',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Google Places Details API error:', errorText);
        return res.status(500).json({ error: "Failed to get place details" });
      }

      const place = await response.json();
      
      res.json({
        placeId: place.id,
        name: place.displayName?.text || '',
        address: place.formattedAddress || '',
        website: place.websiteUri || '',
        phone: place.internationalPhoneNumber || '',
        googleMapsUrl: place.googleMapsUri || '',
        type: place.primaryType || '',
      });
    } catch (error: any) {
      console.error("Places details error:", error);
      res.status(500).json({ error: "Failed to get place details" });
    }
  });

  // Apply authentication middleware to all /api routes except auth routes and places routes
  app.use('/api', authenticate);

  // Register other routes
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
