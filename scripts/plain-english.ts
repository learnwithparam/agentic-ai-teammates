// bun run plain-english: every page reads easily for a beginner
// whose first language is not English.
//
// Short sentences, everyday words, and an example on every teaching page.
// Code blocks, tables and headings are skipped: they are not sentences.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
const ROOT = process.cwd();

// A course for everyone (no code) can lower this in package.json: "plainEnglish": { "grade": 6 }.
const DEFAULT_READING_GRADE = 6;
const LONGEST_SENTENCE = 25;

// A page can ask for shorter sentences in package.json: "plainEnglish": { "longest": 18, "average": 12 }.
function configuredNumber(name: string, fallback: number): number {
  const packageJson = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
  const value = packageJson.plainEnglish?.[name];
  return typeof value === "number" ? value : fallback;
}

const SKIPPED_FOLDERS = new Set([
  "node_modules",
  ".git",
  ".venv",
  "recordings",
  "research",
  "fixtures",
  // The two case study briefs keep their authored wording as problem statements.
  "case-studies",
]);

// Pages for the people who build the course, not for learners.
const AUTHOR_PAGES = new Set(["STANDARD.md", "SPEC.md", "PARTS.md"]);

// Words that make a reader reach for a dictionary, and the everyday word to use instead.
const SIMPLER_WORDS: Record<string, string> = {
  utilize: "use",
  utilise: "use",
  facilitate: "help",
  commence: "start",
  terminate: "end or stop",
  subsequently: "then",
  approximately: "about",
  sufficient: "enough",
  "prior to": "before",
  "in order to": "to",
  numerous: "many",
  obtain: "get",
  endeavor: "try",
  ascertain: "find out",
  thereby: "so",
  hence: "so",
  thus: "so",
  whereas: "while",
  "e.g.": "for example",
  "i.e.": "that is",
  "etc.": "the full list",
  via: "through or with",
  paradigm: "way of working",
  robust: "strong, or say what it survives",
  "in terms of": "a plainer phrase",
  "it is worth noting": "nothing; just say it",
  basically: "nothing; cut it",
  simply: "nothing; cut it",
  obviously: "nothing; cut it",
  "just ": "nothing; cut it",
};

type Problem = { file: string; message: string };

function markdownFiles(folder: string, found: string[] = []): string[] {
  for (const entry of readdirSync(folder)) {
    if (SKIPPED_FOLDERS.has(entry)) continue;
    const path = join(folder, entry);
    if (statSync(path).isDirectory()) markdownFiles(path, found);
    else if (path.endsWith(".md") && !AUTHOR_PAGES.has(entry)) found.push(path);
  }
  return found;
}

