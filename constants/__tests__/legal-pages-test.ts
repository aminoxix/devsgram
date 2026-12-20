/// <reference types="node" />
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "@jest/globals";

// docs/ (the public Privacy Policy, Terms and account deletion pages that
// the app stores link to) is generated from constants/legal.ts. If this
// fails, run `npm run legal:pages` and commit the result.
describe("public legal pages", () => {
  it("match constants/legal.ts", () => {
    expect(() =>
      execFileSync(process.execPath, ["--no-warnings", "scripts/legal-pages.mjs", "--check"], { stdio: "pipe" }),
    ).not.toThrow();
  });
});
