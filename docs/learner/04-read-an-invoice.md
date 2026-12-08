# Read an invoice with a graph you can trace

## 1. Hook & Goal

**The problem:** When an invoice goes wrong, the answer alone does not say which step failed. The card shows a result, and no log lines up with the model calls behind it. You need one trace for each run to see every step.

**Your goal:** You follow one invoice through the graph. Then you find the same run in Langfuse as one trace.

**Before you start:** The stack and Langfuse are running. You can sign in to Langfuse at http://localhost:3100 as `admin@bramble.example`. Its password is `LANGFUSE_INIT_USER_PASSWORD` in `langfuse/.env`.

## 2. Picture & Mental Model

<!-- canvas -->
![Split the job into fixed steps.](../images/canvas/split-the-job-into-fixed-steps.svg)

> **Shows:** one invoice job split into four steps. A teammate reads it and looks it up. Another checks it and enters it.

Step through [Split the job into fixed steps](https://canvas.learnwithparam.com/case.html#teammates/11) one part at a time.
<!-- /canvas -->

The invoice teammate is a LangGraph graph in `src/server/teammates/invoice/graph.ts`.
Each invoice is its own thread, which is one invoice's running record. Postgres saves the thread after every node. So a run can stop and pick up again days later.

Each row in this table is one node, in the order it runs:

| Node | What it does |
| --- | --- |
| `fetch` | Gets the mail or file through the gateway. |
| `screen` | A model call that looks for instructions hidden in the invoice. |
| `extract` | Reads the PDF text and fills an `Invoice` with a model call. |
| `lookup` | Gets the vendor, purchase order and past bills from QuirkBooks. |
| `checks` | The plain checks from [Check every invoice before it posts](05-check-before-you-post.md). |
| `recall`, `investigate`, `write_brief` | Only when a check fails: read memory, look around, write a brief for a person. |
| `post` | Posts the bill, or asks for an approval. |
| `notify` | Replies to the vendor through the outbox. |

The worker and the gateway are separate processes.
The worker starts a trace for the run. It sends the trace along with each call, in a `traceparent` header. A header is a label on a web request.

The gateway reads that header. So its model calls land inside the run's trace. They do not start new, separate traces.

```mermaid
sequenceDiagram
  participant Worker
  participant Gateway
  participant Model as OpenRouter
  participant Langfuse
  Worker->>Gateway: screen, with traceparent of run r1
  Gateway->>Model: the screen call
  Model-->>Gateway: safe
  Gateway->>Langfuse: span under r1
  Worker->>Gateway: extract, with traceparent of r1
  Gateway->>Model: the extract call
  alt the answer fits the Invoice shape
    Model-->>Gateway: invoice fields
  else it does not
    Model-->>Gateway: schema failure, the router asks the deeper look
  end
  Gateway->>Langfuse: span under r1
  Note over Worker,Langfuse: without the header, each gateway call is a lone trace with no run
```

| Piece | What it does | Why you check it |
|---|---|---|
| Graph | Fixed steps in code, with small model calls | You can trace each step |
| Thread | One for each invoice, saved after every node | A run carries on after a pause |
| Trace | One for each run, across two processes | You see each call under one root |
| Middleware | Joins the gateway's calls to the run | Without it the trace splits in two |

**The piece we add.** A graph: fixed steps that run in order. Each step is a node. Plain code fetches the file and looks up the vendor. A model screens the file for hidden orders and reads out its fields.

**Why this piece.** Each model call stays small. The state is saved after every node, and a trace records each node with its cost. A trace is the record of one run. For example, it shows which node broke and what it cost.

**What it costs.** A new kind of document needs new steps. A file that gives orders is set aside for a person, and nothing in it is posted.

## 3. Hands-On Steps

### Step 1: Send an invoice and open its card

```bash
npm run invoices:send -- 03-harbor-rent
```

Expect: the card moves through Inbox, Working and Done on the board.

Open the card to see each node in the drawer.

![The run drawer](../images/mc-run.png)

> **Shows:** the run drawer.

**Fix if stuck:** If the card does not move, check that the worker and the gateway are running.

### Step 2: Find the trace in Langfuse

Then open Langfuse at http://localhost:3100 and pick the newest trace.
It holds the run. It holds each model call, with its tokens and cost. It also holds each tool call. All of them sit under one root, which is the top item of the trace.

Expect: the newest trace holds the run. It lists each model call with its cost and each tool call under one root.

**Fix if stuck:** If Langfuse asks you to sign in, use the login from `langfuse/.env`.

### Step 3: Break it and watch the test fail

One line of middleware joins the gateway's calls to the run. Middleware is code that runs on each web request before the handler does its work.

1. Open `src/server/gateway-app.ts` and find the line with `propagation.extract(ROOT_CONTEXT, request.headers)`.
2. Delete that `app.use(...)` line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`. This test in `src/server/gateway-app.test.ts` fails:

   ```text
   "a model call made by the gateway joins the trace of the run that asked for it"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/gateway-app.ts` is the file you change in the last step.
- `src/server/gateway-app.test.ts` holds the test that fails.

**What you have now:**

- A graph with fixed steps in code and small model calls.
- A thread per invoice, saved after every node.
- One trace per run, across two processes.

## 5. Self-Check

**Question:** What does one trace for each run hold?

**Answer:** Every model call with its tokens and cost. Every tool call too. All sit under one root. One line of middleware joins the two processes.

**Next:** [Check every invoice before it posts](05-check-before-you-post.md).
