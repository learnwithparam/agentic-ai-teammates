import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSeededNames, lessonShapeProblems } from "./plain-english";

const hits = (page: string) => checkSeededNames("page.md", page).length;

test("a seeded name in the page's own words fails", () => {
  assert.equal(hits("Sign in as Mei."), 1);
  assert.equal(hits("It creates Bramble Studio."), 1);
  assert.equal(hits("```mermaid\nsequenceDiagram\n  participant Ravi\n```"), 1);
});

test("a seeded value the reader types or sees passes", () => {
  assert.equal(hits('Sign in as the viewer (`mei@bramble.example`) at `Bramble Studio`. A mail says "Ravi asked me."'), 0);
});

test("a lesson page needs the five parts, each step an Expect and a Fix", () => {
  const good = [
    "# T",
    "## 1. Hook & Goal",
    "**The problem:** It breaks.",
    "**Your goal:** It works.",
    "## 2. Picture & Mental Model",
    "```mermaid",
    "flowchart LR",
    "  A-->B",
    "```",
    "| A | B |",
    "|---|---|",
    "| x | y |",
    "## 3. Hands-On Steps",
    "### Step 1: Run it",
    "Expect: it runs.",
    "**Fix if stuck:** Run it again.",
    "## 4. Code Pointer",
    "- `src/a.ts` holds it.",
    "## 5. Self-Check",
    "**Question:** Why?",
    "**Answer:** Because.",
  ].join("\n");
  assert.deepEqual(lessonShapeProblems("x.md", good), []);
  assert.match(lessonShapeProblems("x.md", good.replace("## 4. Code Pointer", "## Code")).map((problem) => problem.message).join("\n"), /exactly/);
  assert.match(lessonShapeProblems("x.md", good.replace("**Fix if stuck:** Run it again.", "")).map((problem) => problem.message).join("\n"), /Fix if stuck/);
  assert.match(lessonShapeProblems("x.md", good.replace("Expect: it runs.", "")).map((problem) => problem.message).join("\n"), /no Expect/);
});
