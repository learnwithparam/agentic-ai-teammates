# Start the Stack

## 1. Hook & Goal

**The problem:** You cannot meet the teammates until the stack runs. Each part must start first, or the teammates have nowhere to read, store or post.

**Your goal:** Run the stack, check that each part answers, and meet the parts your teammates use.

**What we are building.** Three AI teammates for a design studio, Bramble Studio. The invoice teammate reads bills and posts them to QuirkBooks, the accounting app. When a check fails, it waits for a person. The news teammate prepares a morning news page. The payments teammate prepares a pay run for a person to approve.

**What runs.** Three apps stand in for real tools: LMail for mail, LDrive for shared files, and QuirkBooks for accounting. QuirkBooks keeps the company's accounting records: its vendors, purchase orders and bills. Five Mission Control processes run the teammates and show their work on a board. This lesson starts all of them.

**How we verify.** Each part must answer its health check. Then you sign in to the board and run one browser test that checks each person's view.

## 2. Picture & Mental Model

![Start the parts of the system.](../images/canvas/start-the-parts-of-the-system.svg)

> **Shows:** The parts that start first, and how the teammates use them.

Step through [Start the parts of the system](https://canvas.learnwithparam.com/case.html#teammates/7) one part at a time.

| Part | What It Does | Why You Check It |
| --- | --- | --- |
| Postgres | Stores the data | `/readyz` asks it. A `503` means it is down. |
| Keycloak | Handles sign-in | If it is slow to start, each app waits and tries again. |
| `src/server/env.ts` | Reads every setting | A missing or empty value stops the process at once. |

## 3. Hands-On Steps

### Step 1: Set up the stack

Run:

```bash
npm install
npm run setup
```

- **Expect:** Both commands end without an error, and `.env` now exists.
- **Fix if stuck:** Read the error. Setup needs Node 22.18 or newer and Docker running.

Setup also creates one company (`Bramble Studio`) and three people: an admin (`ada@bramble.example`), an approver (`ravi@bramble.example`) and a viewer (`mei@bramble.example`).

### Step 2: Add your key and start Langfuse

Add your OpenRouter key to `.env` as `OPENROUTER_API_KEY`. OpenRouter runs the AI models. You get the key from it.

Then start Langfuse, the tool that records every run:

```bash
npm run langfuse:up
```

- **Expect:** The command returns once the Langfuse containers are healthy.
- **Fix if stuck:** Langfuse runs in Docker containers, so Docker must be running.

### Step 3: Start the apps and processes

There are eight parts to start. Three are apps that stand in for real tools, and five are the Mission Control processes that run the teammates.

- **LMail** (port 8801) is the mail. It takes real mail on port 2525.
- **LDrive** (port 8802) holds shared folders. Drop an invoice into Invoices and a teammate hears about it.
- **QuirkBooks** (port 8803) is the accounting app. It keeps the company's records: vendors, purchase orders and bills.
- **The gateway** (port 8788) holds every key. Every model call goes through it, and it keeps the spend.
- **The worker** runs the teammate on each new inbox event. It holds no app key.
- **The scheduler** turns timers into inbox events, so a waiting bill is not forgotten.
- **The dispatcher** sends what the outbox holds, so a crashed run never sends twice.
- **The web process** (port 8790) is where people and apps arrive. It serves the board.

Start each one in its own terminal:

```bash
npm run lmail
npm run ldrive
npm run quirkbooks
npm run gateway
npm run worker
npm run scheduler
npm run dispatcher
npm run web
```

- **Expect:** Each terminal stays open and runs until you stop it.
- **Fix if stuck:** If Postgres keeps restarting, Docker has too little memory. Stop the other stacks you are not using, or give Docker more memory. If Postgres stops or restarts, the processes keep running and connect again when it is back. A process you start while Postgres is still starting waits up to two minutes for it.

### Step 4: Check that each part answers

```bash
for port in 8790 8788 8801 8802 8803; do curl -s -o /dev/null -w "$port %{http_code}\n" localhost:$port/readyz; done
```

- **Expect:** Five lines, and each one ends in `200`.
- **Fix if stuck:** A `503` means Postgres or storage is down. `/healthz` only says the process is up. Check the terminal for that process.

Open http://localhost:8790 and sign in as `ada@bramble.example`. The password is `SEED_USER_PASSWORD` in `.env`.

### Step 5: Break it on purpose

An empty value is as bad as a missing one. With `OPENROUTER_API_KEY=` and nothing after it, the gateway would start. Then it would fail on the first call.

1. Open `src/server/env.ts` and find `if (!value)` in `setting`.
2. Change it to `if (value === undefined)`.
3. Run `npx tsx --test src/server/env.test.ts`.

- **Expect:** The test fails with `"an empty value counts as missing"`.
- **Fix if stuck:** Put the line back, then run the test again. It passes.

### Step 6: Run the browser test

```bash
npm run e2e
```

- **Expect:** The test checks the admin's view, the approver's view and the viewer's view.
- **Fix if stuck:** Check that all eight processes from Step 3 are still running.

### Step 7: Reset for a demo (optional)

```bash
npm run demo:reset
```

- **Expect:** The command empties the teammates' work and sends six invoices.
- **Fix if stuck:** It runs only when `.env` has `DEMO_RESET=yes`.

## 4. Code Pointer

- `src/server/env.ts`: reads each setting at startup, and stops the process if one is missing or empty.
- `src/server/env.test.ts`: tests that an empty value counts as missing.

## 5. Self-Check

- **Question:** Why does a process stop before it takes any work when a key is missing?
- **Answer:** At startup it calls `requireSettings` with every name it needs. If one is missing or empty, it shows the whole list and where to get each value.

**Next:** [1. Meet the World](01-meet-the-world.md)
