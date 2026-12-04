# Phase 4 recon — Another day

One wave, read inline: phases 1–2 read the menu, the labels and the calendar end to end.

## The seam

- `src/kyiv-time.ts` (82 lines): `occurrencesAround` (`:22-32`, the compatible rule), `daysFrom`
  (`:46-48`), `clockTime`, `dayAndMonth`, the private `inKyiv` and `startOfDay`. Temporal lives
  only here.
- `src/pools/pool-format.ts:38-50` `startLabel` (сьогодні, завтра, else `dated`), used by the card
  (`:27`), `/pools` (`pool-messages.ts:155`) and the midnight relabel (`pool-timers.ts:63`).
- `src/pools/pool-messages.ts`: `squadCompleteText` (` Старт о HH:MM.` while ahead), `openingWhen`
  (`на 21:00`, `на завтра, 01:00`, `на {date}, {time}` for anything else), `closedByAuthorText`
  (`({HH:MM})`, no `now`). Callers: `pool-actions.ts:100,153`, `pool-card.ts:82`.
- `src/pools/pool-menu.ts` (235 lines): `MenuTime`'s kinds (`:14-20`), `MENU_DATA`'s time codes
  (`:52`), `timeCode`/`timeOf`, the time step (`:155-162`), the other-time hour and minute steps.
- `src/pools/pool-menu-taps.ts`: `startOfChoice` (`:79-89`), the passed-hour branch (`:45-48`).
- `src/pools/pool-rules.ts`: `startOfTime`, `startOfFullHour` beside `closingTime`.
- `src/texts.ts`: `pool.card` (`onDate`), `pool.messages` (`openingOnDate`, `startsAt`),
  `pool.menu`, `pool.toasts`.

## Reuse

- `occurrencesAround`'s compatible rule builds an instant from a wall time on a Kyiv date; the new
  `instantOn(day, time)` is the same call for any date.
- `startOfFullHour`'s shape (`number | 'passed'`) fits a chosen day and time.
- The menu's hour and minute rows (`HOUR_ROWS`, `MINUTE_ROWS`) serve the day's steps unchanged.

## Testing-issue estimate

- `pool-menu.ts` crosses 250 lines with ~60 more: split first (preflight).
- DST: summer time starts 31.03.2030 and ends 27.10.2030 (`principle-test-zone-windows-across-the-change`);
  a day step listed across each, and a time on each changed date.
- Object tests run in 16.11.2030 (a Saturday); pure label tests in 16.11.2026 (a Monday).
- `closedByAuthorText` gains `now`: its two callers' tests (`pool-callbacks.test.ts` ✖️) keep their
  text for a pool today.
