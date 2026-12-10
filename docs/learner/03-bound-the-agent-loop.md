# Bound the Agent Loop

## 1. Hook & Goal

**The problem:** A model can keep asking for one more look at the work. Nothing stops it. A confused run can spend money all night. It still has no answer.

**Your goal:** Follow one run from start to finish. See its steps and its cost. Then see a looping run stop at the step limit.

## 2. Picture & Mental Model

<!-- canvas -->
![Stop the loop before it costs too much.](../images/canvas/stop-the-loop-before-it-costs-too-much.svg)

> **Shows:** The model asks for a tool. Our code runs it and sends the result back. The loop stops at a limit.

Step through [Stop the loop before it costs too much](https://canvas.learnwithparam.com/case.html#teammates/10) one part at a time.
<!-- /canvas -->

Some words first.

- A **run** is the work done for one batch of events.
- A **tool** is one action that the model can ask for. For example, reading a file.
- A **token** is a small piece of text. Models charge money for tokens.
- A **loop** repeats the cycle of asking, running and answering.

The key rule is simple. **The model only asks. Our code does every action.** Our code counts the tool steps, the tokens and the money. So the model cannot talk its way past a limit.

| Word | What It Means | Why You Check It |
| --- | --- | --- |
| **Gateway** | The one program that holds the keys. | Every model call and tool call goes through it. |
| **Stop reason** | The reason a run ended. | Each run ends with exactly one stop reason. |
| **Caps** | Hard limits for each run. | A run that breaks a cap stops and goes to a person. |

The stop reasons are these.

The board shows each stop reason with a short label.

- `sent` shows as Done. The run sent its reply.
- `nothing_to_send` shows as Nothing to do. No reply was needed.
- `deferred` shows as Waiting for you. A person must decide next.
- `handed_to_human` shows as Handed to you. A person takes over.
- `failed` shows as Failed. Something went wrong in the run.

The worker turns each batch of inbox events into one run. The code is in `src/server/run.ts`. Every run has the same steps.

1. It loads the instructions the model reads first. This is the system prompt. It also loads the tool list, the teammate's instructions and the events. The system prompt is the standing instructions that the model reads first.
2. It works through the teammate's graph. A **graph** is a list of named steps that run in order. Fixed steps are plain code. Open-ended steps are a tool loop that can only read.
3. Every model call and tool call goes through the gateway.
4. The run ends with one stop reason.

The gateway works like a proxy. A proxy makes calls for someone else. The gateway holds the keys, and it makes the calls.

The worker holds no key to QuirkBooks or LMail. It holds no key to the model provider either. It holds one token. That token lets it ask the gateway. The gateway holds the rest.

A run can be tricked into a bad call. Even then, it can only ask. The gateway can say no.

The limits are set in `RUN_CAPS`: 8 tool steps, 150,000 tokens and 10 US cents per run. If a run breaks one of these caps, it stops. The stop reason is handed to a person.

A hard job can reach a limit while it is still on track. Then a person takes over. The system does not retry it alone.

You can also ask a teammate a question from the **run drawer**. The drawer is the panel that opens when you click a card. It shows each step of the run. Your question uses the same loop, with the same limits.

This diagram shows a run that uses tools. It also shows the step cap that stops a loop that never answers.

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

## 3. Hands-On Steps

### Step 1: Send an invoice that needs a look

Send an invoice that fails a check. The teammate has to look around:

```bash
npm run invoices:send -- 05-lumen-maths-error
```

Expect: The card reaches Needs approval on the board.
- **Fix if stuck:** Check that the worker and the gateway are running in their terminals.

### Step 2: Open the run drawer

Open the card when it reaches Needs approval. The drawer shows each step. It also shows which tools the run read, and how the run ended.

![The run drawer. It lists each step that the run took.](../images/mc-run.png)

> **Shows:** The run drawer. It lists each step that the run took.

- **Expect:** You can name each tool the run used, and the stop reason at the end.
- **Fix if stuck:** Click the card again if the drawer does not open.

### Step 3: Ask the teammate a question

At the bottom of the drawer, ask: "Which purchase order does this invoice belong to?"

- **Expect:** The answer comes from the same loop, with the same limits.
- **Fix if stuck:** Check that the gateway is running. It holds the model keys.

### Step 4: Break it: it: step cap

The step cap stops a confused model from looping forever. You will raise the cap, then watch the test catch it.

1. Open `src/server/run.ts` and find `steps > this.caps.maxLoopSteps`.
2. Change it to `steps > this.caps.maxLoopSteps * 1000`. The cap is now 8,000 steps. So it never stops the run.
3. Run `npx tsx --test src/server/run.test.ts`.

- **Expect:** The test fails.

Its title is "a loop that never answers stops at the step limit and goes to a person".
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/run.ts`: runs one batch as a loop of model calls and tool calls. It applies the limits and the stop reason.
- `src/server/run.test.ts`: tests that a loop that never answers stops at the step limit.

## 5. Self-Check

- **Question:** Why can the model not get past the step limit by asking nicely?
- **Answer:** The model only asks for a tool. Our code counts the steps, and it stops the run at the limit. The stop reason becomes handed to a person.

**Next:** [4. Read an Invoice](04-read-an-invoice.md)
