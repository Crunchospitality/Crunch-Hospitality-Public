import { Request, Response, NextFunction } from 'express';

const publicPaths = [
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/me',
  '/api/auth/setup',
  '/api/health',
];

const publicPrefixes = [
  '/api/stripe',  // Stripe routes called from Softr
  '/stripe',      // In case path is relative to /api mount
];

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const fullPath = req.originalUrl || req.path;
  
  // Allow public paths
  if (publicPaths.some(path => req.path === path || fullPath === path)) {
    return next();
  }

  // Allow public prefixes (like Stripe routes)
  if (publicPrefixes.some(prefix => req.path.startsWith(prefix) || fullPath.startsWith(prefix))) {
    return next();
  }

  // Check if user is authenticated
  if (!req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  next();
}
