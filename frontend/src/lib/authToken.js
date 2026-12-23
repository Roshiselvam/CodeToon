import { supabase } from "./supabase.js";

// Return a usable Supabase access token, refreshing shortly before expiry.
export async function getAccessToken() {
  const { data } = await supabase.auth.getSession();
  const session = data?.session;
  if (!session?.access_token) return null;

  const expiresAt = Number(session.expires_at || 0);
  const secondsLeft = expiresAt - Math.floor(Date.now() / 1000);
  if (expiresAt && secondsLeft < 60) {
    const refreshed = await supabase.auth.refreshSession();
    return refreshed.data?.session?.access_token || null;
  }

  return session.access_token;
}

export async function refreshAccessToken() {
  const refreshed = await supabase.auth.refreshSession();
  return refreshed.data?.session?.access_token || null;
}
