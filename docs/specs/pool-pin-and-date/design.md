# Pool Pin and Date — Design

## Purpose

Three things get in the way of a pool today:

- **The card scrolls away.** By evening a pool's card is buried under the chat, and people ask
  "де пул?" instead of tapping it.
- **Only today.** A pool opens for now, for today, or for tomorrow only when the time has already
  passed today. "CS2 tomorrow at 21:00", asked at 15:00, opens for today; "Мафія on Saturday"
  can't be opened at all.
- **Two ways in.** `/pool` alone opens the menu, `/pool cs2 5 21:00` opens at once, and the typed
  form has a grammar to remember and its own error replies.

So the card is pinned while the pool is open, the menu becomes the only way to open a pool, and
the menu learns what the typed form could do and more: a game by name, and a later day.

**The real change:** an open pool is always one tap away in the pinned bar, and any game on any
day of the coming week opens from the same menu.

## Audience

The same seven friends (`docs/specs/mvp/design.md` → *Audience*). Whoever opens the menu builds
the pool; everyone sees its card, now also in the pinned bar.

## Decisions

Product decisions are Taras's, from this spec's create session on 2026-12-03, unless marked
*create*.

| Decision | What we chose | Rejected alternative | Why |
|---|---|---|---|
| Pinning | Every pool's card is pinned when it posts, and unpinned when the pool closes | Pinning only pools for later days; pinning the opening message | "треба закріплювати повідомлення з пул коли воно створюється… коли пул закрився — відкріпити"; the card is what people answer |
| When to unpin | When the pool closes, by ✖️ or three hours after its start | At the start time | "коли пул закрився"; late joiners still use the card while the game runs |
| The pin's notification | Silent | Telegram's default, which notifies everyone | The opening message already tags everyone; a second notification for the same pool is noise (*create*) |
| The "pinned" line | Left as Telegram posts it | Deleting it | Deleting it needs the right to delete messages, and the bot has only the pin right (*create*) |
| When to pin | Right after the opening tags | Before the tags | The tags are the notification and go out once; a cosmetic call mustn't delay them (council, phase 1) |
| What gets unpinned | The pool's own card, named by its id | Unpinning without an id; unpinning everything | Without an id Telegram unpins the newest pin, which may be a person's (Bot API, `unpinChatMessage`) |
| A refused pin | Logged, not retried | Retrying it through the alarm | A missed pin leaves the chat as it is today (*create*) |
| A refused unpin | The alarm tries again after 1, 2 and 4 minutes, then gives up | Logging it once | A closed card left pinned is the very thing this feature removes; the pool remembers its card is pinned, and the alarm takes it down, as it already posts a card that didn't go out (council, phase 1) |
| Opening a pool | The menu only: `/pool`, with anything after it or not, opens the menu | Keeping the typed `/pool гра розмір час` | "забрати cli /pool… залишити тільки варіацію з меню інтерактивним" |
| Other games | ✏️ Інша гра: the author writes the name in reply to the menu | Only CS2 and Мафія; a longer fixed list of buttons | Taras chose it: any game the friends pick up later works without a deploy |
| A game's name | Any text: one line, 1–32 characters, spaces allowed | One word, as the typed form had | One word existed only because `/pool dota 2` couldn't tell the 2 from a size (*create*) |
| Where a typed name waits | A row keyed by the menu's message, from ✏️ until the pool opens or the menu goes | In the button data | A Cyrillic name of 32 characters is 64 bytes, all Telegram allows in a button's data (*create*) |
| How the name is given | A reply to the menu, which then moves to the seats step in place | A second message asking with ForceReply; the author's next message without a reply | One message to keep in step; a next-message rule would take "так" from a side conversation as a game (*create*) |
| Another day in the menu | 📅 Інший день beside 🕓 Інший час → a day → an hour → minutes | A day step for every pool; tomorrow only | Taras chose it: a pool for today stays one tap |
| How far ahead | Tomorrow and the six days after it, up to the same weekday next week | Any date | A week covers "на суботу"; any date needs a calendar of buttons (*create*) |
| A day in the button data | The date itself | Days from today | A menu left open past midnight would move every offset by a day (*create*) |
| A chosen moment already past | A toast, and the day step again with fresh dates | Opening it anyway; moving it a week on | As the time step does with a passed hour (`docs/specs/pool-menu/design.md`) (*create*) |
| Labels for later days | `сб 05.12 о 21:00`, turning into `завтра` and `сьогодні` as the day comes | The date alone, `05.12 о 21:00` | The friends say "в суботу", not "п'ятого"; the date tells this Saturday from the next (*create*) |
| `/join` without a reply | Still the newest open pool | The open pool that starts soonest | The mvp rule; a reply to a card picks any other pool (*create*) |

