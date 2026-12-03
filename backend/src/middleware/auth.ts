import type { Request, Response, NextFunction } from 'express';
import { createUserClient, publicDb } from '../lib/supabase.js';
import type { AppRole, AuthContext } from '../types.js';

function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
}

async function resolveAuth(token: string): Promise<AuthContext | null> {
  const { data, error } = await publicDb.auth.getUser(token);
  if (error || !data.user) return null;

  const db = createUserClient(token);
  const { data: profile, error: profileError } = await db
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) return null;
  return { userId: data.user.id, role: profile.role as AppRole, db };
}

/** Rejects the request unless it carries a valid Supabase session. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = bearerToken(req);
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  const auth = await resolveAuth(token);
  if (!auth) return res.status(401).json({ error: 'Invalid or expired session' });

  req.auth = auth;
  next();
}

/** Attaches the user when a valid session is sent, but lets anonymous requests through. */
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const token = bearerToken(req);
  if (token) {
    const auth = await resolveAuth(token);
    if (!auth) return res.status(401).json({ error: 'Invalid or expired session' });
    req.auth = auth;
  }
  next();
}

export function requireStaff(req: Request, res: Response, next: NextFunction) {
  const role = req.auth?.role;
  if (role !== 'staff' && role !== 'admin') {
    return res.status(403).json({ error: 'Staff access required' });
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.auth?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

/** For handlers mounted behind requireAuth. */
export function getAuth(req: Request): AuthContext {
  if (!req.auth) throw new Error('getAuth used on a route without requireAuth');
  return req.auth;
}
