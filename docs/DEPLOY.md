# Deploy CodeToon

## Frontend

Install the dependencies in `frontend/` with `npm ci` and run `npm run build`. Publish the contents of `frontend/dist/` to your static host. The app uses hash routes such as `#/learn`.

Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the project's Supabase Auth instance. Set `VITE_API_URL` to the deployed backend URL. Vite embeds these public settings at build time, so rebuild and redeploy after changing them.

The C/C++ runner uses shared memory for input. Serve the site over HTTPS with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` on all paths. The build copies [the static header rules](../frontend/public/_headers) for hosts that support the Netlify/Cloudflare format. For a host that uses Vercel configuration, [the equivalent example](deploy/vercel.json) belongs in the frontend deployment root. Otherwise enter the same rules in your host's configuration. Both examples cache hashed files under `/assets/` for one year. Keep HTML and the unversioned compiler files outside that cache rule.

Check the host's **single-file size limit** before choosing it. The build includes `clang.wasm` (about 31 MB) and `lld.wasm` (about 19 MB). To regenerate the compiler files from the installed clang.js package, run `npm run setup:clang` inside `frontend/` before rebuilding.

## Backend

Deploy `backend/` as a Node service, run `npm ci` there and start it with `npm start`. Set `PORT` to the service's listening port. Set `FRONTEND_URL` to the deployed frontend **origin** (scheme and hostname, plus port if needed) so the backend allows requests from it through CORS.

Use the same `SUPABASE_URL` project as the frontend and configure `SUPABASE_PUBLISHABLE_KEY` or the supported backend-only `SUPABASE_SERVICE_ROLE_KEY`. For the explainer, set `GEMINI_API_KEY` and `GEMINI_MODEL`. Optional settings include `GEMINI_FALLBACK_MODELS` and `GEMINI_TIMEOUT_MS`. For premium voice, Gemini uses the same key and ElevenLabs uses `ELEVENLABS_API_KEY` with optional `ELEVENLABS_VOICE_ID`. The provider order and cooldown settings are `TTS_CHAIN`, `TTS_CHAIN_ENGLISH` and `TTS_COOLDOWN_SECONDS`. Refer to each app's local `.env.example` for configuration names.

## Enable cross-device progress

Open the SQL editor in the Supabase project that handles sign-in. Paste [learning_progress.sql](../supabase/learning_progress.sql) and click **Run**. It creates both tables and their per-user policies and can be rerun. The browser syncs directly with Supabase using the signed-in user's session.

Sign in, complete a quiz and wait for **Synced** in the Learning Center. Open the same account in a second browser and confirm the result and last-opened lesson. Disconnect the network, complete another lesson, then reconnect and check that the device-only message clears. Use the [manual checklist](TESTING.md) to verify the deployed site, including C/C++ input and narration.
