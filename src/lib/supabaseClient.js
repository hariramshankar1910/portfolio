import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL ?? '';
const supabasePublishableKey = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY ?? '';

export const OWNER_GITHUB_USERNAME = (
  process.env.REACT_APP_OWNER_GITHUB_USERNAME ?? 'hariramshankar1910'
).toLowerCase();

export const ADMIN_EMAIL =
  process.env.REACT_APP_ADMIN_EMAIL ?? 'hariram19102000@gmail.com';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        flowType: 'pkce',
        storageKey: 'hrs_portfolio_auth',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getAnalyticsEndpoint(fnName) {
  if (!supabaseUrl) return '';
  return `${supabaseUrl.replace(/\/$/, '')}/functions/v1/${fnName}`;
}

export function getPublishableKey() {
  return supabasePublishableKey;
}
