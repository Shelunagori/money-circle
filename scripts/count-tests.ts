import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Counts test cases the way the runners report them: Vitest's JSON report (a full offline run with the
 * Cloudflare keys blanked, so live-provider tests count as skipped, not called) and Playwright's --list. Writes content/test-counts.json, which /review renders.
 */
export function testFiles() {
  return {
    unitFiles: readdirSync("tests/unit").filter((f) => f.endsWith(".test.ts")).length,
    e2eFiles: readdirSync("tests/e2e").filter((f) => f.endsWith(".spec.ts") && !f.startsWith("zz-")).length,
  };
}

export function countTests() {
  const dir = mkdtempSync(join(tmpdir(), "counts-"));
  const out = join(dir, "vitest.json");
  try {
    execSync(`npx vitest run --reporter=json --outputFile=${JSON.stringify(out)}`, {
      stdio: "ignore", env: { ...process.env, CF_ACCOUNT_ID: "", CF_API_TOKEN: "" },
    });
  } catch {
    // A failing test (e.g. the stale-count check itself) still writes the report; only totals are needed here.
  }
  const unit = (JSON.parse(readFileSync(out, "utf8")) as { numTotalTests: number }).numTotalTests;
  rmSync(dir, { recursive: true, force: true });
  const e2eOut = execSync("npx playwright test --list", { encoding: "utf8" });
  const e2e = Number(e2eOut.match(/Total: (\d+) tests?/)![1]);
  return { unit, e2e, ...testFiles() };
}

if (process.argv[1]?.endsWith("count-tests.ts")) {
  const c = countTests();
  writeFileSync("content/test-counts.json", JSON.stringify(c, null, 2) + "\n");
  // Keep the README's Tests table in step.
  const md = readFileSync("README.md", "utf8")
    .replace(/^(\| Unit \([^|]*\| )[^|]*(\|)/m, `$1${c.unit} $2`)
    .replace(/^(\| E2E \([^|]*\| )[^|]*(\|)/m, `$1${c.e2e} $2`);
  writeFileSync("README.md", md);
  console.log(c);
}
