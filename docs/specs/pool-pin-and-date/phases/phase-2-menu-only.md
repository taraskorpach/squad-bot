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

The council reshaped this phase (`research/phase-2/2026-12-03-menu-only-council-plan.md`).

- **Tests first, with no behavior change** (`technical.md` → *Tests open pools through the menu*):
  the helper and its drift test, then one test file per commit (callbacks, handlers, alarm), each
  green, each keeping its assertions. What legitimately changes: the game (CS2 or Мафія), a time
  as the menu takes it, and the opening dated by the room's clock, kept in a `let now` the file
  moves itself. Test names say what they test. The suite is green before any source changes.
- **Then the removal, red first**: a test that `/pool cs2 5 21:00` replies with the menu under
  `Пул тепер відкривається лише кнопками 👇`; then `parsePoolArgs`, its types, `argsErrorText` and
  the three error texts go; `startOfTime` and `startOfFullHour` move into `pool-rules.ts` with
  their tests; `POOL_SIZES` goes. The grep in technical.md is the guard: nothing else finds an
  unused export.
- **Then the copy and docs**: the game step's second line, `commandMenu.pool`, stale comments, and
  the design docs of mvp (the `/pool` grammar row, its error rows, the command menu) and pool-menu
  (`/pool` with nothing after it, games by command), each pointing here. The README says `webhook`
  refreshes the command menu.

## Deliverables

- [ ] Tests open pools through the menu (`openFromMenu`, `completingTap`, a drift test against the real menu), one file per commit, each asserting what it asserted before; the suite passes unchanged in `src/`
- [ ] `/pool` with anything after it replies with the menu under `Пул тепер відкривається лише кнопками 👇`; `parsePoolArgs`, `argsErrorText` and the typed form's error texts go; `startOfTime` and `startOfFullHour` live in `pool-rules.ts`; `POOL_SIZES` goes; the grep finds nothing
- [ ] The game step reads `🎮 Новий пул — у що граємо?`, the command menu `Відкрити пул`; mvp's and pool-menu's design.md and the README say `/pool` opens the menu

## Phase-local notes

- Between this phase and phase 3, only CS2 and Мафія open. Both ship in one PR, so the chat never
  sees that gap.
