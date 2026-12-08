import assert from "node:assert/strict";
import { test } from "node:test";
import { breakItProblems, expectProblems, hasFailurePath, readmeProblems, shapeProblems } from "./lessons";

const files: Record<string, string> = {
  "src/server/env.ts": "export function setting() {}",
  "src/server/env.test.ts": 'test("an empty value counts as missing", () => {});',
  "docs/images/board.png": "png",
};
const read = (path: string) => files[path] ?? null;

const page = `# Start the Stack

## 1. Hook & Goal

**The problem:** Text.

**Your goal:** Text.

## 2. Picture & Mental Model

![The board](../images/board.png)

> **Shows:** The board.

## 3. Hands-On Steps

### Step 1: Set up

\`\`\`bash
npm install
\`\`\`

- **Expect:** It ends without an error.
- **Fix if stuck:** Read the error.

### Step 2: Break the check on purpose

1. Open \`src/server/env.ts\` and find \`export function setting\`.
2. Run \`npx tsx --test src/server/env.test.ts\`.

- **Expect:** The test fails with \`"an empty value counts as missing"\`.
- **Fix if stuck:** Put the line back.

## 4. Code Pointer

- \`src/server/env.ts\`: reads each setting.

## 5. Self-Check

- **Question:** Why?
- **Answer:** Because.

**Next:** [1. Meet the Apps](01-meet-the-world.md)
`;

test("a page with every part in order has no problems", () => {
  assert.deepEqual(shapeProblems("docs/learner/start.md", page, read), []);
});

test("a bash block with no Expect line in its step is caught", () => {
  assert.deepEqual(expectProblems("x.md", "```bash\nnpm test\n```\n\n- **Expect:** it passes."), []);
  assert.deepEqual(expectProblems("x.md", "```bash\nnpm test\n```\n\nExpect: it passes."), []);
  assert.match(expectProblems("x.md", "```bash\nnpm test\n```\n\nThen it passes.").join("\n"), /needs an "Expect:" line/);
  assert.match(expectProblems("x.md", "```bash\nnpm test\n```\n\n### Step 2: Next\n\n- **Expect:** later.").join("\n"), /needs an "Expect:" line/);
});

test("a page with its parts out of order is caught", () => {
  const swapped = page.replace("## 4. Code Pointer", "## 6. Tmp").replace("## 5. Self-Check", "## 4. Code Pointer").replace("## 6. Tmp", "## 5. Self-Check");
  assert.match(shapeProblems("docs/learner/start.md", swapped, read).join("\n"), /in order/);
});

test("a happy-path-only sequence diagram is caught", () => {
  assert.equal(hasFailurePath("sequenceDiagram\n  A->>B: ask\n  B-->>A: answer"), false);
  assert.equal(hasFailurePath("sequenceDiagram\n  A->>B: ask\n  alt no key\n  B-->>A: x\n  end"), true);
});

test("a break step that quotes a test no file holds is caught", () => {
  const problems = breakItProblems("x.md", 'Change `src/server/env.ts`. Run `src/server/env.test.ts`: "a test that was renamed" fails.', read);
  assert.match(problems.join("\n"), /no named test file holds/);
});

test("a break step that names a missing file is caught", () => {
  const problems = breakItProblems("x.md", 'Change `src/server/gone.ts`. Run `src/server/env.test.ts`: "an empty value counts as missing".', read);
  assert.match(problems.join("\n"), /gone\.ts, which does not exist/);
});

test("a break step that says to find a line the file no longer holds is caught", () => {
  const section = 'Open `src/server/env.ts` and find `a line that was refactored away`. Run `src/server/env.test.ts`: "an empty value counts as missing".';
  assert.match(breakItProblems("x.md", section, read).join("\n"), /which no named file holds/);
  const real = 'Open `src/server/env.ts` and find `export function setting`. Run `src/server/env.test.ts`: "an empty value counts as missing".';
  assert.doesNotMatch(breakItProblems("x.md", real, read).join("\n"), /which no named file holds/);
});

test("a missing image is caught", () => {
  assert.match(shapeProblems("docs/learner/start.md", page.replace("board.png", "gone.png"), read).join("\n"), /image .*gone\.png/);
});

test("a README link whose text is not the page title is caught", () => {
  const pages = [{ file: "docs/learner/start.md", page }];
  assert.deepEqual(readmeProblems("[Start the Stack](./docs/learner/start.md)", pages), []);
  assert.match(readmeProblems("[Start](./docs/learner/start.md)", pages).join("\n"), /but its title is/);
});
