import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// These two headers let the browser use shared memory, which the C++
// runner needs to pause and wait for typed input.
const isolationHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "credentialless",
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Monaco and its TypeScript worker are intentionally large and loaded with the editor.
    chunkSizeWarningLimit: 7500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // The entry uses this helper too. Keep it out of the lazy editor chunk.
          if (id === "\0vite/preload-helper.js") return "preload-helper";
          const path = id.replaceAll("\\", "/");
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(path)) return "vendor-react";
          if (/\/node_modules\/(three|@react-three\/fiber)\//.test(path)) return "vendor-three";
          if (path.includes("/node_modules/monaco-editor/")) return "vendor-monaco";
          if (path.includes("/node_modules/@supabase/")) return "vendor-supabase";
        },
      },
    },
  },
  server: {
    host: "localhost",
    port: 5173,
    headers: isolationHeaders,
    allowedHosts: ['.ngrok-free.app'],
  },
  preview: {
    headers: isolationHeaders,
    allowedHosts: ['.ngrok-free.app'],
  },
});