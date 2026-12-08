# Send Emails Safely, Then Test the Teammate

## 1. Hook & Goal

**The problem:** A teammate sends an email, then the program crashes before it finishes its work. When the program starts again, it sends the same email again. The vendor gets two copies.

**Your goal:** Send one draft email yourself and watch the sending program handle it. Then run a test that checks the invoice teammate on fifteen invoices.

## 2. Picture & Mental Model

![Send each message only once.](../images/canvas/send-each-message-only-once.svg)

> **Shows:** The teammate writes an email into a list and stops. A separate program reads the list and sends each email.

The teammate never sends email itself. It writes each email as a row in a list called the **outbox**. The outbox is a table in the database. Each row is one email that is waiting to go out.

A separate program called the **dispatcher** reads the outbox and sends the emails. You can think of it as a careful mail clerk. It follows three rules:

| Rule | What It Means | Why It Matters |
| --- | --- | --- |
| **Drafts first** | A new teammate only writes drafts. A person must press send. | You see what the teammate wants to send before it goes. |
| **Waiting between sends** | It waits at least 2 seconds between emails to the same place. | One mailbox does not get a flood of mail. |
| **Keys** | Each email has a label that stays the same for the same send. | If the program crashes and tries again, the vendor still gets only one copy. |

A **draft** is an email that has not gone out yet. A **target** is the place an email goes, such as one mailbox.

Sometimes sending fails for a reason that goes away, such as a slow server. The dispatcher tries again. It waits 20 seconds, then 40 seconds, then 80 seconds, and so on. It stops after 6 tries. If a retry cannot fix the failure, the email stops at once, and the list shows the reason.

A **key** is what makes a repeat safe. The same key means the same email. So when the program starts again after a crash, it sends the email only once.

A new teammate starts with drafts only. It moves on when you trust it.

Settings shows the last 14 days. It counts what the teammate sent on its own, and what people sent or threw away. It also counts what still waits. Use those numbers to decide.

Each teammate also has an **eval**. An eval is a test that scores how well the teammate answers. Run it with `npm run teammate:eval -- <kind>`. The teammate's score must be good before you let it send on its own.

## 3. Hands-On Steps

### Step 1: Read the outbox

Open Activity in Mission Control. The outbox table lists every email a teammate wrote, and what happened to it. A row that says "Waiting for you" is a draft that a person must send.

- **Expect:** Each row shows its state, such as draft, waiting or sent.
- **Fix if stuck:** Refresh the page if the table is empty.

### Step 2: Send one draft

Find a draft in the outbox and press send. The dispatcher waits its turn, then sends the email with its key.

- **Expect:** The row changes from draft to sent.
- **Fix if stuck:** Check that the dispatcher is running in its terminal.

### Step 3: Test the invoice teammate

Run the test. It runs fifteen invoice cases with real model calls. Then it compares each result with what `data/invoices/cases.ts` expects.

```bash
npm run invoices:run
```

- **Expect:** The test ends with no failure.
- **Fix if stuck:** Check that the gateway is running, and that your keys are in `.env`.

Two results matter. The number of wrong postings must be zero. Every clean invoice must post with no button press. `docs/coverage.md` lists which invoice case proves which promise.

### Step 4: Break the draft rule on purpose

A draft must never send until a person presses send. You will change the sending code, so that drafts send too, and watch the test catch it.

1. Open `src/server/outbox.ts` and find `message.status = 'queued'` in `claim`.
2. Change it to `message.status IN ('queued', 'draft')`.
3. Run `npx tsx --test src/server/dispatcher-loop.test.ts`.

- **Expect:** The test fails with `"a draft is never sent until a person releases it"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/outbox.ts`: saves each email as a row, and picks the next queued row to send.
- `src/server/dispatcher-loop.test.ts`: tests that a draft is never sent until a person presses send.

## 5. Self-Check

- **Question:** Why does the key stop the vendor from getting two copies?
- **Answer:** The key is the same for the same email. If the program crashes and tries again, it sees the key and sends that email only once.

**Next:** [11. Deploy for Real](11-deploy-for-real.md)
