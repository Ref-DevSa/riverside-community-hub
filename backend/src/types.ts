import type { Response } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ApiError, AppRole } from '../../shared/api.js';
import type { Database } from '../../shared/database.types.js';

export type Db = SupabaseClient<Database>;

/** Express response whose JSON body must match the shared API contract. */
export type ApiResponse<T> = Response<T | ApiError>;

export interface AuthContext {
  userId: string;
  role: AppRole;
  /** Supabase client that runs queries as this user (RLS applies). */
  db: Db;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
