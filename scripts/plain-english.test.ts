import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkSeededNames, lessonPages, lessonShapeProblems } from "./plain-english";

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

test("lessonPages reads a page under a numbered lesson folder, and a page missing a part fails", () => {
  const root = mkdtempSync(join(tmpdir(), "lessons-"));
  mkdirSync(join(root, "docs", "learner", "04-extra"), { recursive: true });
  mkdirSync(join(root, "docs", "learner", "images"), { recursive: true });
  writeFileSync(join(root, "docs", "learner", "04-extra.md"), "# Top\n");
  writeFileSync(join(root, "docs", "learner", "04-extra", "nested.md"), "# Nested\n\n## 1. Hook & Goal\n");
  writeFileSync(join(root, "docs", "learner", "images", "skip.md"), "# Not a lesson\n");
  const pages = lessonPages(root).map((file) => file.slice(root.length + 1));
  assert.deepEqual(pages.sort(), ["docs/learner/04-extra.md", "docs/learner/04-extra/nested.md"]);
  const messages = lessonShapeProblems("nested.md", "# Nested\n\n## 1. Hook & Goal\n").map((problem) => problem.message).join("\n");
  assert.match(messages, /a lesson page has exactly/);
});
