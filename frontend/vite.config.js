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