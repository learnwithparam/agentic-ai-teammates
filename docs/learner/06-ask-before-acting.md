# Ask a person before a risky action

## Why

**What breaks.** For example, a bill arrives with a new bank account for a vendor you know. The file also says to post it at once. If the teammate can post anything it likes, it does. Money can now go to a stranger, and no person saw it.

**The piece we add.** We add a policy with an approval card. The gateway is the one program that holds the keys, so every action goes through it. For each action, the policy picks one answer: allow, ask or refuse. On ask, an approver reads the bill on a card and answers.

**Why this piece.** A rule written in the prompt is only a request to the model. A rule in the gateway cannot be skipped, because the worker has no keys of its own. A run-once key also stops a retry from posting the same bill twice.

**What it costs.** People are now the slow step. A held bill can wait for days, and no answer means no. Lesson 08 adds a reminder.

## Goal

You approve one held invoice and deny another. You see who may decide what, and the one rule nobody can turn off.

## Starting point

The stack is running, and two invoices wait in Needs approval from [Check every invoice before it posts](05-check-before-you-post.md).

## How it works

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

## Run it

Open a held card and read its brief, the short summary the teammate wrote for you. Approve it. Open the other card and deny it with a note.

Open Activity. Under the outbox, the audit log has both decisions with your name and your note.

Sign in as the viewer (`mei@bramble.example`) in a private window. The viewer sees the same cards. In place of the buttons, each card says the viewer can see approvals but not decide them.

Open Settings as the admin. Each tool shows its default, and you can set a standing rule for it.

![Settings with tool rules](../images/mc-settings.png)

> **Shows:** settings with tool rules.

## Break it

A standing rule must never let a bill skip its checks, or a pay run skip its person. Otherwise one admin click turns them off for good.

1. Open `src/server/web-app.ts` and find `if (fixed) throw new HttpError(422, fixed);`.
2. Delete that line.
3. Run `npx tsx --test src/server/web-app.test.ts`. This test in `src/server/web-app.test.ts` fails:

   ```text
   "no standing rule can let a bill post without its checks, or a pay run go without a person"
   ```

4. Put it back. It passes.

## What you have now

- Keys in the gateway, never in the run.
- allow, classify and approve: the three choices for every tool. Standing rules can change them.
- Approvals check the role and the limit in OpenFGA. A run resumes after the answer.
