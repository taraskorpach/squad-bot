# Pool Pin and Date — Technical

Builds on the pools feature (`docs/specs/mvp/technical.md` → *Pools*) and the menu
(`docs/specs/pool-menu/technical.md`). One table is new: a menu's typed game, while the menu waits
for it. Pins live in Telegram only.

## Pinned cards (phase 1)

`src/pools/pool-card.ts`, beside `postCard`:

- `pinCard(room, messageId)`: `room.api.pinChatMessage(room.chatId, messageId,
  { disable_notification: true })` inside `attempt('pools: pinning the card', …)`.
- `unpinCard(room, messageId)`: `room.api.unpinChatMessage(room.chatId, messageId)` inside
  `attempt('pools: unpinning the card', …)`. `messageId` is a required `number`, so an unpin
  without an id, which Telegram reads as "the newest pin, whoever made it", can't compile.
  `unpinAllChatMessages` is never called.

Callers:

- `postCard` pins right after `saveCard`, before the opening tags. Opening a pool and the alarm's
  late post both go through it, so every posted card is pinned once. A tap that adopts a
  card whose id was lost (`adoptCard`) doesn't pin it.
- `showClose` (`src/pools/pool-actions.ts`) unpins after `refreshCard` has made the card final,
  before the author's close message, whenever the pool has a `messageId`. Both closes run it: the
  author's ✖️ (`closeTap`) and the alarm's (`closePool`). The alarm's give-up path, which closes
  with a bare `closeOpenPool`, doesn't unpin.

Each call is one `attempt`: a refusal (no pin right, a deleted card, a card not pinned) is logged
and the next call still goes. Nothing is stored about the pin.

The test fake (`test/helpers/telegram.ts`) answers both methods with `true`;
`telegram.fail('pinChatMessage', { status: 400, description: 'not enough rights to manage pinned
messages in the chat' })` gives the refusal.

## The menu only (phase 2)

- **`/pool`** (`src/pools/pool-handlers.ts`) replies with `menuScreen(menuFor(author), clock)`
  whatever follows it. The parse branch and its error reply go.
- **`src/pools/pool-args.ts` goes.** `parsePoolArgs` and its types go with it. `startOf` and its
  one-hour window move to `src/pools/pool-rules.ts`, beside `closingTime`. `POOL_SIZES` moves to
  `src/pools/pool-menu.ts`, its only user. `MAX_GAME_LENGTH` (32) moves to phase 3's name rule.
- **Copy** (`src/texts.ts`): `pool.replies.badSize`, `badTime` and `badToken` go, and
  `argsErrorText` in `pool-messages.ts` with them. `commandMenu.pool` becomes `Відкрити пул`.
  `pool.menu.pickGame` loses its second line.
- **The command menu** in Telegram changes only when the setup script's `webhook` runs again
  (`scripts/configure-telegram.ts` calls `setMyCommands` there). The README says so.

### Tests open pools through the menu

`test/helpers/pools.ts` (new) opens a pool as a person does: `/pool` from the author, then the one
tap that completes the menu, its data built with `encodeMenu` from `src/pools/pool-menu.ts`:

```ts
await openFromMenu(stub, { from: users.taras, game: 0, seats: 5, time: { kind: 'hour', hour: 21 } });
```

The tap is `tap(data, { from, messageId: MENU_ID, replyTo: commandId })`, as
`test/pools/pool-menu-taps.test.ts` does. Rooms that open pools add `poolMenu` to their features.
Two differences from the typed path: the pool is dated by the room's clock (a tap has no date),
and the game is CS2 or Мафія until phase 3 adds typed games.

## A typed game (phase 3)

### Storage: migration 7

```sql
CREATE TABLE menu_games (
  message_id INTEGER PRIMARY KEY,  -- the menu's message
  author_id  INTEGER NOT NULL,
  game       TEXT,                 -- NULL until the author's reply names the game
  asked_at   INTEGER NOT NULL
);
```

