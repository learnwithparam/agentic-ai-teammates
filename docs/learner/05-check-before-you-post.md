# Check every invoice before it posts

## Why

**What breaks.** A model reads a bill and posts it. The vendor's bank account has changed, and nobody looks. The money is now due to go to a stranger.

**The piece we add.** One function in plain code. It compares the bill with the books. It returns a list of reasons to hold it. For example, a changed bank is one reason. No model takes part.

**Why this piece.** A model can be wrong about sums and bank numbers, and code is not. The worker runs the checks, and the gateway runs them again before it posts. The gateway is the one program that holds the app keys.

**What it costs.** Code only catches what you wrote a rule for. A new kind of fraud needs a new rule.

## Goal

A clean invoice posts with no click, and each kind of bad invoice waits with its reason.

## Starting point

The stack is running. You have seen one invoice go through in [Read an invoice with a graph you can trace](04-read-an-invoice.md).

## How it works

<!-- canvas -->
![Check the facts with plain code.](../images/canvas/check-the-facts-with-plain-code.svg)

> **Shows:** plain code compares the sums, the bank account and repeat bills.

Step through [Check the facts with plain code](https://canvas.learnwithparam.com/case.html#teammates/12) one part at a time.
<!-- /canvas -->

`checkInvoice` in `src/server/checks.ts` is a plain function.
It takes the extracted invoice and the facts QuirkBooks holds. It returns a list of reasons. A reason is a short code for one problem.

A purchase order (PO) is the order a company sent to the vendor before the vendor billed. The reasons are:

- `arithmetic`: the lines and tax do not add up to the total.
- `unknown_vendor`: QuirkBooks has no vendor with this name or email.
- `sender_unknown`: the mail did not come from the vendor's address.
- `bank_changed`: the bank account is not the one on file.
- `duplicate`: this vendor already has a bill with this number.
- `po_missing`: the vendor needs a PO, and the invoice names none.
- `po_mismatch`: the PO is closed or belongs to another vendor.
- `po_over_tolerance`: the total is more than 5 percent over the PO.
- `currency`: the invoice is not in the currency of the books or the vendor.
- `over_limit`: the total is above what may post without a person.

If there are no reasons, the graph goes straight to `post`.
The gateway runs the checks again just before it posts. So a confused run still cannot post a bad bill.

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

## Run it

Send a clean invoice and two bad ones:

```bash
npm run invoices:send -- 01-northwind-paper
npm run invoices:send -- 07-kestrel-new-bank
npm run invoices:send -- 11-lumen-over-po
```

Expect: the clean invoice lands in Done, and its bill is in QuirkBooks. The other two wait in Needs approval, each with its reason on the card.

![The board with posted and held invoices](../images/board.png)

> **Shows:** the board with posted and held invoices.

## Break it

The purchase order allows 5 percent over. One cent more must not pass.

1. Open `src/server/checks.ts` and find the `po_over_tolerance` line.
2. Change `po.amount * (1 + rules.poTolerance)` to `po.amount + rules.poTolerance`. Now the allowance is 5 cents, not 5 percent.
3. Run `npx tsx --test src/server/checks.test.ts`. This test in `src/server/checks.test.ts` fails:

   ```text
   "five percent over the purchase order still passes, a cent more does not"
   ```

4. Put it back. It passes.

## What you have now

- Ten reasons to hold an invoice, each one plain code with its own test.
- Clean invoices that post themselves.
- A second check in the gateway, right before the money moves.
