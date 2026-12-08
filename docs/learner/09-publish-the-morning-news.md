# Publish the morning news

## 1. Hook & Goal

**The problem:** A news edition can hold a link the model invented. You would find it only when a reader clicks a dead link on the public page. Each card must come from a real source before it goes live.

**Your goal:** You start an edition by hand and release it from the board. Then you read the cards on Mission Control's news page.

**Before you start:** 

The stack is running and you can sign in to Mission Control. The news sources are public, so there is no key to set.
An `EXA_API_KEY` in `.env` adds Exa as another source. Exa is a search service.

## 2. Picture & Mental Model

<!-- canvas -->
![Add a second teammate without copying.](../images/canvas/add-a-second-teammate-without-copying.svg)

> **Shows:** a news teammate added on the same runtime as the first.

Step through [Add a second teammate without copying](https://canvas.learnwithparam.com/case.html#teammates/16) one part at a time.
<!-- /canvas -->

The news teammate is a graph in `src/server/teammates/news/graph.ts`:

| Node | What it does |
| --- | --- |
| `collect` | Reads RSS feeds, Hacker News and GDELT, plus Exa with a key. Drops stories it published before. |
| `dedupe` | Removes repeats: the same link, or the same headline from two sources. Plain code. |
| `select` | A deeper-look model call picks up to five stories. |
| `write` | Checks each article for orders aimed at an AI. Then it writes one card: a headline, three points and why it matters. |
| `check` | Plain checks on every card. |
| `publish` | Hands the edition to the outbox through the gateway. |

The gateway checks the edition again before it takes it, in `editionProblems`.
Every card must link to a story a source gave that day. No card may repeat an earlier edition or this one.

The teammate starts quiet. Quiet means its messages wait as drafts until a person sends them.
So its edition waits as a draft on the board until a person releases it.

The dispatcher is the process that sends what the outbox holds.
It then writes the day's cards to the stack's storage, in `src/server/news-shelf.ts`. Mission Control serves them at `/news/`, to people of that company who may see the news teammate.

With `NEWS_TARGET=github`, the dispatcher commits the cards to your fork of this repo instead. GitHub Pages is a free way to publish a site from a repo. It then puts the cards live. The README says how to set that up.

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

| Piece | What it does | Why you check it |
|---|---|---|
| News graph | Two model calls and plain code | The model writes and code checks |
| Guard | Refuses a card the sources did not give | An invented link cannot go live |
| Edition | Waits for a person | Nothing goes live alone |
| News page | Shows the cards on Mission Control | It is what readers see |

**The piece we add.** A second teammate in fixed steps. Code collects stories and removes repeats, and a model picks a few and writes one card for each. A card is one story on the news page.

**Why this piece.** Code checks that each card links to a story a source gave that day. The new teammate reuses the invoice one's inbox, worker and gateway. You do not build the system twice. For example, a card with a made-up link is refused.

**What it costs.** A good story from outside the sources is left out. A new teammate starts quiet: its edition waits as a draft until a person releases it.

## 3. Hands-On Steps

### Step 1: Start the edition now

The edition runs at seven on working mornings. To start it now, move its timer:

```bash
docker exec teammates-platform-postgres-1 \
  psql -U teammates -d teammates -c "UPDATE timers SET fire_at = now() WHERE teammate = 'news' AND name = 'edition'"
```

Expect: the scheduler fires the edition within a few seconds.

Watch the news card move through Working to the outbox as a draft.
Open it. Read the cards, then send them.

**Fix if stuck:** If nothing starts, check that `npm run scheduler` is running.

### Step 2: Read the news page

Open http://localhost:8790/news/ and the cards are there.
Swipe or use the arrow keys to move through the day.

![The news cards](../images/news.png)

> **Shows:** the news cards.

Expect: the cards from the edition are on the page, and the arrow keys move through them.

**Fix if stuck:** If the page is empty, check that you sent the edition from its card.

### Step 3: Break it and watch the test fail

The gateway's check is the last line between an invented link and the public page.

1. Open `src/server/tools/news.ts` and find `if (problems.length) return { deny` in the guard of `news.publish`.
2. Delete that line.
3. Run `npx tsx --test src/server/gateway-app.test.ts`. This test in `src/server/gateway-app.test.ts` fails:

   ```text
   "the news is refused when a card links to a story no source gave that day"
   ```

4. Put it back. It passes.

**Expect:** the test named above fails. It passes again when you put the line back.

**Fix if stuck:** If the test still passes, save the file and run the test again. If it fails after you put the line back, undo your change with `git restore` on that file.

## 4. Code Pointer

- `src/server/tools/news.ts` is the file you change in the last step.
- `src/server/gateway-app.test.ts` holds the test that fails.

**What you have now:**

- A daily news graph with two model calls and plain code around them.
- A check that refuses any card the sources did not give.
- An edition that waits for a person, then goes live on Mission Control's news page.

## 5. Self-Check

**Question:** What stops an invented link from reaching the news page?

**Answer:** The gateway checks every card against its sources before it publishes. It refuses a card the sources did not give. A person also releases the edition.

**Next:** [Send safely, then score the teammate](10-send-safely-and-score.md).
