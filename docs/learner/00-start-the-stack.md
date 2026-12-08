# Start the Stack

## 1. Hook & Goal

**The problem:** You cannot meet the teammates until the stack runs. The stack is the set of programs and services that the teammates use. Each part must start first. If one part is missing, the teammates have nowhere to read, store or send their work.

**Your goal:** Start every part of the stack. Check that each part answers. Then learn what each part does.

## 2. Picture & Mental Model

![Start the parts of the system.](../images/canvas/start-the-parts-of-the-system.svg)

> **Shows:** The parts that start first, and how the teammates use them.

A **teammate** is a program that does a job, like reading invoices. A teammate needs a few helpers to work. These helpers are the stack.

| Part | What It Does | Why You Check It |
| --- | --- | --- |
| **Postgres** | Stores the data in a database. | Its health check fails if it is down. A `503` means it is down. |
| **Keycloak** | Handles sign-in. | If it starts slowly, the apps wait and try again. |
| **Settings check** (`src/server/env.ts`) | Reads every setting when a program starts. | A missing or empty setting stops the program at once. |

**Settings** are values a program needs, such as a key or a password. They live in a file called `.env`. A **key** is a secret code that lets a program use a paid service.

OpenFGA decides who may do what. MinIO stores files, the same way Amazon S3 does.

Setup creates one company, `Bramble Studio`, and three people:

- an admin, `ada@bramble.example`
- an approver, `ravi@bramble.example`
- a viewer, `mei@bramble.example`

Each program checks its settings as it starts. It calls `requireSettings` with every name it needs. If one setting is missing or empty, the program stops. It shows the full list of missing settings, and where to get each one.

## 3. Hands-On Steps

### Step 1: Set up the stack

Run these two commands:

```bash
npm install
npm run setup
```

- **Expect:** Both commands end without an error, and a file named `.env` now exists.
- **Fix if stuck:** Read the error message. You need Node 22.18 or newer, and Docker must be running.

### Step 2: Add your key and start Langfuse

Add your OpenRouter key to `.env` as `OPENROUTER_API_KEY`. OpenRouter is the service that runs the AI models. You get the key from it.

Langfuse is a tool that records every run, so you can read what happened. Start it:

```bash
npm run langfuse:up
```

- **Expect:** The command returns when the Langfuse containers are healthy.
- **Fix if stuck:** Langfuse runs in Docker containers, so Docker must be running.

### Step 3: Start the apps and programs

There are eight parts to start. Three are apps that copy real tools. Five are the Mission Control programs that run the teammates.

- **LMail** (port 8801) is the mail app. It takes real mail on port 2525.
- **LDrive** (port 8802) holds shared folders. Drop an invoice into the Invoices folder, and a teammate hears about it.
- **QuirkBooks** (port 8803) is the accounting app. It keeps the company's records: vendors, purchase orders and bills.
- **The gateway** (port 8788) holds every key. Every call to an AI model goes through it. It also keeps track of the spending.
- **The worker** runs a teammate each time something new arrives. It holds no app key.
- **The scheduler** turns timers into new events, so a waiting bill is not forgotten.
- **The dispatcher** sends the messages that teammates write, so a crash never sends a message twice.
- **The web program** (port 8790) is where people and apps connect. It shows the board.

Start each one in its own terminal window:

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

- **Expect:** Each terminal stays open and keeps running until you stop it.
- **Fix if stuck:** Read the message in that terminal. It names the setting or the port that is wrong.

### Step 4: Check that each part answers

Run this command. It asks each port if it is ready:

```bash
for port in 8790 8788 8801 8802 8803; do curl -s -o /dev/null -w "$port %{http_code}\n" localhost:$port/readyz; done
```

- **Expect:** Five lines, and each one ends in `200`.
- **Fix if stuck:** A `503` means Postgres or the file storage is down. The check `/healthz` only shows that the program is running. Read the terminal for that program.

Then open http://localhost:8790 and sign in as `ada@bramble.example`. The password is `SEED_USER_PASSWORD` in `.env`.

If Postgres stops or restarts, the programs keep running. They reconnect when it is back. A program that starts while Postgres is still starting waits up to two minutes.

### Step 5: Run the browser test

```bash
npm run e2e
```

- **Expect:** The test checks three views: the admin's, the approver's and the viewer's.
- **Fix if stuck:** Check that all eight programs from Step 3 are still running.

### Step 6: Break a setting check on purpose

An empty value is as bad as a missing one. With `OPENROUTER_API_KEY=` and nothing after it, the gateway would start. Then it would fail on the first call.

1. Open `src/server/env.ts` and find `if (!value)` in `setting`.
2. Change it to `if (value === undefined)`.
3. Run `npx tsx --test src/server/env.test.ts`.

- **Expect:** The test fails with `"an empty value counts as missing"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

### Step 7: Reset for a demo (optional)

```bash
npm run demo:reset
```

- **Expect:** The command clears the teammates' work, then sends six invoices.
- **Fix if stuck:** This command runs only when `.env` has `DEMO_RESET=yes`.

## 4. Code Pointer

- `src/server/env.ts`: reads each setting when a program starts. It stops the program if a setting is missing.
- `src/server/env.test.ts`: tests that an empty value counts as missing.

## 5. Self-Check

- **Question:** Why does a program stop before it does any work when a key is missing?
- **Answer:** At startup, it checks every setting it needs. If one is missing or empty, it stops and shows the full list, so you fix the gap before any work starts.

**Next:** [1. Meet the Apps](01-meet-the-world.md)
