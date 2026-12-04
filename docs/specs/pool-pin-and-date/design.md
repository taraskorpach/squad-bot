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

So the card is pinned while the pool is open, the menu becomes the only way to open a pool, and the
menu learns a later day.

**The real change:** an open pool is always one tap away in the pinned bar, and CS2 or Мафія on any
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
| Opening a pool | The menu only: `/pool` opens the menu, and nothing after it is read | Keeping the typed `/pool гра розмір час`; a line telling a typed `/pool` that pools open with buttons now | "забрати cli /pool… залишити тільки варіацію з меню інтерактивним"; "ніхто не пише /pool cs2 5 21:00… просто має бути тільки /pool" |
| Other games | None: the menu offers CS2 and Мафія only | ✏️ Інша гра, the author typing a name (planned as phase 3, dropped before any code); a longer fixed list | "хай буде просто cs2 та мафія" (Taras, 2026-12-04) |
| Another day in the menu | 📅 Інший день beside 🕓 Інший час → a day → an hour → minutes | A day step for every pool; tomorrow only | Taras chose it: a pool for today stays one tap |
| How far ahead | Tomorrow and the six days after it, up to the same weekday next week | Any date | A week covers "на суботу"; any date needs a calendar of buttons (*create*) |
| A day in the button data | The date itself | Days from today | A menu left open past midnight would move every offset by a day (*create*) |
| A chosen moment already past | A toast, `Цей час уже минув — обери інший`, and the seven dates again, fresh; a full hour from the time step gets the same toast | Opening it anyway; moving it a week on; an hour of grace as 🕓 Інший час has | A gone moment on a chosen day means the menu was left open; one toast for every passed time (council, phase 4) |
| Labels for later days | `сб 05.12 о 21:00`, turning into `завтра` and `сьогодні` as the day comes | The date alone, `05.12 о 21:00` | The friends say "в суботу", not "п'ятого"; the date tells this Saturday from the next (*create*) |
| `/join` | Removed: the card's buttons are the way to answer | `/join` without a reply joining the newest open pool, or the one starting soonest | "можеш видалити /join, ми не користуємось цим взагалі" (Taras, 2026-12-04, asked where it should land once pools wait for later days) |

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
   │  menu posted as a reply to /pool; only its author's taps count
   ▼
game ──► seats ──► time ──────────────────────────────────────────────► pool opens
 CS2 · Мафія        │  Зараз · today's full hours                        ▲
                    ├─ 🕓 Інший час ─► hour ─► minutes ─────────────────┤
                    └─ 📅 Інший день ─► day ─► hour ─► minutes ─────────┘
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
[ ✖️ Скасувати ]
```
The line `Іншу гру відкривай командою: /pool назва 5 21:00` goes with the typed form.

### Time
```
🎮 Мафія · 5 місць — коли?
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
🎮 Мафія · 5 місць — який день?
[ Завтра ]
[ сб 05.12 ] [ нд 06.12 ] [ пн 07.12 ]
[ вт 08.12 ] [ ср 09.12 ] [ чт 10.12 ]
[ ← Назад ] [ ✖️ Скасувати ]
```
- Tomorrow, then the six days after it, three to a row: `{пн|вт|ср|чт|пт|сб|нд} {dd.MM}`.
- `← Назад` returns to the time step.

### A chosen day
```
🎮 Мафія · 5 місць · сб 05.12 — коли?
[ 18:00 ] [ 19:00 ] [ 20:00 ]
[ 21:00 ] [ 22:00 ] [ 23:00 ]
[ 🕓 Інший час ]
[ ← Назад ] [ ✖️ Скасувати ]
```
- The evening's full hours open the pool in one tap: "завтра о 21" is CS2 → 5 → 📅 Інший день →
  Завтра → 21:00.
- `🕓 Інший час` opens the hour grid and then the minutes for that day.
- `← Назад` returns to the seven dates.

### A chosen day: the hour, then the minutes
```
🎮 Мафія · 5 місць · сб 05.12 — о котрій?
[ 00 ] [ 01 ] [ 02 ] [ 03 ] [ 04 ] [ 05 ]
[ 06 ] [ 07 ] [ 08 ] [ 09 ] [ 10 ] [ 11 ]
[ 12 ] [ 13 ] [ 14 ] [ 15 ] [ 16 ] [ 17 ]
[ 18 ] [ 19 ] [ 20 ] [ 21 ] [ 22 ] [ 23 ]
[ ← Назад ] [ ✖️ Скасувати ]
```
```
🎮 Мафія · 5 місць · сб 05.12 — о 21:__?
[ :00 ] [ :05 ] [ :10 ] [ :15 ] [ :20 ] [ :25 ]
[ :30 ] [ :35 ] [ :40 ] [ :45 ] [ :50 ] [ :55 ]
[ ← Назад ] [ ✖️ Скасувати ]
```
- The day reads `завтра` for tomorrow (`🎮 CS2 · 5 місць · завтра — о котрій?`) and `сьогодні` for
  a date that has become today in a menu left open past midnight.
- `← Назад` from the minutes returns to the hours, and from the hours to the chosen day.

### The card and the messages for a later day
```
🎮 Мафія · 5 місць · сб 05.12 о 21:00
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

- The opening message in full: `📢 Тарас збирає Мафія на суботу, 05.12 о 21:00 — хто грає? {mentions}`.
  The day after `на`: `понеділок`, `вівторок`, `середу`, `четвер`, `п'ятницю`, `суботу`, `неділю`.
- The card relabels at Kyiv midnight as before: `сб 05.12 о 21:00` → `завтра о 21:00` →
  `сьогодні о 21:00`. A closed card keeps `05.12 о 21:00`.
- The squad-complete and close messages for a pool today read as they do now.

### Toasts (answers to menu taps)
| Tap | Toast |
|---|---|
| A time that has passed: a full hour of the time step, or a day and time | `Цей час уже минув — обери інший` (it was `Ця година вже минула — обери іншу` for the hour) |
| A day, an hour, a minute | no text |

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
- **Text after `/pool`** isn't read: `/pool cs2 5 21:00` gets the same menu as `/pool`.
- **A menu left open past midnight.** The day buttons carry their dates, so `Завтра` tapped after
  midnight opens for that date, which is now today. A day and time already past gets the toast.
- **Daylight saving.** As in mvp: a time in the spring-forward gap moves an hour later; in the
  repeated autumn hour, the earlier one counts.
- **Stats.** A pool for a later day counts like any other: one opened pool
  and the author's Граю, dated when the pool opened.

## Out of scope

- Dates beyond a week, and typing a date.
- Games other than CS2 and Мафія.
- Deleting Telegram's "pinned" line, and retrying a refused pin.
- Editing a pool's day or game after it opens: close it and open a new one.
