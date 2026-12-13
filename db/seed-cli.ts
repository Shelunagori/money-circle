import { existsSync } from "node:fs";
// Load .env.local like Next does (never overrides variables already set, e.g. by Playwright).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
import { sql } from "drizzle-orm";
import { getDb, databaseUrl } from "@/lib/db/client";
import { seed } from "./seed";
import { getEmbedder } from "@/lib/llm/embed";

if (databaseUrl() && process.env.SEED_CONFIRM !== "yes") {
  console.error("Refusing to seed: DATABASE_URL points at a hosted database and this wipes every table.\nRerun with SEED_CONFIRM=yes if that's what you want.");
  process.exit(1);
}
const db = await getDb();
// Wipe and reseed: demo data only, safe to rerun.
await db.execute(sql`DO $$ DECLARE t text; BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE 'TRUNCATE TABLE ' || quote_ident(t) || ' RESTART IDENTITY CASCADE';
  END LOOP; END $$;`);
const embedder = getEmbedder();
console.log("seeded", { embedder: embedder.name, ...(await seed(db, { embedder, anchor: new Date() })) });
process.exit(0);
