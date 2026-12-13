import { execSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";

/**
 * Counts test cases with the runners' own listings (no tests are run), so `it.each` rows count
 * the way the runners report them. Writes content/test-counts.json, which /review renders.
 */
export function testFiles() {
  return {
    unitFiles: readdirSync("tests/unit").filter((f) => f.endsWith(".test.ts")).length,
    e2eFiles: readdirSync("tests/e2e").filter((f) => f.endsWith(".spec.ts") && !f.startsWith("zz-")).length,
  };
}

export function countTests() {
  const unit = (JSON.parse(execSync("npx vitest list --json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })) as unknown[]).length;
  const e2eOut = execSync("npx playwright test --list", { encoding: "utf8" });
  const e2e = Number(e2eOut.match(/Total: (\d+) tests?/)![1]);
  return { unit, e2e, ...testFiles() };
}

if (process.argv[1]?.endsWith("count-tests.ts")) {
  const c = countTests();
  writeFileSync("content/test-counts.json", JSON.stringify(c, null, 2) + "\n");
  console.log(c);
}
