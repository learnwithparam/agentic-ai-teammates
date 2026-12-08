# Read an Invoice with a Graph You Can Trace

## 1. Hook & Goal

**The problem:** Say the whole job is one long prompt, the text you send to a model. The answer is wrong, and you cannot tell which part failed. A file can also say "pay now" and be obeyed.

**Your goal:** Follow one invoice through its steps. Then find the same run in Langfuse as one trace.

## 2. Picture & Mental Model

![Split the job into fixed steps.](../images/canvas/split-the-job-into-fixed-steps.svg)

> **Shows:** The invoice job split into fixed steps. Each step is a node that runs in order.

The fix is a **graph**: fixed steps that run in order. Each step is a **node**. Plain code does the simple steps, such as fetching the file and looking up the vendor. A model only does the steps that need reading, so each model call stays small.

| Node | What It Shows | Why You Check It |
| --- | --- | --- |
| `screen` | A model call that looks for hidden instructions in the invoice | Shows if a file tried to give orders |
| `extract` | Fills an `Invoice` from the PDF text, with a model call | Shows if the fields were read right |
| `post` | Posts the bill, or asks for an approval | Shows what happened to the money |

The invoice teammate is a LangGraph graph in `src/server/teammates/invoice/graph.ts`. LangGraph is the tool that runs the steps. Each invoice is its own **thread**, which is one invoice's running record. Postgres saves the thread after every node. So a run can stop and pick up again days later.

The nodes run in this order:

1. `fetch` gets the mail or file through the gateway.
2. `screen` looks for hidden instructions.
3. `extract` reads the PDF and fills the invoice fields.
4. `lookup` gets the vendor, purchase order and past bills from QuirkBooks.
5. `checks` runs the plain checks from [Check every invoice before it posts](05-check-before-you-post.md).
6. `recall`, `investigate` and `write_brief` run only when a check fails. They read memory, look around, and write a brief for a person.
7. `post` posts the bill or asks for an approval.
8. `notify` replies to the vendor through the outbox.

A **trace** is the record of one run in Langfuse. It shows which node broke and what each model call cost. A new kind of document needs new steps. A file that gives orders is set aside for a person, and nothing in it is posted.

The worker and the gateway are separate processes. The worker starts a trace for the run. It sends the trace label with each call, in a `traceparent` header. A header is a label on a web request.

The gateway reads that label, so its model calls land inside the run's trace. Without the label, each call would start a new, separate trace.

## 3. Hands-On Steps

### Step 1: Send an invoice through the graph

```bash
npm run invoices:send -- 03-harbor-rent
```

- **Expect:** The card moves through Inbox, Working and Done on the board.
- **Fix if stuck:** Check that the worker and the gateway are running in their terminals.

### Step 2: Open the card

Open the card to see each node in the drawer.

- **Expect:** The drawer lists the nodes the run went through, in order.
- **Fix if stuck:** Click the card again if the drawer does not open.

### Step 3: Find the run in Langfuse

Sign in to Langfuse at http://localhost:3100 as `admin@bramble.example`. Its password is `LANGFUSE_INIT_USER_PASSWORD` in `langfuse/.env`. Then open Langfuse at http://localhost:3100 and pick the newest trace.

- **Expect:** The trace holds the run, each model call with its tokens and cost, and each tool call. All of them sit under one root, the top item of the trace.
- **Fix if stuck:** Check that Langfuse is running with `npm run langfuse:up`.

### Step 4: Break the trace link on purpose

Middleware is code that runs on each web request before the handler does its work. This middleware joins the gateway's calls to the run.

1. Open `src/server/gateway-app.ts` and find the line with `propagation.extract(ROOT_CONTEXT, request.headers)`.
2. Delete that `app.use(...)` line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`.

- **Expect:** The test fails with `"a model call made by the gateway joins the trace of the run that asked for it"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/teammates/invoice/graph.ts`: the invoice graph, with its nodes in order.
- `src/server/gateway-app.ts`: reads the trace label, so each model call joins its run.

## 5. Self-Check

- **Question:** Why does the trace show which node broke, not just that the answer was wrong?
- **Answer:** The run is split into fixed nodes, and each node is recorded in the trace with its own cost and result. So you can see the exact node that failed.

**Next:** [5. Check Before You Post](05-check-before-you-post.md)
