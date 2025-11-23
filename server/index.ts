import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import memorystore from "memorystore";
import { registerRoutes } from "./routes";
import { registerAuthRoutes } from "./routes-auth";
import { authenticate } from "./middleware/auth";
import { setupVite, serveStatic, log } from "./vite";
import Airtable from 'airtable';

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

// Determine if running on published Replit app
const isProduction = process.env.NODE_ENV === 'production';
const isReplitApp = process.env.REPL_SLUG !== undefined;

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-please-change-in-production',
  resave: false,
  saveUninitialized: false,
  store: new MemoryStore({
    checkPeriod: 86400000 // prune expired entries every 24h
  }),
  cookie: {
    httpOnly: true,
    // Use 'none' for published Replit apps to allow cookies in iframe/cross-origin contexts
    // Use 'lax' for local development
    sameSite: (isProduction || isReplitApp) ? 'none' : 'lax',
    // Always secure in production or on Replit (which uses HTTPS)
    secure: isProduction || isReplitApp,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  }
}));

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));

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
