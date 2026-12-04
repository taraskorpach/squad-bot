---
needs: [2]
---

# Phase 4 — Another day

**Goal:** The menu's time step gets 📅 Інший день: tomorrow and the six days after it, then an hour and the minutes; the card and the messages name the day.

**Outcome:** A pool opens for tomorrow at any time or for any day of the coming week; its card reads `сб 05.12 о 21:00` until the day comes, then `завтра` and `сьогодні`. Free. Low risk: pools for today work as before; a pool for later stays open, and pinned, until three hours after its start.

**Files to touch:**
- `src/kyiv-time.ts`, `src/texts.ts`
- `src/pools/pool-format.ts`, `src/pools/pool-messages.ts`, `src/pools/pool-actions.ts`
- `src/pools/pool-menu-data.ts` (new, split out of `pool-menu.ts`), `src/pools/pool-menu.ts`, `src/pools/pool-menu-taps.ts`
- `test/kyiv-time.test.ts`, `test/pools/pool-format.test.ts`, `test/pools/pool-messages.test.ts`, `test/pools/pool-menu.test.ts`, `test/pools/pool-menu-taps.test.ts`, `test/pools/pool-callbacks.test.ts`

## Implementation guidance

- **The calendar first**, pure, in `src/kyiv-time.ts` (`technical.md` → *The Kyiv calendar*):
  Temporal stays there, and callers get `CalendarDay` and instants. Test a day step whose dates
  cross 31.03.2030 and 27.10.2030.
- **Then the labels**, table-driven from design.md's table: `startLabel`, `openingWhen`,
  `squadCompleteText`, `closedByAuthorText`. A pool for today reads exactly as before; the existing
  tests guard that.
- **Then split `pool-menu.ts`** (`technical.md` → *The menu's module splits first*): it is 235
  lines, and this phase adds about 60. A pure move, its own green commit.
- **Then the button data and screens**: the `d…` codes, the 📅 button beside 🕓, the day step, the
  hour and minute steps for a date. A date in the data is the date itself, never an offset.
- **Then the taps**: `on` opens at `instantOn(date, time)`; a moment at or before the clock toasts
  and shows the day step afresh.

## Deliverables

- [x] Kyiv calendar (pure): `kyivDay`, `calendarDay`, `daysAfter`, `weekdayOf`, `instantOn`, `daysBetween`, `dayAndMonthOf`, with `daysFrom` and `dayAndMonth` going through them; tested with `now` near midnight across both DST changes
- [x] Labels: two or more days ahead reads `сб 05.12 о 21:00` on the card and in `/pools`, `на суботу, 05.12 о 21:00` in the opening message; the squad-complete and author-close messages name a later day; today's read as before; `nextRelabel` relabels a card days ahead at the right midnights — c2df3f6
- [x] Split `pool-menu.ts`: the menu's state and button data move to `pool-menu-data.ts`, the screens stay; tests move with them and nothing changes — 656d9d8
- [x] Button data (pure): one time axis with an optional day (`d`, `dYYYYMMDD`, a date before `o`, `oHH`, `HHMM`), one literal pinning 64 bytes, every state round-tripping, an unreal date decoding to nothing — a44983d
- [x] Screens (pure) and taps: 📅 Інший день beside 🕓 Інший час, the seven dates, a chosen day's 18:00–23:00 and its hour and minutes; `startOn` opens the pool at that Kyiv moment; a gone moment or one over seven days ahead toasts `Цей час уже минув — обери інший` and shows fresh dates; `PoolChoice.on` and the drift test through 📅 — 33119f5

## Phase-local notes

- The midnight relabel did need a change: `relabelsAtMidnight` looked only at the next midnight,
  so a card days ahead, its label the same that night, slept through the night it turns
  `завтра`. `nextRelabel` walks the midnights before the close and wakes at the first that
  changes the label.
