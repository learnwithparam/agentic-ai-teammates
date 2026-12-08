# Meet the apps your teammates work in

## 1. Hook & Goal

**The problem:** A teammate tested on a fake inbox looks fine. Against a real app, an answer can be lost and the same bill sent twice. You would know only when the books show two bills for one invoice.

**Your goal:** You send a real invoice by mail and see it land in LMail. You also see QuirkBooks keep one bill when a request comes twice.

**Before you start:** The stack from [Start the stack](00-start-the-stack.md) is running. You are signed in as the admin.

## 2. Picture & Mental Model

<!-- canvas -->
![Connect the agent to real apps.](../images/canvas/connect-the-agent-to-real-apps.svg)

> **Shows:** the work apps the agent connects to. They are real company programs that the agent reads and writes.

Step through [Connect the agent to real apps](https://canvas.learnwithparam.com/case.html#teammates/8) one part at a time.
<!-- /canvas -->

- **LMail** (port 8801) takes real mail by SMTP on port 2525. When mail arrives in a watched mailbox, it sends a signed notice to Mission Control. The notice looks like Gmail's. It holds only the mailbox and a history number, which counts how far the mailbox has been read. The signature lets the receiver check who sent it.
- **LDrive** (port 8802) keeps folders in MinIO. A new file in a watched folder sends a notice shaped like Google Drive's.
- **QuirkBooks** (port 8803) keeps vendors, purchase orders and bills. A purchase order is an order a company sends to a vendor before the vendor bills it. QuirkBooks also keeps a double-entry journal, where each entry has two sides so the books always balance. Every write lands in its audit log. An audit log is the record of who changed what.

Mission Control is the board where people see the teammates' work. It reaches the three apps only through their APIs. It uses the keys that `npm run setup` wrote.

A network can drop an answer after the work is done. So a careful client sends the request again.
A retry is safe only when the server knows it already did the work.

QuirkBooks takes an `Idempotency-Key` on every bill. That key is a label the client sends with each request.
QuirkBooks locks on that label. It looks for an earlier answer and returns it instead of posting twice.
The same key with a different bill is refused.

The diagram shows a normal retry, and then a refusal.

```mermaid
sequenceDiagram
  participant Gateway
  participant Books as QuirkBooks
  participant DB as QuirkBooks Postgres
  Gateway->>Books: POST /bills, Idempotency-Key k1
  Books->>DB: lock k1, no earlier answer, insert bill
  Books-->>Gateway: 201, bill b1
  Gateway->>Books: POST /bills again, Idempotency-Key k1
  Books->>DB: lock k1, earlier answer found
  Books-->>Gateway: 201, the same bill b1
  Gateway->>Books: POST /bills, k1, a different amount
  Books-->>Gateway: 422, refused: this key was used for a different bill
```

| App | What it holds | Why you check it |
|---|---|---|
| LMail | Mail and PDFs | Vendors' bills arrive here |
| LDrive | Files | The cases sit here as files |
| QuirkBooks | The books | It must keep one bill for one invoice |
| Label | A key sent with each post | A repeat finds the first answer |

**The piece we add.** Three real apps. LMail holds the mail, LDrive holds the files and QuirkBooks holds the books. Each has its own database, sign-in and API. An API is the set of web addresses a program calls to read or change data.

**Why this piece.** The teammate meets the same sign-in, limits and failures that real apps have. It labels each bill it sends, so a repeat with the same label finds the first answer. For example, a resent bill is not entered twice.

**What it costs.** You now run more programs, and each needs its own settings and keys. Setup writes those for you.

## 3. Hands-On Steps

### Step 1: Send one clean invoice

Send one clean invoice by mail:

```bash
npm run invoices:send -- 01-northwind-paper
```

Expect: the command ends without an error.

**Fix if stuck:** If the command fails, check that LMail answers at http://localhost:8801.

### Step 2: Open the three apps

Open LMail at http://localhost:8801 and pick the company's accounts payable mailbox (`ap@bramble.example`). This is the mailbox where vendors' bills arrive. The invoice is there with its PDF.

![LMail with an invoice and its PDF](../images/lmail.png)

> **Shows:** LMail with an invoice and its PDF.

Open LDrive at http://localhost:8802. Its Invoices folder holds the cases sent as files.

![LDrive's Invoices folder](../images/ldrive.png)

> **Shows:** LDrive's Invoices folder.

Open QuirkBooks at http://localhost:8803. The Bills tab shows every bill and who posted it.

![QuirkBooks bills](../images/quirkbooks.png)

> **Shows:** QuirkBooks bills.

Expect: LMail shows the invoice with its PDF, LDrive lists the case files, and QuirkBooks lists its bills.

**Fix if stuck:** If a page does not open, start that app again. Use `npm run lmail`, `npm run ldrive` or `npm run quirkbooks`.

### Step 3: Break it and watch the test fail

Two workers can retry the same post at the same moment. A worker is a process that runs the teammates' jobs.
Without the lock, both see no earlier answer. Then both insert a bill.

1. Open `apps/quirkbooks/store.ts` and find `postBill`.
2. Delete the line with `pg_advisory_xact_lock`. That line takes the lock.
3. Run `npx tsx --test apps/quirkbooks/store.test.ts`. This test in `apps/quirkbooks/store.test.ts` fails:

   ```text
   "two posts with the same key at once still make one bill"
   ```

4. Put the line back. It passes again.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `apps/quirkbooks/store.ts` is the file you change in the last step.
- `apps/quirkbooks/store.test.ts` holds the test that fails.

**What you have now:**

- Real mail in and real files in. Real books, each behind its own API.
- A bill post that is safe to retry, even two at once.

## 5. Self-Check

**Question:** Why does QuirkBooks keep one bill when a request comes twice?

**Answer:** Each post carries a label. A repeat with the same label finds the first answer. A lock also stops two workers from adding a bill at the same moment.

**Next:** [Catch every event in a durable inbox](02-catch-every-event.md).
