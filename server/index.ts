import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import memorystore from "memorystore";
import { registerRoutes } from "./routes";
import { registerAuthRoutes } from "./routes-auth";
import { authenticate } from "./middleware/auth";
import { setupVite, serveStatic, log } from "./vite";
import Airtable from 'airtable';
import stripeRouter from './stripe-routes';
import stripeWebhookRouter from './stripe-webhook';

const app = express();

// Configure session
// WARNING: MemoryStore is for DEVELOPMENT ONLY
// For production, replace with a persistent store like Redis or connect-pg-simple  
// MemoryStore will lose all sessions on server restart and cannot scale across multiple instances
const MemoryStore = memorystore(session);

if (process.env.NODE_ENV === "production") {
  console.warn("⚠️  WARNING: Using MemoryStore for sessions in production is UNSAFE!");
  console.warn("   Sessions will be lost on server restart and cannot scale.");
  console.warn("   For production, use Redis (connect-redis) or PostgreSQL (connect-pg-simple).");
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
  store: new MemoryStore({
    checkPeriod: 86400000 // prune expired entries every 24h
  }),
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
app.post(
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

  // Apply authentication middleware to all /api routes except auth routes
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
