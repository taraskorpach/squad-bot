---
needs: []
---

# Phase 1 — Pinned cards

**Goal:** A pool's card is pinned, with no notification, once it posts, and the alarm unpins it by its id when the pool closes, retrying a refusal.

**Outcome:** Every open pool sits in the chat's pinned bar until it closes, by ✖️ or three hours after its start, so nobody scrolls to find the card; no extra notification. Free. Low risk: one migration that adds a column holding 0 for every pool so far; a refused pin is only logged.

**Files to touch:**
- `src/chat/schema.ts` (migration 7), `src/pools/pool-store.ts`
- `src/pools/pool-card.ts`, `src/pools/pool-timers.ts`, `src/pools/pool-alarm.ts`, `src/bot.ts`
- `test/chat/schema.test.ts`, `test/pools/pool-store.test.ts`, `test/pools/pool-timers.test.ts`, `test/pools/pool-handlers.test.ts`, `test/pools/pool-callbacks.test.ts`, `test/pools/pool-alarm.test.ts`
- `docs/specs/mvp/design.md` (cards are pinned; pinning leaves *Out of scope*), `README.md` (the pin right is used)

## Implementation guidance

The council reshaped this phase (`research/phase-1/2026-12-03-pinned-cards-council-plan.md`): only
the unpin is retried, and the alarm owns it.

- **Migration first** (`technical.md` → *Storage: migration 7*), tested on an object holding
  migration 6's pools: they read `pinned: false`.
- **Then the pin**, in `postCard` after the opening tags; `markPinned` only once Telegram accepts.
  Opening a pool and the alarm's late post both run it; test both, and check the late card's pin
  against the stored card id. Assert the pin's place after the card and the last tag, not the
  whole call list.
- **Then the unpin**, pure first: `dueTimes` gives a closed, pinned pool `unpin` and nothing else,
  and `nextDue` stops filtering to open pools. Then the action (`unpinCard`, private Telegram call
  plus `markPinned(false)`), `poolsWithTimers` for the schedule, and `giveUp`. Through the object:
  ✖️ then the alarm, the auto-close then the alarm, a give-up close then the alarm, a refusal's
  retries. `showClose` doesn't change.
- The fake answers `pinChatMessage` and `unpinChatMessage` with `true`; `telegram.fail` gives a
  refusal.

## Deliverables

- [ ] Migration 7: `pools.pinned`, 0 for every pool so far, read as `Pool.pinned` and written by `markPinned`
- [ ] A posted card is pinned without a notification after its opening tags, by `/pool` and by the alarm's late post, and the pool remembers it; a refused pin is logged, the tags still go out, and nothing is remembered
- [ ] A closed pool whose card is pinned gets the `unpin` timer action: the alarm unpins the card by its id right after ✖️, the auto-close or a give-up close, tries a refusal again after 1, 2 and 4 minutes, then gives up
- [ ] mvp's design.md and the README say cards are pinned while open

## Phase-local notes

- Pools open at the deploy read `pinned: false`, so their close unpins nothing.
- The unpin's `at` is the pool's `openedAt`, always past, so it is due the moment the pool is
  closed and pinned; `timer_retry_at` holds it back after a refusal.
