import type { Express } from "express";
import { z } from "zod";
import { AirtableAuth } from "./auth/airtable-auth";
import Airtable from 'airtable';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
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
}
