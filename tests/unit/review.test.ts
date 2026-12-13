import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { FEATURES, PROBLEMS, DECISIONS, GUARDRAILS } from "@/content/review";
import { testFiles } from "@/scripts/count-tests";
import counts from "@/content/test-counts.json";

const pageExists = (route: string) => {
  const base = route.split("?")[0].replace(/^\//, "");
  return ["app/(app)", "app"].some((d) => existsSync(`${d}/${base ? base + "/" : ""}page.tsx`));
};

describe("review content", () => {
  it("maps all 10 Part A features to a real screen", () => {
    expect(FEATURES).toHaveLength(10);
    for (const f of FEATURES) expect(pageExists(f.route), f.route).toBe(true);
  });
  it("covers the 4 next steps as principle → problem → built → measured", () => {
    expect(PROBLEMS.map((p) => p.key)).toEqual(["peer", "cancel", "withdraw", "measure"]);
    for (const p of PROBLEMS) {
      for (const k of ["source", "problem", "built", "measured"] as const) expect(p[k].length).toBeGreaterThan(20);
      expect(pageExists(p.route), p.route).toBe(true);
    }
  });
  it("cites the report principle behind each problem", () => {
    expect(PROBLEMS.map((p) => p.source.match(/^Principle (\d)/)?.[1])).toEqual(["3", "4", "1", "5"]);
  });
  it("lists guardrails and decisions", () => {
    expect(GUARDRAILS.length).toBeGreaterThanOrEqual(4);
    expect(DECISIONS.length).toBeGreaterThanOrEqual(4);
  });
  it("test counts are current (run `npm run counts` if this fails)", () => {
    expect({ unitFiles: counts.unitFiles, e2eFiles: counts.e2eFiles }).toEqual(testFiles());
    expect(counts.unit).toBeGreaterThan(counts.unitFiles);
    expect(counts.e2e).toBeGreaterThanOrEqual(counts.e2eFiles);
  });
});

describe("README", () => {
  const md = readFileSync("README.md", "utf8");
  it("has the required sections", () => {
    for (const h of ["## Problem and what I built", "## Architecture", "## Data model", "## Routes and server actions", "## Security and privacy",
      "## Failure handling", "## What's left for production", "## Run it", "## Tests", "## Live demo"]) expect(md).toContain(h);
    expect(md).toContain("```mermaid");
  });
  it("states the current test counts", () => {
    const c = JSON.parse(readFileSync("content/test-counts.json", "utf8"));
    expect(md).toContain(`| ${c.unit} |`);
    expect(md).toContain(`| ${c.e2e} |`);
  });
  it("says it's unofficial, synthetic and unaffiliated", () => {
    expect(md).toMatch(/unofficial/i);
    expect(md).toMatch(/synthetic/i);
    expect(md).toMatch(/not affiliated with Mary & Pip/i);
  });
  it("credits the report licence", () => expect(md).toMatch(/CC BY 4\.0/));
});

describe("respectful framing of the report", () => {
  const files = ["README.md", "app/review/page.tsx", "content/review.ts"];
  it("calls them next steps and caveats, not 'open problems' or things that 'aren't measured'", () => {
    for (const f of files) {
      const txt = readFileSync(f, "utf8");
      expect(txt, f).not.toMatch(/problems open|open problems|aren't measured|haven't solved/i);
    }
    expect(readFileSync("README.md", "utf8")).toContain("names four next steps and caveats: peer-to-peer conversation as the next thing to build and test; a cancel list being a step short of cancelling; some savings gains fading as people withdraw; and measuring confidence and well-being over 12 months.");
  });
});

describe("/review labels", () => {
  it("labels each card's observation 'What we noticed', not 'Problem'", () => {
    const page = readFileSync("app/review/page.tsx", "utf8");
    expect(page).toContain(">What we noticed</dt>");
    expect(page).not.toContain(">Problem</dt>");
  });
});

describe("README extras", () => {
  const md = readFileSync("README.md", "utf8");
  it("has an ER diagram of the key tables", () => {
    expect(md).toContain("```mermaid\nerDiagram");
    for (const tbl of ["users", "circle_posts", "cancel_plans", "subscriptions", "goals", "events"]) expect(md).toMatch(new RegExp(`\\b${tbl.toUpperCase()}\\b`));
  });
  it("shows 3 screenshots that exist in the repo", () => {
    const shots = [...md.matchAll(/!\[[^\]]+\]\((docs-public\/[^)]+\.png)\)/g)].map((m) => m[1]);
    expect(shots).toHaveLength(3);
    for (const f of shots) expect(existsSync(f), f).toBe(true);
  });
  it("says plainly that the dashboard's circle-vs-solo gap is correlation unless assignment is random", () => {
    expect(md).toMatch(/correlation/i);
    expect(md).toMatch(/random/i);
  });
});

