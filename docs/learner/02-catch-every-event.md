# Catch Every Event

## 1. Hook & Goal

**The problem:** A vendor sends a bill, and LMail tells the teammate. Say the teammate does all the work right then. The model is slow, so LMail gives up and sends the notice again. Then the program dies halfway. The notice is gone, and nobody knows the bill came in.

**Your goal:** See each notice saved once, even when it arrives twice. See one worker claim it, so no other worker takes the same work.

## 2. Picture & Mental Model

![Save every bill before working on it.](../images/canvas/save-every-bill-before-working-on-it.svg)

> **Shows:** The web handler saves each notice and answers at once. A worker does the work later.

The fix is to save first and work later. Three words explain it:

| Word | What It Means | Why You Check It |
| --- | --- | --- |
| **Inbox** | A table with one row for each notice | A notice stays here until its work is done. |
| **Webhook** | A message one app sends to another over the web | LMail sends each new mail to this address. |
| **Worker** | A separate program that does the work later | It runs the teammate on each new row. |

The webhook handler is in `src/server/hooks.ts`. It receives each notice. It does three things, then answers at once:

1. It checks the signature. Standard Webhooks is an open format for signing these messages. A bad signature gets 401, which means "not allowed". So a stranger cannot fake a bill.
2. It stores the event in `inbox_events`. The key is made of the company and teammate, plus the source and the source id. Two copies of one notice have the same key.
3. It answers 202 for a new event and 200 for one it has seen. 202 means "accepted".

The handler never reads the mail and never runs a teammate. Saving a row takes very little time, so the sender never waits on the model.

The worker claims its work in `src/server/inbox.ts`. A lock lets one worker look at an inbox at a time. A claim means the worker marks a batch of events as its own. Each claim has a lease, a time limit. If the worker dies, the lease runs out, and the next claim takes the events again.

After the last allowed attempt, an event is marked dead. A dead event failed every attempt, so no worker tries it again.

Three words name the spans of time in this system:

- A **run** is one batch of events, worked from start to end by one worker.
- A **session** is a thread that can span runs. For example, one invoice that waits for a person. LangGraph runs each teammate's steps and saves the session. The next run carries on from where it stopped.
- A **cycle** is the loop of inbox, run and outbox that repeats all day. The outbox is where a teammate's messages wait to be sent.

A batch can hold three quick messages from one person. They get one answer, written from all three, not three answers.

## 3. Hands-On Steps

### Step 1: Send an invoice and watch the inbox

Look at the inbox table while you send an invoice:

```bash
npm run invoices:send -- 02-kestrel-design
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "SELECT id, source, type, status, deliveries, attempts FROM inbox_events ORDER BY id DESC LIMIT 5"
```

- **Expect:** The new row moves from `queued` to `claimed` to `done` as the worker takes it. Run the query again to see each step.
- **Fix if stuck:** Check that the worker and the web process are running in their terminals.

### Step 2: See it on the board

Open Mission Control. The card passes through Inbox and Working.

- **Expect:** The card moves from Inbox to Working as the worker takes the event.
- **Fix if stuck:** Refresh the page after a few seconds.

### Step 3: Break the unique key on purpose

The unique key is what makes a second delivery harmless. Without it, a second delivery makes a second row.

1. Open `src/server/inbox.ts` and find `receive`.
2. Change `ON CONFLICT (company, teammate, source, source_id) DO UPDATE SET deliveries = inbox_events.deliveries + 1` to `ON CONFLICT (id) DO NOTHING`.
3. Run `npx tsx --test src/server/inbox.test.ts`.

- **Expect:** The test fails with `"the same event delivered twice is stored once"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/hooks.ts`: receives each notice, checks it, saves it and answers at once.
- `src/server/inbox.ts`: saves each event once, and lets one worker claim a batch.

## 5. Self-Check

- **Question:** Why is the inbox saved before any work is done?
- **Answer:** If the program dies halfway, the notice is still in the table. A worker can take it later, so no bill is lost.

**Next:** [3. Bound the Agent Loop](03-bound-the-agent-loop.md)
