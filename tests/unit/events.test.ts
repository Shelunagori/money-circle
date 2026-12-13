import { describe, it, expect, beforeAll } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./helpers";
import { users, events } from "@/lib/db/schema";
import { logEvent, EVENT_NAMES } from "@/lib/events";
import type { Db } from "@/lib/db/client";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
  await db.insert(users).values([
    { id: "u1", name: "Ana", avatarColor: "#ECE0C8", cohort: "circle", joinedAt: new Date() },
    { id: "u2", name: "Bea", avatarColor: "#ECE0C8", cohort: "solo", joinedAt: new Date() },
  ]);
});

describe("logEvent", () => {
  it("stamps the user's cohort on the event", async () => {
    await logEvent(db, { userId: "u2", name: "ritual_started" });
    const rows = await db.select().from(events).where(eq(events.userId, "u2"));
    expect(rows).toHaveLength(1);
    expect(rows[0].cohort).toBe("solo");
    expect(rows[0].props).toEqual({});
  });

  it("stores props and an explicit timestamp", async () => {
    const at = new Date("2026-11-02T10:00:00Z");
    await logEvent(db, { userId: "u1", name: "pulse_answered", props: { score: 4 }, at });
    const [row] = await db.select().from(events).where(eq(events.name, "pulse_answered"));
    expect(row.props).toEqual({ score: 4 });
    expect(row.at.toISOString()).toBe(at.toISOString());
  });

  it("rejects unknown event names", async () => {
    // @ts-expect-error unknown name
    await expect(logEvent(db, { userId: "u1", name: "nope" })).rejects.toThrow(/unknown event/i);
  });

  it("rejects pulse scores outside 1-5", async () => {
    await expect(logEvent(db, { userId: "u1", name: "pulse_answered", props: { score: 7 } })).rejects.toThrow(/pulse/i);
  });

  it("rejects unknown users", async () => {
    await expect(logEvent(db, { userId: "ghost", name: "ritual_started" })).rejects.toThrow(/user/i);
  });

  it("exposes the event catalogue", () => {
    for (const n of ["ritual_completed", "pulse_answered", "cancel_plan_created", "withdrawal_paused", "circle_post_created"]) {
      expect(EVENT_NAMES).toContain(n);
    }
  });
});