// The fence that a line opens or closes a code block with, or "" for any other line.
function fenceOn(line: string): string {
  return line.trim().match(/^`{3,}/)?.[0] ?? "";
}

// Which fence is open after this line: "" outside a code block.
// A block closes only on a fence at least as long as the one that opened it.
// So a ```yaml block quoted inside a ````text block stays inside.
function openFenceAfter(line: string, openFence: string): string {
  const fence = fenceOn(line);
  if (openFence === "") return fence;
  if (fence.length >= openFence.length) return "";
  return openFence;
}

const COMMAND_WORDS = new Set([
  "bun",
  "bunx",
  "git",
  "claude",
  "npm",
  "npx",
  "pnpm",
  "yarn",
  "uv",
  "make",
  "pip",
  "python",
  "node",
  "fail",
  "pass",
  "error",
  "docker",
  "gh",
  "cd",
  "ls",
  "cat",
  "curl",
  "echo",
  "export",
  "cp",
  "mv",
  "mkdir",
  "rm",
]);
const MOST_WORDS_IN_CODE = 2;

const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

// A span of 3 or more words with no command, path, flag, URL, file name or code in it is English.
function isBacktickedEnglish(inside: string): boolean {
  if (wordCount(inside) <= MOST_WORDS_IN_CODE) return false;
  if (/[/.(=$]|--/.test(inside) || inside.trim().startsWith("-")) return false;
  // "bun: command not found" and "FAIL ..." are output the learner sees, not English to rewrite.
  const [firstWord] = inside.trim().split(/\s+/);
  const commandName = firstWord.toLowerCase().replace(/:$/, "");
  return !COMMAND_WORDS.has(commandName);
}

// Every line outside a code fence, headings included, with command spans taken out.
function textOutsideCode(markdown: string): string {
  const kept: string[] = [];
  let openFence = "";
  for (const line of markdown.split("\n")) {
    const isFence = fenceOn(line) !== "";
    openFence = openFenceAfter(line, openFence);
    if (!isFence && openFence === "") kept.push(line);
  }
  const noCommands = kept.join("\n").replace(/`([^`\n]*)`/g, (span, inside) => {
    return isBacktickedEnglish(inside) ? span : "";
  });
  return noCommands.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
}

function backtickProblems(file: string, markdown: string): Problem[] {
  const spans = textOutsideCode(markdown).match(/`[^`\n]*`/g) ?? [];
  const message = "backticked English: say it in plain words, keep backticks for what you type";
  return spans.map((span) => ({ file, message: `${message} (${span})` }));
}

// Exact times go stale and make a learner feel slow. A rough word costs nothing.
const MINUTES = /\b\d+(?:\s*(?:-|to)\s*\d+)?\s*(?:minutes?|mins?)\b/gi;

function minutesProblems(file: string, markdown: string): Problem[] {
  const found = textOutsideCode(markdown).match(MINUTES) ?? [];
  const advice = "use a rough word like an evening";
  return found.map((text) => ({ file, message: `exact minutes "${text}": ${advice}` }));
}

// Lockfiles already pin versions. A page that repeats one goes out of date.
const TOOLS = "Bun|Node|Node\\.js|Python|Go|Java|Rust|Deno|npm|React|TypeScript|Docker|Claude|Git";
const VERSIONS = [
  /\bv\d+(?:\.\d+)*\b/g,
  /(?<![\d.-])(?!\d{4}\.)\d{1,3}\.\d+\.\d+(?![\d.]*\d{4})\b/g,
  new RegExp(`\\b(?:${TOOLS})\\s+v?\\d+(?:\\.\\d+)*\\b(?![/%])`, "g"),
  /\b[A-Z][A-Za-z]+\s+\d+\.\d+(?:\.\d+)*\b(?!%)/g,
];

function versionProblems(file: string, markdown: string): Problem[] {
  const text = textOutsideCode(markdown);
  const all = [...new Set(VERSIONS.flatMap((pattern) => text.match(pattern) ?? []))];
  // "Bun 1.3.2" also contains "1.3.2"; report the version once.
  const found = all.filter((one) => !all.some((other) => other !== one && other.includes(one)));
  const advice = 'say "install Bun", not the number';
  return found.map((text) => ({ file, message: `version number "${text}": ${advice}` }));
}

// A date makes a page feel old. Say what a thing is, not when it appeared.
const YEAR = "(?:20(?:1[5-9]|2\\d|3\\d))";
const MONTH = [
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?",
  "Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)",
].join("|");
const DATES = [
  new RegExp(`(?<![\\d./-])${YEAR}(?![\\d]|[./-]\\d)`, "g"),
  new RegExp(`\\b${MONTH}\\.?\\s+(?:\\d{1,2}(?:st|nd|rd|th)?\\b|${YEAR}\\b)`, "g"),
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}\\b`, "g"),
  /\bas of\s+(?:\d|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b)/gi,
  /\blast updated\b/gi,
  /\bupdated on\b/gi,
  /\bnew in\s+\d{4}\b/gi,
  /\breleased in\b/gi,
];

function dateProblems(file: string, markdown: string): Problem[] {
  const text = textOutsideCode(markdown);
  const found = text.split("\n").flatMap((line) => {
    const hits = DATES.flatMap((pattern) => line.match(pattern) ?? []);
    return hits.length === 0 ? [] : [line];
  });
  return found.map((line) => ({
    file,
    message: `date in prose: say what it is, not when (${line.trim().slice(0, 40)})`,
  }));
}

// Keep only the lines a person reads as sentences.
export function proseOf(markdown: string): string {
  const proseLines: string[] = [];
  let openFence = "";
  for (const line of markdown.split("\n")) {
    const isFence = fenceOn(line) !== "";
    openFence = openFenceAfter(line, openFence);
    const isStructure = /^\s*(#|\||<|!\[|Expect:)/.test(line);
    if (!isFence && openFence === "" && !isStructure) proseLines.push(line);
  }
  // Inline code stays on one line, so a stray backtick cannot hide the paragraphs after it.
  // Code becomes "it". English inside a span stays, so it counts toward the grade.
  const withoutInlineCode = proseLines
    .join("\n")
    .replace(/`([^`\n]*)`/g, (_span, inside) =>
      isBacktickedEnglish(inside) || wordCount(inside) === 2 ? inside : "it",
    );
  return withoutInlineCode.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
}

export function sentencesOf(prose: string): string[] {
  const paragraphs = prose.split(/\n\s*\n|\n\s*[-*\d]+[.)]?\s/);
  const sentences = paragraphs.flatMap((paragraph) => paragraph.split(/(?<=[.!?:])\s+/));
  const tidied = sentences.map((sentence) => sentence.replace(/\s+/g, " ").trim());
  return tidied.filter(Boolean);
}

const wordsOf = (sentence: string) => sentence.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];

