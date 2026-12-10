# Run the Teammates on a Server

## 1. Hook & Goal

**The problem:** You close the laptop lid, and the teammates stop. A bill arrives at night, and nothing reads it.

**Your goal:** Run every program from one package, the same way a server does. Then put a real domain name with a secure connection in front of it. Last, you can connect the invoice teammate to a real Gmail inbox. You can also connect it to Google Drive. Both are optional.

## 2. Picture & Mental Model

<!-- canvas -->
![Keep the teammate running on a server.](../images/canvas/keep-the-teammate-running-on-a-server.svg)

> **Shows:** One package runs every program on a server. One door takes in the web traffic. That door is Caddy.

Step through [Keep the teammate running on a server](https://canvas.learnwithparam.com/case.html#teammates/18) one part at a time.
<!-- /canvas -->

Three words explain most of this page.

| Word | What It Is | Why You Check It |
| --- | --- | --- |
| **Image** | A packed copy of the app that Docker can start. | Every program starts from the same copy. |
| **Container** | One running copy of an image. | There is one container for each program. There are eight in all. |
| **Caddy** | The web server, and the only open door in. | It holds the secure certificates. It sends each name to the right program. |

The `Dockerfile` builds one image. The image holds the three apps and Mission Control's five programs.

The file `deploy/docker-compose.yml` starts eight containers from that image. There is one container for each program. If a program stops, Docker restarts it.

Each container uses the host's network. The host is the server. So each container reaches Postgres and Keycloak on the same ports as on your laptop. It reaches OpenFGA and MinIO the same way. Every port listens on the server only.

Caddy holds the TLS certificates. TLS is the encryption behind https. Caddy sends each name to its port. The file `deploy/Caddyfile` says which port.

**DNS** is the service that turns a name into a server address. Your domain needs DNS records that point its names at the server. For example, `example.com` is a domain. The names are the domain itself, plus four more.

- `auth.` for sign-in
- `mail.` for LMail
- `drive.` for LDrive
- `books.` for QuirkBooks

The file `scripts/addresses.ts` decides the addresses that a browser opens. With no `PUBLIC_DOMAIN` set, each address is a localhost port. With `PUBLIC_DOMAIN` set, each address is a secure name. Setup writes them. Keycloak then signs people in on the new name.

The apps send their notices to Mission Control's local port. The address is set by `HOOKS_URL`. This address is called the **hooks address**.

When that address changes, the gateway moves every **watch** the next time it starts. A watch is a request. It asks an app to send its notices to an address. The old address gets no more notices.

Every address changes when you deploy. Sign-in, the board and the apps' notices all move. If you forget one, the apps can still send notices to your laptop. Nothing reports that the server never heard.

This diagram shows a watch that moves to the new address. A name that the server does not route is refused.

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

## 3. Hands-On Steps

### Step 1: Run every program from the image on your laptop

Stop the programs you started by hand. Then start every container from the image.

```bash
docker compose -f deploy/docker-compose.yml up -d --build --wait
docker compose -f deploy/docker-compose.yml ps
```

Expect: The list shows every program as Up. The five with a web port show healthy.
- **Fix if stuck:** Read the logs for the program that is not up. Run `docker compose -f deploy/docker-compose.yml logs`.

Next, send an invoice as you did in [Meet the apps](01-meet-the-world.md). The worker takes it.

- **Expect:** The invoice reaches the worker, as it did before.
- **Fix if stuck:** Check that the worker container shows as Up.

### Step 2: Start the teammates on your server

On the server, copy the repo. Add your OpenRouter key. Then run `npm run setup`.

Next, add `PUBLIC_DOMAIN=teammates.example.com` to `.env`. Use your own domain. Run setup again. It writes the secure addresses, and it moves each sign-in to them. Then start the programs and the proxy.

```bash
npm run setup
docker compose -f deploy/docker-compose.yml --profile public up -d --build --wait
```

Expect: The command returns once every container is healthy.
- **Fix if stuck:** Check that your DNS records point each name at the server.

### Step 3: Open your domain

Open your domain and sign in. Keycloak now lives at `auth.` in front of your domain. Only its sign-in pages are public.

- **Expect:** You reach the sign-in page on the `auth.` name.
- **Fix if stuck:** Check that the name points to the server. Check that Caddy is running.

### Step 4: Open the admin console through a tunnel (optional)

A tunnel is a secure path from your laptop to the server. Open one for the admin console. Then visit port 8190 on localhost.

```bash
ssh -L 8190:localhost:8190 you@your-server
```

Expect: The terminal stays open. Keep it open while you use the console.
- **Fix if stuck:** Check the server name and your login. Then try again.

### Step 5: Read a real Google account (optional)

The invoice teammate can read Gmail and Google Drive. It can do this instead of LMail and LDrive. It asks them the same questions, so the teammate does not change. QuirkBooks stays the books. One Google account serves one company.

1. In the Google Cloud console, turn on three APIs: Gmail, Drive and Pub/Sub. Pub/Sub is Google's message service.
2. Make an OAuth client of the Desktop app kind. OAuth is how an app gets permission from a Google account. Put its id and secret in `.env`. Use the names `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
3. Run the consent script below, and allow access. The script writes `GOOGLE_REFRESH_TOKEN` into `.env`. It never prints the token. The token lets the app ask Google for access later.
4. Make a Pub/Sub topic. Let `gmail-api-push@system.gserviceaccount.com` publish to it.
5. Make a push subscription on that topic. It sends each message to your domain, plus `/hooks/gmail/bramble`. Turn on authentication with a service account. A service account is a robot account that a program signs in with.
6. Set `MAIL_SERVICE=gmail` and `FILE_SERVICE=gdrive`. Set `GMAIL_ADDRESS`, `GMAIL_PUBSUB_TOPIC` and `GMAIL_PUSH_SERVICE_ACCOUNT`.
7. Set `HOOKS_URL` to your secure domain, because Google must reach the hooks. Restart the programs.

Run the consent script.

```bash
npm run google:consent
```

Expect: The script asks you to allow access, then ends. `.env` now has `GOOGLE_REFRESH_TOKEN`.
- **Fix if stuck:** Check that the OAuth client is the Desktop app kind.

Gmail's notice carries a token that Google signs. The web program checks three things. The token must be Google's. It must be made for this hook's address. It must come from the service account you named.

Drive's notice carries the secret token of its channel. A channel is a watch on Drive. LDrive's notices work the same way.

Gmail takes no idempotency key. So the gateway keeps its own record of each send.

If a reply's answer never came back, the email can have gone out. The gateway then refuses to send it again. The outbox shows why. Check the Sent folder before you send it again by hand.

Keep two things safe. The `.env` file holds every secret. The Postgres and MinIO volumes hold every invoice, run and memory note. A volume is saved data that Docker keeps for a container.

### Step 6: Break it: it: watch move

The gateway must move a watch when the hooks address changes. Otherwise an invoice can vanish after the move. You will remove that check, then watch the test catch it.

1. Open `src/server/subscriptions.ts` and find `held.address !== address` in `due`.
2. Delete that check, with the `||` after it.
3. Run `npx tsx --test src/server/subscriptions.test.ts`.

- **Expect:** The test fails with the title below.

```text
"a new hooks address moves every subscription and stops the old drive channel"
```

- **Fix if stuck:** Put the check back. Run the test again. It passes.

## 4. Code Pointer

- `deploy/docker-compose.yml`: starts the eight containers from the one image.
- `scripts/addresses.ts`: decides the addresses a browser opens, from `PUBLIC_DOMAIN`.
- `src/server/subscriptions.ts`: moves each watch when the hooks address changes.

## 5. Self-Check

- **Question:** Why do the apps' notices still reach the teammate after the hooks address changes?
- **Answer:** The gateway moves every watch to the new hooks address the next time it starts. The old address gets no more notices.

**Next:** [12. Build a Payments Teammate](12-build-a-payments-teammate.md)
