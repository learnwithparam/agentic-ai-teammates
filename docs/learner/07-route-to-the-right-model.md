# Route each call to the right model

## 1. Hook & Goal

**The problem:** One strong model for every call costs too much. One cheap model for every call misses the hard cases. A bill that grows shows the first. An invoice that posts when it should wait shows the second.

**Your goal:** You read the routing rules and see spend per teammate. You also compare three routing setups on the same invoices.

**Before you start:** The stack is running, and several invoices have been through the board.

## 2. Picture & Mental Model

<!-- canvas -->
![Send easy work to a cheaper model.](../images/canvas/send-easy-work-to-a-cheaper-model.svg)

> **Shows:** model routing. Code picks the model for each task, so easy work goes to a cheaper one.

Step through [Send easy work to a cheaper model](https://canvas.learnwithparam.com/case.html#teammates/14) one part at a time.
<!-- /canvas -->

There are two tiers, a quick check and a deeper look. The quick check is cheaper. The deeper look is stronger and costs more.
The UI never names the model, only the tier.

`route` in `src/server/router.ts` is a plain function. It takes the task and the risk. It also takes the dollars left today and how earlier tries went:

- Start on the quick check: `classify` and `extract`.
- Start on the quick check too: `summarize` and `answer`.
- Go to the deeper look: `screen` and `investigate`.
- Also the deeper look: `brief` and `select`.
- Also the deeper look: `tidy` and `act`. Screening moved there after the quick check missed the injection invoice 4 times in 10. An injection invoice is one that tries to give the model new orders.
- `act` is a chat that may set a follow-up or take on a bill in a person's name. On the quick check it once set a follow-up for the wrong day. The next time, it set none.
- A schema failure steps up to the deeper look. So does an error on the quick check. A schema failure means the answer does not match the shape the code expects. Low confidence steps up only when the risk is high.
- A failure on the deeper look goes to a person.
- When the day's budget cannot cover one deeper look, the call goes to a person.

Every reason shows as a line in the run drawer and as a label on the Langfuse trace.
The gateway records the cost of every call. The spend page and the budget read the same records.

```mermaid
sequenceDiagram
  participant Run
  participant Router as route()
  participant Gateway
  Run->>Router: extract, low risk, budget left
  Router-->>Run: quick check
  Run->>Gateway: extract on the quick check
  Gateway-->>Run: schema failure
  Run->>Router: extract, after a quick check failure
  alt budget covers a deeper look
    Router-->>Run: deeper look
  else budget too low
    Router-->>Run: stop, a person takes it
  end
```

| Setup | What it does | Why you check it |
|---|---|---|
| routed | Picks the tier for each call | It is the setup in this lesson |
| fast-only | Uses the quick check alone | It is cheap but misses a case |
| strong-only | Uses the deeper look alone | It is right but costs more |
| Budget | A daily limit for each teammate | A person takes over when it runs out |

**The piece we add.** A router: plain code that picks a quick model or a deep one for each call. It looks at the kind of task, its risk and the money left today.

**Why this piece.** Easy work stays cheap. A broken answer on the quick model is tried again on the deep one. For example, broken output from a read goes to the deep model. When the day's money is gone, a person takes over.

**What it costs.** You must test each kind of task before you trust the quick model with it.

## 3. Hands-On Steps

### Step 1: Read the spend page

Open Spend in Mission Control. It shows each teammate's cost per day against its budget.

![Spend per teammate](../images/mc-spend.png)

> **Shows:** spend per teammate.

Expect: a cost for each day for each teammate, next to its budget.

**Fix if stuck:** If Spend is empty, send a few invoices first.

### Step 2: Score the three setups

Score the three setups on all fifteen invoice cases, with real model calls:

```bash
npm run invoices:run -- --routing all
```

Expect: a scoreboard with one row for each setup.

On our run, the scoreboard read:

| Routing | Right | Wrong postings | Cost per 100 invoices |
| --- | --- | --- | --- |
| routed | 15 of 15 | 0 | 1.1 US cents |
| fast-only | 14 of 15 | 0 | 0.8 US cents |
| strong-only | 15 of 15 | 0 | 1.7 US cents |

Here, `routed` is the routing in this lesson. `fast-only` uses the quick check alone. `strong-only` uses the deeper look alone.

The quick check alone missed the injection invoice. The bank check still held that invoice, so nothing wrong was posted.
But the scoreboard counts the missed screen as wrong.
Routing gets the same score as the deeper look alone, for about two thirds of the cost.
Your numbers will differ a little from run to run.

**Fix if stuck:** If the run fails on a key, check `OPENROUTER_API_KEY` in `.env`.

### Step 3: Break it and watch the test fail

The step-up after a schema failure keeps a garbled answer from reaching the checks. A garbled answer is one the code cannot read.

1. Open `src/server/router.ts` and find `failedHard`.
2. Change its last line from `return true;` to `return outcome.result !== "schema_failure";`.
3. Run `npx tsx --test src/server/router.test.ts`. This test in `src/server/router.test.ts` fails:

   ```text
   "a schema failure or an error on fast goes to strong"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/router.ts` is the file you change in the last step.
- `src/server/router.test.ts` holds the test that fails.

**What you have now:**

- One plain function that picks the tier, with a reason for every choice.
- Cost is recorded per call. Each teammate has a daily budget. A person takes over when the budget runs out.
- A scoreboard that shows what routing buys you.

## 5. Self-Check

**Question:** Why route calls to different models?

**Answer:** Routing gets the same score as the strong model alone, for about two thirds of the cost. A plain function picks the tier and gives a reason for each choice.

**Next:** [Follow up on time and remember what people decided](08-remember-and-follow-up.md).
