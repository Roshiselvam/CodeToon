import assert from "node:assert/strict";
import { createRequireSupabaseUser } from "../src/middleware/requireSupabaseUser.js";

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

const missing = response();
await createRequireSupabaseUser({ clientFactory: () => ({ auth: { getUser: async () => ({ data: { user: { id: "u" } }, error: null }) } }) })({ headers: {} }, missing, () => {});
assert.equal(missing.statusCode, 401);

const garbage = response();
await createRequireSupabaseUser({ clientFactory: () => ({ auth: { getUser: async () => ({ data: null, error: { status: 401 } }) } }) })({ headers: { authorization: "Bearer garbage" } }, garbage, () => {});
assert.equal(garbage.statusCode, 401);

const unavailable = response();
await createRequireSupabaseUser({ clientFactory: () => ({ auth: { getUser: async () => { throw new Error("network timeout"); } } }) })({ headers: { authorization: "Bearer token" } }, unavailable, () => {});
assert.equal(unavailable.statusCode, 503);

console.log("Supabase auth middleware tests passed.");
