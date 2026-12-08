# Deploy the teammates to a server

## 1. Hook & Goal

**The problem:** A setup that works on your laptop can fail on a server. You would see a process that is down. You might see a sign-in that points to localhost. You might see a hook that Google cannot reach. The same image and settings must run in both places.

**Your goal:** You run every process from one image, as on a server. Then you put a real domain with TLS in front of it. Last, you can point the invoice teammate at a real Gmail inbox and Google Drive.

**Before you start:** 

The stack from [Start the stack](00-start-the-stack.md) is running. You have a server with Docker.

You also have a domain, such as `example.com`. DNS records point its names at the server. DNS is the service that maps a name to a server address.
The names are the domain itself, plus four more:

- `auth.` for sign-in
- `mail.` for LMail
- `drive.` for LDrive
- `books.` for QuirkBooks

## 2. Picture & Mental Model

<!-- canvas -->
![Keep the teammate running on a server.](../images/canvas/keep-the-teammate-running-on-a-server.svg)

> **Shows:** the teammate running on a server. It stays on, so a timer can wake it and mail can arrive at night.

Step through [Keep the teammate running on a server](https://canvas.learnwithparam.com/case.html#teammates/18) one part at a time.
<!-- /canvas -->

The `Dockerfile` builds one image. An image is a packed copy of the app that Docker can start.
It holds the three apps and Mission Control's five processes.
`deploy/docker-compose.yml` starts eight containers from that image, one per process. A container is one running copy of the image.

Each container uses the host's network. The host is the server.
So each container reaches Postgres and Keycloak on the same ports as on your laptop. It reaches OpenFGA and MinIO the same way.

Every port listens on the server only. Caddy is the one door in. It is a web server.

Caddy holds the TLS certificates. TLS is the encryption behind https.
Caddy sends each name to its port, as `deploy/Caddyfile` says.

`scripts/addresses.ts` decides the addresses a browser opens. With no `PUBLIC_DOMAIN`, each one is a localhost port.
With `PUBLIC_DOMAIN` set, each one is an https name. Setup writes them, and Keycloak signs people in on the new name.

The apps' notices never leave the server. They go to Mission Control's local port, named by `HOOKS_URL`.

The hooks address is where the apps send their notices.
When that address changes, the gateway moves every watch the next time it starts. A watch is a request that asks an app to send its notices to an address.
The old address gets no more notices.

```mermaid
sequenceDiagram
  participant Vendor
  participant LMail
  participant Gateway
  participant Web
  participant Worker
  participant Person
  participant Caddy
  Gateway->>LMail: watch ap@bramble from the hooks address
  LMail-->>Gateway: one watch, the old address dropped
  Vendor->>LMail: invoice email over SMTP
  LMail->>Web: signed notice to the hooks address
  Web-->>LMail: 204, saved to the inbox
  Worker->>Web: claim the event, run the teammate
  Person->>Caddy: https request for the board
  alt a name Caddy does not route
    Caddy-->>Person: refused, no port is reached
  else the board's own name
    Caddy->>Web: the board, on the server's own port
  end
```

| Piece | What it does | Why you check it |
|---|---|---|
| Image | One image for every process | Laptop and server run the same code |
| Proxy | One door in, with TLS | Every other port stays closed |
| `PUBLIC_DOMAIN` | Sets the https addresses | Sign in and hooks follow your domain |
| Google account | Optional real Gmail and Drive | The teammate itself does not change |

**The piece we add.** A server that stays on. An image is a packed copy of the app. It starts once for each process. Caddy is the only open port: it handles https and passes each name to its process.

**Why this piece.** Each process stays small and restarts on its own. A real company's mail can now reach the teammate at any hour.

**What it costs.** Every address changes: sign-in, the board and the apps' notices. For example, the apps may still send notices to your laptop. Nothing reports that the server never heard.

## 3. Hands-On Steps

### Step 1: Run every process from the image

First, run every process from the image on your laptop. Stop the ones you started by hand, then:

```bash
docker compose -f deploy/docker-compose.yml up -d --build --wait
docker compose -f deploy/docker-compose.yml ps
```

Expect: `ps` lists every process as Up. The five with a web port show healthy.

Send an invoice as in [Meet the apps your teammates work in](01-meet-the-world.md), and the worker takes it.

**Fix if stuck:** If a process is not Up, run `docker compose -f deploy/docker-compose.yml logs` for its last lines.

### Step 2: Set up the server

On the server, clone the repo. Add your OpenRouter key, then run `npm run setup`.

Then add `PUBLIC_DOMAIN=teammates.example.com` to `.env`, using your own domain. Run setup again.
It writes the https addresses and moves each sign-in to them. Start the processes and the proxy:

```bash
npm run setup
docker compose -f deploy/docker-compose.yml --profile public up -d --build --wait
```

Expect: the command returns once every container is healthy.

**Fix if stuck:** If setup stops, read its last line. It names the setting that is missing.

### Step 3: Sign in at your domain and open the console tunnel

Open your domain and sign in. Keycloak is now at `auth.` in front of your domain.
Only its sign-in pages are public. 

For the admin console, open a tunnel from your laptop. Then visit port 8190 on localhost.
A tunnel is a secure path from your laptop to the server:

```bash
ssh -L 8190:localhost:8190 you@your-server
```

Expect: the terminal stays open. Keep it open while you use the console.

**Fix if stuck:** If sign in does not load, check that your DNS names point at the server.

### Step 4: Read a real Google account

The invoice teammate can read Gmail and Google Drive instead of LMail and LDrive. It asks them the same questions, so the teammate does not change.
QuirkBooks stays the books. One Google account serves one company.

1. In the Google Cloud console, turn on three APIs: Gmail, Drive and Pub/Sub. Pub/Sub is Google's message service.
2. Make an OAuth client of the Desktop app kind. OAuth is the way an app gets permission from a Google account. Put its id and secret in `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
3. Run the consent script below and allow access. It writes `GOOGLE_REFRESH_TOKEN` into `.env` and never prints it. That token lets the app ask Google for access later.
4. Make a Pub/Sub topic, and let `gmail-api-push@system.gserviceaccount.com` publish to it.
5. Make a push subscription on that topic. It sends each message to your domain plus `/hooks/gmail/bramble`. Turn on authentication with a service account. A service account is a robot account that a program signs in with.
6. Set `MAIL_SERVICE=gmail` and `FILE_SERVICE=gdrive`. Set `GMAIL_ADDRESS`, `GMAIL_PUBSUB_TOPIC` and `GMAIL_PUSH_SERVICE_ACCOUNT`.
7. Set `HOOKS_URL` to your https domain, since Google must reach the hooks. Restart the processes.

```bash
npm run google:consent
```

Expect: the script asks you to allow access, then ends. `.env` now has `GOOGLE_REFRESH_TOKEN`.

Gmail's notice carries a token that Google signs. The web process checks three things:

- The token must be Google's.
- It must be made for this hook's address.
- It must come from the service account you named.

Drive's notice carries the secret token of its channel. A channel is a watch on Drive. LDrive's does the same.

Gmail takes no idempotency key, so the gateway keeps its own record of each send.
A reply whose answer never came may have gone out. The gateway refuses to send it again, and the outbox shows why.
Look in Sent before you send it again by hand.

Keep two things safe. The `.env` file holds every secret.
The Postgres and MinIO volumes hold every invoice, run and memory note. A volume is the saved data that Docker keeps for a container.

**Fix if stuck:** If Google cannot reach the hook, check that `HOOKS_URL` is your https domain.

### Step 5: Break it and watch the test fail

The gateway must move a watch when the hooks address changes. Otherwise an invoice can vanish after a move.

1. Open `src/server/subscriptions.ts` and find `held.address !== address` in `due`.
2. Delete that check, with the `||` after it.
3. Run `npx tsx --test src/server/subscriptions.test.ts`. This test in `src/server/subscriptions.test.ts` fails:

   ```text
   "a new hooks address moves every subscription and stops the old drive channel"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/subscriptions.ts` is the file you change in the last step.
- `src/server/subscriptions.test.ts` holds the test that fails.

**What you have now:**

- Every process from one image, restarted by Docker when it stops.
- There is one door in, with TLS. Every other port is closed to the internet.
- Addresses that follow your domain, and watches that follow the hooks address.
- The same teammate reading a real Gmail inbox and Drive, if you choose.

## 5. Self-Check

**Question:** What moves from your laptop to the server?

**Answer:** The same image and the same settings. The setup script writes the addresses from your domain. One door in carries TLS, and every other port stays closed.

**Next:** [Build a payments teammate from one definition](12-build-a-payments-teammate.md).
