import type { SupabaseClient } from '@supabase/supabase-js';

export type AppRole = 'member' | 'staff' | 'admin';
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface AuthContext {
  userId: string;
  role: AppRole;
  /** Supabase client that runs queries as this user (RLS applies). */
  db: SupabaseClient;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
