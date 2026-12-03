---
needs: []
same-files-as: [1]
---

# Phase 2 — The menu only

**Goal:** `/pool` always opens the menu: the typed `/pool гра розмір час` goes, with its parser, its error replies and its mentions in the copy.

**Outcome:** `/pool`, with or without anything after it, opens the menu, and the command menu reads `Відкрити пул`. Free. Low risk: the menu already opens every pool the friends use; other games come back in phase 3, which ships in the same PR.

**Files to touch:**
- `test/helpers/pools.ts` (new); `test/pools/pool-handlers.test.ts`, `pool-callbacks.test.ts`, `pool-alarm.test.ts`, `pool-menu-taps.test.ts`, `pool-rules.test.ts`; `test/pools/pool-args.test.ts` (deleted); `test/scripts/telegram-setup.test.ts`
- `src/pools/pool-handlers.ts`, `src/pools/pool-args.ts` (deleted), `src/pools/pool-rules.ts`, `src/pools/pool-menu.ts`, `src/pools/pool-menu-taps.ts`, `src/pools/pool-messages.ts`, `src/texts.ts`
- `docs/specs/mvp/design.md`, `docs/specs/pool-menu/design.md`, `README.md`

## Implementation guidance

- **Tests first, with no behavior change** (`technical.md` → *Tests open pools through the menu*):
  move every test that opens a pool by a typed `/pool` onto `openFromMenu`, while the typed form
  still works, and keep each test's assertions. What legitimately changes: the game (CS2 or Мафія),
  a time picked as a menu time, and the opening dated by the room's clock rather than the message.
  The suite is green before any source changes.
- **Then the removal**: `/pool` replies with the menu whatever follows it; `parsePoolArgs`, its
  types, `argsErrorText` and the three error texts go; `startOf` moves beside `closingTime` with its
  tests, `POOL_SIZES` into the menu. `tsc` and Biome's unused-code checks find what's left.
- **Then the copy and docs**: the game step's second line, `commandMenu.pool`, and the design docs
  of mvp (the `/pool` grammar row, its error rows, the command menu) and pool-menu (`/pool` with
  nothing after it, games by command), each pointing here. The README says `webhook` refreshes the
  command menu.

## Deliverables

- [ ] Tests open pools through the menu (`openFromMenu`), each asserting what it asserted before; the suite passes unchanged in `src/`
- [ ] `/pool` with anything after it replies with the menu; `parsePoolArgs`, `argsErrorText` and the typed form's error texts go; `startOf` moves into `pool-rules.ts` and `POOL_SIZES` into `pool-menu.ts`
- [ ] The game step reads `🎮 Новий пул — у що граємо?`, the command menu `Відкрити пул`; mvp's and pool-menu's design.md and the README say `/pool` opens the menu

## Phase-local notes

- Between this phase and phase 3, only CS2 and Мафія open. Both ship in one PR, so the chat never
  sees that gap.
