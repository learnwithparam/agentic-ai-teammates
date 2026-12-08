# Where the article's ideas live in this repo

The article [Building always-on agents](https://claude.com/resources/articles/building-always-on-agents) names five building blocks. This page calls them **primitives**. A primitive is one basic part that an always-on agent needs.

The rows marked Setup, Run or Context are not among the five. They are the other work you need around them. Each row points to the lesson that builds that part, and to the file where it lives.

A test checks that every file named here exists. It also checks that every lesson has a row, and that all five primitives are here.

| Primitive | What the article asks for | Lesson | File |
| --- | --- | --- | --- |
| Setup | One stack that a learner starts on a laptop | [Start the stack](learner/00-start-the-stack.md) | `infra/docker-compose.yml` |
| Setup | Real apps for the teammates to work in | [Meet the apps](learner/01-meet-the-world.md) | `apps/quirkbooks/main.ts` |
| Inbox | Keep each event until its work is done, and batch quick messages | [Catch every event](learner/02-catch-every-event.md) | `src/server/inbox.ts` |
| Run | Runs, sessions and bounded work | [Bound the agent loop](learner/03-bound-the-agent-loop.md) | `src/server/run.ts` |
| Run | Check untrusted text inside the run | [Read an invoice](learner/04-read-an-invoice.md) | `src/server/teammates/screen.ts` |
| Permissions | Plain-code checks that the model cannot talk its way past | [Check every invoice](learner/05-check-before-you-post.md) | `src/server/checks.ts` |
| Permissions | A credential proxy, one policy per tool, and a person for risky calls | [Ask a person before a risky action](learner/06-ask-before-acting.md) | `src/server/gateway-app.ts` |
| Context | Keep the fixed part of each call small, and send each call to the right model | [Route each call](learner/07-route-to-the-right-model.md) | `src/server/router.ts` |
| Timers | Schedules, reminders and follow-ups that the agent sets for itself | [Follow up on time](learner/08-remember-and-follow-up.md) | `src/server/timers.ts` |
| Memory | Instructions, an index, what was already reported, notes, progress, and a weekly tidy | [Follow up on time](learner/08-remember-and-follow-up.md) | `src/server/memory.ts` |
| Outbox | Hand work to the outbox, and never send inside the run | [Publish the morning news](learner/09-publish-the-morning-news.md) | `src/server/teammates/news/graph.ts` |
| Outbox | Start quiet, pace the sends, and earn trust with evals | [Send emails safely](learner/10-send-safely-and-score.md) | `src/server/outbox.ts` |
| Setup | Run the same stack on a server | [Run on a server](learner/11-deploy-for-real.md) | `deploy/docker-compose.yml` |
| Permissions | A new job reuses all five, with a person on every payment | [Build a payments teammate](learner/12-build-a-payments-teammate.md) | `src/server/teammates/payments/teammate.ts` |
| Permissions | Work that is handed over runs with the access of the person who asked | [Talk to a teammate](learner/13-talk-to-a-teammate.md) | `src/server/tools/team.ts` |
