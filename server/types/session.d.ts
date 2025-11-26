import 'express-session';

declare module 'express-session' {
  interface SessionData {
    user?: {
      userId: string;
      name: string;
      email: string;
      role: string;
      companyId?: string;
      companyName?: string;
      territory?: string; // User's territory/zone for filtering brand documents
    };
  }
}