export function syllablesIn(word: string): number {
  const lower = word.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
  const vowelGroups = lower.match(/[aeiouy]{1,2}/g);
  return Math.max(1, vowelGroups ? vowelGroups.length : 1);
}

// The average number of words in a sentence.
export function averageWords(sentences: string[]): number {
  if (sentences.length === 0) return 0;
  return sentences.flatMap(wordsOf).length / sentences.length;
}

// Flesch-Kincaid grade level: about the school year a reader needs to follow the text.
export function readingGrade(sentences: string[]): number {
  const words = sentences.flatMap(wordsOf);
  if (sentences.length === 0 || words.length === 0) return 0;
  const syllables = words.reduce((total, word) => total + syllablesIn(word), 0);
  const wordsPerSentence = words.length / sentences.length;
  const syllablesPerWord = syllables / words.length;
  return 0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59;
}

function isTeachingPage(file: string): boolean {
  const path = relative(ROOT, file);
  const isStepReadme = /problem\/README\.md$/.test(path);
  const isPartReadme = /^parts\/[^/]+\/README\.md$/.test(path);
  // Lessons and app readmes are teaching pages too: each gives one real example.
  const isLesson = /^docs\/learner\/\d\d-[^/]+\.md$/.test(path);
  const isAppReadme = /^apps\/[^/]+\/README\.md$/.test(path);
  return isStepReadme || isPartReadme || isLesson || isAppReadme || path === "README.md";
}

function hardWordProblems(file: string, prose: string): Problem[] {
  const problems: Problem[] = [];
  const lowerProse = ` ${prose.toLowerCase()} `;
  for (const [hardWord, simpler] of Object.entries(SIMPLER_WORDS)) {
    const escaped = hardWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`[^a-z]${escaped}(?![a-z])`);
    if (pattern.test(lowerProse)) {
      problems.push({ file, message: `"${hardWord.trim()}": write ${simpler}` });
    }
  }
  return problems;
}

// The curriculum rule: at most one comma in a sentence. A comma inside a number (2,088.00) is not counted.
const MOST_COMMAS = 1;
function commaProblems(file: string, sentences: string[]): Problem[] {
  return sentences.flatMap((sentence) => {
    const commas = sentence.replace(/(?<=\d),(?=\d)/g, "").split(",").length - 1;
    if (commas <= MOST_COMMAS) return [];
    return [{ file, message: `${commas} commas in one sentence; split it so it has ${MOST_COMMAS} or fewer: "${sentence.slice(0, 50)}..."` }];
  });
}

