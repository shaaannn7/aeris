import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["tests/**/*.test.ts"],
    exclude: [
      "**/node_modules/**",
      "**/deepseek-harness/**",
      "**/OmniRoute/**",
      "**/.claude/**",
      "**/.gemini/**",
      "**/apps/**",
      "**/legacy_investigations/**"
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
