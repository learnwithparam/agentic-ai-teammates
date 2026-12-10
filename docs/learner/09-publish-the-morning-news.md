# Publish the Morning News

## 1. Hook & Goal

**The problem:** A model writes the news and publishes it. It invents a story, and it links to a page that no source gave. People share the news before anyone checks it.

**Your goal:** Start a news edition by hand, and release it from the board. Then read the cards on the news page.

## 2. Picture & Mental Model

<!-- canvas -->
![Add a second teammate without copying.](../images/canvas/add-a-second-teammate-without-copying.svg)

> **Shows:** The news teammate reuses the inbox, the worker and the gateway of the invoice teammate. Only its steps are new.

Step through [Add a second teammate without copying](https://canvas.learnwithparam.com/case.html#teammates/16) one part at a time.
<!-- /canvas -->

The news teammate is a second teammate. It follows fixed steps.

Code collects the stories. A model picks a few stories and writes one **card** for each.

A card is one story on the news page. Each card has a headline. It also has three points. It says why the story matters.

| Node | What It Does | Why You Check It |
| --- | --- | --- |
| `collect` | Reads public feeds. An `EXA_API_KEY` in `.env` adds Exa, a search service. | Shows which sources the stories came from. |
| `write` | Checks each article for orders aimed at an AI. Then it writes one card. | Shows what each card says. |
| `check` | Runs plain checks on every card. | Shows a made-up link before it goes public. |

The full order runs in six steps. The first step is `collect`. The last step is `publish`.

- `dedupe` is plain code. It removes repeats, such as the same link.
- `select` is a model call that picks up to five stories.
- `publish` hands the edition to the outbox through the gateway.

The news sources are RSS feeds, Hacker News and GDELT. These sources are public, so they need no key.

The teammate is a graph, in `src/server/teammates/news/graph.ts`. Before the gateway takes an edition, it checks the edition again. That check is `editionProblems`. Every card must link to a story that a source gave that day. A card must not repeat an earlier edition, or this one.

For example, a card with a made-up link is refused. The news teammate reuses the invoice teammate's inbox, worker and gateway. So you do not build the system twice.

A good story from outside the sources can be left out. The new teammate also starts **quiet**. Quiet means its messages wait as drafts until a person releases them.

The **dispatcher** is the program that sends what the outbox holds. It writes the day's cards to the stack's storage, in `src/server/news-shelf.ts`. Mission Control shows them at `/news/`. People in the company can see them if they have access to the news teammate.

If you set `NEWS_TARGET=github`, the dispatcher commits the cards to your fork of this repo. GitHub Pages is a free way to publish a website from a repo.

This diagram shows an edition that is refused when one card links to a made-up story.

```mermaid
sequenceDiagram
  participant Graph as news graph
  participant Gateway
  participant Outbox
  participant Page as news page
  Graph->>Gateway: news.publish, five cards
  Gateway->>Gateway: every link was collected today?
  alt a card links to a story no source gave
    Gateway-->>Graph: denied, card 3 links to a page no source gave today
  else every card checks out
    Gateway->>Outbox: a draft, while the teammate is quiet
    Outbox-->>Gateway: waits for a person
    Note over Outbox: a person releases it on the board
    Outbox->>Page: the day's cards, stored
  end
```

## 3. Hands-On Steps

### Step 1: Start the edition now

The edition runs at seven on working mornings. To start it now, move its timer to the current time.

```bash
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "UPDATE timers SET fire_at = now() WHERE teammate = 'news' AND name = 'edition'"
```

Expect: The scheduler starts the edition within a few seconds.
- **Fix if stuck:** Check that the scheduler is running in its terminal.

### Step 2: Release the draft

Watch the news card move through Working to the outbox, as a draft. Open it. Read the cards. Then send them.

- **Expect:** The cards leave the draft state after you send them.
- **Fix if stuck:** A card that stays a draft has not been sent. Check that you pressed send.

### Step 3: Read the news page

Open http://localhost:8790/news/. The cards are there. Swipe to move through the day. You can also use the arrow keys.

![The news cards for one day.](../images/news.png)

> **Shows:** The news cards for one day.

- **Expect:** The day's cards show, one at a time.
- **Fix if stuck:** Check that you are signed in. Check that your company can see the news teammate.

### Step 4: Break it: it: gateway check

The gateway's check is the last line of defense between an invented link and the public page. You will remove that check, then watch the test catch it.

1. Open `src/server/tools/news.ts` and find `if (problems.length) return { deny` in the guard of `news.publish`.
2. Delete that line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`.

- **Expect:** The test fails with the title below.

```text
"the news is refused when a card links to a story no source gave that day"
```

- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/teammates/news/graph.ts`: the news graph, with its steps in order.
- `src/server/tools/news.ts`: the gateway guard. It refuses an edition with a card that links to a story no source gave.

## 5. Self-Check

- **Question:** Why does an invented link never reach the public news page?
- **Answer:** The gateway checks that every card links to a story a source gave that day. If one card fails the check, the whole edition is refused.

**Next:** [10. Send Emails Safely, Then Test the Teammate](10-send-safely-and-score.md)
