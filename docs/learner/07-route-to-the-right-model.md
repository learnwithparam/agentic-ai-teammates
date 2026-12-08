# Route Each Call to the Right Model

## 1. Hook & Goal

**The problem:** Every call goes to the strongest model, so every bill costs the most. If every call goes to the cheapest model, it can miss a risky bill.

**Your goal:** Read the routing rules, and see the spending for each teammate. Then compare three routing setups on the same invoices.

## 2. Picture & Mental Model

![Send easy work to a cheaper model.](../images/canvas/send-easy-work-to-a-cheaper-model.svg)

> **Shows:** Easy steps go to the quick check. Risky steps go to the deeper look. A person takes over when the budget runs out.

There are two **tiers**. A tier is a level of model. The quick check is cheaper. The deeper look is stronger, and it costs more. The screen shows the tier, never the model's name.

| Tier | What It Does | Why You Check It |
| --- | --- | --- |
| **Quick check** | Runs easy steps on the cheaper model. | Shows if easy work stayed cheap. |
| **Deeper look** | Runs risky steps on the stronger model. | Shows how risky steps were handled. |
| **A person** | Takes over when the budget runs out, or when a deeper look fails. | Shows where a run stopped. |

The router is a plain function in `src/server/router.ts`. For each call, it picks a tier. It looks at the task, its risk, the dollars left today, and how earlier tries went. Here are the main rules:

- Easy steps, such as `classify`, `extract`, `summarize` and `answer`, start on the quick check.
- Risky steps, such as `screen`, `investigate`, `brief`, `select`, `tidy` and `act`, go to the deeper look.
- `act` is a chat that may set a follow-up, or take on a bill in a person's name. Once, on the quick check, it set a follow-up for the wrong day. The next time, it set none.
- Screening moved to the deeper look. The quick check missed the injection invoice 4 times in 10. An injection invoice is a file that tries to give the model new orders.
- A schema failure goes up to the deeper look. So does an error on the quick check. A schema failure means the answer does not have the shape the code expects. A low-confidence answer goes up only when the risk is high.
- A failure on the deeper look goes to a person.
- If the day's budget cannot pay for one deeper look, the call goes to a person.

Every reason shows as a line in the run drawer. It also shows as a label on the Langfuse trace. The gateway records the cost of every call. The spend page and the budget read the same records.

Routing has a cost too. Before you trust the quick model with a kind of task, you must test that task.

## 3. Hands-On Steps

### Step 1: Read the spend for each teammate

Open Spend in Mission Control. It shows each teammate's cost for the day, next to its budget.

- **Expect:** You can name each teammate's cost for the day, and how close it is to its budget.
- **Fix if stuck:** Check that the gateway is running. It records every cost.

### Step 2: Score the three setups

Score the three setups on all fifteen invoice cases. This uses real model calls:

```bash
npm run invoices:run -- --routing all
```

- **Expect:** A scoreboard with one row for each setup.
- **Fix if stuck:** Check that the gateway is running, and that your keys are in `.env`.

On our run, the scoreboard showed:

| Routing | Right | Wrong postings | Cost per 100 invoices |
| --- | --- | --- | --- |
| routed | 15 of 15 | 0 | 1.1 US cents |
| fast-only | 14 of 15 | 0 | 0.8 US cents |
| strong-only | 15 of 15 | 0 | 1.7 US cents |

In this table, `routed` is the routing from this lesson. `fast-only` uses only the quick check. `strong-only` uses only the deeper look.

The quick check alone missed the injection invoice. The bank check still held that invoice, so nothing wrong was posted. But the scoreboard counts the missed screen as wrong.

The routed setup gets the same score as the deeper look alone. It costs about two thirds as much. Your numbers will differ a little from run to run.

### Step 3: Break the step-up on purpose

The step-up after a schema failure stops a garbled answer from reaching the checks. A garbled answer is one the code cannot read. You will change the rule, then watch the test catch it.

1. Open `src/server/router.ts` and find `failedHard`.
2. Change its last line from `return true;` to `return outcome.result !== "schema_failure";`.
3. Run `npx tsx --test src/server/router.test.ts`.

- **Expect:** The test fails with `"a schema failure or an error on fast goes to strong"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/router.ts`: picks the tier for each call, from the task, the risk, the budget and earlier tries.
- `src/server/router.test.ts`: tests the step-up after a schema failure.

## 5. Self-Check

- **Question:** Why does the routed setup cost less than the strong-only setup?
- **Answer:** Easy steps stay on the quick check, and only risky steps go to the deeper look. On our run, routed cost 1.1 US cents per 100 invoices, and strong-only cost 1.7.

**Next:** [8. Remember and Follow Up](08-remember-and-follow-up.md)
