# Read an Invoice with Steps You Can Follow

## 1. Hook & Goal

**The problem:** Say the whole job is one long prompt. A prompt is the text you send to an AI model. The answer is wrong. You cannot tell which part failed. A file can also say "pay now", and the model can obey it.

**Your goal:** Follow one invoice through its steps. Then find the same run in Langfuse, as one trace.

## 2. Picture & Mental Model

<!-- canvas -->
![Split the job into fixed steps.](../images/canvas/split-the-job-into-fixed-steps.svg)

> **Shows:** The invoice job is split into fixed steps. Each step is a node, and the nodes run in order.

Step through [Split the job into fixed steps](https://canvas.learnwithparam.com/case.html#teammates/11) one part at a time.
<!-- /canvas -->

The fix is a **graph**. A graph is a set of steps that run in a fixed order. Each step is called a **node**.

Plain code does the simple steps. For example, it fetches the file. A model does only the steps that need reading. So each model call stays small, and you can see each step.

| Node | What It Shows | Why You Check It |
| --- | --- | --- |
| `screen` | A model call that looks for hidden instructions in the invoice. | Shows if a file tried to give orders. |
| `extract` | A model call that fills in the invoice fields from the PDF text. | Shows if the fields were read correctly. |
| `post` | Posts the bill, or asks a person to approve it. | Shows what happened to the money. |

The invoice teammate is a LangGraph graph. LangGraph is the tool that runs the steps. The code is in `src/server/teammates/invoice/graph.ts`.

Each invoice has its own **thread**. A thread is one invoice's running record. Postgres saves the thread after every node. So a run can stop and start again days later.

The nodes run in this order.

1. `fetch` gets the mail or file through the gateway.
2. `screen` looks for hidden instructions.
3. `extract` reads the PDF and fills in the invoice fields.
4. `lookup` gets the vendor, the purchase order and the past bills from QuirkBooks.
5. `checks` runs the plain checks from [Check every invoice before it posts](05-check-before-you-post.md).
6. `recall`, `investigate` and `write_brief` run only when a check fails. They read memory and look around. They write a short brief for a person.
7. `post` posts the bill, or asks for an approval.
8. `notify` replies to the vendor through the outbox.

A **trace** is the record of one run. Langfuse keeps it. A trace shows which node broke, and what each model call cost.

A new kind of document needs new steps. A file that gives orders is set aside for a person. Nothing in that file is posted.

The worker and the gateway are two separate programs. The worker starts a trace for the run. It sends a trace label with each call. The label is in a `traceparent` header. A header is extra information that is sent with a web request.

The gateway reads that label. So its model calls land inside the run's trace. Without the label, each call starts a new trace. That trace is separate.

This diagram shows one invoice run. A failed check on the quick model steps up to the deeper look.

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

## 3. Hands-On Steps

### Step 1: Send an invoice through the graph

```bash
npm run invoices:send -- 03-harbor-rent
```

Expect: The card moves through Inbox, Working and Done on the board.
- **Fix if stuck:** Check that the worker and the gateway are running in their terminals.

### Step 2: Open the card

Open the card to see each node in the drawer.

![The run drawer for one invoice. The nodes run in order.](../images/mc-run.png)

> **Shows:** The run drawer for one invoice. The nodes run in order.

- **Expect:** The drawer lists the nodes the run went through, in order.
- **Fix if stuck:** Click the card again if the drawer does not open.

### Step 3: Find the run in Langfuse

Sign in to Langfuse at http://localhost:3100 as `admin@bramble.example`. The password is `LANGFUSE_INIT_USER_PASSWORD` in `langfuse/.env`.

Then open Langfuse at http://localhost:3100. Pick the newest trace.

- **Expect:** The trace holds the run. It shows each model call with its tokens and cost. It also shows each tool call. All of them sit under one root, the top item of the trace.
- **Fix if stuck:** Check that Langfuse is running. Start it with `npm run langfuse:up`.

### Step 4: Break it: it: trace link

Middleware is code that runs on each web request before the main code runs. This middleware joins the gateway's calls to the run. You will remove it, then watch the test catch it.

1. Open `src/server/gateway-app.ts` and find `propagation.extract(ROOT_CONTEXT, request.headers)`.
2. Delete that `app.use(...)` line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`.

- **Expect:** The test fails with the title below.

"a model call made by the gateway joins the trace of the run that asked for it"

- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/teammates/invoice/graph.ts`: the invoice graph, with its nodes in order.
- `src/server/gateway-app.ts`: reads the trace label, so each model call joins its run.

## 5. Self-Check

- **Question:** Why does the trace show which node broke, and not just that the answer was wrong?
- **Answer:** The run is split into fixed nodes. Each node is recorded in the trace with its own cost and result. So you can see the exact node that failed.

**Next:** [5. Check Before You Post](05-check-before-you-post.md)
