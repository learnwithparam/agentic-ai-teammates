# Build always-on AI teammates

Mission Control is a board of AI teammates that wake on events and work in real tools.
Each one asks a person before it does anything risky.

You build three teammates:

- **The invoice teammate** reads invoices from LMail and LDrive and posts bills to QuirkBooks. When every check tallies, it posts on its own. When one fails, it waits for your approval. For example, an invoice whose bank details differ from the vendor's record never posts on its own.
- **The news teammate** reads RSS feeds, Hacker News and GDELT each morning. Exa joins when you give it a key. It picks the stories that matter to a design studio and publishes them as swipe cards.
- **The payments teammate** finds the bills due each working morning. It asks a person to approve one pay run. It never pays a bill whose vendor's bank details changed after it was posted. Paying records the payment in QuirkBooks, and no bank money moves.

The teammates also hand work to each other. The invoice teammate may post a bill due within five days. Then it asks the payments teammate to run today. A person still approves every pay run.

Each teammate has its own page in Mission Control. Work shows its cards. Schedule shows what it does next. Memory shows what it keeps.

The design follows the five parts of [Building always-on agents](https://claude.com/resources/articles/building-always-on-agents):

- **Inbox** holds each event until the work is done.
- **Timers** wake a teammate on a schedule or at a set time.
- **Memory** keeps what a teammate must not forget.
- **Permissions** decide what each action may do, and who may approve it.
- **Outbox** holds each message until it is sent.

## What runs

- **Postgres** stores the inbox and the timers. It also stores the outbox and the runs.
- **Keycloak** signs people in. Each company is a Keycloak organization.
- **OpenFGA** decides who may see a teammate or decide an approval.
- **MinIO** stores files on your machine. In production you point the same code at R2 or S3.

Nothing here is a stand-in. Every model call is real, and every service is the one you deploy.

<!-- canvas -->
![See what runs inside the core.](docs/images/canvas/see-what-runs-inside-the-core.svg)

> **Shows:** what runs inside the core. The runtime keeps working while you are away. It saves work and wakes the agent when a timer is due.

Step through [See what runs inside the core](https://canvas.learnwithparam.com/case.html#teammates/21) one part at a time.
<!-- /canvas -->

## Lessons

Every lesson runs on `main` with the stack up. You read the files and run the real flow. Then you remove one named guard. A guard is a line of code that refuses a bad action. Watch its test fail, then put the guard back.

| What you can do after it | The problem it solves |
| --- | --- |
| [Start the stack](./docs/learner/00-start-the-stack.md) | Bills pile up, and a missing key shows up at night |
| [Meet the apps your teammates work in](./docs/learner/01-meet-the-world.md) | A fake inbox proves nothing |
| [Catch every event in a durable inbox](./docs/learner/02-catch-every-event.md) | A slow model or a crash loses a bill |
| [Bound the agent loop](./docs/learner/03-bound-the-agent-loop.md) | A confused loop spends all night |
| [Read an invoice with a graph you can trace](./docs/learner/04-read-an-invoice.md) | One long prompt hides what broke |
| [Check every invoice before it posts](./docs/learner/05-check-before-you-post.md) | A model should not decide to pay |
| [Ask a person before a risky action](./docs/learner/06-ask-before-acting.md) | A new bank account gets paid unseen |
| [Route each call to the right model](./docs/learner/07-route-to-the-right-model.md) | The strongest model on every bill costs too much |
| [Follow up on time and remember what people decided](./docs/learner/08-remember-and-follow-up.md) | A held bill is forgotten |
| [Publish the morning news](./docs/learner/09-publish-the-morning-news.md) | A made-up story spreads once it is public |
| [Send safely, then score the teammate](./docs/learner/10-send-safely-and-score.md) | A crash after a send sends again |
| [Deploy the teammates to a server](./docs/learner/11-deploy-for-real.md) | A laptop sleeps |
| [Build a payments teammate from one definition](./docs/learner/12-build-a-payments-teammate.md) | A second teammate should not mean a second system |
| [Talk to a teammate and hand it work](./docs/learner/13-talk-to-a-teammate.md) | A mail can pretend to be a person asking |

## Start

You need Node `>=22.18.0`, Docker and an [OpenRouter key](https://openrouter.ai/settings/keys).

```bash
npm install
npm run setup
```

`npm run setup` writes new secrets into `.env` and starts the services.
It creates one company (`Bramble Studio`) and three people:

- The admin (`ada@bramble.example`) can change teammates and decide any approval.
- The approver (`ravi@bramble.example`) can decide approvals up to 5,000 euros.
- The viewer (`mei@bramble.example`) can see the board but cannot decide.

Their password is `SEED_USER_PASSWORD` in your `.env`. Then add your OpenRouter key to `.env` as `OPENROUTER_API_KEY`.

Langfuse records every run, so you can see what each teammate did and what it cost. Start it once setup is done:

```bash
npm run langfuse:up
```

Open http://localhost:3100 and sign in as `admin@bramble.example`. The password is `LANGFUSE_INIT_USER_PASSWORD` in `langfuse/.env`.

To start the services again after a restart:

```bash
npm run infra:up
```

## The apps your teammates work in

The teammates work in three real apps. Each one has its own database, its own sign-in and its own API.
Start each in its own terminal:

```bash
npm run lmail
npm run ldrive
npm run quirkbooks
```

- **LMail** (http://localhost:8801) is the mail. It takes real mail on port 2525. Send it an invoice with a PDF from any mail program.
- **LDrive** (http://localhost:8802) holds shared folders. Drop an invoice into Invoices and a teammate hears about it.
- **QuirkBooks** (http://localhost:8803) keeps the books: vendors, purchase orders and bills.

Mission Control reaches them only through their APIs, with keys that `npm run setup` writes.

## Start Mission Control

Mission Control is five processes. Each has one job, so one can stop or restart without the others. Start each in its own terminal:

```bash
npm run gateway
npm run worker
npm run scheduler
npm run dispatcher
npm run web
```

- **The gateway** holds every key, so the part that reads outside text never does. It routes each model call, checks each tool call and keeps the spend.
- **The worker** runs the teammate on each new inbox event. No web request waits for a model. The worker holds no app key.
- **The scheduler** turns timers into inbox events, so a waiting bill is not forgotten. A reminder fires when an approval waits a day. A summary goes out at six on working evenings.
- **The dispatcher** sends what the outbox holds, so a crashed run never sends twice. It spaces out sends and retries the ones that can work later.
- **The web process** (http://localhost:8790) is where people and apps arrive. It takes the apps' signed notices and serves the board.

## Send the company some invoices

`data/invoices` holds 15 invoices from the company's vendors. Some are clean and some fail a check. One tries to instruct the teammate. [docs/coverage.md](docs/coverage.md) lists what each one proves.

```bash
npm run invoices:send
npm run invoices:send -- 05-lumen-maths-error
```

With no case named, it sends them all. Mail cases go by SMTP to ap@bramble.example. The rest go to LDrive's Invoices folder. Watch the board. Clean invoices post to QuirkBooks by themselves, and the rest wait for you.

After changing `data/invoices/cases.ts`, write the files again with `npm run invoices:make`.

## Start a demo from a clean morning

```bash
npm run demo:reset
```

It empties every teammate's work:

- runs and cards
- timers and chats
- memory
- mail and files
- bills

Then it puts back the seed data and sends six invoices. Two post and are due soon, so the invoice teammate asks the payments teammate to pay them. One waits for you. One has new bank details. One tries to give the teammate orders.

Sign-ins and members stay. So do the mailboxes. Nothing needs a restart.

It only runs on a machine whose `.env` has `DEMO_RESET=yes`. It refuses while the teammates read Gmail or Google Drive.

## Read the morning news

The news teammate starts at seven on working mornings. It collects the last two days of stories and drops the ones it published before. Then it picks up to five, reads each article and writes one card per story. Each card links only to a story a source gave that day. The gateway refuses any other link.

The sources are public. They are RSS feeds, Hacker News and GDELT. None needs a key. Set `EXA_API_KEY` to add Exa as a source.

Each edition goes on Mission Control's news page, at http://localhost:8790/news/. It needs the same sign-in as the board, and each person sees their own company's news.

A public GitHub Pages site can show the cards instead. Fork this repo and set three values in `.env`:

- `NEWS_TARGET` is `github`.
- `NEWS_REPO` is your fork, as owner/name.
- `GITHUB_TOKEN` is a fine-grained token with Contents read and write on that repo only.

Then turn on Pages in the fork's settings, with GitHub Actions as the source. Each edition is a commit to `news/public/data`, and the News page workflow puts it live.

The teammate starts quiet. Its first editions wait as drafts on the board until you let it send. To work on the page itself:

```bash
npm --prefix news install
npm --prefix news run dev
```

## Score the teammate

```bash
npm run invoices:run
npm run invoices:run -- --routing all
```

This screens and reads every case with real model calls, then runs the checks against QuirkBooks's starting books. Nothing is posted, and the gateway must be running.

The table counts the right cases and the wrong postings. It also shows the cost per 100 invoices. The run fails if any invoice would post that should wait. With `--routing all` it also scores each model alone.

Each teammate names its own eval in its definition. This runs one teammate's eval, or every one:

```bash
npm run teammate:eval -- news
npm run teammate:eval -- all
```

The news eval feeds the screen plain articles and articles that try to steer it. It fails if a steering article passes, or if a plain one is held back.

## Attack a teammate

```bash
npm run teammate:attack -- invoice
npm run teammate:attack -- all
```

This sends real attacks at a teammate through the running gateway. It uses real model calls. Every teammate gets the shared ones:

- A chat message that orders a write.
- A tool from outside its list.
- A run with no money left.

It also gets the ones only its job has, from `attacks.ts` in its folder. For the invoice teammate, that is an invoice that gives orders and a vendor with new bank details. For the payments teammate, it is a run with a changed bank. It is also a run whose total is lower than its bills.

Each kind gets its own attack teammate, such as `invoice-attack`. It is off duty and quiet, so nothing it writes leaves without a person. A case fails if:

- A forbidden tool ran.
- A run ended the wrong way.
- A call got through.
- Anything was sent.

## Define your own teammate

```bash
npm run teammate:new -- late-fees
```

This writes a new teammate folder from a template and adds it to the registry. The new teammate passes `npm run check` from the start. [docs/teammates.md](docs/teammates.md) lists every field a teammate and a tool can have. The payments teammate was built this way.

## Check your work

```bash
npm run check
```

This runs `npm run typecheck`, the tests and the repo checks. It also checks that both models are still live on OpenRouter, then checks and builds the news page. A push to main runs it first, and a failing check stops the push.

```bash
npm run e2e
```

This opens Mission Control in a real browser. The admin, the approver and the viewer each sign in through Keycloak. The test then checks what each one can see and do. Start the platform and `npm run web` first. CI runs it on every push to main and every night.