## The pin's life

```
 card posted (by the menu, or late by the alarm), then the opening tags
      │  pinned silently; Telegram adds its grey "pinned a message" line
      ▼
 open: the card sits in the pinned bar, with any other open pool's card
      │
 ✖️ by the author ──┤── three hours after the start (or after opening, for a pool "now")
      ▼
 closed: the card turns final; right after, the alarm unpins it
         (a refusal: again after 1, 2 and 4 minutes, then given up)
```

## The menu, end to end

```
/pool (anything after it is ignored)
   │  menu posted as a reply to /pool; only its author's taps and replies count
   ▼
game ─────────────────────────────► seats ──► time ──────────────────────────► pool opens
  │  CS2 · Мафія                       ▲         │  Зараз · today's full hours     ▲
  └─ ✏️ Інша гра ─► name step ──(author replies "Dota 2")                         │
                                                ├─ 🕓 Інший час ─► hour ─► minutes ┤
                                                └─ 📅 Інший день ─► day ─► hour ─► minutes
← Назад goes one step back; ✖️ Скасувати on any step deletes the menu
```

The seats and time steps, and opening the pool, are the menu's as before
(`docs/specs/pool-menu/design.md`).

## Screens and copy

All copy below is final. `{…}` marks values. Mockups are taken on Thursday 03.12 at 18:40 in Kyiv.

### Game
```
🎮 Новий пул — у що граємо?
[ CS2 ] [ Мафія ]
[ ✏️ Інша гра ]
[ ✖️ Скасувати ]
```
The line `Іншу гру відкривай командою: /pool назва 5 21:00` goes with the typed form. A `/pool`
with anything after it, `/pool cs2 5 21:00` from habit, gets the same menu with one line above it:
```
Пул тепер відкривається лише кнопками 👇
🎮 Новий пул — у що граємо?
```

### Name
```
🎮 Новий пул — як називається гра?
Напиши назву у відповідь на це повідомлення.
[ ← Назад ] [ ✖️ Скасувати ]
```
- The author's reply names the game, and the menu turns into the seats step:
  `🎮 Dota 2 — скільки місць?`, with the buttons it always had.
- A name over 32 characters keeps this step, with a third line: `⚠️ Задовга назва — до 32 символів.`
- `← Назад` returns to the game step.

### Time
```
🎮 Dota 2 · 5 місць — коли?
[ Зараз ]
[ 19:00 ] [ 20:00 ] [ 21:00 ]
[ 22:00 ] [ 23:00 ]
[ 🕓 Інший час ] [ 📅 Інший день ]
[ ← Назад ] [ ✖️ Скасувати ]
```
Everything but the 📅 button is as before. 🕓 Інший час keeps its rule: a time under an hour ago
means now, an older one tomorrow.

### Day
```
🎮 Dota 2 · 5 місць — який день?
[ Завтра ]
[ сб 05.12 ] [ нд 06.12 ] [ пн 07.12 ]
[ вт 08.12 ] [ ср 09.12 ] [ чт 10.12 ]
[ ← Назад ] [ ✖️ Скасувати ]
```
- Tomorrow, then the six days after it, three to a row: `{пн|вт|ср|чт|пт|сб|нд} {dd.MM}`.
- `← Назад` returns to the time step.

### Day: the hour, then the minutes
```
🎮 Dota 2 · 5 місць · сб 05.12 — о котрій?
[ 00 ] [ 01 ] [ 02 ] [ 03 ] [ 04 ] [ 05 ]
[ 06 ] [ 07 ] [ 08 ] [ 09 ] [ 10 ] [ 11 ]
[ 12 ] [ 13 ] [ 14 ] [ 15 ] [ 16 ] [ 17 ]
[ 18 ] [ 19 ] [ 20 ] [ 21 ] [ 22 ] [ 23 ]
[ ← Назад ] [ ✖️ Скасувати ]
```
```
🎮 Dota 2 · 5 місць · сб 05.12 — о 21:__?
[ :00 ] [ :05 ] [ :10 ] [ :15 ] [ :20 ] [ :25 ]
[ :30 ] [ :35 ] [ :40 ] [ :45 ] [ :50 ] [ :55 ]
[ ← Назад ] [ ✖️ Скасувати ]
```
- The day reads `завтра` for tomorrow (`🎮 CS2 · 5 місць · завтра — о котрій?`) and `сьогодні` for
  a date that has become today in a menu left open past midnight.
