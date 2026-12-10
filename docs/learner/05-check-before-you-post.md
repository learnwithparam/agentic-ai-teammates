# Check Every Invoice Before It Posts

## 1. Hook & Goal

**The problem:** A model reads a bill and posts it. The vendor's bank account has changed, and nobody looks. Now the money is going to a stranger.

**Your goal:** See a clean invoice post with no button press. See each kind of bad invoice wait, with the reason written on its card.

## 2. Picture & Mental Model

<!-- canvas -->
![Check the facts with plain code.](../images/canvas/check-the-facts-with-plain-code.svg)

> **Shows:** Plain code compares the invoice with the facts in QuirkBooks. This happens before anything is posted.

Step through [Check the facts with plain code](https://canvas.learnwithparam.com/case.html#teammates/12) one part at a time.
<!-- /canvas -->

The fix is one function written in plain code. It compares the invoice with the books. Then it returns a list of reasons to hold the invoice. No model takes part in this step.

A model can be wrong about sums and bank numbers. Code is not.

A **reason** is a short code for one problem. A **purchase order** (PO) is an order. A company sends it to the vendor before the vendor bills.

| Reason | What It Means | Why You Check It |
| --- | --- | --- |
| `bank_changed` | The bank account is not the one on file. | This is the stranger-payment problem from the start. |
| `po_over_tolerance` | The total is more than 5 percent over the PO. | Shows if an invoice grew after the order. |
| `over_limit` | The total is above what may post without a person. | Shows that a person must approve big bills. |

The full list of reasons is in `checkInvoice`, in `src/server/checks.ts`. The function takes the invoice and the facts from QuirkBooks.

For example, the `po_missing` reason means the vendor needs a PO. The invoice names none. The other reasons are these.

- `arithmetic`: the lines and the tax do not add up to the total.
- `unknown_vendor`: QuirkBooks has no vendor with this name or email.
- `sender_unknown`: the mail did not come from the vendor's address.
- `duplicate`: this vendor already has a bill with this number.
- `po_missing`: the vendor needs a PO, and the invoice names none.
- `po_mismatch`: the PO is closed, or it belongs to another vendor.
- `currency`: the invoice is not in the currency of the books or the vendor.

If there are no reasons, the graph goes straight to `post`.

The worker runs these checks. The gateway runs them again just before it posts. The gateway is the one program that holds the app keys. So even a confused run cannot post a bad bill.

Code only catches what someone wrote a rule for. A new kind of fraud needs a new rule.

This diagram shows a clean invoice that posts, and a held invoice that waits for a person.

```mermaid
sequenceDiagram
  participant Graph as invoice graph
  participant Books as QuirkBooks
  participant Checks as checks.ts
  participant Gateway
  Graph->>Books: vendor, purchase order, past bills
  Graph->>Checks: invoice plus those facts
  alt no reasons
    Checks-->>Graph: none
    Graph->>Gateway: post the bill
    Gateway->>Checks: check again
    Gateway->>Books: POST /bills with an Idempotency-Key
  else one or more reasons
    Checks-->>Graph: bank_changed
    Graph-->>Graph: held: investigate, write a brief, wait for a person
  end
```

## 3. Hands-On Steps

### Step 1: Send one clean invoice and two bad ones

```bash
npm run invoices:send -- 01-northwind-paper
npm run invoices:send -- 07-kestrel-new-bank
npm run invoices:send -- 11-lumen-over-po
```

Expect: The clean invoice reaches Done. Its bill is in QuirkBooks. The other two wait in Needs approval. Each one shows its reason on its card.
- **Fix if stuck:** Check that the worker and the gateway are running in their terminals.

### Step 2: Read the reasons on the cards

Open each card in Needs approval.

![The board with posted invoices and held invoices.](../images/board.png)

> **Shows:** The board with posted invoices and held invoices.

- **Expect:** Each card names its reason, such as `bank_changed` or `po_over_tolerance`.
- **Fix if stuck:** Click the card again if the reason does not show.

### Step 3: Break it: it: 5 percent rule

The purchase order allows 5 percent over. One cent more must not pass. You will change the rule, then watch the test catch it.

1. Open `src/server/checks.ts` and find the `po_over_tolerance` line.
2. Change `po.amount * (1 + rules.poTolerance)` to `po.amount + rules.poTolerance`. Now the allowance is 5 cents, not 5 percent.
3. Run `npx tsx --test src/server/checks.test.ts`.

- **Expect:** The test fails.

Its title is "five percent over the purchase order still passes, a cent more does not".

- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/checks.ts`: the plain function that returns the list of reasons to hold an invoice.
- `src/server/checks.test.ts`: tests each reason, including the 5 percent rule.

## 5. Self-Check

- **Question:** Why does the gateway run the checks again just before posting?
- **Answer:** The worker's run can be confused or wrong. The gateway holds the app keys. So it makes sure no bad bill is posted, even if the worker made a mistake.

**Next:** [6. Ask Before Acting](06-ask-before-acting.md)
