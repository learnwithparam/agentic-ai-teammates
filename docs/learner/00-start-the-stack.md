# Start the stack

## Why

**What breaks.** A company gets bills as files, all day and all night. A person has to open each one, check it against the books and type it in. A wrong bank number sends money to a stranger.

**The piece we add.** A teammate is a program that does this job. This lesson starts what it runs on. That is the apps, a database and sign-in. It is also a few processes. A process is one running program with its own settings.

**Why this piece.** Each process checks its settings as it starts. For example, a gateway with no model key stops at once and names the missing setting. Without that check, you find out when the first bill arrives at night.

**What it costs.** Many parts must run before the first bill can move. One setup command writes the secrets and starts the parts, so you do not type them.

## Goal

Every service and process is up and healthy. You have seen a process refuse to start without a key.

## Starting point

You have cloned this repo. You need Node 22.18 or newer, Docker and an OpenRouter key.
OpenRouter is the service that runs the AI models. You get a key from it.

## How it works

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

## Run it

```bash
npm install
npm run setup
```

Expect: both commands end without an error, and `.env` now exists.

Add your OpenRouter key to `.env` as `OPENROUTER_API_KEY`. Then start Langfuse, the tool that records every run:

```bash
npm run langfuse:up
```

Expect: the command returns once the Langfuse containers are healthy.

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
Open http://localhost:8790 and sign in as `ada@bramble.example`.
The password is `SEED_USER_PASSWORD` in `.env`.

![Mission Control after sign-in](../images/board.png)

> **Shows:** mission Control after sign-in.

To give a demo, start from a clean morning:

```bash
npm run demo:reset
```

Expect: the command empties the teammates' work and sends six invoices.

It runs only when `.env` has `DEMO_RESET=yes`.

## Break it

An empty value is as bad as a missing one. With `OPENROUTER_API_KEY=` and nothing after it, the gateway would start. Then it would fail on the first call.

1. Open `src/server/env.ts` and find `if (!value)` in `setting`.
2. Change it to `if (value === undefined)`.
3. Run `npx tsx --test src/server/env.test.ts`. This test in `src/server/env.test.ts` fails:

   ```text
   "an empty value counts as missing"
   ```

4. Put the line back and run the test again. It passes.

## What you have now

- Postgres and Keycloak are running.
- OpenFGA and MinIO are running.
- Langfuse is running.
- Three apps and five Mission Control processes, each healthy.
- One place that reads settings, which refuses to start with a gap.
- `npm run e2e` is a browser test. It checks the admin's view.
- It checks the approver's view.
- It checks the viewer's view.
