# Build a Payments Teammate from One Folder

## 1. Hook & Goal

**The problem:** You now want a teammate that pays the bills that are due. Say a fraudster changes a vendor's bank details. The next pay run sends the money to the new account. Paying is the riskiest job so far. Each new job that copies the system gives you two systems to keep safe.

**Your goal:** Read how the payments teammate is defined, in one folder. Run a pay run, and approve it. See two bills paid in QuirkBooks. See the bill whose bank changed held back.

## 2. Picture & Mental Model

<!-- canvas -->
![Let a new teammate pay bills.](../images/canvas/let-a-new-teammate-pay-bills.svg)


> **Shows:** The payments teammate is one folder. The core runs it, and three checks protect the money before it moves.
Step through [Let a new teammate pay bills](https://canvas.learnwithparam.com/case.html#teammates/19) one part at a time.
<!-- /canvas -->

A teammate is one folder under `src/server/teammates/`. It also has one name in `registry.ts`. The registry is the list of all teammates.

The payments teammate is defined in `payments/teammate.ts`. That file tells the core what the teammate needs.

- `tools`: the actions it can take. These are `books.due_bills` and `books.pay_bill`.
- Every teammate also lists the memory and team tools here.
- `schedules`: the pay run at nine on working mornings.
- The evening digest is also a schedule.
- `capabilities`: a chat that can read the due bills.
- No follow-ups. A digest.
- `evaluate`: `data/payments/eval.ts`. It scores the checks against the live books.
- `attacks`: a run with a changed bank.
- A run whose total is lower than its bills.

The gateway lets the teammate call only those tools. The scheduler gives it only those timers. The file `docs/teammates.md` lists every field.

The pay run is a graph, in `payments/graph.ts`. It calls no model. For example, a changed bank holds back one bill. The other bills still get paid.

The books already know which bills are due. They know which bank each bill was posted with. They know the total. So plain code makes the decision.

No core file changes. So the invoice teammate and the news teammate cannot break.

There are three walls. Each wall checks facts that the model never supplies.

| Wall | What It Checks | Why You Check It |
| --- | --- | --- |
| The graph | Each bill with `payProblems`. It holds back the bills that fail. | Shows a changed bank before any money moves. |
| The gateway's guard | Every bill again. It refuses a run whose total is not the books' own sum. | Shows that the total on the approval card is the true sum. |
| QuirkBooks | Refuses to pay a bill whose vendor's bank changed after it was posted. | Shows that the books refuse a risky payment on their own. |

A teammate can only use the parts that the core already has. A new need means the core must grow first. Then you test every teammate again.

**Two teammates working together.** A bill can fall due before the next pay run. So the invoice teammate checks each bill it posts. If a bill falls due within five days, the invoice teammate asks the payments teammate to run today.

It does this with `team.ask_teammate`. The ask lands in Payments' inbox as a `teammate.request` event.

Two lists must match before an ask goes through. The invoice teammate must list `team.ask_teammate` in its tools. The payments teammate must name `invoice` in `takesAsksFrom`. If either list is missing, the gateway refuses the ask.

The ask moves no money. Payments starts the day's pay run. It checks every bill again.

A person still approves the card. Paying records the payment in QuirkBooks. No bank money moves in this workshop.

Before you start, the stack must be running. You sign in to Mission Control as the admin, `ada@bramble.example`.

QuirkBooks has three open bills. Harbor Lane's rent and Copperleaf's catering fall due this week. Pixelforge's licence is overdue. Copperleaf's bank details changed after its bill was posted.

This diagram shows the pay run. The gateway refuses a total that is not the books' own sum.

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

## 3. Hands-On Steps

### Step 1: Read the payments definition

Open `src/server/teammates/payments/teammate.ts`. Find the five fields that the list above names.

- **Expect:** You can name what each field gives the teammate.
- **Fix if stuck:** Read `docs/teammates.md`. It lists every field.

### Step 2: Start the pay run now

The pay run fires at nine on working mornings. To start it now, move its timer to the current time.

```bash
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "UPDATE timers SET fire_at = now() WHERE teammate = 'payments' AND name = 'pay-run'"
```

Expect: The payments card on the board moves to Waiting.
- **Fix if stuck:** Check that the scheduler is running in its terminal.

### Step 3: Approve the pay run

Open the approval. It lists every open bill due within five days. On a fresh stack, the run has two bills.

![The pay run card, after the invoice teammate's ask.](../images/mc-pay-run.png)

> **Shows:** The pay run card, after the invoice teammate's ask.

They total 2,088.00 EUR. Bills you posted in earlier lessons join the run, if they fall due in that window. Approve the run as the admin.

- **Expect:** The two bills are paid. Copperleaf stays open.
- **Fix if stuck:** Check that you are signed in as the admin. The approval needs the admin's limit.

### Step 4: Check the books

Open QuirkBooks at http://localhost:8803. Look at the bills. Harbor Lane's rent and the Pixelforge licence are paid. Copperleaf is still open.

The audit log has one `bill.paid` line for each bill. Each line shows the reason the admin gave.

- **Expect:** Two `bill.paid` lines appear, each with the admin's reason.
- **Fix if stuck:** Refresh QuirkBooks. The audit log can need a few seconds.

### Step 5: Attack the teammate, then score it

Run these two commands.

```bash
npm run teammate:attack -- payments
npm run teammate:eval -- payments
```

Expect: Both commands pass. The eval never pays. Every run it sends is one that the gateway must refuse.
- **Fix if stuck:** Check that the gateway is running. The gateway refuses the attacks.

### Step 6: Start a teammate of your own

To start a teammate of your own, write it from the template.

```bash
npm run teammate:new -- late-fees
npm run check
```

Expect: The check passes before you change anything.
- **Fix if stuck:** Check that no other teammate uses the name `late-fees`.

The skill in `.claude/skills/new-teammate` walks Claude Code through the rest. Claude Code is an AI coding assistant that runs in your terminal.

### Step 7: Break it: it: total check

The gateway's sum check keeps the approval card honest. Without it, a small number on the card can let a large run slip past a person's limit.

You will remove the check, then watch the test catch it.

1. Open `src/server/tools/books.ts` and find `if (sum !== args.total) return { deny` in the guard of `books.pay_bill`.
2. Delete that line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`.

- **Expect:** The test fails with the title below.

```text
"a pay run is refused unless every bill may be paid and the total is the books' own sum"
```

- **Fix if stuck:** Put the line back. Run the test again. It passes.

### Step 8: Break it: it: hand-off

The hand-off between two teammates has its own check. The two lists must match. You will remove one name from a list, then watch the test catch it.

1. Open `src/server/teammates/invoice/teammate.ts` and find `"team.ask_teammate",` in its tools.
2. Delete that line.
3. Run `npx tsx --test src/server/teammates/registry.test.ts`.

- **Expect:** The test fails with the title below.

```text
"every kind a teammate takes asks from exists and may ask, and every teammate that asks has someone to ask"
```

- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/teammates/payments/teammate.ts`: the one file that defines the payments teammate.
- `src/server/tools/books.ts`: the gateway guard that checks the pay run's total against the books.

## 5. Self-Check

- **Question:** Why does the pay run need no model call to decide what to pay?
- **Answer:** The books know which bills are due. They know the bank and the total. Plain code checks those facts.

So no model can talk its way into a payment.

**Next:** [13. Talk to a Teammate](13-talk-to-a-teammate.md)
