
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,

    // Supabase PostgreSQL SSL connection
    ssl: {
        rejectUnauthorized: false
    },

    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
});

pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL error:", error);
});

export async function testDatabaseConnection() {
    const result = await pool.query("SELECT NOW()");

    console.log("Supabase PostgreSQL connected successfully!");
    console.log("Database time:", result.rows[0].now);
}
