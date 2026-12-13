import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { seed } from "./seed";
import { getEmbedder } from "@/lib/llm/embed";

const db = await getDb();
// Wipe and reseed: demo data only, safe to rerun.
await db.execute(sql`DO $$ DECLARE t text; BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE 'TRUNCATE TABLE ' || quote_ident(t) || ' RESTART IDENTITY CASCADE';
  END LOOP; END $$;`);
console.log("seeded", await seed(db, { embedder: getEmbedder() }));
process.exit(0);
