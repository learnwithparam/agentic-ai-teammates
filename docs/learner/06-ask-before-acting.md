# Ask a Person Before a Risky Action

## 1. Hook & Goal

**The problem:** A bill arrives with a new bank account for a vendor you know. The file also says to post it right away. If the teammate can post anything it likes, it will. Money can go to a stranger. No person saw it.

**Your goal:** Approve one held invoice and deny another. See who can decide what. See the one rule that nobody can turn off.

## 2. Picture & Mental Model

<!-- canvas -->
![Ask a person before a risky action.](../images/canvas/ask-a-person-before-a-risky-action.svg)

Step through [Ask a person before a risky action](https://canvas.learnwithparam.com/case.html#teammates/13) one part at a time.
<!-- /canvas -->

> **Shows:** Every tool call goes through the gateway. A risky call stops, and a person decides on a card.

A **tool** is one action that the teammate can ask for. Reading mail is one tool. Posting a bill is another. Every tool call goes to the gateway. The gateway picks one of three answers.

| Answer | What It Means | Why You Check It |
| --- | --- | --- |
| **allow** | Run the call now. | Reading mail and posting a checked bill are allowed. |
| **classify** | A quick model call judges the risk. | A reply to a vendor goes this way. |
| **approve** | Stop the run and ask a person. | When the checks fail, the bill waits for an approval. |

Before any answer, the gateway checks the tool against the teammate's definition. The definition lists the tools the teammate can use.

For example, the news teammate asks for `books.post_bill`. The gateway replies 403. A 403 means "not allowed". No policy can change that.

A **standing rule** is a rule that an admin sets for one tool. It can change that tool's default answer. A tool with a `fixedPolicy` ignores all rules.

Posting a bill always runs its checks. A pay run always waits for a person.

If someone clicks "Allow always" on an approval, that writes a standing rule. It does not write a note to memory.

When the checks fail, the graph waits. A person decides on the card. The decision goes into the teammate's inbox as an event. The worker then picks up the saved thread, where it stopped.

**OpenFGA** is the permission service. It checks who can decide. It reads the person's sign-in from Keycloak, the sign-in service.

- The admin can decide any amount.
- The approver can decide up to 5,000 EUR.
- The viewer can only look.

A held bill can wait for days. No answer means no. [Lesson 08](08-remember-and-follow-up.md) adds a reminder.

This diagram shows an approval. A decision above the approver's limit is refused.

```mermaid
sequenceDiagram
  participant Graph as invoice graph
  participant Gateway
  participant Person as Approver, up to 5,000
  participant Web as web: decide
  participant FGA as OpenFGA
  participant Inbox
  Graph->>Gateway: books.post_bill, checks failed
  Gateway-->>Graph: approval needed, the run waits
  Person->>Web: approve this bill
  Web->>FGA: can_decide, amount and limit
  alt the amount is within the limit
    FGA-->>Web: yes
    Web->>Inbox: approval.decided
    Inbox->>Graph: resume the thread at post_approved
    Graph->>Gateway: post, the checks run again
  else it is over the limit
    FGA-->>Web: no
    Web-->>Person: 403, an admin decides it
  end
```

## 3. Hands-On Steps

### Step 1: Approve one held invoice

Open a held card. Read its brief. The brief is a short summary that the teammate wrote for you. Then approve it.

- **Expect:** The card leaves Needs approval, and the bill is posted.
- **Fix if stuck:** Check that you are signed in as the admin or the approver.

### Step 2: Deny the other held invoice

Open the other held card. Deny it, and write a note.

- **Expect:** The card shows as denied. The bill is not posted.
- **Fix if stuck:** Refresh the board if the card does not update.

### Step 3: Read the audit log

Open Activity. Under the outbox, the audit log lists both decisions. Each one shows your name and your note.

- **Expect:** You see both decisions. Each one shows your name and your note.
- **Fix if stuck:** Check that you pressed the decision buttons. Reading the brief is not a decision.

### Step 4: See the viewer's view

Open a private window. Sign in there as the viewer, `mei@bramble.example`. The viewer sees the same cards.

- **Expect:** Each card says the viewer can see approvals but cannot decide them. There are no decision buttons.
- **Fix if stuck:** Make sure the private window is signed out of the admin account.

### Step 5: Look at the default rules in Settings

Open Settings as the admin. Each tool shows its default answer. You can set a standing rule for any tool.

![Settings, with the default answer and the standing rules for each tool.](../images/mc-settings.png)

> **Shows:** Settings, with the default answer and the standing rules for each tool.

- **Expect:** Each tool shows its default answer.
- **Fix if stuck:** Check that you are signed in as the admin.

### Step 6: Break it: rule that nobody can turn off

A standing rule must never let a bill skip its checks. It must never let a pay run skip its person. If it can, one admin click turns those protections off for good.

You will remove the protection, then watch the test catch it.

1. Open `src/server/web-app.ts` and find `if (fixed) throw new HttpError(422, fixed);`.
2. Delete that line.
3. Run `npx tsx --test src/server/web-app.test.ts`.

- **Expect:** The test fails with the title below.

```text
"no standing rule can let a bill post without its checks, or a pay run go without a person"
```

- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/web-app.ts`: the decide route. It blocks any standing rule that skips a check or a person.
- `src/server/web-app.test.ts`: tests that no standing rule can skip the checks or the person.

## 5. Self-Check

- **Question:** Why can a prompt rule not stop a bill, while a gateway rule can?
- **Answer:** A prompt rule is only a request to the model. The model can ignore it. The gateway checks each call, and the worker has no keys to skip it.

**Next:** [7. Route to the Right Model](07-route-to-the-right-model.md)
