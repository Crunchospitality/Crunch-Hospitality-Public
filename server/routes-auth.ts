import type { Express } from "express";
import { z } from "zod";
import { AirtableAuth } from "./auth/airtable-auth";
import Airtable from 'airtable';

// Extend session types
declare module 'express-session' {
  interface SessionData {
    pendingSetup?: { email: string };
  }
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const setupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export function registerAuthRoutes(app: Express, airtableBase: Airtable.Base) {
  const auth = new AirtableAuth(airtableBase);

  // Login endpoint
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);

      const user = await auth.loginByEmail(email, password);

      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Create session
      req.session.user = {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId || undefined,
      };

      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          companyId: user.companyId,
        },
      });
    } catch (error: any) {
      if (error.message?.includes('not active')) {
        return res.status(403).json({ error: 'Your account has been suspended. Please contact your administrator.' });
      }
      if (error.message?.includes('not properly configured')) {
        // Store pending setup session to secure the setup endpoint
        // email comes from the earlier loginSchema.parse
        const { email } = req.body;
        req.session.pendingSetup = { email };
        return res.status(400).json({ error: 'Password not set. Please set your password to continue.', code: 'PASSWORD_NOT_SET' });
      }
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // Logout endpoint
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Logout failed' });
      }
      res.json({ success: true });
    });
  });

  // Get current user endpoint
  app.get("/api/auth/me", (req, res) => {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    res.json({ user: req.session.user });
  });

  // Get pending setup email (for pre-filling password setup form)
  app.get("/api/auth/pending-setup", (req, res) => {
    if (!req.session.pendingSetup) {
      return res.status(404).json({ error: 'No pending setup found' });
    }

    res.json({ email: req.session.pendingSetup.email });
  });

  // Password setup endpoint (for first-time users)
  // SECURITY: Requires pendingSetup session flag from failed login attempt
  app.post("/api/auth/setup", async (req, res) => {
    try {
      const { email, password } = setupSchema.parse(req.body);

      // Verify user has pending setup session from login attempt
      if (!req.session.pendingSetup || req.session.pendingSetup.email !== email) {
        return res.status(403).json({ error: 'Invalid setup request. Please try logging in first.' });
      }

      const result = await auth.setPasswordForUser(email, password);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      // Clear pending setup flag
      delete req.session.pendingSetup;

      // Auto-login after setup
      req.session.user = {
        userId: result.user!.id,
        name: result.user!.name,
        email: result.user!.email,
        role: result.user!.role,
        companyId: result.user!.companyId || undefined,
      };

      res.json({
        success: true,
        user: {
          id: result.user!.id,
          name: result.user!.name,
          email: result.user!.email,
          role: result.user!.role,
          companyId: result.user!.companyId,
        },
      });
    } catch (error: any) {
      if (error.issues) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error('Setup error:', error);
      res.status(500).json({ error: 'Setup failed' });
    }
  });
}
