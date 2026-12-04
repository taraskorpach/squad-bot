# Pool Pin and Date — Technical

Builds on the pools feature (`docs/specs/mvp/technical.md` → *Pools*, *Timers*) and the menu
(`docs/specs/pool-menu/technical.md`). One migration: a pool remembers its card is pinned.

## Pinned cards (phase 1)

Shaped by the phase's council (`research/phase-1/2026-12-03-pinned-cards-council-plan.md`): a
refused pin is cosmetic, a refused unpin leaves a closed card pinned, so only the unpin is retried,
by the alarm.

### Storage: migration 7

```sql
ALTER TABLE pools ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;
```

`Pool.pinned: boolean`: Telegram accepted the card's pin, and no unpin has been accepted since.
Every pool open at the deploy reads `false`. `markPinned(sql, poolId, pinned)` sits in
`src/pools/pool-store.ts`.

### The pin

`postCard` (`src/pools/pool-card.ts`) pins after the opening tags: `room.api.pinChatMessage(
room.chatId, messageId, { disable_notification: true })` inside `attempt('pools: pinning the
card', …)`, and `markPinned(…, true)` once Telegram accepts. Opening a pool and the alarm's late
post both run it. A tap that adopts a card whose id was lost (`adoptCard`) doesn't pin it. A
refusal (no pin right) is logged and never retried.

### The unpin: a timer action

A closed pool whose card is pinned has one timer action, `unpin`, due at once (its `at` is the
pool's `openedAt`, as `post-card`'s is), held back by `timer_retry_at` after a failure:

- `dueTimes` (`src/pools/pool-timers.ts`): a closed pool gives `unpin` while `pinned`, and nothing
  else. `nextDue` takes every pool it's handed and lets `dueTimes` decide; the midnight relabel
  stays for open cards.
- The schedule's source: `TIMERS.nextDue` (`src/bot.ts`) and `runDueTimers`' action loop read
  `poolsWithTimers(sql)` (`pool-store.ts`): `status = 'open' OR pinned = 1`. The midnight
  re-render still loops `openPools`.
- The action (`ACTIONS` in `pool-alarm.ts`) is `unpinCard(room, pool)` (`pool-card.ts`):
  `room.api.unpinChatMessage(room.chatId, messageId)` inside `attempt('pools: unpinning the card',
  …)`, then `markPinned(…, false)` once Telegram accepts; true when done. The id comes from a
  pinned pool's `messageId`, so the id-less unpin, which Telegram reads as "the newest pin, whoever
  made it", is never sent. `unpinAllChatMessages` is never called.
- A refusal goes through `recordTimerFailure` like any timer action: tried again after 1, 2 and 4
  minutes, then `giveUp` marks the pool unpinned, so the alarm stops.

