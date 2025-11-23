import { Request, Response, NextFunction } from 'express';

const publicPaths = [
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/me',
  '/api/auth/setup',
  '/api/auth/pending-setup',
  '/api/health',
];

export function authenticate(req: Request, res: Response, next: NextFunction) {
  // Allow public paths
  if (publicPaths.some(path => req.path === path)) {
    return next();
  }

  // Check if user is authenticated
  if (!req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  next();
}
