/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: [".", "../docs/design/animations", "../docs/design/illustrated-frontend"] },
    proxy: { "/api": "http://localhost:3000" },
  },
  test: {
    environment: "jsdom",
    css: { include: /MoodLabel\.css/ },
    setupFiles: "./src/test/setup.ts",
    // Coverage settings for `npm run coverage` (issue #74)
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**"],
      reporter: ["text", "html"],
    },
  },
});