function sentenceProblems(file: string, sentences: string[]): Problem[] {
  const problems: Problem[] = [];
  for (const sentence of sentences) {
    const count = wordsOf(sentence).length;
    if (count > configuredNumber("longest", LONGEST_SENTENCE)) {
      const opening = sentence.split(" ").slice(0, 8).join(" ");
      problems.push({ file, message: `${count}-word sentence "${opening}..."; split it` });
    }
  }
  return problems;
}

// The YAML front matter is for the site, not the reader.
export const withoutFrontMatter = (markdown: string) => markdown.replace(/^---\n[\s\S]*?\n---\n/, "");

export function problemsIn(file: string, page: string, gradeLimit: number): Problem[] {
  const markdown = withoutFrontMatter(page);
  const prose = proseOf(markdown);
  const sentences = sentencesOf(prose);
  const problems = [
    ...hardWordProblems(file, prose),
    ...sentenceProblems(file, sentences),
    ...commaProblems(file, sentences),
    ...backtickProblems(file, markdown),
    ...minutesProblems(file, markdown),
  ];

  const average = averageWords(sentences);
  const averageLimit = configuredNumber("average", 999);
  if (sentences.length >= 5 && average > averageLimit) {
    const message = `sentences average ${average.toFixed(1)} words, above ${averageLimit}; cut them shorter`;
    problems.push({ file, message });
  }
  const grade = readingGrade(sentences);
  if (sentences.length >= 5 && grade > gradeLimit) {
    const shown = grade.toFixed(1);
    const message = `reading grade ${shown}, above ${gradeLimit}; use shorter words`;
    problems.push({ file, message });
  }
  if (isTeachingPage(file) && !/\bfor example\b/i.test(markdown)) {
    problems.push({ file, message: 'no "For example": show one real case, not only the rule' });
  }
  return problems;
}

// The teach rules for learner pages (teach repo: scripts/learner-clarity.mjs and strict-grade.mjs).
// They are stricter than the rules above. Five sentences at most in a paragraph. No semicolons or
// em dashes in prose. The grade also counts table cells, headings, list items and diagram labels,
// because a learner reads those too.
export const PARAGRAPH_SENTENCES = 5;

