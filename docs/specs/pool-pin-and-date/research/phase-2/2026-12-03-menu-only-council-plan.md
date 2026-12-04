# Phase 2: persona council on the plan (2026-12-03)

Scope: removing the typed `/pool` and moving every test that opened a pool by it onto the menu's
completing tap; a harness change plus a deletion. Council: Kent Beck (test helpers that keep a
test's meaning, small steps), Linus Torvalds (dead code, where each rule lives), one of the seven
friends (what the chat sees after the change). Standing questions: maintainability and clean
architecture, Kent; layers, smells and clean code, Linus.
Inputs: the recon and preflight notes beside this file, `phases/phase-2-menu-only.md`,
`src/pools/pool-handlers.ts`, `pool-args.ts`, `pool-rules.ts`, `pool-menu.ts`, `pool-menu-taps.ts`,
`pool-messages.ts`, `src/texts.ts`, `test/helpers/updates.ts`, the four pool test files,
`design.md`. Opinions only.

## Verdicts

| Question | Kent Beck | Linus | A friend in the chat |
|---|---|---|---|
| What will hurt | A helper tap no real menu can be shown to reach; a clock seam that silently re-dates the opening (`pool-callbacks.test.ts:205-206`); test names that lie after the move (`pool-handlers.test.ts:124`) | `POOL_SIZES` kept beside `SEAT_ROWS` (`pool-menu.ts:54-57`), the same range twice; stale prose about a typed or bare `/pool` in six places; the full-hour rule left in the tap handler (`pool-menu-taps.ts:81-92`) | `/pool cs2 5 21:00` from habit gets a menu with no word why: "бот зламався?" |
| What to change | Game by name and time as the chat writes it in the helper; one drift test that walks the real menu to the helper's tap; a clock visible in each test; one test file per commit | Delete `POOL_SIZES`; both time rules into `pool-rules.ts`, named for what they do; a grep for stale prose too; a five-line handler | Say it once, on the menu: the pool opens with buttons now |
| What will bite | The clock now dates the opening and drives every later rule | Shipping this phase without the ✏️ one leaves Dota unopenable | The same habit, a half-finished menu, nobody's pool that evening |

## Adopted

| What changes in the plan | Why (lens or persona) |
|---|---|
| `openFromMenu(stub, { by, game: 'CS2', seats, at: 'now' | 'HH:MM' })` in `test/helpers/pools.ts`, returning the `/pool` id; the game by its name (an unknown name throws), the time as typed (`at` follows the 🕓 Інший час rule); `completingTap` builds the update alone, with a fresh menu id and `/pool` id from `freshMessageId` (exported by `updates.ts`) | Kent: a reader sees the pool, not an index; a distinct name from `pool-menu-taps.test.ts`'s own `menuTap` |
| One drift test in `pool-menu-taps.test.ts`: walk the menu from `/pool` by reading each step's buttons, and the last button's data equals `completingTap`'s | Kent: the shortcut stays honest when the menu changes |
| Each test file keeps its clock in a `let now` it moves itself, as `pool-alarm.test.ts` does; `poolOf` and `roomKnowing` open at `OPENED_AT`, then move `now`; no clock seam can re-date the opening | Kent, in the house idiom |
| One test file moved per commit, green each time; then the red test for `/pool` with text; then the deletion | Kent |
| Test names that say what they test: "dated when the pool opened", `describe('opening a pool')` | Kent |
| `POOL_SIZES` goes: `seatsOf` takes a size only when a seat button carries it (`SEAT_ROWS.flat()`) | Linus: one list of sizes |
| `startOf` becomes `startOfTime(time, now)` and the full-hour rule `startOfFullHour(hour, now): number | 'passed'`, both in `pool-rules.ts` beside `closingTime`; `startOfChoice` stays a switch in the taps | Linus: domain rules out of the Telegram handler; phase 4's day rule joins them |
| The guard greps removed names and stale prose (`bare /pool`, `typed`, `by command`, `[гра]`, `sent /pool`) across `src`, `test`, `scripts` and the README | Linus |
| `/pool` with text after it gets the menu with one line above it: `Пул тепер відкривається лише кнопками 👇` | The friend: a habit gets an answer, not silence |

## Not adopted, and why

- **Keeping the game step's "other games by command" line until ✏️ lands** (Linus): phases 2 and 3
  ship in one PR, and the line points at a command that no longer works.
- **Pre-filling the menu from typed text** (the friend): it keeps the parser Taras asked to remove.
- **Fewer taps for "tomorrow at 21"**, **a reply prompt that says how to reply**, **`Завтра` on the
  time step**: phases 3 and 4's to decide; they go into those phases' plans.
- **`/join` without a reply landing in a later day's pool** (the friend): a change to an mvp
  decision; asked of Taras at the PR moment, with the later-day pools in front of him.
