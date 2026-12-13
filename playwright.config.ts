import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
/** E2E runs offline on its own database, seeded with local embeddings + mock LLM. */
export const E2E_ENV = { LLM_PROVIDER: "mock", EMBED_PROVIDER: "local", PGLITE_DIR: ".pglite-e2e", FORCE_PGLITE: "1" };
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  // Every spec starts with the first-visit intro already seen; intro.spec.ts clears it.
  use: { baseURL: `http://localhost:${PORT}`, storageState: "tests/e2e/seen-intro.json" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec\.ts/ },
    // One run at phone width (390×844, touch), Chromium engine.
    { name: "mobile-390", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: {
    // Seed first, in the same command, so only one process ever has the PGlite dir open at a time.
    command: `npx tsx db/seed-cli.ts && npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: E2E_ENV,
  },
});
