# Follow up on time and remember what people decided

## 1. Hook & Goal

**The problem:** A teammate that forgets sends the same question twice. Nobody follows up on a held invoice. You would see a card that sits for days. You would also see a note from last week that the teammate no longer knows.

**Your goal:** You see the reminder an approval sets and the daily schedules. You also see a vendor note written from a decision.

**Before you start:** The stack is running. At least one approval was decided in [Ask a person before a risky action](06-ask-before-acting.md).

## 2. Picture & Mental Model

<!-- canvas -->
![Remember decisions to follow up later.](../images/canvas/remember-decisions-to-follow-up-later.svg)

> **Shows:** a held bill, the person's answer and the memory that keeps it.

Step through [Remember decisions to follow up later](https://canvas.learnwithparam.com/case.html#teammates/15) one part at a time.
<!-- /canvas -->

**Timers** live in their own table, in `src/server/timers.ts`. A timer is either a schedule or a single time.
A schedule uses a cron line, a short pattern that sets repeated times. It runs in the company's time zone.

- The invoice teammate sends a digest at six on working evenings. A digest is a short summary.
- The news teammate starts its edition at seven on working mornings. An edition is one day's set of news cards.
- Every new approval sets a reminder for 24 hours later. A decision cancels it.

The scheduler never starts a run. It writes each due timer into the teammate's inbox, once. A due timer is one whose time has come.
The worker takes it like any other event.
A scheduler that was down for days fires a schedule once, not once per missed time.

**Memory** is a folder of plain text files for each teammate, in `src/server/memory.ts`. It lives on S3, a file storage service. On your laptop, MinIO plays that role.
Memory holds only what cannot be looked up again:

- `instructions.md`: what a person wants the teammate to know. An admin edits it in Settings, and every run reads it.
- `index.md`: one line per note, so a run knows what it can look up. The gateway keeps it, never a model.
- `reported.md`: what the teammate already told each person. A teammate never tells a person the same thing twice.
- `notes/vendor-<id>.md`: one note per vendor, written from each decision a person made. A note keeps only its newest 30 lines.
- `progress/<task>.md`: where a task that takes more than one run got to, such as a follow-up.

The first three load every run. Notes and progress are read only when a run needs them.

Once a week the teammate tidies its notes. The article calls this "dreaming".
It proposes a shorter note as a draft in the outbox. The note changes only after a person reads the new lines and sends them.

A teammate can also set a timer for itself with `team.follow_up`. It can set one at most 14 days ahead. [Talk to a teammate and hand it work](13-talk-to-a-teammate.md) shows one.

Facts that live in QuirkBooks or LMail stay there. Memory never copies them.

```mermaid
sequenceDiagram
  participant Approvals
  participant Timers
  participant Scheduler
  participant Inbox
  participant Approver
  Approvals->>Timers: remind:a1 at now + 24 hours
  alt Approver decides within the day
    Approver->>Approvals: approved
    Approvals->>Timers: cancel remind:a1
  else nobody decides
    Scheduler->>Timers: remind:a1 is due
    Scheduler->>Inbox: timer.fired, once
    Inbox-->>Approver: a reminder: this approval still waits
  end
```

| Piece | What it does | Why you check it |
|---|---|---|
| Timer | A row that fires once into the inbox | Schedules and follow-ups share one table |
| Reminder | Set when an approval opens | The decision cancels it |
| Instructions | Text you add for the teammate | The next run reads it |
| Notes | Facts the teammate keeps | They outlive every run |

**The piece we add.** A scheduler and a notes file. The scheduler is a clock that writes each due timer into the inbox once. The notes record what people decided about each vendor.

**Why this piece.** A timer is just one more event, so the same worker handles it. The next doubtful bill reads the vendor's note before it asks a person.

**What it costs.** A note keeps only its newest lines. A scheduler that was down runs each missed job only once.

## 3. Hands-On Steps

### Step 1: Send an invoice that waits

Send an invoice that will wait, and look at its reminder:

```bash
npm run invoices:send -- 06-pixelforge-duplicate
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "SELECT name, cron, fire_at, status FROM timers ORDER BY fire_at"
```

Expect: the standing schedules, and one `remind:` timer a day ahead.

Approve the invoice and run the query again. The reminder's status is now `cancelled`.

You do not need psql to see this. Psql is the Postgres command line.

**Fix if stuck:** If the query shows no `remind:` timer, check that the invoice reached Needs approval.

### Step 2: Read the Schedule tab

In Mission Control, click Invoice teammate in the sidebar. Then open the Schedule tab. It lists the same timers, each with its next time. A follow-up shows who asked for it, and that person can cancel it there.

![The invoice teammate's Schedule tab](../images/mc-schedule.png)

> **Shows:** the invoice teammate's Schedule tab.

Expect: the same timers as the query, each with its next time.

**Fix if stuck:** If the tab is empty, open Invoice teammate and not another teammate.

### Step 3: Add an instruction and read the Memory tab

Open Settings as the admin. Add a line to the invoice teammate's instructions. For example: Copperleaf bills in US dollars. The next run reads it.

![Settings with the teammate's instructions](../images/mc-settings.png)

> **Shows:** settings with the teammate's instructions.

Now open the Memory tab. It shows the instructions and every note the teammate keeps. The admin can delete a wrong note.
Sign in as the viewer (`mei@bramble.example`). The viewer sees only the instructions, because viewers never see the notes.

![The invoice teammate's Memory tab](../images/mc-memory.png)

> **Shows:** the invoice teammate's Memory tab.

Expect: the Memory tab shows your instruction and every note. The viewer sees only the instruction.

**Fix if stuck:** If the next run ignores it, send a new invoice. A run reads the instruction when it starts.

### Step 4: Break it and watch the test fail

A reminder that outlives its approval nags people about something already done.

1. Open `src/server/approvals.ts` and find `cancelTimer` in `decide`.
2. Delete that line.
3. Run `npx tsx --test src/server/timers.test.ts`. This test in `src/server/timers.test.ts` fails:

   ```text
   "an approval sets a reminder for a day later, and a decision cancels it"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/approvals.ts` is the file you change in the last step.
- `src/server/timers.test.ts` holds the test that fails.

**What you have now:**

- Schedules and follow-ups in their own table, fired once into the inbox.
- A reminder on every approval, cancelled by the decision.
- Instructions and vendor notes that outlive every run, and nothing copied from the books.

## 5. Self-Check

**Question:** Why does a decision cancel the reminder?

**Answer:** A reminder left after the approval nags people about work that is done. The decision cancels its timer, so the status turns to `cancelled`.

**Next:** [Publish the morning news](09-publish-the-morning-news.md).
