/**
 * Supabase client bootstrap.
 *
 * The anon key is public by design — every table is protected by row-level
 * security, so the client can only touch the signed-in user's own rows.
 * The service_role key NEVER enters frontend code.
 *
 * When VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are absent (local dev or
 * a deploy without env), `cloudEnabled` is false and the whole site runs
 * exactly as before: everything stays in localStorage, no login UI.
 */

import {createClient, type SupabaseClient} from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloudEnabled = Boolean(url && anonKey);

let client: SupabaseClient | null = cloudEnabled
  ? createClient(url as string, anonKey as string, {
      auth: {
        // PKCE flow for OAuth and email links (CSRF-safe by design).
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

/** The shared client, or null when the cloud is not configured. */
export function getSupabase(): SupabaseClient | null {
  return client;
}
