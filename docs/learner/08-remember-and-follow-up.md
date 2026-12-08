# Follow Up on Time and Remember What People Decided

## 1. Hook & Goal

**The problem:** A held bill waits on a card, and nobody answers. Nothing wakes the teammate, and the vendor waits for money. Next month, the teammate asks the same question as if it were new.

**Your goal:** See the reminder that an approval sets, and the daily schedules. Then see a vendor note written from a decision.

## 2. Picture & Mental Model

![Remember decisions to follow up later.](../images/canvas/remember-decisions-to-follow-up-later.svg)

> **Shows:** A timer wakes the teammate on time. The teammate keeps notes about past decisions, so it does not ask the same question twice.

Two parts do this work. A **scheduler** is a clock that writes each due timer into the inbox once. A **note** records what people decided about one vendor.

| Part | What It Does | Why You Check It |
| --- | --- | --- |
| **Timer** | Wakes a teammate at a set time, or on a schedule | Shows that a waiting bill gets a reminder. |
| **Memory** | Keeps notes the teammate must not forget | Shows what a teammate remembers about a vendor. |
| **Outbox draft** | Holds a shorter note until a person sends it | Shows that a person checks the cleanup first. |

**Timers** live in their own table, in `src/server/timers.ts`. A timer is either a schedule or a single time. A schedule uses a cron line, a short pattern that sets repeated times. It runs in the company's time zone. A due timer is one whose time has come.

- The invoice teammate sends a digest at six on working evenings. A digest is a short summary.
- The news teammate starts its edition at seven on working mornings. An edition is one day's set of news cards.
- Every new approval sets a reminder for 24 hours later. A decision cancels it.

The scheduler never starts a run. It writes each due timer into the teammate's inbox, once. The worker takes it like any other event. A scheduler that was down for days fires a schedule once, not once per missed time.

**Memory** is a folder of plain text files for each teammate, in `src/server/memory.ts`. It lives on S3, a file storage service. On your laptop, MinIO plays that role. Memory holds only what cannot be looked up again:

- `instructions.md`: what a person wants the teammate to know. An admin edits it in Settings, and every run reads it.
- `index.md`: one line per note, so a run knows what it can look up. The gateway keeps it, never a model.
- `reported.md`: what the teammate already told each person. A teammate never tells a person the same thing twice.
- `notes/vendor-<id>.md`: one note per vendor, written from each decision a person made. A note keeps only its newest 30 lines.
- `progress/<task>.md`: where a task that takes more than one run got to, such as a follow-up.

The first three load every run. Notes and progress load only when a run needs them.

Once a week, the teammate tidies its notes. The article calls this "dreaming". It proposes a shorter note as a draft in the outbox. The note changes only after a person reads the new lines and sends them.

A teammate can also set a timer for itself with `team.follow_up`. It can set one at most 14 days ahead. [Lesson 13](13-talk-to-a-teammate.md) shows one.

Facts that live in QuirkBooks or LMail stay there. Memory never copies them.

## 3. Hands-On Steps

### Step 1: Send an invoice that will wait, and check its reminder

```bash
npm run invoices:send -- 06-pixelforge-duplicate
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "SELECT name, cron, fire_at, status FROM timers ORDER BY fire_at"
```

- **Expect:** The standing schedules, and one `remind:` timer a day ahead.
- **Fix if stuck:** Check that the stack from the first lesson is still running.

You do not need psql to see this. Psql is the Postgres command line. The same timers show in Mission Control, in Step 3.

### Step 2: Cancel the reminder by deciding

Approve the invoice, then run the query from Step 1 again.

- **Expect:** The reminder's status is now `cancelled`.
- **Fix if stuck:** Check that the approval was decided, not only opened.

### Step 3: Open the Schedule tab

In Mission Control, click Invoice teammate in the sidebar. Then open the Schedule tab. It lists the same timers, each with its next time. A follow-up shows who asked for it, and that person can cancel it there.

- **Expect:** The schedule lists each timer and its next time.
- **Fix if stuck:** Refresh the page if the timers do not show.

### Step 4: Add an instruction and read the Memory tab

Open Settings as the admin. Add a line to the invoice teammate's instructions. For example: Copperleaf bills in US dollars. The next run reads it.

Then open the Memory tab. It shows the instructions and every note the teammate keeps. The admin can delete a wrong note.

- **Expect:** Your instruction shows in the instructions, and the notes list shows each vendor.
- **Fix if stuck:** Check that you are signed in as the admin.

Sign in as the viewer (`mei@bramble.example`). The viewer sees only the instructions, because viewers never see the notes.

### Step 5: Break the reminder on purpose

A reminder that outlives its approval nags people about something already done.

1. Open `src/server/approvals.ts` and find `cancelTimer` in `decide`.
2. Delete that line.
3. Run `npx tsx --test src/server/timers.test.ts`.

- **Expect:** The test fails with `"an approval sets a reminder for a day later, and a decision cancels it"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/timers.ts`: stores the schedules and single-time timers, and writes each due one into the inbox.
- `src/server/memory.ts`: keeps the teammate's notes, and reads only what a run needs.

## 5. Self-Check

- **Question:** Why does a reminder need to be cancelled when someone decides?
- **Answer:** Without the cancel, the reminder would fire after the approval is already done, and nag people about something finished.

**Next:** [9. Publish the Morning News](09-publish-the-morning-news.md)
