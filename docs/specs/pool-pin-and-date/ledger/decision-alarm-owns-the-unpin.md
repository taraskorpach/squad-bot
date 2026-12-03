---
kind: decision
applies-to: [general]
created: 2026-12-03T19:04:28+02:00
---

# The alarm owns the unpin: a closed pool whose card is pinned owes it one action

`pools.pinned` (migration 7) is set once Telegram accepts a card's pin and cleared once it accepts
the unpin. While a closed pool is `pinned`, `dueTimes` (`src/pools/pool-timers.ts`) gives it one
action, `unpin`, due at once and retried after 1, 2 and 4 minutes like every timer action, then
given up. The schedule's source is `poolsWithTimers` (open, or closed and pinned), not
`openPools`; the midnight re-render still loops the open ones.

Why: a refused unpin with no second try leaves a closed card pinned, which is what pinning is
meant to end (phase 1 council). A refused pin is only logged: it leaves the chat as it was.

What it means for later work:

- mvp's "a closed pool can't fire" now has one exception, and `nextDue` no longer filters to open
  pools: every rule for a closed pool goes through `closedPoolTimes`.
- After any close of a pinned card, the alarm is due at once. A test that expects "nothing left"
  after a close runs `runDurableObjectAlarm` once more for the unpin
  (`test/pools/pool-alarm.test.ts`, *the auto-close*).
- `showClose` doesn't unpin; don't add a second path there.
