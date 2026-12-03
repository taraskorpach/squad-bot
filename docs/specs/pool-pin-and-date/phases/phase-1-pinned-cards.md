---
needs: []
---

# Phase 1 — Pinned cards

**Goal:** A pool's card is pinned, with no notification, as soon as it posts, and unpinned by its id when the pool closes.

**Outcome:** Every open pool sits in the chat's pinned bar until it closes, by ✖️ or three hours after its start, so nobody scrolls to find the card; no extra notification. Free. Low risk: a refused pin or unpin is only logged, and nothing else the bot does changes.

**Files to touch:**
- `src/pools/pool-card.ts`, `src/pools/pool-actions.ts`
- `test/pools/pool-handlers.test.ts`, `test/pools/pool-callbacks.test.ts`, `test/pools/pool-alarm.test.ts`
- `docs/specs/mvp/design.md` (cards are pinned; pinning leaves *Out of scope*), `README.md` (the pin right is used)

## Implementation guidance

- **Two calls, each its own `attempt`** (`technical.md` → *Pinned cards*): `pinCard` and `unpinCard`
  beside `postCard`. Give `unpinCard` a required `messageId: number`, so an unpin without an id,
  which Telegram reads as the newest pin of anyone's, can't be written.
- **Pin in `postCard`**, after `saveCard` and before the opening tags. Opening a pool and the alarm's
  late post both run it; test both.
- **Unpin in `showClose`**, after `refreshCard` and before the author's message, so both closes
  (✖️ and the alarm's) get it. A pool with no `messageId` sends nothing.
- The fake answers `pinChatMessage` and `unpinChatMessage` with `true`; `telegram.fail` gives a
  refusal. Check the order of calls (card, pin, tags) with `telegram.calls()`'s methods.

## Deliverables

- [ ] A posted card is pinned without a notification before its opening tags, by `/pool` and by the alarm's late post; a refused pin is logged and the tags still go out
- [ ] Closing a pool, by ✖️ or by the alarm, unpins its card by its id after the card turns final; a pool whose card never posted unpins nothing
- [ ] mvp's design.md and the README say cards are pinned while open

## Phase-local notes

- Pools open at the deploy were never pinned: their close sends an unpin that changes nothing, and
  its refusal, if Telegram answers with one, is only logged.
