# Ask a Person Before a Risky Action

## 1. Hook & Goal

**The problem:** A bill arrives with a new bank account for a vendor you know. The file also says to post it at once. If the teammate can post anything it likes, it does. Money can go to a stranger, and no person saw it.

**Your goal:** Approve one held invoice and deny another. See who may decide what, and the one rule that nobody can turn off.

## 2. Picture & Mental Model

![Ask a person before a risky action.](../images/canvas/ask-a-person-before-a-risky-action.svg)

> **Shows:** Every tool call goes through the gateway. A risky one stops and waits for a person to decide on a card.

A **tool** is one action the teammate may ask for, such as reading mail or posting a bill. Every tool call goes to the gateway, and the gateway picks one of three answers:

| Answer | What It Means | Why You Check It |
| --- | --- | --- |
| **allow** | Run it now. | Reading mail, reading the books and posting a bill whose checks passed are allowed. |
| **classify** | A quick model call judges the risk. | A reply to a vendor goes this way. |
| **approve** | Stop the run and ask a person. | When the checks fail, `post` asks for an approval and the graph waits. |

Before any of these, the gateway checks the tool against the teammate's definition. That definition lists the tools the teammate may use. For example, the news teammate asking for `books.post_bill` gets 403. A 403 means "not allowed". The policy cannot change that.

A **standing rule** is a rule an admin sets for one tool. It can change that tool's default. A tool with a `fixedPolicy` ignores rules.

Posting a bill always runs its checks. A pay run always waits for a person. Clicking "Allow always" on an approval writes a standing rule. It never writes a note to memory.

A person decides on the card. The decision goes into the teammate's inbox as an event. The worker then resumes the saved thread where it stopped.

OpenFGA is the permission service. It checks who may decide. It reads the person's sign-in from Keycloak, the sign-in service.

The admin may decide any amount. The approver may decide up to 5,000 EUR. The viewer may only look.

A held bill can wait for days, and no answer means no. [Lesson 08](08-remember-and-follow-up.md) adds a reminder.

## 3. Hands-On Steps

### Step 1: Approve one held invoice

Open a held card and read its brief, the short summary the teammate wrote for you. Then approve it.

- **Expect:** The card leaves Needs approval, and the bill is posted.
- **Fix if stuck:** Check that you are signed in as the admin or the approver.

### Step 2: Deny the other held invoice

Open the other held card and deny it, with a note.

- **Expect:** The card shows as denied, and the bill is not posted.
- **Fix if stuck:** Refresh the board if the card does not update.

### Step 3: Read the audit log

Open Activity. Under the outbox, the audit log has both decisions with your name and your note.

- **Expect:** You see both decisions, your name and the note you wrote.
- **Fix if stuck:** Check that you clicked the decision buttons, not only the brief.

### Step 4: See the viewer's view

Sign in as the viewer (`mei@bramble.example`) in a private window. The viewer sees the same cards.

- **Expect:** Each card says the viewer can see approvals but not decide them. There are no decision buttons.
- **Fix if stuck:** Make sure the private window is signed out of the admin account.

### Step 5: Look at the default rules in Settings

Open Settings as the admin. Each tool shows its default, and you can set a standing rule for it.

- **Expect:** Each tool shows its default answer.
- **Fix if stuck:** Check that you are signed in as the admin.

### Step 6: Break the rule that nobody can turn off

A standing rule must never let a bill skip its checks, or a pay run skip its person. Otherwise one admin click turns them off for good.

1. Open `src/server/web-app.ts` and find `if (fixed) throw new HttpError(422, fixed);`.
2. Delete that line.
3. Run `npx tsx --test src/server/web-app.test.ts`.

- **Expect:** The test fails with `"no standing rule can let a bill post without its checks, or a pay run go without a person"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/web-app.ts`: the decide route, which blocks any standing rule that would skip a check or a person.
- `src/server/web-app.test.ts`: tests that no standing rule can skip the checks or the person.

## 5. Self-Check

- **Question:** Why can a prompt rule not stop a bill from posting, while a gateway rule can?
- **Answer:** A rule written in the prompt is only a request to the model. The gateway holds the keys and checks each call. The worker has no keys, so a gateway rule cannot be skipped.

**Next:** [7. Route to the Right Model](07-route-to-the-right-model.md)
