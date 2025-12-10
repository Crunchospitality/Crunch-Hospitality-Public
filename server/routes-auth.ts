import type { Express } from "express";
import { z } from "zod";
import { AirtableAuth } from "./auth/airtable-auth";
import Airtable from 'airtable';


const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const setupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const resetSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  setupCode: z.string().min(1, 'Reset code is required'),
});

const generateCodeSchema = z.object({
  email: z.string().email(),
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

      // Check if user has app access (controlled by "Can Access App?" checkbox in Airtable)
      if (!user.canAccessApp) {
        return res.status(403).json({ error: 'You do not have access to this app. Please contact your administrator.' });
      }

      // Fetch company name and territory if user has a company
      let companyName: string | null = null;
      let territory: string | null = null;
      if (user.companyId) {
        companyName = await auth.getCompanyName(user.companyId);
      }
      territory = await auth.getUserTerritory(user.id);

      // Create session
      req.session.user = {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId || undefined,
        companyName: companyName || undefined,
        territory: territory || undefined,
      };

      // Explicitly save session to ensure Set-Cookie header is sent
      // This is critical for environments with proxies (like Replit's Google Frontend)
      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          console.error('Session save error details:', JSON.stringify(err, null, 2));
          return res.status(500).json({ error: 'Session save failed: ' + (err.message || 'Unknown error') });
        }

        res.json({
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            companyId: user.companyId,
            companyName: companyName,
            territory: territory,
          },
        });
      });
    } catch (error: any) {
      if (error.message?.includes('not active')) {
        return res.status(403).json({ error: 'Your account has been suspended. Please contact your administrator.' });
      }
      if (error.message?.includes('not properly configured')) {
        return res.status(400).json({ error: 'Password not set. Please contact your administrator for a setup code.', code: 'PASSWORD_NOT_SET' });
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

    // Map session structure to frontend User interface
    res.json({ 
      user: {
        id: req.session.user.userId,
        name: req.session.user.name,
        email: req.session.user.email,
        role: req.session.user.role,
        companyId: req.session.user.companyId,
        companyName: req.session.user.companyName,
        territory: req.session.user.territory,
      }
    });
  });

  // Refresh user data from Airtable
  app.post("/api/auth/refresh", async (req, res) => {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    try {
      const userId = req.session.user.userId;
      console.log(`[Auth Refresh] Refreshing data for user: ${userId}`);
      console.log(`[Auth Refresh] Current session data: name=${req.session.user.name}, role=${req.session.user.role}, email=${req.session.user.email}`);
      
      // Fetch fresh user data from Airtable
      const user = await auth.getUserById(userId);
      
      if (user) {
        console.log(`[Auth Refresh] Fresh Airtable data: name=${user.name}, role=${user.role}, email=${user.email}`);
      }
      
      if (!user) {
        // User no longer exists in Airtable
        req.session.destroy(() => {});
        return res.status(401).json({ error: 'User not found' });
      }

      // Check if user still has app access
      if (!user.canAccessApp) {
        req.session.destroy(() => {});
        return res.status(403).json({ error: 'Access revoked' });
      }

      // Fetch company name and territory
      let companyName: string | null = null;
      let territory: string | null = null;
      if (user.companyId) {
        companyName = await auth.getCompanyName(user.companyId);
      }
      territory = await auth.getUserTerritory(user.id);

      // Update session with fresh data
      req.session.user = {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId || undefined,
        companyName: companyName || undefined,
        territory: territory || undefined,
      };

      req.session.save((err) => {
        if (err) {
          console.error('Session save error on refresh:', err);
          return res.status(500).json({ error: 'Failed to refresh' });
        }

        res.json({
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            companyId: user.companyId,
            companyName: companyName,
            territory: territory,
          },
        });
      });
    } catch (error) {
      console.error('Error refreshing user data:', error);
      res.status(500).json({ error: 'Failed to refresh user data' });
    }
  });

  // Password setup endpoint (for first-time users)
  // SECURITY: Only users that exist in Airtable can set passwords
  app.post("/api/auth/setup", async (req, res) => {
    try {
      console.log('Setup request received for email:', req.body.email);
      const { email, password } = setupSchema.parse(req.body);

      const result = await auth.setPasswordForUser(email, password);

      if (!result.success) {
        console.log('Setup failed:', result.error);
        return res.status(400).json({ error: result.error });
      }

      // Fetch company name and territory if user has a company
      let companyName: string | null = null;
      let territory: string | null = null;
      if (result.user!.companyId) {
        companyName = await auth.getCompanyName(result.user!.companyId);
      }
      territory = await auth.getUserTerritory(result.user!.id);

      // Auto-login after setup
      req.session.user = {
        userId: result.user!.id,
        name: result.user!.name,
        email: result.user!.email,
        role: result.user!.role,
        companyId: result.user!.companyId || undefined,
        companyName: companyName || undefined,
        territory: territory || undefined,
      };

      // Explicitly save session to ensure Set-Cookie header is sent
      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).json({ error: 'Setup failed' });
        }

        console.log('Setup successful for user:', result.user!.email);
        res.json({
          success: true,
          user: {
            id: result.user!.id,
            name: result.user!.name,
            email: result.user!.email,
            role: result.user!.role,
            companyId: result.user!.companyId,
            companyName: companyName,
            territory: territory,
          },
        });
      });
    } catch (error: any) {
      if (error.issues) {
        console.log('Validation error:', error.issues[0].message);
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error('Setup error:', error);
      res.status(500).json({ error: 'Setup failed' });
    }
  });

  // Admin endpoint to generate setup code for a user
  app.post("/api/admin/generate-setup-code", async (req, res) => {
    try {
      // Simple admin check - in production you'd want proper admin authentication
      if (!req.session.user || req.session.user.role !== 'Admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const { email } = generateCodeSchema.parse(req.body);

      const result = await auth.generateSetupCodeForUser(email);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json({ success: true, code: result.code });
    } catch (error: any) {
      if (error.issues) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error('Generate code error:', error);
      res.status(500).json({ error: 'Failed to generate setup code' });
    }
  });

  // Admin endpoint to reset password for a user (clears password and generates new setup code)
  app.post("/api/admin/reset-password", async (req, res) => {
    try {
      if (!req.session.user || req.session.user.role !== 'Admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const { email } = generateCodeSchema.parse(req.body);

      const result = await auth.resetPasswordForUser(email);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json({ success: true, code: result.code });
    } catch (error: any) {
      if (error.issues) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error('Reset password error:', error);
      res.status(500).json({ error: 'Failed to reset password' });
    }
  });

  // Public endpoint for users to request password reset (triggers Airtable automation)
  app.post("/api/auth/request-reset", async (req, res) => {
    try {
      const { email } = req.body;

      // Validate email is present and properly formatted
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ error: 'Email is required' });
      }

      const trimmedEmail = email.trim().toLowerCase();
      
      // Basic email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
        return res.status(400).json({ error: 'Please enter a valid email address' });
      }

      const result = await auth.requestPasswordReset(trimmedEmail);

      // Always return success to not reveal if email exists
      res.json({ success: true, message: 'If an account exists with this email, a reset code has been sent.' });
    } catch (error: any) {
      console.error('Request reset error:', error);
      // Still return success to not reveal errors
      res.json({ success: true, message: 'If an account exists with this email, a reset code has been sent.' });
    }
  });

  // Password reset endpoint (for existing users who forgot their password)
  app.post("/api/auth/reset", async (req, res) => {
    try {
      const { email, password, setupCode } = resetSchema.parse(req.body);

      const result = await auth.setPasswordWithResetCode(email, password, setupCode);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      // Fetch company name and territory
      let companyName: string | null = null;
      let territory: string | null = null;
      if (result.user!.companyId) {
        companyName = await auth.getCompanyName(result.user!.companyId);
      }
      territory = await auth.getUserTerritory(result.user!.id);

      // Auto-login after reset
      req.session.user = {
        userId: result.user!.id,
        name: result.user!.name,
        email: result.user!.email,
        role: result.user!.role,
        companyId: result.user!.companyId || undefined,
        companyName: companyName || undefined,
        territory: territory || undefined,
      };

      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).json({ error: 'Password reset failed' });
        }

        res.json({
          success: true,
          user: {
            id: result.user!.id,
            name: result.user!.name,
            email: result.user!.email,
            role: result.user!.role,
            companyId: result.user!.companyId,
            companyName: companyName,
            territory: territory,
          },
        });
      });
    } catch (error: any) {
      if (error.issues) {
        return res.status(400).json({ error: error.issues[0].message });
      }
      console.error('Reset error:', error);
      res.status(500).json({ error: 'Password reset failed' });
    }
  });
}
