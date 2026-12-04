---
needs: [2]
---

# Phase 2a — No /join

**Goal:** `/join` is gone, with everything only it used: its reply, its rules and the message-to-pool record.

**Outcome:** `/join` leaves the bot and its command list; people answer a pool with the card's buttons, as they already do (Taras: «ми не користуємось цим взагалі»). Free. Low risk: nothing else reads what goes.

**Files to touch:**
- `src/pools/pool-handlers.ts`, `src/pools/pool-rules.ts`, `src/pools/pool-store.ts`, `src/pools/pool-card.ts`, `src/texts.ts`
- `test/pools/pool-handlers.test.ts`, `test/pools/pool-rules.test.ts`, `test/pools/pool-callbacks.test.ts`, `test/scripts/telegram-setup.test.ts`
- `docs/specs/mvp/design.md`, `docs/specs/pool-pin-and-date/design.md`, `README.md`

## Implementation guidance

Added on 2026-12-04, when the phase 4 council asked where `/join` should land once pools can
wait for a later day; Taras answered by removing it.

- **Red first**: a test that `/join` gets no answer and joins nothing, as any unknown command; then
  the handler, `joinTarget`, `newestOpenPool` and `poolOfMessage` go, and their tests.
- **`pool_messages` loses its only reader** (`poolOfMessage`), so its writes go too:
  `savePoolMessage` in `saveCard`, `adoptCard` and `postUnderCard`. The table stays as it is: no
  migration drops data. Tests that counted its rows go.
- **Copy**: `pool.replies.closedPool` and `commandMenu.join` go; `noOpenPool` stays for `/pools`.
  The command menu changes in Telegram once `webhook` runs again (README).
- The grep guard: `/join`, `joinTarget`, `newestOpenPool`, `poolOfMessage`, `savePoolMessage`,
  `closedPool` find nothing in `src`, `test`, `scripts` or the README.

## Deliverables

- [x] `/join` goes: its handler, `joinTarget`, `newestOpenPool`, `poolOfMessage`, the `closedPool` reply and the command menu's `join` line, with their tests
- [x] Nothing writes `pool_messages` any more: `savePoolMessage` goes from the card's posts and adoption; the table stays, unread
- [x] mvp's design.md, this spec's design.md and the README drop `/join`
