# Ask a person before a risky action

## 1. Hook & Goal

**The problem:** Some actions cannot be undone, such as paying a bill. For example, a paid bill cannot be taken back. If a teammate does them alone, you would learn from the bank statement. A person must say yes first. The system must know who may say it.

**Your goal:** You approve one held invoice and deny another. You see who may decide what, and the one rule nobody can turn off.

**Before you start:** The stack is running. Two invoices wait in Needs approval from [Check every invoice before it posts](05-check-before-you-post.md).

## 2. Picture & Mental Model

<!-- canvas -->
![Ask a person before a risky action.](../images/canvas/ask-a-person-before-a-risky-action.svg)

> **Shows:** a fake bill tells the agent to pay now, and an approver stops it.

Step through [Ask a person before a risky action](https://canvas.learnwithparam.com/case.html#teammates/13) one part at a time.
<!-- /canvas -->

Every tool call goes to the gateway. A tool is one action the teammate may ask for, such as reading mail or posting a bill.
The gateway decides each call in one of three ways:

- **allow**: run it now. Reading mail, reading the books and posting a bill whose checks passed are allowed.
- **classify**: a quick model call judges the risk. A reply to a vendor goes this way.
- **approve**: stop the run and ask a person.

Before any of that, the gateway checks the tool against the teammate's definition. That definition lists the tools the teammate may use. The news teammate asking for `books.post_bill` gets 403. A 403 means "not allowed". The policy cannot change that.

A standing rule is a rule an admin sets for one tool. It can change that tool's default.
A tool with a `fixedPolicy` ignores rules.

Posting a bill always runs its checks. A pay run always waits for a person.
Clicking "Allow always" on an approval writes such a rule. It never writes a note to memory.

When the checks fail, `post` asks for an approval. The graph then waits.
A person decides on the card. The decision goes into the teammate's inbox as an event. The worker then resumes the saved thread where it stopped.

OpenFGA checks who may decide. OpenFGA is the permission service. It reads the person's sign-in from Keycloak, the sign-in service.

The admin may decide any amount. The approver may decide up to 5,000 EUR. The viewer may only look.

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

| Piece | What it does | Why you check it |
|---|---|---|
| allow, classify, approve | The three choices for every tool | Each tool has a default |
| Standing rule | Changes the choice for a tool | It can never skip the fixed checks |
| OpenFGA | Checks the role and the limit | Only the right person decides |
| Audit log | Records who decided and why | You can prove each decision |

**The piece we add.** We add a policy with an approval card. The gateway is the one program that holds the keys, so every action goes through it. For each action, the policy picks one answer: allow, ask or refuse. On ask, an approver reads the bill on a card and answers.

**Why this piece.** A rule written in the prompt is only a request to the model. A rule in the gateway cannot be skipped, because the worker has no keys of its own. A run-once key also stops a retry from posting the same bill twice.

**What it costs.** People are now the slow step. A held bill can wait for days, and no answer means no. Lesson 08 adds a reminder.

## 3. Hands-On Steps

### Step 1: Approve one held card and deny another

Open a held card and read its brief, the short summary the teammate wrote for you. Approve it. Open the other card and deny it with a note.

Open Activity. Under the outbox, the audit log has both decisions with your name and your note.

Expect: the audit log under Activity lists both decisions with your name and your note.

**Fix if stuck:** If a card has no buttons, you are signed in as the viewer. Sign in as the approver or the admin.

### Step 2: See what a viewer can do

Sign in as the viewer (`mei@bramble.example`) in a private window. The viewer sees the same cards. In place of the buttons, each card says the viewer can see approvals but not decide them.

Expect: the viewer sees the same cards, with a note in place of the buttons.

**Fix if stuck:** If you still see buttons, use a private window and the viewer login.

### Step 3: Read the tool rules

Open Settings as the admin. Each tool shows its default, and you can set a standing rule for it.

![Settings with tool rules](../images/mc-settings.png)

> **Shows:** settings with tool rules.

Expect: each tool shows its default, and you can set a standing rule for it.

**Fix if stuck:** If Settings is missing, sign in as the admin and not the viewer.

### Step 4: Break it and watch the test fail

A standing rule must never let a bill skip its checks, or a pay run skip its person. Otherwise one admin click turns them off for good.

1. Open `src/server/web-app.ts` and find `if (fixed) throw new HttpError(422, fixed);`.
2. Delete that line.
3. Run `npx tsx --test src/server/web-app.test.ts`. This test in `src/server/web-app.test.ts` fails:

   ```text
   "no standing rule can let a bill post without its checks, or a pay run go without a person"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/web-app.ts` is the file you change in the last step.
- `src/server/web-app.test.ts` holds the test that fails.

**What you have now:**

- Keys in the gateway, never in the run.
- allow, classify and approve: the three choices for every tool. Standing rules can change them.
- Approvals check the role and the limit in OpenFGA. A run resumes after the answer.

## 5. Self-Check

**Question:** Who may approve a held invoice?

**Answer:** A person whose role and limit allow it. OpenFGA checks both. The viewer can see the card but cannot decide it. No standing rule can skip the fixed checks.

**Next:** [Route each call to the right model](07-route-to-the-right-model.md).