`src/pools/menu-store.ts` (new) is the only code that touches it:

- `askGame(sql, menuId, authorId, at)`: deletes rows asked over a day before `at`, then
  `INSERT OR REPLACE` a row with no game.
- `menuGame(sql, menuId)`: `{ authorId, game? }`, or nothing.
- `nameGame(sql, menuId, name)`.
- `forgetGame(sql, menuId)`.

### Button data

The game field gains two codes; everything else in `m:{author}:{game}:{seats}:{time}` is as before:

| Code | Meaning |
|---|---|
| `-` | not chosen yet |
| `0`–`9` | an index into `texts.pool.menu.games` |
| `e` | ✏️ Інша гра: the name step |
| `c` | the typed name stored for this menu |

The seats step is reachable from a listed game or `c`, never from `e`.
`menuScreen(state, now, typedName?)` stays pure: the taps read the typed name and pass it in, and
the steps after the game show it as they show a listed game's name. The name step has a variant
with the warning line.

### The name rule

`gameName(text)` (pure, in `pool-menu.ts`): the text with its whitespace collapsed to single
spaces and trimmed. A text starting with `/` is no name (undefined). Over 32 characters, counted as
code points, is `too-long`. The menu's edits are plain text, so a name goes into them as typed. The
card and the messages escape it, as they already escape the game.

### The reply

`poolMenu` (`src/pools/pool-menu-taps.ts`) gains a `message:text` handler, after the commands in
`FEATURES`, so a command sent as a reply ends at its own handler:

1. No `reply_to_message`, or a late message (`ctx.room.stale`): `next()`.
2. No `menu_games` row for the replied message, or a sender who isn't its author: `next()`.
3. `gameName(text)`: none → `next()`. `too-long` → edit the menu to the name step with the warning.
   A name → `commit(nameGame)`, then edit the menu to the seats step for that game.

The menu is edited with `ctx.api.editMessageText(chat, menuId, text, { reply_markup })`, inside
`attempt`. The bot sends no message of its own. A second reply renames: it is taken while the row
exists, and returns the menu to the seats step.

### Taps

- `e` (✏️ Інша гра): `commit(askGame)` with the room's clock, then edit to the name step.
- A tap leading to the game step (`-`): `forgetGame`, then edit, so `← Назад` from the name or seats
  step drops the name.
- A tap with `c`: the name comes from `menuGame`. With no name stored, the menu shows the game step.
- ✖️ Скасувати: `forgetGame`, then delete the menu as before.
- A complete menu with `c` opens the pool with the typed name, then `forgetGame`.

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
  chat/schema.ts          migration 7: menu_games                                       phase 3
  pools/
    pool-card.ts          pinCard, unpinCard; postCard pins                             phase 1
    pool-actions.ts       showClose unpins; the close message names a later day         phases 1, 4
    pool-handlers.ts      /pool always replies with the menu                            phase 2
    pool-args.ts          deleted: startOf to pool-rules.ts, POOL_SIZES to pool-menu.ts  phase 2
    pool-rules.ts         + startOf                                                     phase 2
    pool-messages.ts      argsErrorText goes; later-day labels                          phases 2, 4
    pool-format.ts        startLabel for later days                                     phase 4
    menu-store.ts         a menu's typed game (new)                                     phase 3
    pool-menu.ts          game codes e and c, day codes, the name and day screens, gameName  phases 3, 4
    pool-menu-taps.ts     ✏️ and the author's reply; 📅 and its steps                   phases 3, 4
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
  notification before its tags, by `/pool` and by the alarm; a refused pin still tags; ✖️ and the
  auto-close unpin the card by its id; `/pool cs2 5 21:00` replies with the menu; ✏️ then the
  author's reply moves the menu to the seats step, someone else's reply and a too-long name don't,
  and the typed game opens its pool; 📅 → day → hour → minute opens a pool on that date; a passed
  moment toasts and shows the day step.
- **Migration 7** on an object holding pools and events from migration 6.