- `← Назад` from the minutes returns to the hours, and from the hours to the day step.

### The card and the messages for a later day
```
🎮 Dota 2 · 5 місць · сб 05.12 о 21:00
Автор: Тарас

✅ Грають (1/5): Тарас
⏳ Ще не відповіли: Андрій, Діма, Ігор, Макс, Олег, Саша
```

| Start | Card, `/pools` | Opening message | Squad complete | The author's close |
|---|---|---|---|---|
| now | `зараз` | `зараз` | nothing added | nothing added |
| today | `сьогодні о 21:00` | `на 21:00` | ` Старт о 21:00.` | `(21:00)` |
| tomorrow | `завтра о 21:00` | `на завтра, 21:00` | ` Старт завтра о 21:00.` | `(завтра о 21:00)` |
| 2–7 days ahead | `сб 05.12 о 21:00` | `на суботу, 05.12 о 21:00` | ` Старт сб 05.12 о 21:00.` | `(сб 05.12 о 21:00)` |
| a day behind | `03.12 о 23:30` | — | — | `(23:30)` |

- The opening message in full: `📢 Тарас збирає Dota 2 на суботу, 05.12 о 21:00 — хто грає? {mentions}`.
  The day after `на`: `понеділок`, `вівторок`, `середу`, `четвер`, `п'ятницю`, `суботу`, `неділю`.
- The card relabels at Kyiv midnight as before: `сб 05.12 о 21:00` → `завтра о 21:00` →
  `сьогодні о 21:00`. A closed card keeps `05.12 о 21:00`.
- The squad-complete and close messages for a pool today read as they do now.

### Toasts (answers to menu taps)
| Tap | Toast |
|---|---|
| A day and time that has passed | `Цей час уже минув — обери інший` |
| ✏️ Інша гра, a day, an hour, a minute | no text |

The other menu toasts stay (`docs/specs/pool-menu/design.md` → *Toasts*).

### Command menu
| Command | Description |
|---|---|
| `pool` | `Відкрити пул` |

The other commands keep their lines (`docs/specs/mvp/design.md` → *Command menu*).

## Edge cases

- **Two pools open.** Both cards are pinned. Telegram's bar shows the newest pin; a tap on the bar
  steps through the others.
- **A person's pin** stays: the bot unpins only its own cards, each by its id.
- **A card unpinned by hand** stays unpinned. If Telegram refuses the close's unpin for it, the
  alarm tries three more times and gives up.
- **The bot without the pin right.** Cards post as before, unpinned; the refusals are logged, and
  a pool whose pin was refused has nothing to unpin.
- **A deleted card** can't be unpinned: the alarm's tries are refused, and it gives up.
- **Pools open at the deploy** were never pinned, and their close unpins nothing.
- **A card the alarm posts late** is pinned then.
- **A close the alarm gives up on** (it closes the pool without its final card) still has its card
  unpinned.
- **A pool for a later day** stays open, and pinned, until three hours after its start: up to
  eight days. Its opening tags everyone that day; the start ping comes on the day.
- **`/join` without a reply** joins the newest open pool, which may be one for a later day. A
  reply to the card joins that pool.
- **`/pool cs2 5 21:00`** opens the menu under `Пул тепер відкривається лише кнопками 👇`; the
  text after `/pool` isn't read.
- **The name** counts only from the menu's author, as a reply to that menu. Someone else's reply
  is just a message. A reply starting with `/` isn't a name. Several lines become one, with the
  spaces between words collapsed. `<` and `&` show as typed.
- **A second reply** with a name, while the menu is on a later step, renames the game and returns
  the menu to the seats step.
- **The name message stays** in the chat: with only the pin right, the bot can't delete other
  people's messages.
- **A menu left open past midnight.** The day buttons carry their dates, so `Завтра` tapped after
  midnight opens for that date, which is now today. A day and time already past gets the toast.
- **A menu with a typed name, left for over a day**, forgets the name: its next tap returns to the
  game step.
- **A late reply.** A name that reaches the bot over 10 minutes late is ignored, like any late
  command.
- **Daylight saving.** As in mvp: a time in the spring-forward gap moves an hour later; in the
  repeated autumn hour, the earlier one counts.
- **Stats.** A pool for a later day, or for a typed game, counts like any other: one opened pool
  and the author's Граю, dated when the pool opened.

## Out of scope

- Dates beyond a week, and typing a date.
- Remembering typed games as buttons for next time.
- Deleting Telegram's "pinned" line, and retrying a refused pin.
- Editing a pool's day or game after it opens: close it and open a new one.
