import type { Request, Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase.js';
import type { AppRole, AuthenticatedRequest } from '../types.js';

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = header.slice(7);
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    return res.status(403).json({ error: 'Profile not found' });
  }

  const authReq = req as Request & AuthenticatedRequest;
  authReq.userId = data.user.id;
  authReq.role = profile.role as AppRole;

  next();
}

export function requireStaff(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const role = (req as Request & AuthenticatedRequest).role;
  if (role !== 'staff' && role !== 'admin') {
    return res.status(403).json({ error: 'Staff access required' });
  }
  next();
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const role = (req as Request & AuthenticatedRequest).role;
  if (role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}