// The text a learner reads, with table cells, headings, list items and diagram labels included.
export function strictTextOf(markdown: string): string {
  const out: string[] = [];
  let openFence = "";
  let mermaid = false;
  for (const line of markdown.split("\n")) {
    const fence = fenceOn(line);
    if (fence !== "" || openFence !== "") {
      if (fence !== "") {
        mermaid = openFence === "" && /mermaid/.test(line);
        if (openFence === "") openFence = fence;
        else if (fence.length >= openFence.length) openFence = "";
        continue;
      }
      if (mermaid) {
        // Node labels sit in [] {} or "", and edge labels in ||.
        for (const match of line.matchAll(/"([^"]+)"|\[([^\]]+)\]|\|([^|]+)\||\{([^}]+)\}/g)) {
          out.push((match[1] || match[2] || match[3] || match[4]).replace(/[()]/g, ""));
        }
      }
      continue;
    }
    if (/^\s*\|/.test(line)) {
      if (/^\s*\|[\s:|-]+\|\s*$/.test(line)) continue;
      for (const cell of line.split("|").slice(1, -1)) out.push(cell.trim());
      continue;
    }
    out.push(line.replace(/^#+\s*/, "").replace(/^\s*[-*]\s+/, "").replace(/^\s*\d+[.)]\s+/, ""));
  }
  return out
    .filter(Boolean)
    .map((line) => line.replace(/`[^`]*`/g, "it").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*/g, ""))
    .join("\n");
}

// Only real sentences are graded. A table cell or a diagram label of fewer than 8 words is a fragment,
// and a short fragment makes every grade look low. So the grade counts the cells that are sentences.
export const SENTENCE_CELL_WORDS = 8;

export function sentenceLinesOf(markdown: string): string[] {
  return strictTextOf(markdown)
    .split("\n")
    .filter((line) => line.trim().split(/\s+/).length >= SENTENCE_CELL_WORDS);
}

export function strictGradeOf(markdown: string): number {
  const sentences = sentenceLinesOf(markdown).flatMap((line) => line.split(/(?<=[.!?])\s+/));
  return readingGrade(sentences);
}

// Paragraphs: a blank line, a heading or a table row ends one. A list item or a bold label starts one.
export function paragraphsOfPage(markdown: string): string[] {
  const blocks: string[] = [];
  let current: string[] = [];
  const flush = () => {
    if (current.length > 0) blocks.push(current.join(" "));
    current = [];
  };
  let openFence = "";
  for (const line of markdown.split("\n")) {
    const fence = fenceOn(line);
    openFence = openFenceAfter(line, openFence);
    if (fence !== "" || openFence !== "") {
      flush();
      continue;
    }
    const trimmed = line.trim();
    if (trimmed === "" || /^(#|\|)/.test(trimmed)) {
      flush();
    } else if (/^([-*]\s|\d+[.)]\s|\*\*[^*]+:\*\*)/.test(trimmed)) {
      flush();
      current.push(trimmed);
    } else {
      current.push(trimmed);
    }
  }
  flush();
  return blocks;
}

// A learner page has one "#" title and no skipped heading level. Every picture has a quoted "Shows:" caption under it.
// A caption sentence is 20 words or fewer with fewer than 3 commas. This mirrors layoutProblems in the teach repo.
export function layoutProblems(file: string, page: string): Problem[] {
  const problems: Problem[] = [];
  const lines = withoutFrontMatter(page).replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, "")).split("\n");
  let titles = 0;
  let level = 0;
  lines.forEach((line, index) => {
    const heading = line.match(/^(#{1,6}) /);
    if (heading) {
      const depth = heading[1].length;
      if (depth === 1) titles++;
      else if (level && depth > level + 1) problems.push({ file, message: `heading "${line.slice(0, 40)}" skips a level` });
      level = depth;
    }
    if (/^!\[[^\]]*\]\([^)]+\)\s*$/.test(line)) {
      const next = lines.slice(index + 1).find((each) => each.trim() !== "") ?? "";
      if (!/^> \*\*Shows:\*\* .+/.test(next)) problems.push({ file, message: `picture "${line.slice(0, 50)}" has no caption; add the line "> **Shows:** what the picture shows."` });
    }
    if (/^> \*\*Shows:\*\* /.test(line)) {
      for (const sentence of line.replace(/\*\*(Shows|Point at):\*\*/g, "").split(/(?<=[.!?])\s+/)) {
        if (sentence.split(/\s+/).length > 20 || (sentence.match(/,/g) ?? []).length >= 3) {
          problems.push({ file, message: `caption sentence "${sentence.slice(0, 40)}..." is a list of fragments; write short sentences` });
        }
      }
    }
  });
  if (titles > 1) problems.push({ file, message: `${titles} "#" titles; a page has one` });
  return problems;
}

// A lesson page under docs/learner has five parts, in this order. This mirrors shapeProblems in the teach repo.
export const PARTS = ["1. Hook & Goal", "2. Picture & Mental Model", "3. Hands-On Steps", "4. Code Pointer", "5. Self-Check"];
export const HOOK_HEADING = `## ${PARTS[0]}`;

function sectionsOf(text: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  let current: string | null = null;
  let fenced = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    const heading = fenced ? null : /^## (.+)$/.exec(line);
    if (heading) {
      current = heading[1].trim();
      out[current] = [];
    } else if (current) out[current].push(line);
  }
  return out;
}

export function lessonShapeProblems(file: string, text: string): Problem[] {
  const sections = sectionsOf(withoutFrontMatter(text));
  const found = Object.keys(sections);
  const messages: string[] = [];
  if (found.join("|") !== PARTS.join("|")) {
    messages.push(`the ## headings are "${found.join('", "')}"; a lesson page has exactly "${PARTS.join('", "')}", in that order`);
    return messages.map((message) => ({ file, message }));
  }
  const body = (part: string) => sections[part].join("\n");
  const hook = body(PARTS[0]);
  if (!/\*\*The problem:\*\*/.test(hook)) messages.push('part 1 needs a line that starts "**The problem:**" with the real fault a learner hits without this step');
  if (!/\*\*Your goal:\*\*/.test(hook)) messages.push('part 1 needs a line that starts "**Your goal:**" with what the learner finishes with');
  const picture = body(PARTS[1]);
  if (!/^!\[[^\]]*\]\([^)]+\)/m.test(picture) && !/```mermaid/.test(picture)) messages.push("part 2 needs one picture or diagram, with its caption under it");
  if (!/^\|.*\|\s*$/m.test(picture) || !/^\|[\s:|-]+\|\s*$/m.test(picture)) messages.push("part 2 needs a table that says what each piece shows and why a learner checks it");
  const steps = body(PARTS[2]).split(/^### /m).slice(1);
  if (steps.length === 0) messages.push('part 3 needs at least one "### Step N: ..." heading');
  for (const step of steps) {
    const title = step.split("\n")[0].trim();
    if (!/^Step \d+: \S/.test(title)) messages.push(`step heading "### ${title.slice(0, 40)}" must read "### Step N: what you do"`);
    if (!/\*\*Expect:\*\*/.test(step) && !/^Expect:/m.test(step)) messages.push(`step "${title.slice(0, 40)}" has no Expect line`);
    if (!/\*\*Fix if stuck:\*\*/.test(step)) messages.push(`step "${title.slice(0, 40)}" has no "**Fix if stuck:**" line`);
  }
  if (!/`[^`]+`/.test(body(PARTS[3]))) messages.push("part 4 names the one or two files where this lives, in backticks");
  const check = body(PARTS[4]);
  if (!/\*\*Question:\*\*/.test(check)) messages.push('part 5 needs a "**Question:**" line');
  if (!/\*\*Answer:\*\*/.test(check)) messages.push('part 5 needs an "**Answer:**" line right under the question');
  return messages.map((message) => ({ file, message }));
}

// Once one lesson page has the first heading, every lesson page needs all five parts, nested ones too.
// So a half moved repo fails and does not pass quietly.
export function lessonPages(root = ROOT): string[] {
  const folder = join(root, "docs", "learner");
  try {
    const top = readdirSync(folder).filter((name) => /^\d\d-.*\.md$/.test(name)).map((name) => join(folder, name));
    // A lesson can keep pages in a folder of the same number, such as 04-monitoring/. Those are lessons too.
    const nested = readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^\d\d-/.test(entry.name))
      .flatMap((entry) => readdirSync(join(folder, entry.name)).filter((name) => name.endsWith(".md")).map((name) => join(folder, entry.name, name)));
    return [...top, ...nested];
  } catch {
    return [];
  }
}

