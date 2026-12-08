# Start the stack

## 1. Hook & Goal

**The problem:** A lesson run on a half started stack fails far from the real cause. A page loads blank, or a call times out. Nothing says that Langfuse was never started. Without a check, you cannot tell a broken lesson from a service that is not up.

**Your goal:** Every service and process is up and healthy. You have seen a process refuse to start without a key.

**Before you start:** 

You have cloned this repo. You need Node 22.18 or newer, Docker and an OpenRouter key.
OpenRouter is the service that runs the AI models. You get a key from it.

## 2. Picture & Mental Model

<!-- canvas -->
![Start the parts of the system.](../images/canvas/start-the-parts-of-the-system.svg)

> **Shows:** the parts of the system. The runtime sends jobs to the agent loop. The loop asks, runs a tool and reads the result. Then it repeats.

Step through [Start the parts of the system](https://canvas.learnwithparam.com/case.html#teammates/7) one part at a time.
<!-- /canvas -->

`npm run setup` writes fresh secrets into `.env`. It also starts Postgres and Keycloak. It also starts OpenFGA and MinIO.
Postgres is the database. Keycloak handles sign-in.

OpenFGA decides who may do what. MinIO stores files, as Amazon S3 does.

Setup also creates one company (`Bramble Studio`) and three people. They are an admin (`ada@bramble.example`), an approver (`ravi@bramble.example`) and a viewer (`mei@bramble.example`).

Each process reads its settings through `src/server/env.ts`, and only there.
At startup, it calls `requireSettings` with every name it needs.
If one is missing or empty, the process stops. It shows the whole list and where to get each value.

```mermaid
sequenceDiagram
  participant You
  participant Gateway as gateway process
  participant Env as env.ts
  You->>Gateway: npm run gateway
  Gateway->>Env: requireSettings([OPENROUTER_API_KEY, ...])
  alt every setting has a value
    Env-->>Gateway: ok
    Gateway-->>You: listening on 8788
  else one is missing or empty
    Env-->>Gateway: MissingSettings, with where to get each one
    Gateway-->>You: stops before it takes any work
  end
```

| Piece | What it does | Why you check it |
|---|---|---|
| Postgres and Keycloak | Store data and sign people in | Every app needs both |
| LMail, LDrive and QuirkBooks | The three apps your teammates work in | Teammates need real apps |
| Mission Control | Gateway, worker, scheduler, dispatcher and web | Each one must answer |
| The settings file | One place that reads settings | It refuses to start with a gap |

**The piece we add.** A teammate is a program that does this job. This lesson starts what it runs on. That is the apps, a database and sign-in. It is also a few processes. A process is one running program with its own settings.

**Why this piece.** Each process checks its settings as it starts. For example, a gateway with no model key stops at once and names the missing setting. Without that check, you find out when the first bill arrives at night.

**What it costs.** Many parts must run before the first bill can move. One setup command writes the secrets and starts the parts, so you do not type them.

## 3. Hands-On Steps

### Step 1: Install and set up

```bash
npm install
npm run setup
```

Expect: both commands end without an error, and `.env` now exists.

**Fix if stuck:** If `npm install` fails, check `node --version`. It must be 22.18 or newer.

### Step 2: Start Langfuse

Add your OpenRouter key to `.env` as `OPENROUTER_API_KEY`. Then start Langfuse, the tool that records every run:

```bash
npm run langfuse:up
```

Expect: the command returns once the Langfuse containers are healthy.

**Fix if stuck:** If the key is refused, remove any spaces or quotes around it in `.env`.

### Step 3: Start the apps and Mission Control

Start the three apps your teammates work in and the five Mission Control processes. Use one terminal for each:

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

Expect: each terminal stays open and runs until you stop it.

**Fix if stuck:** If a terminal closes at once, read its last line. It names the setting that is missing.

### Step 4: Check that every process answers

Check that each one answers:

```bash
for port in 8790 8788 8801 8802 8803; do curl -s -o /dev/null -w "$port %{http_code}\n" localhost:$port/readyz; done
```

Expect: five lines, and each one ends in `200`.

`/readyz` also asks Postgres and storage. So a `503` means one of them is down. `/healthz` only says the process is up.

If Postgres stops or restarts, the processes keep running. They log the dropped connection and connect again when it is back.
A process you start while Postgres is still starting waits up to two minutes for it.
If Keycloak is slow to start, each app logs that it is waiting and tries again.

If Postgres keeps restarting, Docker has too little memory. Stop the other stacks you are not using, or give Docker more memory.

**Fix if stuck:** If a port gives `503`, Postgres or storage is down. Run `docker ps` and start what is missing.

### Step 5: Sign in to Mission Control

Open http://localhost:8790 and sign in as `ada@bramble.example`.
The password is `SEED_USER_PASSWORD` in `.env`.

![Mission Control after sign-in](../images/board.png)

> **Shows:** Mission Control after sign-in.

Expect: Mission Control opens on the board after you sign in.

**Fix if stuck:** If sign in fails, check `SEED_USER_PASSWORD` in `.env` and try again.

### Step 6: Reset to a clean morning

To give a demo, start from a clean morning:

```bash
npm run demo:reset
```

Expect: the command empties the teammates' work and sends six invoices.

It runs only when `.env` has `DEMO_RESET=yes`.

**Fix if stuck:** If nothing happens, check that `.env` has `DEMO_RESET=yes`.

### Step 7: Break it and watch the test fail

An empty value is as bad as a missing one. With `OPENROUTER_API_KEY=` and nothing after it, the gateway would start. Then it would fail on the first call.

1. Open `src/server/env.ts` and find `if (!value)` in `setting`.
2. Change it to `if (value === undefined)`.
3. Run `npx tsx --test src/server/env.test.ts`. This test in `src/server/env.test.ts` fails:

   ```text
   "an empty value counts as missing"
   ```

4. Put the line back and run the test again. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/env.ts` is the file you change in the last step.
- `src/server/env.test.ts` holds the test that fails.

**What you have now:**

- Postgres and Keycloak are running.
- OpenFGA and MinIO are running.
- Langfuse is running.
- Three apps and five Mission Control processes, each healthy.
- One place that reads settings, which refuses to start with a gap.
- `npm run e2e` is a browser test. It checks the admin's view.
- It checks the approver's view.
- It checks the viewer's view.

## 5. Self-Check

**Question:** Why does a process refuse to start when one setting is empty?

**Answer:** An empty value is as bad as a missing one. The settings file stops the process at the start, with a message. So the fault shows up at once, not on the first model call.

**Next:** [Meet the apps your teammates work in](01-meet-the-world.md).
