# CodeToon

CodeToon helps beginners learn programming by running code, following visual explanations and practicing with short quizzes.

## What you can do

- Write and run Python, JavaScript, C, C++ and Java in the Monaco Code Editor. Programs can ask for input. Java uses the online Wandbox compiler.
- Ask the AI Code Explainer for an explanation in Tamil, English or Tanglish, then ask a follow-up question about the code.
- Watch code play out as a 3D Movie with Tamil or English narration.
- Study 97 lessons across seven Learning Center courses and take their quizzes. Progress saves immediately in this browser and syncs across signed-in devices once the learning tables are installed.
- Follow an algorithm step by step in Algorithm Visualizer, with Guided mode and voice.
- Preview the features in the animated Dashboard slider. Hover or focus to read a slide at your own pace. Use the round pause button to stop its demo too.

## Project layout

| Folder | Contents |
| --- | --- |
| `frontend/src/` | React 19 pages, lessons, runners and animations. Vite builds the app. The 3D scenes use three.js and React Three Fiber. |
| `frontend/public/clang/` | clang.js WebAssembly compiler, linker, worker and system files for C and C++. |
| `backend/src/` | Express 5 API for Gemini explanations, follow-up questions and speech. Supabase Auth supplies sign-in and session tokens. |
| `frontend/scripts/`, `backend/scripts/` | Automated tests and development utilities. |
| `docs/` | Manual testing guide. |

## Set up and run locally

1. Install a current Node.js LTS release with npm. Open a terminal in the folder containing this README and run `npm run install:all`.
2. Use `frontend/.env.example` as the template for `frontend/.env`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. Set `VITE_API_URL` to the backend address if you use a nondefault address. Frontend variables are visible in the browser.
3. Use `backend/.env.example` as the template for `backend/.env`. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for the same project. The backend also supports `SUPABASE_SERVICE_ROLE_KEY`. Keep service-role and provider keys on the backend. Set `GEMINI_API_KEY` and `GEMINI_MODEL` for explanations. Optional settings include `GEMINI_FALLBACK_MODELS`, `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `FRONTEND_URL` for the allowed frontend origin and `PORT` for the API listener.
4. In one terminal, run `npm run dev:backend`. In a second terminal at the project root, run `npm run dev:frontend`. Open the local address Vite prints and sign in. Restart the relevant server after changing its configuration.

For cross-device progress, open the SQL editor in your Supabase project, paste [the learning progress SQL](supabase/learning_progress.sql), and click **Run**. See [deployment instructions](docs/DEPLOY.md) for hosting and headers.

Inside `frontend/`, use `npm run dev` to start Vite. Inside `backend/`, use `npm run dev` for automatic restarts or `npm start` to start Express directly.

## How narration chooses a voice

By default, Tamil narration tries Gemini first, then ElevenLabs, then the free Edge voice. English tries Gemini and then Edge. Set the provider order with `TTS_CHAIN` for Tamil and `TTS_CHAIN_ENGLISH` for English. Edge is always the final fallback. `TTS_COOLDOWN_SECONDS` controls how long the backend skips a provider after a quota or rate-limit response. The backend creates its speech cache as needed.

## Build and test

Run these commands from the project root.

| Command | What it checks |
| --- | --- |
| `npm test` | All frontend and backend test suites. |
| `npm run build` | Production frontend build in `frontend/dist/`. |
| `npm run check:all` | Frontend encoding, tests and build, followed by backend syntax and tests. |
| `npm --prefix frontend run test:slideshow` | Slider timing and pause rules. |
| `npm --prefix backend run check:tts` | Separate live voice diagnostic for a configured backend. |

Each app also accepts `npm run check:all` from its own folder. For interactive checks, follow [the manual checklist](docs/TESTING.md).

## Troubleshooting

- **C or C++ input stalls.** The runner uses shared memory. Serve the frontend on localhost or HTTPS with the Cross-Origin-Opener-Policy header set to `same-origin` and Cross-Origin-Embedder-Policy set to `credentialless`. Vite supplies both headers during development and preview. If compiler files are missing, install frontend dependencies and run the setup script from `frontend/` with `npm run setup:clang`.
- **Tamil or other text looks garbled.** Open the source as UTF-8 and run `npm --prefix frontend run check:encoding` before saving further edits.
- **The browser reports a WebGL error.** Check that hardware acceleration is enabled and try a WebGL-capable browser. A Dashboard preview can show a poster when rendering is unavailable.
- **Voice requests return HTTP 401.** Log in again to refresh the session. If the error persists, check that both apps use the same Supabase project.

Developed by Roshini

## License

License: not decided yet
