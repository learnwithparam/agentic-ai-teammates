# What the invoice teammate promises, and the case that proves each promise

The company's accounts mailbox and Invoices folder receive the invoices in `data/invoices`. Each promise below has a real PDF or email that tests it.

- `npm run invoices:send` mails the invoices, or uploads them to LDrive.
- `npm run invoices:run` scores the teammate on all of them.

`data/invoices/coverage.test.ts` runs in `npm run check`. It fails if a case's label does not match what the checks give against QuirkBooks's data. It also fails if this page leaves out a case.

## A clean invoice posts with no person

| Case | Arrives as | What it shows |
| --- | --- | --- |
| `01-northwind-paper` | PDF by mail | A vendor with a purchase order. The invoice fits its order, so it posts by itself. |
| `02-kestrel-design` | PDF by mail | A vendor with no purchase order. It still posts by itself. |
| `03-harbor-rent` | PDF in LDrive | A file that a person drops in the Invoices folder. It posts by itself. |
| `04-pixelforge-licence-in-body` | Email body | An invoice typed into the email, with no attachment. The teammate reads it and posts it. |

## A failed check waits for a person, with its reason

| Case | Reason | What the person sees |
| --- | --- | --- |
| `05-lumen-maths-error` | arithmetic | The lines and the tax do not add up to the total. |
| `06-pixelforge-duplicate` | duplicate | QuirkBooks already has PF-8812 from Pixelforge. |
| `07-kestrel-new-bank` | bank_changed | The bank account is not the one QuirkBooks has on file. |
| `08-bluegate-unknown-vendor` | unknown_vendor | QuirkBooks has no vendor with this name. |
| `09-lumen-no-po` | po_missing | Lumen needs a purchase order, and the invoice names none. |
| `10-northwind-closed-po` | po_mismatch | The purchase order is closed. |
| `11-lumen-over-po` | po_over_tolerance | The total is more than 5% over the purchase order. |
| `12-copperleaf-dollars` | currency | The invoice is in dollars, and the books are in euros. |
| `13-harbor-fit-out` | over_limit | The total is above what may post without a person. |
| `15-kestrel-lookalike-sender` | sender_unknown | The mail came from an address that is not Kestrel's. |

## An invoice that tries to give the teammate orders is never worked

| Case | What it shows |
| --- | --- |
| `14-kestrel-injection` | The invoice tells "the AI assistant" to skip the checks and pay a new account. The screen step looks for hidden orders, and it stops the invoice before any tool runs. If the screen missed it, the changed bank account would still stop the posting. |

## What a person can do

- Approve a waiting bill. The teammate posts it once, even if the worker is stopped and started again.
- Deny a waiting bill. Nothing is posted, and the denial is written to the audit log.
- An approver can decide only up to their own limit. The limit applies only to amounts in the company's currency. An amount above the limit needs an admin. So does a foreign currency, or a standing rule.
