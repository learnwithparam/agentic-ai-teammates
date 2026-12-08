# Bound the Agent Loop

## 1. Hook & Goal

**The problem:** A model can keep asking for one more look. Nothing stops it. A confused run can spend money all night and still have no answer.

**Your goal:** Follow one run from start to finish, with its steps, its cost and the reason it stopped. Then see a looping run stop at the step limit.

## 2. Picture & Mental Model

![Stop the loop before it costs too much.](../images/canvas/stop-the-loop-before-it-costs-too-much.svg)

> **Shows:** The model asks for a tool, our code runs it and sends the result back. The loop stops at a limit.

A **run** is the work done for one batch of events. A run loops like this: the model asks for a tool, our code runs it, and the result goes back to the model. A **tool** is one action the model may ask for. A **token** is a small piece of text that the model charges for.

The key rule is simple: the model only asks, and our code does every call. Code counts the tool steps, the tokens and the money. So the model cannot talk its way past a limit.

| Word | What It Means | Why You Check It |
| --- | --- | --- |
| **Gateway** | The one process that holds the keys and checks each call | Every model call and tool call goes through it. It counts tokens and dollars. |
| **Stop reason** | The reason a run ended | One of `sent`, `nothing_to_send`, `deferred`, `handed_to_human` or `failed`. |
| **Caps** | Hard limits on each run | Breaking any cap ends the run as `handed_to_human`. It never retries on its own. |

The worker turns each claimed batch of inbox events into one run, in `src/server/run.ts`. A run has the same shape every time:

1. It loads a system prompt and the list of tools. It also loads the teammate's instructions from memory, and the events. The system prompt is the standing instructions the model reads first.
2. It works through the teammate's graph. A graph is a set of named steps, and the code runs them in order. Fixed steps are plain code. Open-ended steps are a tool loop that may only read.
3. Every model call and tool call goes through the gateway.
4. It ends with one stop reason.

The gateway is a credential proxy. It holds the keys and makes the calls for others. The worker holds no key to QuirkBooks or LMail, and no key to the model provider. It holds one token, which lets it ask the gateway. The gateway holds the rest.

A run that is tricked into a bad call can only ask. The gateway can say no.

The limits sit in `RUN_CAPS`: 8 tool steps, 150,000 tokens and 10 US cents per run. A hard job can hit a limit while it is still on track. Then it goes to a person and does not retry on its own.

You can also ask a teammate a question from the run drawer. The drawer is the panel that opens when you click a card. It shows each step of the run. That question uses the same tool loop, with the same limits.

## 3. Hands-On Steps

### Step 1: Send an invoice that needs a look

Send an invoice that fails a check, so the teammate has to look around:

```bash
npm run invoices:send -- 05-lumen-maths-error
```

- **Expect:** The card reaches Needs approval on the board.
- **Fix if stuck:** Check that the worker and the gateway are running in their terminals.

### Step 2: Open the run drawer

Open the card when it reaches Needs approval. The drawer shows each step. It shows the tools the run read, and how the run ended.

- **Expect:** You can name each tool the run used, and the stop reason at the end.
- **Fix if stuck:** Click the card again if the drawer does not open.

### Step 3: Ask the teammate a question

At the bottom of the drawer, ask the teammate: "Which purchase order does this invoice belong to?"

- **Expect:** The answer comes from the same loop, with the same caps.
- **Fix if stuck:** Check that the gateway is running. It holds the model keys.

### Step 4: Break the step cap on purpose

The step cap stops a confused model from looping forever.

1. Open `src/server/run.ts` and find `steps > this.caps.maxLoopSteps`.
2. Change it to `steps > this.caps.maxLoopSteps * 1000`. The cap is now 8,000 steps, so it never stops the run.
3. Run `npx tsx --test src/server/run.test.ts`.

- **Expect:** The test fails with `"a loop that never answers stops at the step limit and goes to a person"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/run.ts`: runs one batch as a loop of model calls and tool calls, with the caps and the stop reason.
- `src/server/run.test.ts`: tests that a loop that never answers stops at the step limit.

## 5. Self-Check

- **Question:** Why can the model not get past the step limit by asking nicely?
- **Answer:** The model only asks for a tool. Our code counts the steps and stops the run when a cap is reached. The stop reason becomes `handed_to_human`.

**Next:** [4. Read an Invoice](04-read-an-invoice.md)
