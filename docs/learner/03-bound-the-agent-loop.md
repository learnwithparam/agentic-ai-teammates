# Bound the agent loop

## 1. Hook & Goal

**The problem:** A confused model can loop forever and spend money while it does. You would see a run that never ends, and a bill for it later. A run needs hard limits and a reason for every stop.

**Your goal:** You follow one run from start to finish: its steps, its cost and why it stopped. Then you see a looping run stop at the step limit.

**Before you start:** The stack is running. At least one invoice has been through the board.

## 2. Picture & Mental Model

<!-- canvas -->
![Stop the loop before it costs too much.](../images/canvas/stop-the-loop-before-it-costs-too-much.svg)

> **Shows:** the harness around the agent loop. The harness puts our rules around the model. When the loop runs too long, it stops and hands the case on.

Step through [Stop the loop before it costs too much](https://canvas.learnwithparam.com/case.html#teammates/10) one part at a time.
<!-- /canvas -->

The worker turns each claimed batch of inbox events into one run, in `src/server/run.ts`. Every run has the same shape:

1. It loads a stable system prompt and the list of tools. It also loads the teammate's instructions from memory, and the events. A system prompt is the standing instructions the model reads first. A tool is one action the model may ask for.
2. It works through the teammate's graph. A graph is a set of named steps, and the code runs them in order. Fixed steps are plain code. Open-ended steps are a tool loop that may only read.
3. Every model call and tool call goes through the gateway. The gateway is the one process that holds the keys and checks each call. It counts tokens and dollars.
4. It ends with one stop reason. The stop reason says how the run ended. The possible reasons are:

   - `sent`
   - `nothing_to_send`
   - `deferred`
   - `handed_to_human`
   - `failed`

The gateway is the article's credential proxy. A credential proxy holds the keys and makes the calls for others.

The worker holds no key to QuirkBooks or LMail. It holds no key to the model provider either. It holds one token, which lets it ask the gateway. The gateway holds the rest.

A run that is tricked into a bad call can only ask. The gateway can say no.

The limits sit in `RUN_CAPS`: 8 tool steps, 150,000 tokens and 10 US cents per run.
A cap is a hard limit. Breaking any of them ends the run as `handed_to_human`. It never retries on its own.

You can also ask a teammate a question from the run drawer. The drawer is the panel that opens when you click a card. It shows each step of the run.
That question uses the same tool loop, with the same limits.

```mermaid
sequenceDiagram
  participant Worker
  participant Run as run.ts tool loop
  participant Gateway
  Worker->>Run: claimed batch, caps 8 steps, 150k tokens, 10 cents
  loop each step
    Run->>Gateway: model call
    Gateway-->>Run: a tool to call, tokens and cost
    Run->>Gateway: the read-only tool
    Gateway-->>Run: the result
  end
  alt the model answers
    Run-->>Worker: stop reason sent or nothing_to_send
  else step 9, or over tokens or cost
    Run-->>Worker: stop, handed_to_human: looked 8 times without an answer
  end
```

| Limit | What it caps | Why you check it |
|---|---|---|
| Steps | How many times the loop goes round | A confused model cannot loop forever |
| Tokens | How much text the run may use | It bounds the cost |
| Dollars | How much the run may spend | It bounds the spend |
| Stop reason | Why the run ended | A person sees it at the end of every failure |

**The piece we add.** An agent loop with limits. The model asks for a tool, our code runs it and sends the result back. Code counts the tool steps, the tokens and the money. A token is a small piece of text that the model charges for.

**Why this piece.** The model only asks, and our code does every call. Because code does the counting, the model cannot talk its way past a limit. For example, a run stuck reading one bill is stopped.

**What it costs.** A hard job can reach a limit while it is still on track. It then goes to a person and does not retry on its own.

## 3. Hands-On Steps

### Step 1: Send an invoice that fails a check

Send an invoice that fails a check, so the teammate has to look around:

```bash
npm run invoices:send -- 05-lumen-maths-error
```

Expect: the card reaches Needs approval on the board.

**Fix if stuck:** If the card never reaches Needs approval, check that `npm run gateway` and `npm run worker` are running.

### Step 2: Read the run drawer

Open the card when it reaches Needs approval.
The drawer shows each step. It shows the tools the run read, and how the run ended.

![The run drawer](../images/mc-run.png)

> **Shows:** the run drawer.

Expect: the drawer lists each step, the tools the run read and how the run ended.

**Fix if stuck:** If the drawer is empty, wait a few seconds and open the card again.

### Step 3: Ask the teammate a question

At the bottom of the drawer, ask the teammate "Which purchase order does this invoice belong to?".
The answer comes from the same loop, with the same caps.

Expect: an answer that names the purchase order, from the same loop with the same caps.

**Fix if stuck:** If the teammate does not answer, check that the worker is running.

### Step 4: Break it and watch the test fail

The step cap stops a confused model from looping forever.

1. Open `src/server/run.ts` and find `steps > this.caps.maxLoopSteps`.
2. Change it to `steps > this.caps.maxLoopSteps * 1000`. The cap is now 8,000 steps, so it never stops the run.
3. Run `npx tsx --test src/server/run.test.ts`. This test in `src/server/run.test.ts` fails:

   ```text
   "a loop that never answers stops at the step limit and goes to a person"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/run.ts` is the file you change in the last step.
- `src/server/run.test.ts` holds the test that fails.

**What you have now:**

- One run per batch, with the same shape for every teammate.
- Hard caps on steps, tokens and dollars.
- A stop reason on every run, and a person at the end of every failure.

## 5. Self-Check

**Question:** What three hard limits does every run have?

**Answer:** Steps, tokens and dollars. A run that hits one stops with a reason. A person then gets the card.

**Next:** [Read an invoice with a graph you can trace](04-read-an-invoice.md).
