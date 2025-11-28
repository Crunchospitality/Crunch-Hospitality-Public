import { Request, Response, NextFunction } from 'express';

const publicPaths = [
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/me',
  '/api/auth/setup',
  '/api/auth/reset-password',
  '/api/health',
  '/api/news',  // Public RSS feed aggregation
];

const publicPrefixes = [
  '/api/stripe',  // Stripe routes called from Softr
  '/stripe',      // In case path is relative to /api mount
  '/api/internal',  // Internal automation webhooks (have their own secret auth)
];

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const fullPath = req.originalUrl || req.path;
  
  // Debug logging for stripe routes
  if (fullPath.includes('stripe')) {
    console.log('[AUTH DEBUG] path:', req.path, 'fullPath:', fullPath);
  }
  
  // Allow public paths
  if (publicPaths.some(path => req.path === path || fullPath === path)) {
    return next();
  }

  // Allow public prefixes (like Stripe routes)
  if (publicPrefixes.some(prefix => 
    req.path.startsWith(prefix) || 
    fullPath.startsWith(prefix) ||
    fullPath.includes('/stripe/')
  )) {
    return next();
  }

  // Check if user is authenticated
  if (!req.session.user) {
    console.log('[AUTH] Blocked:', fullPath);
    return res.status(401).json({ error: 'Authentication required' });
  }

  next();
}
