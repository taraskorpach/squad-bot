# Code Map — Pool Pin and Date

Load-bearing files this spec depends on or introduces. Only list files a new agent
needs to know exist to navigate the code — not every file that's touched.

## Introduced by this spec

| File | Role | Phase |
|------|------|-------|
| `test/helpers/pools.ts` | `openFromMenu` and `completingTap`: tests open a pool with the menu's completing tap; `on` names a day | 2, 4 |
| `src/pools/pool-menu-data.ts` | The menu's state and button data, split out of `pool-menu.ts`; the time axis's optional day (`d…` codes); `seatsOf` takes only the sizes in `SEAT_ROWS` | 2, 4 |

## Existing files touched

| File | Why we care | Ledger |
|------|-------------|--------|
| `src/pools/pool-card.ts` | `postCard` pins after the opening tags (private `pinCard`); `unpinCard(room, pool)` unpins by id and clears `pinned` | `decision-alarm-owns-the-unpin.md` |
| `src/pools/pool-timers.ts` | `dueTimes` splits open and closed pools; a closed, pinned pool owes `unpin`; the midnight relabel is for open cards only | `decision-alarm-owns-the-unpin.md` |
| `src/pools/pool-store.ts` | `Pool.pinned`, `markPinned`, `poolsWithTimers` (the alarm's schedule) | `decision-alarm-owns-the-unpin.md` |
| `src/pools/pool-alarm.ts` | Runs `unpin` from `ACTIONS`; `giveUp` forgets a refused unpin | |
| `src/chat/schema.ts` | Migration 7: `pools.pinned` | |
| `src/pools/pool-handlers.ts` | `/pool` posts the menu and reads nothing after it; `/join` is gone; `/pools` stays | |
| `src/pools/pool-card.ts` (2a) | `postUnderCard(room, cardId, text)`: nothing writes `pool_messages` any more; the table stays, unread | |
| `src/pools/pool-rules.ts` | `startOfTime` (🕓 Інший час today) and `startOn` (a full hour, or a chosen day's time; `passed` past the clock or `DAYS_AHEAD`) beside `closingTime` | |
| `src/pools/pool-menu.ts` | The screens, one function per step: the dates, a chosen day, and the day's hour and minutes | |
| `src/kyiv-time.ts` | The Kyiv calendar: `CalendarDay`, `kyivDay`, `daysAfter`, `instantOn`, `daysBetween`; Temporal stays here | |
| `src/pools/pool-timers.ts` (4) | `nextRelabel`: the first midnight before the close that changes an open card's day label | |

## External references

- Telegram Bot API: `pinChatMessage` (`disable_notification`), `unpinChatMessage` (without
  `message_id` it unpins the newest pin); callback data is at most 64 bytes.
