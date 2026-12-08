# Publish the Morning News

## 1. Hook & Goal

**The problem:** A model writes the news and publishes it. It invents a story and links to a page that no source gave. People share it before anyone checks.

**Your goal:** Start an edition by hand and release it from the board. Then read the cards on Mission Control's news page.

## 2. Picture & Mental Model

![Add a second teammate without copying.](../images/canvas/add-a-second-teammate-without-copying.svg)

> **Shows:** The news teammate reuses the same inbox, worker and gateway as the invoice teammate. Only its steps are new.

The news teammate is a second teammate in fixed steps. Code collects stories and removes repeats. A model picks a few stories and writes one **card** for each. A card is one story on the news page. It has a headline, three points and why it matters.

| Node | What It Does | Why You Check It |
| --- | --- | --- |
| `collect` | Reads RSS feeds, Hacker News and GDELT. These sources are public, so they need no key. An `EXA_API_KEY` in `.env` adds Exa, a search service, as another source. | Shows which sources the stories came from. |
| `write` | Checks each article for orders aimed at an AI, then writes one card. | Shows what each card says. |
| `check` | Runs plain checks on every card. | Shows a made-up link before it goes public. |

The full order is: `collect`, then `dedupe`, then `select`, then `write`, then `check`, then `publish`. `dedupe` is plain code that removes repeats, such as the same link, or the same headline from two sources. `select` is a deeper-look model call that picks up to five stories. `publish` hands the edition to the outbox through the gateway.

The teammate is a graph in `src/server/teammates/news/graph.ts`. The gateway checks the edition again before it takes it, in `editionProblems`. Every card must link to a story a source gave that day. No card may repeat an earlier edition or this one.

Code checks that each card links to a story a source gave that day. For example, a card with a made-up link is refused. The new teammate reuses the invoice teammate's inbox, worker and gateway. You do not build the system twice.

A good story from outside the sources can be left out. And the new teammate starts **quiet**. Quiet means its messages wait as drafts until a person releases them.

The **dispatcher** is the process that sends what the outbox holds. It writes the day's cards to the stack's storage, in `src/server/news-shelf.ts`. Mission Control serves them at `/news/`, to people of that company who may see the news teammate. With `NEWS_TARGET=github`, the dispatcher commits the cards to your fork of this repo instead. GitHub Pages is a free way to publish a site from a repo.

## 3. Hands-On Steps

### Step 1: Start the edition now

The edition runs at seven on working mornings. To start it now, move its timer:

```bash
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "UPDATE timers SET fire_at = now() WHERE teammate = 'news' AND name = 'edition'"
```

- **Expect:** The scheduler fires the edition within a few seconds.
- **Fix if stuck:** Check that the scheduler is running in its terminal.

### Step 2: Release the draft

Watch the news card move through Working to the outbox as a draft. Open it. Read the cards, then send them.

- **Expect:** The cards leave the draft state after you send them.
- **Fix if stuck:** A card that stays a draft has not been sent. Check that you clicked send.

### Step 3: Read the news page

Open http://localhost:8790/news/ and the cards are there. Swipe or use the arrow keys to move through the day.

- **Expect:** The day's cards show, one at a time.
- **Fix if stuck:** Check that you are signed in, and that the news teammate may be seen by your company.

### Step 4: Break the gateway's check on purpose

The gateway's check is the last line between an invented link and the public page.

1. Open `src/server/tools/news.ts` and find `if (problems.length) return { deny` in the guard of `news.publish`.
2. Delete that line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`.

- **Expect:** The test fails with `"the news is refused when a card links to a story no source gave that day"`.
- **Fix if stuck:** Put the line back. Run the test again. It passes.

## 4. Code Pointer

- `src/server/teammates/news/graph.ts`: the news graph, with its steps in order.
- `src/server/tools/news.ts`: the gateway guard that refuses an edition with a card that links to a story no source gave.

## 5. Self-Check

- **Question:** Why does an invented link never reach the public news page?
- **Answer:** The gateway checks that every card links to a story a source gave that day. If one card fails, the whole edition is refused.

**Next:** [10. Send Safely and Score](10-send-safely-and-score.md)
