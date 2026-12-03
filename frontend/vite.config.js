import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The proxy sends every /api request to the Flask server.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:5000" } },
});
