// The first lesson page of a workshop introduces the app before the problem.
// Its "## 1. Hook & Goal" section must start with a line "**The app:**", above "**The problem:**".
// Usage: node scripts/app-hook.mjs FILE...   A file with no "## 1. Hook & Goal" is skipped.
// scripts/app-hook.mjs is teach's file. Each repo copies it as is.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const HOOK = "## 1. Hook & Goal";

export function appHookProblems(text) {
  const start = text.indexOf(`\n${HOOK}\n`) >= 0 ? text.indexOf(`\n${HOOK}\n`) : (text.startsWith(`${HOOK}\n`) ? -1 : -2);
  if (start === -2) return [];
  const from = start === -1 ? HOOK.length + 1 : start + HOOK.length + 2;
  const next = text.indexOf("\n## ", from);
  const section = text.slice(from, next < 0 ? undefined : next);
  const app = section.search(/^\*\*The app:\*\*/m);
  const problem = section.search(/^\*\*The problem:\*\*/m);
  if (app < 0) return ['the first lesson page needs a line that starts "**The app:**" and says what the app is'];
  if (problem >= 0 && problem < app) return ['"**The app:**" must come before "**The problem:**"'];
  return [];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));

function main(files) {
if (files.length === 0) {
  console.log("usage: node scripts/app-hook.mjs FILE...");
  process.exit(2);
}
let failed = 0;
for (const file of files) {
  for (const problem of appHookProblems(readFileSync(file, "utf8"))) {
    console.log(`${file}: ${problem}`);
    failed += 1;
  }
}
if (failed > 0) {
  console.log(`${failed} app-hook problem(s).`);
  process.exit(1);
}
console.log(`The first lesson page(s) introduce the app before the problem: ${files.length} checked.`);
}