function fivePartRepo(): boolean {
  return lessonPages().some((file) => readFileSync(file, "utf8").includes(HOOK_HEADING));
}

export function teachProblems(file: string, page: string, gradeLimit: number): Problem[] {
  const markdown = withoutFrontMatter(page);
  const problems: Problem[] = [];
  for (const paragraph of paragraphsOfPage(markdown)) {
    const count = sentencesOf(paragraph.replace(/`[^`]*`/g, "it")).length;
    if (count > PARAGRAPH_SENTENCES) {
      problems.push({ file, message: `paragraph of ${count} sentences; keep it to ${PARAGRAPH_SENTENCES}: "${paragraph.slice(0, 50)}..."` });
    }
  }
  const prose = textOutsideCode(markdown);
  if (/;\s/.test(prose)) problems.push({ file, message: "semicolon in prose: use a full stop or a comma" });
  if (/\u2014/.test(markdown)) problems.push({ file, message: "em dash: use a full stop or a comma" });
  for (const line of strictTextOf(markdown).split("\n")) {
    for (const sentence of line.split(/(?<=[.!?])\s+/)) {
      const count = sentence.split(/\s+/).length;
      if (count > configuredNumber("longest", LONGEST_SENTENCE)) {
        problems.push({ file, message: `${count}-word cell or label "${sentence.slice(0, 40)}..."; split it` });
      }
    }
  }
  problems.push(...layoutProblems(file, page));
  for (const problem of hardWordProblems(file, strictTextOf(markdown))) problems.push(problem);
  const grade = strictGradeOf(markdown);
  if (grade > gradeLimit) problems.push({ file, message: `grade ${grade.toFixed(1)} over the sentences in tables and labels, above ${gradeLimit}` });
  return problems;
}

function configuredGrade(): number {
  const packageJson = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const grade = packageJson.plainEnglish?.grade;
  return typeof grade === "number" ? grade : DEFAULT_READING_GRADE;
}

// A page says the role (admin, approver, viewer, the company). A seeded value stays only as text the reader
// types or sees on screen: in backticks, bold, "quotes", a "> " prompt line or a code block.
// Mermaid is a code block the reader sees as a picture, so its labels are checked.
const SEEDED = /(?<![\p{L}.@_-])(Bramble|Ada|Ravi|Mei)(?![\p{L}_])/gu;

export function checkSeededNames(file: string, markdown: string): Problem[] {
  const prose: string[] = [];
  const drawn: string[] = [];
  let openFence = "";
  let mermaid = false;
  for (const line of markdown.split("\n")) {
    const isFence = fenceOn(line) !== "";
    if (isFence && openFence === "") mermaid = /^`{3,}mermaid/.test(line.trim());
    openFence = openFenceAfter(line, openFence);
    if (isFence) continue;
    if (openFence !== "") {
      if (mermaid) drawn.push(line);
    } else if (!/^\s*>\s/.test(line)) prose.push(line);
  }
  const shown = prose
    .join("\n")
    .replace(/`[^`\n]*`/g, "")
    .replace(/\*\*(?:(?!\*\*|\n\n)[\s\S])+\*\*/g, "")
    .replace(/"(?:(?!\n\n)[^"])*"/g, "");
  const names = new Set([...`${shown}\n${drawn.join("\n")}`.matchAll(SEEDED)].map((match) => match[1]));
  return [...names].map((name) => ({ file, message: `seeded name "${name}" in the page's own words; say the role` }));
}

// The check tests itself first: code quoted inside a longer fence is never read as prose.
function fencesAreSkipped(): boolean {
  const sample = ["Intro.", "````text", "```yaml", "quoted: inside", "```", "````", "Outro."];
  return !proseOf(sample.join("\n")).includes("quoted");
}

if (import.meta.main) {
  if (!fencesAreSkipped()) {
    console.error("plain-english.ts reads quoted code as prose. Fix proseOf first.");
    process.exit(1);
  }
  const gradeLimit = configuredGrade();
  // Named files narrow the run (check:changed and the prose test). Author pages stay skipped.
  const named = process.argv.slice(2).map((file) => resolve(ROOT, file));
  // The gate names docs/learner/*.md, so a page in a numbered folder under it is added here and cannot be missed.
  const files =
    named.length > 0
      ? [...new Set([...named, ...lessonPages()])].filter((file) => !AUTHOR_PAGES.has(basename(file)))
      : markdownFiles(ROOT);
  const readProblems = (file: string) => problemsIn(file, readFileSync(file, "utf8"), gradeLimit);
  const problemsInFile = readProblems;
  const lessons = new Set(lessonPages());
  const fiveParts = fivePartRepo();
  const problems = files.flatMap((file) => [
    ...problemsInFile(file),
    ...teachProblems(file, readFileSync(file, "utf8"), gradeLimit),
    ...checkSeededNames(file, readFileSync(file, "utf8")),
    ...(fiveParts && lessons.has(file) ? lessonShapeProblems(file, readFileSync(file, "utf8")) : []),
  ]);
  for (const problem of problems) {
    console.error(`${relative(ROOT, problem.file)}: ${problem.message}`);
  }
  if (problems.length > 0) {
    console.error(`${problems.length} plain-English problems. See STANDARD.md, "Plain English".`);
    process.exit(1);
  }
  const summary = "Every page reads plainly: short sentences, everyday words";
  console.log(`${summary}, grade ${gradeLimit} or below.`);
}
