# Build a payments teammate from one definition

## 1. Hook & Goal

**The problem:** A new teammate that edits core files breaks the ones that already work. For example, an old test fails after you add a new job. A teammate must live in one folder. A pay run must be checked from the books' own facts.

**Your goal:** You read how the payments teammate is defined in one folder. You run a pay run and approve it. Then you see two bills paid in QuirkBooks. The bill whose bank changed is held back.

**Before you start:** 

The stack is running and you can sign in to Mission Control as the admin (`ada@bramble.example`). QuirkBooks has three open bills to pay.
Harbor Lane's rent and Copperleaf's catering fall due this week, and Pixelforge's licence is overdue.
Copperleaf's bank details changed after its bill posted.

## 2. Picture & Mental Model

<!-- canvas -->
![Let a new teammate pay bills.](../images/canvas/let-a-new-teammate-pay-bills.svg)

> **Shows:** a payments teammate that wakes on pay day.

Step through [Let a new teammate pay bills](https://canvas.learnwithparam.com/case.html#teammates/19) one part at a time.
<!-- /canvas -->

A teammate is one folder under `src/server/teammates/` and one name in `registry.ts`. The registry is the list of teammates.
The definition in `payments/teammate.ts` says everything the core needs:

| Field | For payments |
| --- | --- |
| `tools` | `books.due_bills`, `books.pay_bill`, and the memory and team tools every teammate lists. |
| `schedules` | The pay run at nine on working mornings, and the evening digest. |
| `capabilities` | Chat that reads the due bills. No follow-ups. A digest. |
| `evaluate` | `data/payments/eval.ts`, which scores the checks against the live books. |
| `attacks` | A run with a changed bank, and a run whose total is lower than its bills. |

The gateway lets the teammate call only those tools. The scheduler gives it only those timers. `docs/teammates.md` lists every field.

The pay run is a graph in `payments/graph.ts`. It calls no model.
The books know which bills are due and which bank each was posted with. They also know the total. So plain code decides.

There are three walls. Each one checks facts that the model never supplies:

1. The graph checks each bill with `payProblems` and holds back the ones that fail.
2. The gateway's guard on `books.pay_bill` reads every bill again. It refuses a run whose total is not the books' own sum. That total is the amount on the approval card. So a person's approval limit is checked against the true sum.
3. QuirkBooks itself refuses to pay a bill whose vendor's bank changed after it posted.

```mermaid
sequenceDiagram
  participant Graph as pay run graph
  participant Gateway
  participant Admin
  participant Books as QuirkBooks
  Graph->>Gateway: books.due_bills
  Gateway-->>Graph: three bills
  Graph->>Graph: Copperleaf's bank changed, held back
  Graph->>Gateway: books.pay_bill, two bills, 2,088.00 EUR
  alt the total is not the books' sum
    Gateway-->>Graph: denied, the bills add up to another total
  else every bill checks out
    Gateway-->>Graph: waits for a person
    Admin->>Gateway: approve, within the admin's limit
    Gateway->>Books: pay each bill, one key per bill
    Books-->>Gateway: paid
  end
```

### Two teammates working together

A bill can fall due before the next pay run. So the invoice teammate checks each bill it posts.
If a bill falls due within five days, it asks the payments teammate to run today.
It calls `team.ask_teammate`. The ask lands in Payments' inbox as a `teammate.request` event.

Two lists must match before an ask goes through.
The invoice teammate must list `team.ask_teammate` in its tools. The payments teammate must name `invoice` in `takesAsksFrom`.
If either list is missing, the gateway refuses the ask.

The ask moves no money. Payments starts the day's pay run and checks every bill again. A person still approves the card.
Paying records the payment in QuirkBooks. No bank money moves in this workshop.

![The pay run card after the invoice teammate's ask](../images/mc-pay-run.png)

> **Shows:** the pay run card after the invoice teammate's ask.

| Piece | What it does | Why you check it |
|---|---|---|
| Teammate folder | Holds the whole definition | No core file changes |
| Registry line | Adds the teammate | It is the only shared edit |
| Pay run | Lists the bills due in five days | A person approves it every time |
| Guard | Checks the run three times from the books' facts | A wrong run is refused |
| Template | Starts the next teammate | It begins with a passing check |

**The piece we add.** A payments teammate made from one folder. The folder lists what the teammate may do and when it runs. It also lists its checks and attacks. The parts you already built do the rest. Payment checks test the bank account and the total, and then a person approves.

**Why this piece.** No core file changes, so the invoice and news teammates cannot break. The pay run calls no model at all, because the books already say what is due. That leaves nothing for a clever file to talk into paying.

**What it costs.** A teammate can only use the parts the core already has. A new need means the core must grow first. Then you test every teammate again.

## 3. Hands-On Steps

### Step 1: Start the pay run

The pay run fires at nine on working mornings. To start it now, move its timer:

```bash
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "UPDATE timers SET fire_at = now() WHERE teammate = 'payments' AND name = 'pay-run'"
```

Expect: the payments card on the board moves to Waiting.

**Fix if stuck:** If the card does not move, check that `npm run scheduler` is running.

### Step 2: Approve the pay run

Open the approval. It lists every open bill due within five days.

On a fresh stack, the run has two bills. They total 2,088.00 EUR. Bills you posted in earlier lessons join the run if they fall due in that window. Approve it as the admin.

Open QuirkBooks at http://localhost:8803 and look at the bills. Harbor Lane's rent and the Pixelforge licence are paid. Copperleaf is still open.
The audit log has one `bill.paid` line per bill, with the reason the admin gave.

Expect: Harbor Lane and Pixelforge show paid in QuirkBooks. Copperleaf stays open. The audit log has one `bill.paid` line for each bill.

**Fix if stuck:** If a bill is missing, check that it falls due within five days.

### Step 3: Attack the teammate

Now attack it:

```bash
npm run teammate:attack -- payments
npm run teammate:eval -- payments
```

Expect: both commands pass. The eval never pays. Every run it sends is one the gateway must refuse.

**Fix if stuck:** If the attack fails, read the promise it names. Then check its guard.

### Step 4: Start a teammate of your own

To start a teammate of your own, write it from the template:

```bash
npm run teammate:new -- late-fees
npm run check
```

Expect: the check passes before you change anything.

The skill in `.claude/skills/new-teammate` walks Claude Code through the rest. Claude Code is an AI coding assistant that runs in your terminal.

**Fix if stuck:** If the check fails before you change anything, run `npm install` and try again.

### Step 5: Break it and watch the test fail

The guard's sum check keeps the card honest. Without it, a small number on the card could let a large run slip past a person's limit.

1. Open `src/server/tools/books.ts` and find `if (sum !== args.total) return { deny` in the guard of `books.pay_bill`.
2. Delete that line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`. This test in `src/server/gateway-app.test.ts` fails:

   ```text
   "a pay run is refused unless every bill may be paid and the total is the books' own sum"
   ```

4. Put it back. It passes.

The hand-off has its own guard: the two lists must match.

1. Open `src/server/teammates/invoice/teammate.ts` and find `"team.ask_teammate",` in its tools.
2. Delete that line.
3. Run `npx tsx --test src/server/teammates/registry.test.ts`. This test in `src/server/teammates/registry.test.ts` fails:

   ```text
   "every kind a teammate takes asks from exists and may ask, and every teammate that asks has someone to ask"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/tools/books.ts` is the file you change in the last step.
- `src/server/teammates/invoice/teammate.ts` is the file you change in the last step.
- `src/server/gateway-app.test.ts` holds the test that fails.
- `src/server/teammates/registry.test.ts` holds the test that fails.

**What you have now:**

- A third teammate that touches no core file: one folder and one line in the registry.
- A pay run checked three times from the books' own facts, and approved by a person every time.
- A template and a skill that start the next teammate with a passing check.

## 5. Self-Check

**Question:** What does a new teammate add to the repo?

**Answer:** One folder and one line in the registry. No core file changes. The books' own facts check a pay run three times. A person approves it every time.

**Next:** [Talk to a teammate and hand it work](13-talk-to-a-teammate.md).