Every close reaches it without a change to the close: `commitClose` already calls `room.arm()`,
and the object's queue runs the alarm after the closing task (`src/chat/chat-room.ts:46-48`). The
author's ✖️, the auto-close and the alarm's give-up close (`giveUp`'s bare `closeOpenPool`) all
leave a closed, pinned pool. `showClose` stays as it is.

The test fake (`test/helpers/telegram.ts`) answers both methods with `true`;
`telegram.fail('pinChatMessage', { status: 400, description: 'not enough rights to manage pinned
messages in the chat' })` gives a refusal. Tests run the unpin with `runDurableObjectAlarm`.

## The menu only (phase 2)

Shaped by the phase's council (`research/phase-2/2026-12-03-menu-only-council-plan.md`).

- **`/pool`** (`src/pools/pool-handlers.ts`) replies with `menuScreen(menuFor(author), clock)`;
  `ctx.match` is never read. The parse branch and its error reply go. (The council's line for a
  typed `/pool` was dropped on Taras's word: nobody types one.)
- **`src/pools/pool-args.ts` goes.** `parsePoolArgs` and its types go with it. The two time rules
  move to `src/pools/pool-rules.ts`, beside `closingTime`, named for what they do:
  `startOfTime(time, now)` (was `startOf`: under an hour past means now, older means tomorrow) and
  `startOfFullHour(hour, now): number | 'passed'` (today's full hour, out of `startOfChoice`).
  `startOfChoice` in the taps stays a switch over them. `POOL_SIZES` goes: `seatsOf` takes a size
  only when a seat button carries it (`SEAT_ROWS.flat()`). `MAX_GAME_LENGTH` returns in phase 3's
  name rule.
- **Copy** (`src/texts.ts`): `pool.replies.badSize`, `badTime` and `badToken` go, and
  `argsErrorText` in `pool-messages.ts` with them. `commandMenu.pool` becomes `Відкрити пул`.
  `pool.menu.pickGame` loses its second line. Comments that describe a typed or "bare" `/pool` say
  what is true now; `PoolRequest.openedAt` is when the pool opened.
- **No checker finds leftovers**: `tsconfig.json` has no `noUnusedLocals`, and Biome's preset
  doesn't flag unused exports. The guard is a grep across `src`, `test`, `scripts` and the README
  for every removed name and for `bare /pool`, `typed`, `by command`, `[гра]`, `sent /pool`.
- **The command menu** in Telegram changes only when the setup script's `webhook` runs again
  (`scripts/configure-telegram.ts` calls `setMyCommands` there). The README says so.

### Tests open pools through the menu

`test/helpers/pools.ts` (new) opens a pool with the menu's completing tap, the one tap that
carries the whole menu (each button carries every choice so far):

```ts
await openFromMenu(stub, { by: users.taras, game: 'CS2', seats: 5, at: '21:00' });
```

- `game` is a name from `texts.pool.menu.games`; an unknown one throws. `at` is `'now'` or a time
  as typed, which follows 🕓 Інший час's rule. It returns the `/pool` id the card replies to.
- `completingTap(choice)` builds the update alone, for a test that arms a failure first. Each tap
  gets a fresh menu id and `/pool` id (`freshMessageId`, exported by `test/helpers/updates.ts`):
  the menu's double-tap guard holds a menu id for a minute (`pool-menu-taps.ts:20`).
- No `/pool` update is sent, so a `telegram.fail('sendMessage')` still hits the card.
- A drift test in `test/pools/pool-menu-taps.test.ts` walks the real menu from `/pool`, reading
  each step's buttons, and checks its last button carries `completingTap`'s data.
- A tap dates the opening by the room's clock. Each test file keeps its clock in a `let now` it
  moves itself, as `pool-alarm.test.ts` does: open at the opening time, then move on.
- Rooms that open pools add `poolMenu` to their features. Until phase 3 the game is CS2 or Мафія.

## A typed game (phase 3): dropped

Dropped on 2026-12-04, before any code: the menu keeps CS2 and Мафія only (Taras). What was
weighed is in `research/phase-3/`; nothing of it was built.

## Another day (phase 4)

Shaped by the phase's council (`research/phase-4/2026-12-04-another-day-council-plan.md`).

### The Kyiv calendar (`src/kyiv-time.ts`)

Temporal stays inside this module; the menu and the labels get plain data:

- `CalendarDay { year, month, day }`; `kyivDay(ms)` is the one bridge from an instant to a date.
- `calendarDay(year, month, day)`: the date, or nothing when it isn't real (Temporal's
  `overflow: 'reject'`): the button data is parsed into a value, not checked beside it.
- `daysAfter(now, count)`: the `count` Kyiv dates after `now`'s, stepping dates, never 24 hours.
- `weekdayOf(day)`: 1 (Monday) to 7 (Sunday).
- `instantOn(day, time)`: `time` on that Kyiv date, by Temporal's compatible rule, as
  `occurrencesAround` does.
- `daysBetween(from, to)` and `dayAndMonthOf(day)` work on dates; `daysFrom(now, ms)` and
  `dayAndMonth(ms)` keep their signatures for their callers (the cards and the баян) and go through
  `kyivDay` to them, so one rule counts days and one formats them.

Tests put `now` near midnight across each DST change
(`docs/specs/_ledger/principle-test-zone-windows-across-the-change.md`): the dates after 23:30 on
30.03.2030 and after 00:30 on 26.10.2030 are seven, none skipped or doubled; at 01:30 Kyiv, while
UTC still says the day before, tomorrow is Kyiv's. `calendarDay` refuses 30.02.2030, 29.02.2031
and a 13th month, and takes 29.02.2032.

### Labels

- `texts.weekdays`: `short` (`пн`…`нд`) for the card and the day buttons, and `on` (`понеділок`,
  `вівторок`, `середу`, `четвер`, `п'ятницю`, `суботу`, `неділю`) for the opening message.
- `startLabel(startsAt, now)` (`pool-format.ts`): two or more days ahead reads
  `{weekday} {dd.MM} о {HH:MM}`; the other cases are unchanged. `/pools` follows from it. From
  Friday 23:30, a start on Sunday at 00:30 reads `нд …`, not `завтра`.
- `openingWhen` (`pool-messages.ts`): two or more days ahead reads `на {weekday on}, {dd.MM} о
  {HH:MM}`, replacing `openingOnDate`.
- `squadCompleteText`: a start on a later day than `now` reads ` Старт {startLabel}.`; today's stays
  ` Старт о {HH:MM}.`.
- `closedByAuthorText` takes `now`: a start on a later day reads `({startLabel})`, today's or an
  earlier one `({HH:MM})`. `showClose` passes the room's clock.

### The relabel looks ahead

`relabelsAtMidnight` only asked about the next midnight, so a card five days ahead put the alarm on
its start and slept through `завтра` and `сьогодні` in a quiet chat. `nextRelabel(pool, now)`
(`pool-timers.ts`) gives the first midnight after `now`, before the pool closes, at which
`startLabel` changes; `nextDue` takes it. A test through the alarm moves the room's clock across
each midnight of a pool five days ahead.

### The menu's module splits first

`src/pools/pool-menu.ts` (235 lines) would cross 250 with this phase. Before anything new,
`src/pools/pool-menu-data.ts` takes the menu's state (`MenuState`, `MenuTime`, `MenuSeats`,
`CompleteMenu`, `MenuTap`, `menuFor`, `isComplete`), its button data (`encodeMenu`,
`encodeCancel`, `decodeMenu` and their codes) and `SEAT_ROWS`, the sizes the menu offers;
`pool-menu.ts` keeps the screens (`menuScreen`, `gameOf`). One green commit, tests moved with it.

### Button data: one time axis

🕓 Інший час's steps take an optional day instead of a second copy of them:

| `MenuTime` | Code | Step |
|---|---|---|
| `{ kind: 'days' }` | `d` | the seven dates |
| `{ kind: 'day', day }` | `dYYYYMMDD` | that day: 18:00–23:00, and 🕓 Інший час |
| `{ kind: 'other', day? }` | `[dYYYYMMDD]o` | the hour grid |
| `{ kind: 'other-hour', hour, day? }` | `[dYYYYMMDD]oHH` | the minutes |
| `{ kind: 'at', time, day? }` | `[dYYYYMMDD]HHMM` | complete: opens the pool |

`timeCode` writes the date prefix once and `timeOf` strips it once; the date parses through
`calendarDay`, and an unreal one decodes to nothing. The longest data,
`m:9092183208:1:10:d203011212130`, is 31 bytes against Telegram's 64; one test pins that literal,
and every other state round-trips. The screens read `day` for their header and their `← Назад`.

### Taps: one rule

`startOn(day, time, now): number | 'passed'` (`pool-rules.ts`) is the moment of `time` on `day`,
or `passed` when it is at or before `now` or `day` is more than seven days after today. A full hour
from the time step is `startOn(today, …)`; `startOfFullHour` goes. 🕓 Інший час without a day
keeps `startOfTime`'s hour of grace; with a day it has none, since a gone moment means the menu
was left open. `passed` answers one toast, `texts.pool.menu.timePassed`: `Цей час уже минув — обери
інший` (it replaces `hourPassed`), then shows the time step for a full hour and the seven dates,
fresh, for a day.

### Tests

`PoolChoice.on` (`'2030-11-21'`) opens a pool on a date through the helper, and the drift test
walks 📅 Інший день → a date → 21:00 too.


## Files

```
src/
  kyiv-time.ts            + CalendarDay, daysAfter, weekdayOf, instantOn; twoDigits     phase 4
  texts.ts                the typed form's copy goes; the day steps; weekdays;
                          later-day labels; commandMenu.pool                            phases 2, 4
  bot.ts                  the alarm's schedule reads poolsWithTimers                    phase 1
  chat/schema.ts          migration 7: pools.pinned                                     phase 1
  pools/
    pool-store.ts         Pool.pinned, markPinned, poolsWithTimers                      phase 1
    pool-card.ts          postCard pins; unpinCard                                      phase 1
    pool-timers.ts        the unpin of a closed, pinned pool; nextRelabel               phases 1, 4
    pool-alarm.ts         runs and gives up the unpin                                   phase 1
    pool-actions.ts       the close message names a later day                           phase 4
    pool-handlers.ts      /pool always replies with the menu                            phase 2
    pool-args.ts          deleted; POOL_SIZES goes                                      phase 2
    pool-rules.ts         + startOfTime; startOn replaces startOfFullHour               phases 2, 4
    pool-messages.ts      argsErrorText goes; later-day labels                          phases 2, 4
    pool-format.ts        startLabel for later days                                     phase 4
    pool-menu-data.ts     the menu's state and button data, split out; the d… codes     phase 4
    pool-menu.ts          the screens: the day steps                                    phase 4
    pool-menu-taps.ts     📅 and its steps                                              phase 4
test/
  helpers/pools.ts        open a pool through the menu (new)                            phase 2
  pools/*.test.ts, kyiv-time.test.ts, chat/schema.test.ts, scripts/telegram-setup.test.ts
docs/specs/mvp/design.md, docs/specs/pool-menu/design.md, README.md                     phases 1, 2, 4
```

## Testing

- **Pure:** the button data round-trips with the new codes, stays under 64 bytes and rejects
  unreal dates; each new screen's text and keyboard; the Kyiv calendar across both DST changes;
  every label in design.md's table, today, tomorrow, later and a day behind.
- **Through the object** (`roomWith`, as the pool tests do): a posted card is pinned without a
  notification after its tags, by `/pool` and by the alarm; a refused pin still tags and leaves
  nothing to unpin; after ✖️, the auto-close or a give-up close, the alarm unpins the card by its
  id, and a refused unpin is tried after 1, 2 and 4 minutes, then given up; `/pool cs2 5 21:00`
  replies with the menu; 📅 → day → hour → minute opens a pool on that date; a passed moment
  toasts and shows the day step.
- **Migration 7** on an object holding pools and events from migration 6.
