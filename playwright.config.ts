import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
/** E2E runs offline on its own database, seeded with local embeddings + mock LLM. */
export const E2E_ENV = { LLM_PROVIDER: "mock", EMBED_PROVIDER: "local", PGLITE_DIR: ".pglite-e2e" };
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}`, ...devices["Desktop Chrome"] },
  webServer: {
    // Seed first, in the same command, so only one process ever has the PGlite dir open at a time.
    command: `npx tsx db/seed-cli.ts && npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: E2E_ENV,
  },
});
