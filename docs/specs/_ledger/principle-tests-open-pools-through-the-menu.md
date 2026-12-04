---
kind: principle
paths: [test/pools/**, test/helpers/pools.ts, src/pools/pool-menu.ts, src/pools/pool-menu-taps.ts]
created: 2026-12-04T11:42:08+02:00
seen-in: [pool-pin-and-date]
---

# Open a test pool with `openFromMenu`, on a clock the test file moves itself

The menu is the only way to open a pool, so tests open one with the menu's completing tap:
`openFromMenu(stub, { by, game: 'CS2', seats: 5, at: '21:00' })` (`test/helpers/pools.ts`), or
`completingTap(choice).update` when the test arms a failure first. The tap dates the pool by the
room's clock, so a test file keeps that clock in a `let now` it moves itself: open at the opening
time, then move on to the taps.

Why it bites:

- A tap carries no date. A fixed clock seam that sits a minute after the opening re-dates the
  pool, and a seam passed in by one test silently moves another's opening.
- The menu claims `menu:{message id}` for a minute so a double tap opens one pool
  (`src/pools/pool-menu-taps.ts`). Each `completingTap` gets a fresh menu id; reusing one opens
  one pool a minute, so a test that opens two sees one.
- No `/pool` update is sent: a posted menu would take a `telegram.fail('sendMessage')` meant for
  the card.

A drift test in `test/pools/pool-menu-taps.test.ts` walks the real menu and checks its last button
carries `completingTap`'s data. Change the menu's buttons and that test says the helper is stale.
