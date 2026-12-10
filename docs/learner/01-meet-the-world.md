# Meet the Apps

## 1. Hook & Goal

**The app:** Three apps stand in for real ones. LMail holds mail. LDrive holds shared files. QuirkBooks keeps the books. Each one runs on its own port.

**The problem:** A teammate that works on a fake inbox looks fine. Real apps are different. They can fail partway through. When that happens, a retry can send the same bill twice. Then the books show two bills for one invoice.

**Your goal:** Send a real invoice by mail. See it arrive in LMail. Then see QuirkBooks keep one bill when the same request arrives twice.

## 2. Picture & Mental Model

<!-- canvas -->
![Connect the agent to real apps.](../images/canvas/connect-the-agent-to-real-apps.svg)


> **Shows:** The teammate calls three apps through their web addresses. Mission Control hears about new mail and new files.
Step through [Connect the agent to real apps](https://canvas.learnwithparam.com/case.html#teammates/8) one part at a time.
<!-- /canvas -->

The teammates do not use fake copies of tools. They use three apps that work like real ones.

| App | What It Keeps | Why You Check It |
| --- | --- | --- |
| **LMail** (port 8801) | Mail. It takes real mail on port 2525. When mail arrives, it sends a signed notice. | A new bill in the mailbox starts the invoice teammate. |
| **LDrive** (port 8802) | Shared folders. | A file in a watched folder also starts a teammate. |
| **QuirkBooks** (port 8803) | Vendors, purchase orders and bills. | This is where a bill is posted. Each change goes in the audit log. |

A **port** is a numbered door on your computer. Each app listens on its own port.

An **API** is the set of web addresses that a program calls to read or change data. Each app has its own database, its own sign-in and its own API.

A **purchase order** is an order that a company sends to a vendor. The vendor bills the company later.

**Mission Control** is the board where people see the teammates' work. It reaches the three apps only through their APIs. It uses the keys that `npm run setup` wrote for it.

A network can drop an answer after the work is done. So a careful program sends the request again. A retry is safe only when the server knows it already did the work.

QuirkBooks makes retries safe with an **Idempotency-Key**. This is a label that the program sends with each bill. QuirkBooks looks for an earlier answer with that label. It returns that answer, so the bill is not posted twice. If the same label comes with a different bill, QuirkBooks refuses it.

This diagram shows a normal retry, then a refusal. Each request goes to QuirkBooks.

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

## 3. Hands-On Steps

### Step 1: Send one clean invoice by mail

Run this command:

```bash
npm run invoices:send -- 01-northwind-paper
```

Expect: The command ends without an error.
- **Fix if stuck:** Check that the stack from the first lesson is still running.

### Step 2: Find the invoice in LMail

Open LMail at http://localhost:8801. Open the accounts payable mailbox, `ap@bramble.example`. Vendors send their bills to this mailbox.

![An invoice in the accounts payable mailbox, with its PDF attached.](../images/lmail.png)

> **Shows:** An invoice in the accounts payable mailbox, with its PDF attached.

- **Expect:** The invoice is there, with its PDF attached.
- **Fix if stuck:** If the mailbox is empty, run the command in Step 1 again.

### Step 3: Check the folder in LDrive

Open LDrive at http://localhost:8802. Open the Invoices folder.

![The Invoices folder in LDrive, holding the invoice files.](../images/ldrive.png)

> **Shows:** The Invoices folder in LDrive, holding the invoice files.

- **Expect:** The folder holds the invoice cases that were sent as files.
- **Fix if stuck:** Check that LDrive is running in its terminal.

### Step 4: Check the bill in QuirkBooks

Open QuirkBooks at http://localhost:8803. Open the Bills tab.

![The Bills tab in QuirkBooks. It lists each bill and who posted it.](../images/quirkbooks.png)

> **Shows:** The Bills tab in QuirkBooks. It lists each bill and who posted it.

- **Expect:** Each bill is listed. The list shows who posted it.
- **Fix if stuck:** Check that QuirkBooks is running in its terminal.

### Step 5: Break it: it: lock

Two workers can try to post the same bill at the same moment. A worker is a program that does a teammate's jobs. The lock stops both from posting. Without the lock, both workers see no earlier answer. Then both add a bill.

For example, one bill sent twice reaches the books as two copies at once.

1. Open `apps/quirkbooks/store.ts` and find `postBill`.
2. Delete the line with `pg_advisory_xact_lock`. That line takes the lock.
3. Run `npx tsx --test apps/quirkbooks/store.test.ts`.

- **Expect:** The test fails: "two posts with the same key at once still make one bill".
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `apps/quirkbooks/store.ts`: looks for an earlier answer with the same label. It holds the lock while it posts a bill.
- `apps/quirkbooks/store.test.ts`: tests that two posts with the same label make one bill.

## 5. Self-Check

- **Question:** Why does QuirkBooks keep only one bill when the same request comes twice?
- **Answer:** Both requests carry the same Idempotency-Key. QuirkBooks finds the first answer for that key, and returns it. So it does not post the bill again.

**Next:** [2. Catch Every Event](02-catch-every-event.md)
