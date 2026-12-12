import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 4317,
    proxy: {
      "/api": "http://localhost:4318",
      "/mcp": "http://localhost:4318",
      "/api-docs": "http://localhost:4318",
      "/openapi.json": "http://localhost:4318",
    },
  },
});
