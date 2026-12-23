import { createClient } from "@supabase/supabase-js";

let supabase = null;

function getSupabase() {
  if (!supabase) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Supabase URL or server key is missing");
    supabase = createClient(url, key);
  }
  return supabase;
}

function reject(res, status, reason, message) {
  console.warn(`auth: ${status} reason=${reason}`);
  return res.status(status).json({ success: false, message });
}

function isUnavailable(error) {
  const status = Number(error?.status || error?.statusCode || 0);
  return status >= 500 || /fetch|network|timeout|timed out|econn|enotfound|dns|socket/i.test(String(error?.message || error));
}

export function createRequireSupabaseUser({ clientFactory = getSupabase } = {}) {
  return async function requireSupabaseUser(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token) return reject(res, 401, "token_missing", "Please log in first.");

    try {
      const { data, error } = await clientFactory().auth.getUser(token);
      if (error || !data?.user) {
        if (isUnavailable(error)) return reject(res, 503, "supabase_unavailable", "Login check is temporarily unavailable");
        return reject(res, 401, "token_invalid", "Your session is invalid or expired. Please log in again.");
      }
      req.user = data.user;
      return next();
    } catch (error) {
      return reject(res, 503, isUnavailable(error) ? "supabase_unavailable" : "server_misconfigured", "Login check is temporarily unavailable");
    }
  };
}

export const requireSupabaseUser = createRequireSupabaseUser();
