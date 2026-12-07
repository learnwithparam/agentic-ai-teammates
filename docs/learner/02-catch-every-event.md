# Catch every event in a durable inbox

## 1. Hook & Goal

**The problem:** A vendor's notice can arrive twice, or the program can die halfway through the work. You would see a bill that is missing or handled twice, and no log says why. The notice must be saved before any work starts.

**Your goal:** You see a notice stored once, even when it is delivered twice. Exactly one worker claims it. A claim means a worker marks an event as its own, so no other worker takes it.

**Before you start:** The stack is running. You have sent at least one invoice in [Meet the apps your teammates work in](01-meet-the-world.md).

## 2. Picture & Mental Model

<!-- canvas -->
![Save every bill before working on it.](../images/canvas/save-every-bill-before-working-on-it.svg)

> **Shows:** a bill saved in the inbox before any work starts.

Step through [Save every bill before working on it](https://canvas.learnwithparam.com/case.html#teammates/9) one part at a time.
<!-- /canvas -->

The webhook handler in `src/server/hooks.ts` receives each notice. A webhook is a message that one app sends to another over the web when something happens.
The handler does three things, then answers at once:

1. It checks the Standard Webhooks signature. Standard Webhooks is an open format for signing these messages. A bad signature gets 401, which means "not allowed".
2. It stores the event in `inbox_events`. The key is made of the company and teammate, plus the source and the source id. Two copies of one notice have the same key.
3. It answers 202 for a new event and 200 for one it has seen. 202 means "accepted".

It never reads the mail and never runs a teammate.

The worker claims work in `src/server/inbox.ts`.
A lock lets one worker look at an inbox at a time. That worker takes a batch of events.

Each claim has a lease. A lease is a time limit on a claim. If the worker dies, the lease runs out. Then the next claim takes the events again.

After the last allowed attempt, the event is marked dead. A dead event failed every attempt, so no worker tries it again.

The article names three spans of time. This repo uses its words:

- A **run** is one batch of events, worked from start to end by one worker.
- A **session** is a thread that can span runs. For example, one invoice that waits for a person. LangGraph runs each teammate's steps. It saves the session. The next run carries on from where it stopped.
- A **cycle** is the loop of inbox, run and outbox that repeats all day. The outbox is where a teammate's messages wait to be sent.

A batch can hold three quick messages from one person. They get one answer. The answer is written from all three, not three answers.

```mermaid
sequenceDiagram
  participant LMail
  participant Hook as web: /hooks/lmail
  participant Inbox as inbox_events
  participant Worker
  LMail->>Hook: signed notice, webhook-id m1
  Hook->>Inbox: insert m1
  Hook-->>LMail: 202 stored
  LMail->>Hook: the same notice again
  Hook->>Inbox: m1 exists, deliveries + 1
  Hook-->>LMail: 200, nothing new
  LMail->>Hook: a notice with a bad signature
  Hook-->>LMail: 401 refused
  Worker->>Inbox: lock the inbox, claim a batch with a lease
  alt the worker dies mid-run
    Inbox-->>Worker: the lease runs out, the next claim takes m1 again
  end
```

| Piece | What it does | Why you check it |
|---|---|---|
| Webhook | Checks the sender, saves the row and answers at once | The sender never waits on the model |
| `inbox_events` | One row for each notice | A repeat finds its row |
| Worker | Claims a batch with a lease | A dead worker's batch is taken again |
| Dead event | An event that failed every try | No worker tries it again |

**The piece we add.** An inbox is a table that keeps one row for each notice. A webhook is the web address LMail calls with the notice. It checks who sent the notice. Then it saves the row and answers at once. The worker is a separate program that does the work later.

**Why this piece.** Saving a row takes very little time, so the sender never waits on the model. A repeated notice finds the row it already made. A notice with a bad signature is turned away, so a stranger cannot fake a bill.

**What it costs.** The bill is handled a little later, not inside the request. A worker can die halfway, and then another worker takes the same rows again. So later lessons make each action safe to repeat.

## 3. Hands-On Steps

### Step 1: Send an invoice and watch the inbox

Look at the inbox table while you send an invoice:

```bash
npm run invoices:send -- 02-kestrel-design
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "SELECT id, source, type, status, deliveries, attempts FROM inbox_events ORDER BY id DESC LIMIT 5"
```

Expect: the new row moves from `queued` to `claimed` to `done` as the worker takes it. Run the query again to see each step.

On the board, the card passes through Inbox and Working.

**Fix if stuck:** If the table is empty, send the invoice again. Check that `web` runs.

### Step 2: Break it and watch the test fail

The unique key is what makes a second delivery harmless. A second delivery must not make a second row.

1. Open `src/server/inbox.ts` and find `receive`.
2. Change `ON CONFLICT (company, teammate, source, source_id) DO UPDATE SET deliveries = inbox_events.deliveries + 1` to `ON CONFLICT (id) DO NOTHING`.
3. Run `npx tsx --test src/server/inbox.test.ts`. This test in `src/server/inbox.test.ts` fails:

   ```text
   "the same event delivered twice is stored once"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/inbox.ts` is the file you change in the last step.
- `src/server/inbox.test.ts` holds the test that fails.

**What you have now:**

- A handler that only checks, stores and answers.
- An inbox that keeps each event once, until a run finishes it.
- One worker per inbox at a time, and a lease that recovers from a crash.

## 5. Self-Check

**Question:** What stops a notice that arrives twice from making two rows?

**Answer:** The inbox key holds the company and teammate, plus the source and its id. A second copy has the same key. So it adds one to the delivery count and makes no new row.

**Next:** [Bound the agent loop](03-bound-the-agent-loop.md).
