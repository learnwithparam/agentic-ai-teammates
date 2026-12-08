# Deploy the Teammates to a Server

## 1. Hook & Goal

**The problem:** You close the laptop lid, and the teammates stop. A bill arrives at night, and nothing reads it.

**Your goal:** Run every process from one image, as on a server. Then put a real domain with TLS in front of it. Last, point the invoice teammate at a real Gmail inbox and Google Drive, if you choose.

## 2. Picture & Mental Model

![Keep the teammate running on a server.](../images/canvas/keep-the-teammate-running-on-a-server.svg)

> **Shows:** One image runs every process on a server. One door, Caddy, takes the web traffic in.

Three ideas make this work:

| Idea | What It Is | Why You Check It |
| --- | --- | --- |
| **Image** | A packed copy of the app that Docker can start | Every process starts from the same copy. |
| **Container** | One running copy of the image | One container per process, eight in all. |
| **Caddy** | The web server, and the only open door in | It holds the https certificates and sends each name to its process. |

The `Dockerfile` builds one image. It holds the three apps and Mission Control's five processes. `deploy/docker-compose.yml` starts eight containers from that image, one per process. Each process restarts on its own when it stops.

Each container uses the host's network. The host is the server. So each container reaches Postgres and Keycloak on the same ports as on your laptop. It reaches OpenFGA and MinIO the same way. Every port listens on the server only.

Caddy holds the TLS certificates. TLS is the encryption behind https. Caddy sends each name to its port, as `deploy/Caddyfile` says.

**DNS** is the service that maps a name to a server address. Your domain, such as `example.com`, needs DNS records that point its names at the server. The names are the domain itself, plus four more: `auth.` for sign-in, `mail.` for LMail, `drive.` for LDrive and `books.` for QuirkBooks.

`scripts/addresses.ts` decides the addresses a browser opens. With no `PUBLIC_DOMAIN`, each one is a localhost port. With `PUBLIC_DOMAIN` set, each one is an https name. Setup writes them, and Keycloak signs people in on the new name.

The apps' notices never leave the server. They go to Mission Control's local port, named by `HOOKS_URL`. The **hooks address** is where the apps send their notices.

When that address changes, the gateway moves every **watch** the next time it starts. A watch is a request that asks an app to send its notices to an address. The old address gets no more notices.

Every address changes when you deploy. Sign-in, the board and the apps' notices all move. If you forget one, the apps may still send notices to your laptop, and nothing reports that the server never heard.

## 3. Hands-On Steps

### Step 1: Run every process from the image on your laptop

Stop the processes you started by hand. Then start every container from the image:

```bash
docker compose -f deploy/docker-compose.yml up -d --build --wait
docker compose -f deploy/docker-compose.yml ps
```

- **Expect:** `ps` lists every process as Up. The five with a web port show healthy.
- **Fix if stuck:** Read the logs for the process that is not up with `docker compose -f deploy/docker-compose.yml logs`.

Send an invoice as in [Meet the apps](01-meet-the-world.md). The worker takes it.

- **Expect:** The invoice reaches the worker, as it did before.
- **Fix if stuck:** Check that the worker container shows as Up.

### Step 2: Start the teammates on your server

On the server, clone the repo. Add your OpenRouter key, then run `npm run setup`.

Then add `PUBLIC_DOMAIN=teammates.example.com` to `.env`, using your own domain. Run setup again. It writes the https addresses and moves each sign-in to them. Start the processes and the proxy:

```bash
npm run setup
docker compose -f deploy/docker-compose.yml --profile public up -d --build --wait
```

- **Expect:** The command returns once every container is healthy.
- **Fix if stuck:** Check that your DNS records point each name at the server.

### Step 3: Open your domain

Open your domain and sign in. Keycloak is now at `auth.` in front of your domain. Only its sign-in pages are public.

- **Expect:** You reach the sign-in page on the `auth.` name.
- **Fix if stuck:** Check that the name resolves to the server, and that Caddy is running.

### Step 4: Open the admin console through a tunnel (optional)

For the admin console, open a tunnel from your laptop. A tunnel is a secure path from your laptop to the server. Then visit port 8190 on localhost.

```bash
ssh -L 8190:localhost:8190 you@your-server
```

- **Expect:** The terminal stays open. Keep it open while you use the console.
- **Fix if stuck:** Check the server name and your login, then try again.

### Step 5: Read a real Google account (optional)

The invoice teammate can read Gmail and Google Drive instead of LMail and LDrive. It asks them the same questions, so the teammate does not change. QuirkBooks stays the books. One Google account serves one company.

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

- **Expect:** The script asks you to allow access, then ends. `.env` now has `GOOGLE_REFRESH_TOKEN`.
- **Fix if stuck:** Check that the OAuth client is the Desktop app kind.

Gmail's notice carries a token that Google signs. The web process checks three things. The token must be Google's. It must be made for this hook's address. It must come from the service account you named.

Drive's notice carries the secret token of its channel. A channel is a watch on Drive. LDrive's does the same.

Gmail takes no idempotency key, so the gateway keeps its own record of each send. A reply whose answer never came may have gone out. The gateway refuses to send it again, and the outbox shows why. Look in Sent before you send it again by hand.

Keep two things safe. The `.env` file holds every secret. The Postgres and MinIO volumes hold every invoice, run and memory note. A volume is the saved data that Docker keeps for a container.

### Step 6: Break the watch move on purpose

The gateway must move a watch when the hooks address changes. Otherwise an invoice can vanish after a move.

1. Open `src/server/subscriptions.ts` and find `held.address !== address` in `due`.
2. Delete that check, with the `||` after it.
3. Run `npx tsx --test src/server/subscriptions.test.ts`.

- **Expect:** The test fails with `"a new hooks address moves every subscription and stops the old drive channel"`.
- **Fix if stuck:** Put the check back. Run the test again. It passes.

## 4. Code Pointer

- `deploy/docker-compose.yml`: starts the eight containers from the one image.
- `scripts/addresses.ts`: decides the addresses a browser opens, from `PUBLIC_DOMAIN`.
- `src/server/subscriptions.ts`: moves each watch when the hooks address changes.

## 5. Self-Check

- **Question:** Why do the apps' notices still reach the teammate after the hooks address changes?
- **Answer:** The gateway moves every watch to the new hooks address the next time it starts. The old address gets no more notices.

**Next:** [12. Build a Payments Teammate](12-build-a-payments-teammate.md)
