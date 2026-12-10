import { createClient } from "@supabase/supabase-js";

let supabase = null;

function getSupabase() {
    if (!supabase) {
        const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;

        if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
            throw new Error(
                "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are missing in .env"
            );
        }

        supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    }

    return supabase;
}

// Only users logged in through Supabase may continue
export async function requireSupabaseUser(req, res, next) {
    try {
        const header = req.headers.authorization || "";
        const token = header.startsWith("Bearer ") ? header.slice(7) : null;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Please log in first."
            });
        }

        const { data, error } = await getSupabase().auth.getUser(token);

        if (error || !data?.user) {
            return res.status(401).json({
                success: false,
                message: "Your session has expired. Please log in again."
            });
        }

        req.user = data.user;
        next();
    } catch (error) {
        console.error("Auth check failed:", error.message);

        res.status(500).json({
            success: false,
            message: "The server is not configured correctly."
        });
    }
}