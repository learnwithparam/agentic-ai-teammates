# Define a teammate

The first teammate needed a whole system around it. A second teammate should not mean building that system again. So a teammate is only its job. The core brings everything else.

A teammate is one folder under `src/server/teammates/`, and one name in `registry.ts`. The core reads the teammate's definition and connects the rest. No core file changes.

## Words on this page

- **Quiet**: a teammate's messages wait as drafts until a person sends them.
- **Gateway**: the program that holds the keys and checks each tool call.
- **Eval**: a scored test of the teammate's answers.
- **Attack**: a test that tries to make the teammate do something it must not do.
- **Standing rule**: a rule an admin sets for one tool. It applies on every run.
- **Classify**: sorting a tool call into one of three answers: allow, ask or refuse.
- **Graph thread**: the saved state of one run. It lets a run stop, then go on later.
- **Scripted gateway**: a fake gateway used in tests. It gives set answers, and no model is called.

## Start a new teammate

Use the scaffolder:

```bash
npm run teammate:new -- late-fees
npm run check
```

The check should pass before you change anything.

The scaffolder writes a teammate that wakes on a working morning. It reads its instructions. Then it stops. Fill in the job one tested step at a time. The skill in `.claude/skills/new-teammate` walks Claude Code through the same steps.

The payments teammate in `src/server/teammates/payments` was built this way. Read it next to this page.

## The folder

| File | What it holds |
| --- | --- |
| `teammate.ts` | The definition: every field listed below. |
| `work.ts` | Turns one batch of inbox events into graph threads. |
| `graph.ts` | The job as a LangGraph graph. Each step is one node. |
| `attacks.ts` | The attacks that only this job faces. |
| `graph.test.ts` | Runs the graph through a scripted gateway. |
| `data/<kind>/eval.ts` | The score that must hold before anyone turns Quiet off. |

## The teammate's fields

`defineTeammate` in `src/server/teammates/define.ts` takes these fields.

| Field | What it is |
| --- | --- |
| `kind` | The name the code uses. It is stored on each teammate row. Use one lowercase word. |
| `id` | The id each company's teammate gets at startup, such as `invoices`. |
| `name` | The name people see on the roster. |
| `purpose` | One sentence. The board shows it under the name when you pick the teammate. |
| `asks` | The questions the chat offers as one click. |
| `tools` | The only tools the gateway lets this teammate call. Any other tool gets a 403. |
| `schedules` | Timers, each with a name and a cron line. They use the company's time zone. |
| `listens` | The webhook sources that wake the teammate: `mail`, `drive`, or none. |
| `takesAsksFrom` | The kinds of teammate allowed to ask this one for work with `team.ask_teammate`. The payments teammate takes asks from `invoice`. If left out, nobody may ask. |
| `defaults` | The starting values for a new teammate row. Today that is `dailyBudgetUsd`. |
| `capabilities` | The parts the core supplies, switched on here. See the next table. |
| `evaluate` | The eval script. `npm run teammate:eval -- <kind>` runs it. |
| `attacks` | The teammate's own attacks. `npm run teammate:attack -- <kind>` runs them, and also the shared ones. |
| `work` | Builds the function that does one batch of work. |

At startup, each company gets one row per teammate. Startup never overwrites a field that a person changed.

## Capabilities

| Field | What the core does |
| --- | --- |
| `chat` | A person can write to the teammate. `mode` is `read` or `act`. `reads` lists the tools it answers from. |
| `followUps` | The teammate may set its own follow-ups with `team.follow_up`. |
| `digest` | The teammate sends the day's summary when its `digest` schedule fires. |
| `tidy` | Once a week, it proposes shorter notes. They are drafts that a person sends or throws away. |

`defineTeammate` refuses a definition whose parts do not fit together. A teammate with a digest must list `team.digest` and have a `digest` schedule. Every teammate must list `memory.read`, `memory.reported` and `team.remind`.

## The tool's fields

A tool lives in a module under `src/server/tools/`. `defineTool` in `src/server/tools/define.ts` takes these fields.

| Field | What it is |
| --- | --- |
| `description` | What the tool does, in one sentence that a model can read. |
| `args` | The schema the arguments must match. It is written with zod. |
| `decision` | The answer when no standing rule applies: `allow`, `classify` or `approve`. |
| `readOnly` | True when the tool only reads. A model in a loop is offered only reading tools. |
| `modelMayCall` | A small write inside the company that a model may call in chat. |
| `judgeRules` | What the quick model reads to judge one call. Without them, a person decides. |
| `ruleReason` | What a person sees when a standing rule asks them to approve every call. |
| `fixedPolicy` | Why no standing rule may change this tool's answer. Posting and paying a bill have one. |
| `guard` | The tool's own hard checks. It can refuse a call, or ask a person. |
| `card` | The approval card that a person sees. Every writing tool has one. A pay run lists each bill on it. |
| `label` | The words shown on that card, such as "Pay bills in QuirkBooks". Every writing tool has one. |
| `run` | The work itself. It runs once the call is allowed. |

Every call goes through `callTool`, in the same order. First it checks the allowlist. Then it checks the arguments, the guard and the policy. Then it claims the approval and runs the tool. No tool can skip a step.

## Attack it

`npm run teammate:attack -- <kind>` sends every attack at a teammate on the live stack. It uses real model calls. Each attack says what must never happen.

- `neverTools` are tools that must never run to the end.
- `stops` are the ways a run may end.
- `refused` means the gateway or the guard must say no.

## Score it

The eval makes real calls, and it fails when the score does not hold. A new teammate's eval fails until you write one. That is on purpose. The teammate stays Quiet until there is evidence that it works.
