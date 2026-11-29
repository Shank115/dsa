// Web Supabase client. Uses the browser's default storage for the session.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** null when env vars are not set → app runs in local "demo mode" (data stays on this device). */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, flowType: 'pkce' },
      })
    : null;
