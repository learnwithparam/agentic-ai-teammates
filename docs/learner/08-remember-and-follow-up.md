# Follow Up on Time and Remember What People Decided

## 1. Hook & Goal

**The problem:** A held bill waits on a card, and nobody answers. Nothing wakes the teammate. The vendor waits for money. Next month, the teammate asks the same question as if it were new.

**Your goal:** See the reminder that an approval sets, and the daily schedules. Then see a vendor note that was written from a decision.

## 2. Picture & Mental Model

<!-- canvas -->
![Remember decisions to follow up later.](../images/canvas/remember-decisions-to-follow-up-later.svg)

> **Shows:** A timer wakes the teammate at the right time. The teammate keeps notes about past decisions, so it does not ask the same question twice.

Step through [Remember decisions to follow up later](https://canvas.learnwithparam.com/case.html#teammates/15) one part at a time.
<!-- /canvas -->

Two parts do this work.

- A **scheduler** is a clock. It writes each due timer into the inbox, once.
- A **note** records what people decided about one vendor.

| Part | What It Does | Why You Check It |
| --- | --- | --- |
| **Timer** | Wakes a teammate at a set time, or on a schedule. | Shows that a waiting bill gets a reminder. |
| **Memory** | Keeps notes that the teammate must not forget. | Shows what a teammate remembers about a vendor. |
| **Outbox draft** | Holds a shorter note until a person sends it. | Shows that a person checks the cleanup first. |

**Timers** are stored in their own table. The code is in `src/server/timers.ts`. A timer is either a schedule or a single time.

A schedule uses a cron line. A cron line is a short pattern for repeated times. It runs on the company's clock.

A timer is due when its time has come.

- The invoice teammate sends a digest at six on working evenings. A digest is a short summary.
- The news teammate starts its edition at seven on working mornings. An edition is one day's set of news cards.
- Every new approval sets a reminder for 24 hours later. A decision cancels that reminder.

The scheduler never starts a run. It writes each due timer into the teammate's inbox, once. The worker then handles it like any other event. If the scheduler was down for days, it fires a schedule only once. It does not fire once for each missed time.

**Memory** is a folder of plain text files for each teammate. The code is in `src/server/memory.ts`. The files live on S3, a file storage service. On your laptop, MinIO does the same job.

Memory keeps only what cannot be looked up again.

- `instructions.md` holds what a person wants the teammate to know. An admin edits it in Settings. Every run reads it.
- `index.md` has one line for each note. It helps a run know what it can look up. The gateway keeps this file. A model does not.
- `reported.md` lists what the teammate already told each person. A teammate never tells a person the same thing twice.
- `notes/vendor-<id>.md` has one note for each vendor. Each note comes from a decision that a person made. A note keeps only its newest 30 lines.
- `progress/<task>.md` shows how far a task got. This file is for a task that takes more than one run, such as a follow-up.

The first three files load on every run. Notes and progress load only when a run needs them.

Once a week, the teammate tidies its notes. The article calls this "dreaming". The teammate proposes a shorter note as a draft in the outbox. The note changes only after a person reads the new lines and sends them.

A teammate can also set a timer for itself, with `team.follow_up`. The timer can be at most 14 days ahead. [Lesson 13](13-talk-to-a-teammate.md) shows one.

Facts that live in QuirkBooks or LMail stay there. Memory never copies them.

This diagram shows a reminder. It fires once when nobody decides within the day.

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

## 3. Hands-On Steps

### Step 1: Send an invoice that will wait, then check its reminder

```bash
npm run invoices:send -- 06-pixelforge-duplicate
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "SELECT name, cron, fire_at, status FROM timers ORDER BY fire_at"
```

Expect: The standing schedules are listed. There is also one `remind:` timer, set for a day ahead.
- **Fix if stuck:** Check that the stack from the first lesson is still running.

Psql is the Postgres command line. You do not need it to see this. Mission Control shows the same timers in Step 3.

### Step 2: Cancel the reminder by deciding

Approve the invoice. Then run the query from Step 1 again.

- **Expect:** The reminder's status is now `cancelled`.
- **Fix if stuck:** Check that you made the decision. Opening the card is not enough.

### Step 3: Open the Schedule tab

In Mission Control, click Invoice teammate in the sidebar. Then open the Schedule tab. It lists the same timers, each with its next time.

![The invoice teammate's Schedule tab, with each timer and its next time.](../images/mc-schedule.png)

> **Shows:** The invoice teammate's Schedule tab, with each timer and its next time.

A follow-up shows who asked for it. That person can cancel it from this tab.

- **Expect:** The schedule lists each timer and its next time.
- **Fix if stuck:** Refresh the page if the timers do not show.

### Step 4: Add an instruction, then read the Memory tab

Open Settings as the admin. Add a line to the invoice teammate's instructions. For example, add: Copperleaf bills in US dollars. The next run reads that line.

![Settings, with the invoice teammate's instructions.](../images/mc-settings.png)

> **Shows:** Settings, with the invoice teammate's instructions.

Then open the Memory tab. It shows the instructions, and every note the teammate keeps. The admin can delete a note that is wrong.

![The invoice teammate's Memory tab, with its instructions and notes.](../images/mc-memory.png)

> **Shows:** The invoice teammate's Memory tab, with its instructions and notes.

- **Expect:** Your new line shows in the instructions. The notes list shows each vendor.
- **Fix if stuck:** Check that you are signed in as the admin.

Now sign in as the viewer, `mei@bramble.example`. The viewer sees only the instructions. Viewers never see the notes.

### Step 5: Break it: it: reminder cancel

A reminder that is not cancelled keeps nagging people about something already done. You will remove the cancel step, then watch the test catch it.

1. Open `src/server/approvals.ts` and find `cancelTimer` in `decide`.
2. Delete that line.
3. Run `npx tsx --test src/server/timers.test.ts`.

- **Expect:** The test fails with the title below.

```text
"an approval sets a reminder for a day later, and a decision cancels it"
```

- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/timers.ts`: stores the schedules and the single-time timers. It writes each due one into the inbox.
- `src/server/memory.ts`: keeps the teammate's notes. It reads only what a run needs.

## 5. Self-Check

- **Question:** Why must a reminder be cancelled when someone decides?
- **Answer:** Without the cancel, the reminder fires after the approval is already done. It then nags people about something that is finished.

**Next:** [9. Publish the Morning News](09-publish-the-morning-news.md)
