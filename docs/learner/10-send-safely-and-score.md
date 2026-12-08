# Send Safely, Then Score the Teammate

## 1. Hook & Goal

**The problem:** A run sends a reply, then crashes before it finishes. The run starts again and sends the same reply again. The vendor gets two mails.

**Your goal:** Release a quiet teammate's draft and watch the dispatcher pace and retry it. Then run the invoice scoreboard.

## 2. Picture & Mental Model

![Send each message only once.](../images/canvas/send-each-message-only-once.svg)

> **Shows:** A run writes a message to the outbox and stops. The dispatcher sends it later, with pacing, retries and a key.

A run never sends anything. It writes a row to the **outbox**, in `src/server/outbox.ts`. The outbox is a table of messages waiting to go out. A row is one message. Then a separate program, the **dispatcher**, sends the rows.

| Part | What It Does | Why You Check It |
| --- | --- | --- |
| **Quiet** | New teammates write only drafts. A person sends or discards each one. | Shows what a new teammate would send. |
| **Pacing** | Sends at most one message per target every 2 seconds. | Stops a flood of mail to one mailbox. |
| **Key** | Gives each message a label that repeats for the same send. | Stops a resend after a crash from going out twice. |

A **target** is where a message goes, such as one mailbox. The pacing row is locked with the message, so two dispatchers cannot both send.

A failure that a retry can fix waits 20 seconds, then twice as long each time. The first wait is 20 seconds. The next is 40, and then 80. It stops after 6 attempts. A failure that a retry cannot fix is dead at once, with its reason.

**Idempotency** means a repeat does the same thing once. Every message carries a key. So a resend after a crash is the same send, and nothing goes out twice. The same key twice is the same send, so a repeated run adds nothing.

A new teammate stays quiet and only writes drafts. That ends when its score and its record hold.

Turning quiet off is a decision you make from evidence. Settings shows the last 14 days. It counts what the teammate sent on its own, and what people released or discarded. It also counts what still waits.

Each teammate also has an **eval**. An eval is a scored test of the teammate's answers. Run it with `npm run teammate:eval -- <kind>`. Its score must hold before quiet goes off.

A message leaves a little later. For the first days, a person reads every draft.

## 3. Hands-On Steps

### Step 1: Read the outbox

Open Activity. The outbox table shows every message a teammate wrote, and what became of it. "Waiting for you" means the message is a draft.

- **Expect:** Each message shows its state, such as a draft, queued or sent.
- **Fix if stuck:** Refresh the page if the table is empty.

### Step 2: Release a draft and watch the dispatcher

Find a draft in the outbox. Send it. The dispatcher paces the send, and sends it with its key.

- **Expect:** The message moves from draft to sent.
- **Fix if stuck:** Check that the dispatcher is running in its terminal.

### Step 3: Run the invoice scoreboard

Score the invoice teammate on all fifteen cases, with real model calls:

```bash
npm run invoices:run
```

- **Expect:** The run ends with no failure. It compares each result with what `data/invoices/cases.ts` expects.
- **Fix if stuck:** Check that the gateway is running, and that your keys are in `.env`.

Two numbers matter. Wrong postings must be zero. Every clean invoice must post with no click. `docs/coverage.md` maps each case to the promise it proves.

### Step 4: Break the draft rule on purpose

A draft is a promise that nothing goes out until a person says so.

1. Open `src/server/outbox.ts` and find `message.status = 'queued'` in `claim`.
2. Change it to `message.status IN ('queued', 'draft')`.
3. Run `npx tsx --test src/server/dispatcher-loop.test.ts`.

- **Expect:** The test fails with `"a draft is never sent until a person releases it"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/outbox.ts`: stores each message as a row, and claims the next queued one to send.
- `src/server/dispatcher-loop.test.ts`: tests that a draft is never sent until a person releases it.

## 5. Self-Check

- **Question:** Why does the key stop a resend from reaching the vendor twice?
- **Answer:** The key is the same for the same send. If the run repeats after a crash, the dispatcher sees the key and sends the message only once.

**Next:** [11. Deploy for Real](11-deploy-for-real.md)
