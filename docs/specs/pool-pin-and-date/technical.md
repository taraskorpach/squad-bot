# Pool Pin and Date — Technical

Builds on the pools feature (`docs/specs/mvp/technical.md` → *Pools*, *Timers*) and the menu
(`docs/specs/pool-menu/technical.md`). Two migrations: a pool remembers its card is pinned, and a
menu keeps a typed game while it waits for it.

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

## A typed game (phase 3)

Shaped by the phase's council (`research/phase-3/2026-12-04-typed-game-council-plan.md`).

### The menu's module splits first

`src/pools/pool-menu.ts` would cross 250 lines with this phase and the next. Before anything new,
`src/pools/pool-menu-data.ts` takes the menu's state (`MenuState`, `MenuTime`, `MenuSeats`,
`CompleteMenu`, `MenuTap`, `menuFor`, `isComplete`), its button data (`encodeMenu`,
`encodeCancel`, `decodeMenu` and their codes) and `SEAT_ROWS`, the sizes the menu offers;
`pool-menu.ts` keeps the screens (`menuScreen`, `gameOf`). One green commit, tests moved with it.

### Storage: migration 8

```sql
CREATE TABLE menu_games (
  message_id INTEGER PRIMARY KEY,           -- the menu's message
  author_id  INTEGER NOT NULL,
  game       TEXT,                          -- NULL until a message names the game
  asked_at   INTEGER NOT NULL,              -- when ✏️ was tapped, on the room's clock
  naming     INTEGER NOT NULL DEFAULT 1     -- 1 while plain messages may (re)name it
);
```

`src/pools/menu-store.ts` (new) is the only code that touches it:

| Function | Does | Through |
|---|---|---|
| `askGame(sql, menuId, authorId, at)` | `INSERT OR REPLACE` a row with no game, naming | `commit` |
| `forgetOldGames(sql, before)` | deletes rows asked before `before` (a day ago), called beside `askGame` | `write` |
| `menuGame(sql, menuId)` | `{ authorId, game?, naming, askedAt }`, or nothing | read |
| `namingMenuOf(sql, authorId, since)` | the author's newest naming row asked at or after `since` | read |
| `nameGame(sql, menuId, name)` | sets the game, and naming again | `commit` |
| `stopNaming(sql, menuId)` | a seat was tapped: plain messages no longer rename | `write` |
| `forgetGame(sql, menuId)` | deletes the row | `write` |

### Button data

The game field gains two codes; everything else in `m:{author}:{game}:{seats}:{time}` is as before:

| Code | Meaning |
|---|---|
| `-` | not chosen yet |
| `0`–`9` | an index into `texts.pool.menu.games` |
| `e` | ✏️ Інша гра: the name step |
| `c` | the typed name stored for this menu |

In the state, `game?: number | 'asking' | 'typed'`. The seats step is reachable from a listed game
or `c`, never from `e`. `menuScreen(state, now, typedName?)` stays pure. The taps resolve a typed
name before any screen and show the game step when none is stored, so no screen sees `typed`
without its name. The name step has a variant with the warning line.

### What counts as a name

`gameName(message)` (pure, in `pool-menu.ts`) reads a text message:

- no name when it carries a `url`, `text_link` or `mention` entity, or starts with `/`;
- the text with its whitespace collapsed to single spaces and trimmed;
- `too-long` over 32 characters, counted as code points.

The menu's edits are plain text, so a name goes into them as typed. The card and the messages
escape it, as they already escape the game.

### Which message names which menu

`namingGames` (`src/pools/pool-menu-names.ts`, new), registered in `FEATURES` right after
`poolMenu`, so a command ends at its own handler first and a link is counted by `trackShares`,
which runs first and passes it on:

1. A late message (`ctx.room.stale`): `next()`.
2. **A reply to a menu with a row** whose author sent it: that menu, at any step.
3. **A plain message**, with no `reply_to_message`, `quote` or `external_reply`: the author's newest
   menu that is `naming` and was asked within 10 minutes, by the room's clock.
4. A reply to anything else, or no menu: `next()`.

Then `gameName`: no name → `next()`; `too-long` → edit the menu to the name step with its warning;
a name → edit the menu to the seats step for it, and only once Telegram accepts the edit,
`commit(nameGame)`. A failed edit saves nothing, so the menu still asks and the next message tries
again. The bot sends no message of its own, and the author's message stays.

### Taps

- `e` (✏️ Інша гра): `forgetOldGames`, `commit(askGame)` with the room's clock, then the name step.
- A tap leading to the game step (`-`): `forgetGame`, then edit, so `← Назад` drops the name.
- A seat tapped on a typed game (`c`, seats set, no time yet): `stopNaming`.
- A tap with `c`: the name comes from `menuGame`; with none stored, the menu shows the game step.
- ✖️ Скасувати: `forgetGame`, then delete the menu as before.
- A complete menu with `c` opens the pool with the typed name, then `forgetGame`.

### Tests

`buttonData(markup, label)` and `press(stub, label, …)` move into `test/helpers/pools.ts`: a test
taps the button the last menu message showed, as a person does. One test per new code pins the
wire format, in the pure `test/pools/pool-menu.test.ts`. Every message a name test sends is dated
on the room's clock.


## Another day (phase 4)

### The Kyiv calendar (`src/kyiv-time.ts`)

Temporal stays inside this module; the menu and the labels get plain data:

- `CalendarDay { year, month, day }`.
- `daysAfter(now, count)`: the `count` Kyiv dates after `now`'s.
- The weekday, 1 (Monday) to 7 (Sunday), of a `CalendarDay` and of an instant.
- `instantOn(day, time)`: `time` on that Kyiv date, by Temporal's compatible rule, as
  `occurrencesAround` already does.
- Whether a year, month and day name a real date, for decoding button data.

Tests put a listed day across each DST change (`docs/specs/_ledger/principle-test-zone-windows-across-the-change.md`):
summer time starts 31.03.2030 and ends 27.10.2030.

### Button data

The time field gains:

| Code | Meaning |
|---|---|
| `d` | the day step |
| `dYYYYMMDD` | the hour step on that date |
| `dYYYYMMDDhHH` | the minute step for that hour |
| `dYYYYMMDDHHMM` | a chosen day and time: opens the pool |

`MenuTime` gains `day`, `day-hour`, `day-minute` and `on`, which completes the menu. The longest
data, `m:9092183208:c:10:d202612052130`, is 31 bytes against Telegram's 64. A date that isn't real
(`d20261332`) decodes to nothing, like any other foreign data.

### Taps

`startOfChoice` gives `instantOn(date, time)` for `on`. A moment at or before the room's clock
answers `Цей час уже минув — обери інший` and shows the day step again with fresh dates.

### Labels

- `texts.weekdays`: `short` (`пн`…`нд`) for the card and the day buttons, and `on` (`понеділок`,
  `вівторок`, `середу`, `четвер`, `п'ятницю`, `суботу`, `неділю`) for the opening message.
- `startLabel(startsAt, now)` (`pool-format.ts`): two or more days ahead reads
  `{weekday} {dd.MM} о {HH:MM}`; the other cases are unchanged. `/pools` and the midnight relabel
  follow from it.
- `openingWhen` (`pool-messages.ts`): two or more days ahead reads `на {weekday on}, {dd.MM} о
  {HH:MM}`, replacing `openingOnDate`.
- `squadCompleteText`: a start on a later day than `now` reads ` Старт {startLabel}.`; today's stays
  ` Старт о {HH:MM}.`.
- `closedByAuthorText` takes `now`: a start on a later day reads `({startLabel})`, today's or an
  earlier one `({HH:MM})`. `showClose` passes the room's clock.

## Files

```
src/
  kyiv-time.ts            + CalendarDay, daysAfter, weekdays, instantOn                phase 4
  texts.ts                the typed form's copy goes; the name and day steps; weekdays;
                          later-day labels; commandMenu.pool                            phases 2–4
  bot.ts                  the alarm's schedule reads poolsWithTimers; namingGames       phases 1, 3
  chat/schema.ts          migration 7: pools.pinned; migration 8: menu_games            phases 1, 3
  pools/
    pool-store.ts         Pool.pinned, markPinned, poolsWithTimers                      phase 1
    pool-card.ts          postCard pins; unpinCard                                      phase 1
    pool-timers.ts        the unpin action of a closed, pinned pool                     phase 1
    pool-alarm.ts         runs and gives up the unpin                                   phase 1
    pool-actions.ts       the close message names a later day                           phase 4
    pool-handlers.ts      /pool always replies with the menu                            phase 2
    pool-args.ts          deleted; POOL_SIZES goes                                      phase 2
    pool-rules.ts         + startOfTime, startOfFullHour                                phase 2
    pool-messages.ts      argsErrorText goes; later-day labels                          phases 2, 4
    pool-format.ts        startLabel for later days                                     phase 4
    menu-store.ts         a menu's typed game (new)                                     phase 3
    pool-menu-data.ts     the menu's state and button data, split out; codes e, c, d…   phases 3, 4
    pool-menu.ts          the screens: the name and day steps, gameName                 phases 3, 4
    pool-menu-taps.ts     ✏️, the typed game's taps; 📅 and its steps                   phases 3, 4
    pool-menu-names.ts    namingGames: which message names which menu (new)             phase 3
test/
  helpers/pools.ts        open a pool through the menu (new)                            phase 2
  pools/*.test.ts, kyiv-time.test.ts, chat/schema.test.ts, scripts/telegram-setup.test.ts
docs/specs/mvp/design.md, docs/specs/pool-menu/design.md, README.md                     phases 1, 2
```

## Testing

- **Pure:** the button data round-trips with the new codes, stays under 64 bytes and rejects
  unreal dates; each new screen's text and keyboard; `gameName`'s trimming, collapsing, commands
  and the 32-character limit; the Kyiv calendar across both DST changes; every label in
  design.md's table, today, tomorrow, later and a day behind.
- **Through the object** (`roomWith`, as the pool tests do): a posted card is pinned without a
  notification after its tags, by `/pool` and by the alarm; a refused pin still tags and leaves
  nothing to unpin; after ✖️, the auto-close or a give-up close, the alarm unpins the card by its
  id, and a refused unpin is tried after 1, 2 and 4 minutes, then given up; `/pool cs2 5 21:00`
  replies with the menu; ✏️ then the
  author's reply moves the menu to the seats step, someone else's reply and a too-long name don't,
  and the typed game opens its pool; 📅 → day → hour → minute opens a pool on that date; a passed
  moment toasts and shows the day step.
- **Migrations 7 and 8** on an object holding pools and events from migration 6.
