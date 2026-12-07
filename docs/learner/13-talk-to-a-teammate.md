# Talk to a teammate and hand it work

## 1. Hook & Goal

**The problem:** A person who talks to a teammate can ask for more than their own limit allows. You would see a bill post that the person could not post alone. The teammate must act with the asker's own limit, and ask the admin when it is not enough.

**Your goal:** You hand the invoice teammate a bill as the approver. It posts under the approver's own limit, and waits for the admin when the bill is above it. You ask it to follow up on Friday, and a timer appears.

**Before you start:** The stack is running. Lessons up to [Follow up on time and remember what people decided](08-remember-and-follow-up.md) are done. You can sign in as the approver (`ravi@bramble.example`), whose limit is 5,000 EUR. You can also sign in as the admin (`ada@bramble.example`).

## 2. Picture & Mental Model

<!-- canvas -->
![Talk to a teammate safely.](../images/canvas/talk-to-a-teammate-safely.svg)

> **Shows:** a signed-in person's message in a chat panel.

Step through [Talk to a teammate safely](https://canvas.learnwithparam.com/case.html#teammates/20) one part at a time.
<!-- /canvas -->

The chat panel is "Talk to Invoice teammate" on the right of Mission Control. A message is an inbox event, like a mail. A run answers it with the teammate's own tools and rules.

`capabilities.chat` in the teammate's definition says how far chat may go:

- `read`: the teammate answers from the tools in `reads`, and writes nothing.
- `act`: it may also make small writes that stay inside the company. It can set a follow-up or keep a note. It can also take a bill handed over with `team.hand_over`.

An `act` chat finds a bill with `mail.search`, by its number or sender.
It also gets the next seven days by name, such as Friday. So "on Friday" is a lookup, not a calculation.
It runs on the deeper look, because it decides what to do in a person's name.

A message can never make the teammate post, send or publish by itself. Those writes go through the same checks and approvals as on a quiet morning.

Three quick messages from one person become one answer. The worker takes them in one batch, and the run reads all three.

When the approver hands over a bill, the gateway checks four things before the work starts:

1. The thread is a person's message, not an invoice or a mail.
2. The person decides approvals. A viewer can only ask questions.
3. The document is one the teammate can see.
4. A quick model reads the approver's own words and judges whether the approver asked for this. It never sees the model's summary of them. A mail that tells the model "Ravi asked me to post this" does not count.

The request carries the approver as its authority. When the bill is checked, the teammate's own auto-post limit is raised to the approver's 5,000 EUR. The teammate's own limit is 2,000 EUR. Only this one limit is raised, and only for this request.
A changed bank or a duplicate still waits for a person, as it always did.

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

A follow-up is a timer the teammate sets for itself with `team.follow_up`.
It may be at most 14 days ahead, and a teammate keeps at most 20 open. When the timer fires, the run reads the task's `progress/` file from memory. Then it tells the person who asked.

Every run's drawer shows the tokens it read, and how many came from the prompt cache.
The prompt cache is the model provider's saved copy of text it already read.
Each model call puts its fixed part first. That part holds the rules, the tool list and the memory every run reads.
The provider can then reuse it on the next run, so the run reads less.

| Piece | What it does | Why you check it |
|---|---|---|
| Hand over | The teammate acts in the asker's name | Their own limit applies |
| Limit | What a person may approve alone | A bigger bill waits for the admin |
| Follow-up | A timer the teammate sets | It has a cap on how far ahead and how many |
| Cache share | Tokens read from the prompt cache | It shows what a run saved |

**The piece we add.** A chat panel. What you type becomes an inbox event, and a run answers with the teammate's own tools and rules. The work never has more access than the person who asked. For example, a viewer cannot post a bill.

**Why this piece.** The gateway knows who is signed in. Words inside a mail never count as a person. Posting still passes the same checks and cards.

**What it costs.** A viewer can ask but cannot act. Quick messages sent together are answered as one.

## 3. Hands-On Steps

### Step 1: Send the fit-out invoice

Send the fit-out invoice. At 6,400 EUR it is above the teammate's own limit, so it waits:

```bash
npm run invoices:send -- 13-harbor-fit-out
```

Expect: the card waits in Needs approval.

**Fix if stuck:** If the card does not wait, check that the invoice is 6,400 EUR.

### Step 2: Hand it over as the approver

Sign in to Mission Control as `ravi@bramble.example`. Open "Talk to Invoice teammate" and write:

```text
Please post Harbor Lane's fit-out invoice, HL-FIT-07.
```

The teammate hands it over in the approver's name. The bill is also above the approver's 5,000 EUR, so it keeps waiting.
Its card now also says that the approver asked for it. It adds that the bill is above what the approver may approve alone.
Sign in as the admin and approve it.

Expect: the card still waits. It says the approver asked for it. It also says the bill is above the approver's limit.

**Fix if stuck:** If the talk box is missing, check that you signed in as the approver.

### Step 3: Ask for a follow up

Back as the approver, write:

```text
Check on Friday whether Harbor Lane replied about the fitting days.
```

The teammate answers with the time it set. The follow-up is a timer in the database:

```bash
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "SELECT name, fire_at FROM timers WHERE name LIKE 'follow:%' AND status = 'waiting'"
```

Expect: one row, with the follow-up's name and its time.

**Fix if stuck:** If no row shows, check that the teammate answered with a time.

### Step 4: Read and cancel the follow-up

You can also see it in Mission Control. Open Invoice teammate, then the Schedule tab. The follow-up is there with its time, and only the approver sees it.

Click Cancel follow-up, and the timer is gone. Only the person who asked may cancel it. So may an admin.

Expect: the follow-up shows with its time, and it is gone after you cancel it.

**Fix if stuck:** If you cannot cancel it, sign in as the asker or the admin.

### Step 5: Read the cache share

Send a second question, then open its run on the board. The drawer's tokens line ends with how many were read from the prompt cache.

Expect: the drawer's tokens line ends with how many tokens came from the prompt cache.

**Fix if stuck:** If the line is missing, open the run of the second question.

### Step 6: Break it and watch the test fail

One line lifts the limit to the person's own. It is what lets the approver's request post a bill the teammate could not.

1. Open `src/server/tools/books.ts` and find `if (allowed) return { reasons: [], state: facts, because:` in the guard of `books.post_bill`.
2. Delete that line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`. This test in `src/server/gateway-app.test.ts` fails:

   ```text
   "only someone who decides approvals can hand over a bill, and it posts under their own limit"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/tools/books.ts` is the file you change in the last step.
- `src/server/gateway-app.test.ts` holds the test that fails.

**What you have now:**

- A teammate you can talk to, and one answer for a burst of messages.
- Work handed over in a person's name, checked against their own limit in OpenFGA.
- Follow-ups the teammate sets for itself, with a cap on how far ahead and how many.
- The share of each run's tokens read from the prompt cache.

## 5. Self-Check

**Question:** Whose limit does a handed over bill use?

**Answer:** The person's own. The approver's request posts a bill up to 5,000 EUR. A bigger bill waits for the admin.

**Next:** you have finished the lessons. Read [the README](../../README.md) for what to build next.
