import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    // Default stays "node" for the existing pure-function tests (fast, no
    // DOM). Component tests opt into `jsdom` per-file via a
    // `// @vitest-environment jsdom` docblock at the top of the file — see
    // product-row.test.tsx. This keeps the fast default for the majority of
    // tests instead of paying jsdom's setup cost everywhere.
    environment: "node",
    include: ["domains/**/*.test.{ts,tsx}"],
  },
});
