# Send safely, then score the teammate

## 1. Hook & Goal

**The problem:** A teammate that sends from day one can send a wrong message before anyone trusts it. You would learn it when a vendor replies. The teammate must start quiet and earn the right to send, with a score that proves it.

**Your goal:** You release a quiet teammate's draft and see the dispatcher pace and retry. Then you run the invoice scoreboard.

**Before you start:** The stack is running. The news edition from [Publish the morning news](09-publish-the-morning-news.md) went through the outbox.

## 2. Picture & Mental Model

<!-- canvas -->
![Send each message only once.](../images/canvas/send-each-message-only-once.svg)

> **Shows:** a reply saved in an outbox and sent once.

Step through [Send each message only once](https://canvas.learnwithparam.com/case.html#teammates/17) one part at a time.
<!-- /canvas -->

A run never sends anything. Its tools write a row to the outbox, in `src/server/outbox.ts`. A row is one message waiting to go out.
The dispatcher sends rows one at a time:

- **Quiet first.** A new teammate is quiet. Its messages wait as drafts until a person sends or discards them. Turn quiet off in Settings once you trust the teammate.
- **Pacing.** At most one send per target every 2 seconds. A target is where a message goes, such as one mailbox. The pacing row is locked with the message, so two dispatchers cannot both send.
- **Retries.** A failure that a retry can fix waits 20 seconds, then twice as long each time. For example, the first wait is 20 seconds. The next is 40, and then 80. It stops after 6 attempts. A failure that a retry cannot fix is dead at once, with its reason.
- **Idempotency.** Every message carries a key. Idempotency means a repeat does the same thing once. So a resend after a crash is the same send, and nothing goes out twice.

Turning quiet off is a decision you make from evidence.
Settings shows the last 14 days. It counts what the teammate sent on its own, and what people released or discarded. It also counts what still waits.

Each teammate also has an eval. An eval is a scored test of the teammate's answers. Run it with `npm run teammate:eval -- <kind>`. Its score must hold before quiet goes off.

```mermaid
sequenceDiagram
  participant Run
  participant Outbox
  participant Person
  participant Dispatcher
  participant LMail
  Run->>Outbox: mail.reply, quiet teammate
  Outbox-->>Run: saved as a draft
  Dispatcher->>Outbox: claim the next queued message
  Outbox-->>Dispatcher: nothing, a draft waits for a person
  Person->>Outbox: send
  Dispatcher->>Outbox: claim, lock the target's pacing
  Dispatcher->>LMail: send with its idempotency key
  alt LMail answers 503
    LMail-->>Dispatcher: 503
    Dispatcher->>Outbox: retry in 20 seconds
  else it sends
    LMail-->>Dispatcher: sent
    Dispatcher->>Outbox: sent
  end
```

| Piece | What it does | Why you check it |
|---|---|---|
| Outbox | One table for every send | Each send is paced, retried and keyed |
| Draft | A message that waits for a person | A quiet teammate sends nothing alone |
| Dispatcher | Sends and retries | A failed send is tried again |
| Scoreboard | Runs all fifteen cases | Wrong postings must be zero |

**The piece we add.** An outbox is a table of messages waiting to go out. A run only writes one row there, with a key. Then a separate program called the dispatcher sends the rows. A score called an eval then shows how often the teammate is right.

**Why this piece.** The same key twice is the same send, so a repeated run adds nothing. The dispatcher also slows sends down. A new teammate stays quiet and only writes drafts. That ends when its score and its record hold.

**What it costs.** A message leaves a little later. For the first days a person reads every draft.

## 3. Hands-On Steps

### Step 1: Read the outbox table

Open Activity. The outbox table shows every message a teammate wrote and what became of it. "Waiting for you" means the message is a draft.

![The outbox table](../images/mc-activity.png)

> **Shows:** the outbox table.

Expect: each message is listed with what became of it. A draft says Waiting for you.

**Fix if stuck:** If the table is empty, send an invoice first.

### Step 2: Score the invoice teammate

Now score the invoice teammate on all fifteen cases, with real model calls:

```bash
npm run invoices:run
```

Expect: the run ends with no failure.

The run sends every case and waits for each one to finish. Then it compares each result with what `data/invoices/cases.ts` expects.

Two numbers matter. Wrong postings must be zero. Every clean invoice must post with no click.
`docs/coverage.md` maps each case to the promise it proves.

**Fix if stuck:** If the run fails on a key, check `OPENROUTER_API_KEY` in `.env`.

### Step 3: Break it and watch the test fail

A draft is a promise that nothing goes out until a person says so.

1. Open `src/server/outbox.ts` and find `message.status = 'queued'` in `claim`.
2. Change it to `message.status IN ('queued', 'draft')`.
3. Run `npx tsx --test src/server/dispatcher-loop.test.ts`. This test in `src/server/dispatcher-loop.test.ts` fails:

   ```text
   "a draft is never sent until a person releases it"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/outbox.ts` is the file you change in the last step.
- `src/server/dispatcher-loop.test.ts` holds the test that fails.

**What you have now:**

- Every send sits in one table. Each send is paced, retried and keyed.
- A teammate that starts quiet and earns the right to send.
- A scoreboard that proves zero wrong postings before you trust it.

## 5. Self-Check

**Question:** What must be true before you trust the teammate to send?

**Answer:** Wrong postings are zero, and every clean invoice posts with no click. A draft stays a draft until a person sends it.

**Next:** [Deploy the teammates to a server](11-deploy-for-real.md).
