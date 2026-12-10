# Catch Every Event

## 1. Hook & Goal

**The problem:** A vendor sends a bill, and LMail tells the teammate. Say the teammate does all the work right then. The AI model is slow, so LMail gives up and sends the notice again. Then the program crashes halfway.

The notice is lost. Nobody knows the bill came in.

**Your goal:** See each notice saved once, even when it arrives twice. See one worker take it. No other worker does the same work.

## 2. Picture & Mental Model

<!-- canvas -->
![Save every bill before working on it.](../images/canvas/save-every-bill-before-working-on-it.svg)

Step through [Save every bill before working on it](https://canvas.learnwithparam.com/case.html#teammates/9) one part at a time.
<!-- /canvas -->

> **Shows:** The web handler saves each notice and replies at once. A worker does the work later.

The fix is simple. Save first. Work later.

| Word | What It Means | Why You Check It |
| --- | --- | --- |
| **Inbox** | A table with one row for each notice. | A notice stays here until its work is done. |
| **Webhook** | A message that one app sends to another over the web. | LMail sends each new mail to a webhook address. |
| **Worker** | A program that does the work later. | It runs the teammate for each new row. |

The webhook handler is in `src/server/hooks.ts`. It receives each notice. It does three things. Then it replies at once.

1. It checks the signature. A signature is a stamp that proves who sent the message. A bad signature gets a 401, which means "not allowed". So a stranger cannot fake a bill.
2. It saves the event in the table `inbox_events`. The key is built from the company and the teammate. It also uses the source and the source id. Two copies of one notice get the same key.
3. It replies 202 for a new event. It replies 200 for an event it has seen before. A 202 means "accepted".

The handler never reads the mail. It never runs a teammate. Saving a row is quick. So the sender does not wait for the model.

The worker takes its work in `src/server/inbox.ts`.

A **lock** lets one worker read an inbox at a time. A **claim** means the worker marks a batch of events as its own.

Each claim has a **lease**. A lease is a time limit. If the worker crashes, the lease runs out. Then the next claim takes those events again.

After the last allowed try, an event is marked **dead**. A dead event failed every try. No worker tries it again.

Three words name the spans of time in this system.

- A **run** is one batch of events. One worker does the whole batch, from start to finish.
- A **session** is a thread that can last across many runs. For example, one invoice that waits for a person. LangGraph runs each teammate's steps. It saves the session. The next run picks up where the last one stopped.
- A **cycle** is the loop of inbox, run and outbox that repeats all day. The outbox is where a teammate's messages wait to be sent.

A batch can hold three quick messages from one person. They get one answer. That answer is written from all three.

This diagram shows a notice that arrives twice, and a bad signature that is refused. A worker takes the event later.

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

## 3. Hands-On Steps

### Step 1: Send an invoice and watch the inbox

Send an invoice. Then look at the inbox table:

```bash
npm run invoices:send -- 02-kestrel-design
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "SELECT id, source, type, status, deliveries, attempts FROM inbox_events ORDER BY id DESC LIMIT 5"
```

Expect: The new row moves from queued to claimed to done. Run the query again to see each change.
- **Fix if stuck:** Check that the worker and the web program are running in their terminals.

Psql is the Postgres command line. It lets you read the database from a terminal.

### Step 2: See it on the board

Open Mission Control. The card moves from Inbox to Working.

- **Expect:** The card moves from Inbox to Working as the worker takes the event.
- **Fix if stuck:** Refresh the page after a few seconds.

### Step 3: Break it: it: unique key

The unique key makes a second copy harmless. Without it, a second copy makes a second row.

1. Open `src/server/inbox.ts` and find `receive`.
2. Change `ON CONFLICT (company, teammate, source, source_id) DO UPDATE SET deliveries = inbox_events.deliveries + 1` to `ON CONFLICT (id) DO NOTHING`.
3. Run `npx tsx --test src/server/inbox.test.ts`.

- **Expect:** The test fails: "the same event delivered twice is stored once".
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/hooks.ts`: checks each notice and saves it. It replies at once.
- `src/server/inbox.ts`: saves each event once, and lets one worker claim a batch.

## 5. Self-Check

- **Question:** Why is the notice saved before any work is done?
- **Answer:** If the program crashes halfway, the notice stays in the table. A worker can take it later, so no bill is lost.

**Next:** [3. Bound the Agent Loop](03-bound-the-agent-loop.md)
