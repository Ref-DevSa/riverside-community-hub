import { createClient, type SupabaseClient } from '@supabase/supabase-js';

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
export const publicDb = createClient(url, key, serverOptions);

/**
 * Client that acts as the signed-in user. Every query carries the user's JWT,
 * so Row Level Security policies apply exactly as they would in the browser.
 * The API never uses the service-role key.
 */
export function createUserClient(accessToken: string): SupabaseClient {
  return createClient(url!, key!, {
    ...serverOptions,
    global: { headers: { Authorization: `Bearer ${accessToken}` } }
  });
}
