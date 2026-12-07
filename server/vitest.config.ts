import { defineConfig } from "vitest/config";

// Coverage settings for `npm run coverage` (issue #74)
export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      reporter: ["text", "html"],
    },
  },
});