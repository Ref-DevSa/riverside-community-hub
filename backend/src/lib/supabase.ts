import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../../shared/database.types.js';
import type { Db } from '../types.js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY');
}

const serverOptions = { auth: { autoRefreshToken: false, persistSession: false } };

/**
 * Client for public, logged-out requests. Postgres sees the `anon` role,
 * so Row Level Security limits it to public data.
 */
export const publicDb: Db = createClient<Database>(url, key, serverOptions);

/**
 * Client that acts as the signed-in user. Every query carries the user's JWT,
 * so Row Level Security policies apply exactly as they would in the browser.
 * The API never uses the service-role key.
 */
export function createUserClient(accessToken: string): Db {
  return createClient<Database>(url!, key!, {
    ...serverOptions,
    global: { headers: { Authorization: `Bearer ${accessToken}` } }
  });
}
