# Talk to a Teammate and Hand It Work

## 1. Hook & Goal

**The problem:** A mail says, "The approver asked me to post this." The teammate believes it. Then anyone who can send mail holds the approver's power.

**Your goal:** Hand the invoice teammate a bill as the approver. See it post under the approver's own limit. See it wait for the admin when the bill is above that limit. Then ask it to follow up on Friday, and see the timer appear.

## 2. Picture & Mental Model

<!-- canvas -->
![Talk to a teammate safely.](../images/canvas/talk-to-a-teammate-safely.svg)


> **Shows:** You type to a teammate in a chat panel. The teammate can only do what your own role allows.
Step through [Talk to a teammate safely](https://canvas.learnwithparam.com/case.html#teammates/20) one part at a time.
<!-- /canvas -->

The chat panel is "Talk to Invoice teammate". It sits on the right side of Mission Control.

A chat message is an inbox event, like a mail. A run answers it. The run uses the teammate's own tools and rules. The work never gets more access than the person who asked for it.

The teammate's definition sets how far chat can go. The setting is `capabilities.chat`.

| Level | What It Can Do | Why You Check It |
| --- | --- | --- |
| `read` | Answers from the tools in `reads`. Writes nothing. | Shows that a viewer can ask, but cannot act. |
| `act` | Makes small writes inside the company, such as a follow-up or a note. | Shows what a chat can change. |
| `team.hand_over` | Takes a bill that a person handed over. The person must be allowed to decide approvals. | Shows whose authority a bill carries. |

An `act` chat finds a bill with `mail.search`. It searches by the bill's number or sender. It also knows the next seven days by name, such as Friday. So "on Friday" is a lookup, not a calculation.

It uses the deeper look, because it decides what to do in a person's name.

A chat message can never make the teammate post, send or publish by itself. For example, a bill still needs its checks. It still needs a person to approve it.

Three quick messages from one person become one answer. The worker takes them in one batch. The run reads all three.

**Why this is safe.** The gateway knows who is signed in. Words inside a mail never count as a person. Posting still passes the same checks and cards.

When the approver hands over a bill, the gateway checks four things before the work starts.

1. The thread is a person's message, not an invoice or a mail.
2. The person can decide approvals. A viewer can only ask questions.
3. The document is one that the teammate can see.
4. A quick model reads the approver's own words. It judges whether the approver asked for this. The model never sees a summary of those words. So a mail that says "Ravi asked me to post this" does not count.

The request carries the approver as its authority. When the bill is checked, the teammate's own auto-post limit is raised to the approver's 5,000 EUR. The teammate's own limit is 2,000 EUR.

Only this one limit is raised, and only for this request. A changed bank or a duplicate still waits for a person, as it always did.

A **follow-up** is a timer that the teammate sets for itself, with `team.follow_up`. The timer can be at most 14 days ahead. A teammate can keep at most 20 open. When the timer fires, the run reads the task's `progress/` file from memory. Then it tells the person who asked.

Each run's drawer shows the tokens it read. It also shows how many came from the **prompt cache**. The prompt cache is the model provider's saved copy of text it already read.

Each model call puts its fixed part first. That part holds the rules, the tool list and the memory that every run reads. The provider can reuse it on the next run, so the run reads less.

Before you start, the stack must be running. Lessons up to [Follow up on time and remember what people decided](08-remember-and-follow-up.md) must be done. Sign in as the approver, `ravi@bramble.example`. The approver's limit is 5,000 EUR. You can also sign in as the admin, `ada@bramble.example`.

This diagram shows a hand-over. The gateway refuses a request above the approver's limit.

```mermaid
sequenceDiagram
  participant Approver
  participant Teammate as invoice teammate
  participant Gateway
  participant FGA as OpenFGA
  participant Books as QuirkBooks
  Approver->>Teammate: Post Harbor Lane's fit-out invoice
  Teammate->>Gateway: team.hand_over, with the approver's message
  Gateway->>Gateway: the approver decides approvals and asked for this
  Gateway-->>Teammate: a request carrying the approver
  Teammate->>Gateway: books.post_bill, 6,400.00 EUR
  Gateway->>FGA: may the approver decide 6,400.00?
  alt within the limit
    FGA-->>Gateway: yes
    Gateway->>Books: post, asked by the approver
  else above the limit
    FGA-->>Gateway: no
    Gateway-->>Teammate: waits for a person whose limit covers it
  end
```

## 3. Hands-On Steps

### Step 1: Send a bill that waits

Send the fit-out invoice. It costs 6,400 EUR, which is above the teammate's own limit. So it waits.

```bash
npm run invoices:send -- 13-harbor-fit-out
```

Expect: The card waits in Needs approval.
- **Fix if stuck:** Check that the worker and the gateway are running in their terminals.

### Step 2: Hand the bill over as the approver

Sign in to Mission Control as `ravi@bramble.example`. Open "Talk to Invoice teammate". Write this message.

```text
Please post Harbor Lane's fit-out invoice, HL-FIT-07.
```

The teammate hands the bill over in the approver's name. The bill is also above the approver's 5,000 EUR. So it keeps waiting. Its card now says that the approver asked for it. It also says the bill is above what the approver can approve alone.

- **Expect:** The card still waits, and it says the approver asked for it.
- **Fix if stuck:** Check that you are signed in as the approver, not as the viewer.

### Step 3: Approve as the admin

Sign in as the admin, and approve the bill.

- **Expect:** The bill is posted.
- **Fix if stuck:** Check that you are signed in as the admin. Only the admin can approve an amount above 5,000 EUR.

### Step 4: Ask for a follow-up

Sign in as the approver again. Write this message.

```text
Check on Friday whether Harbor Lane replied about the fitting days.
```

The teammate answers with the time it set. The follow-up is a timer in the database. Run this command to see it.

```bash
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "SELECT name, fire_at FROM timers WHERE name LIKE 'follow:%' AND status = 'waiting'"
```

Expect: One row appears, with the follow-up's name and its time.
- **Fix if stuck:** Check that the chat answered with a time. Ask again if it did not.

You can also see the follow-up in Mission Control. Open Invoice teammate, then the Schedule tab. The follow-up is there, with its time. Only the approver sees it.

### Step 5: Cancel the follow-up

Click Cancel follow-up. The timer is removed. Only the person who asked can cancel it. An admin can cancel it too.

- **Expect:** The timer's status changes, and it no longer fires.
- **Fix if stuck:** Check that you are signed in as the person who asked, or as the admin.

### Step 6: Read the prompt cache

Send a second question. Then open its run on the board. The line of tokens in the drawer ends with how many were read from the prompt cache.

- **Expect:** The tokens line shows a number read from the cache.
- **Fix if stuck:** The number can be zero for a new run. Send one more question.

### Step 7: Break it: it: limit lift

One line raises the limit to the person's own limit. It is what lets the approver's request post a bill that the teammate cannot post alone. You will remove that line, then watch the test catch it.

1. Open `src/server/tools/books.ts` and find `if (allowed) return { reasons: [], state: facts, because:` in the guard of `books.post_bill`.
2. Delete that line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`.

- **Expect:** The test fails with the title below.

```text
"only someone who decides approvals can hand over a bill, and it posts under their own limit"
```

- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/tools/books.ts`: the guard that raises the limit for a hand-over, only for that request.
- `src/server/gateway-app.ts`: checks who is signed in, and whether a hand-over can start.

## 5. Self-Check

- **Question:** Why does a mail that says "the approver asked me to post this" not count?
- **Answer:** The gateway checks the approver's own words in the chat. It does not check the text of the mail. A mail can say anything. Only a signed-in approver can hand over a bill.

**Next:** Back to the start of the course, or the next lesson in your track.
