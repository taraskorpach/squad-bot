# Phase 4 preflight — Another day

Inputs: `phases/phase-4-another-day.md`, the recon beside this note, the spec skill's `principles.md`.

## Findings that change the plan

1. **`closedByAuthorText` has no `now`** (`pool-messages.ts`, called at `pool-actions.ts:153`): the
   label for a later day needs it. The signature gains `now`, and `showClose` passes the room's clock.
2. **`openingOnDate` is reachable for the first time.** Today a pool starts today or tomorrow, so
   `openingWhen`'s third branch never ran in the chat; it becomes the later-day wording and the old
   copy goes.
3. **The menu's day label needs "days from today" for a date**, not an instant: `kyiv-time` gains
   `daysUntil(now, day)` beside `daysFrom`, so the menu never builds instants to label buttons.

## Clean Code / Architecture / SOLID / DDD

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Names | Bites | `CalendarDay`, `daysAfter`, `weekdayOf`, `instantOn`, `daysUntil` in `kyiv-time.ts`; `startOn` in `pool-rules.ts` beside `startOfFullHour` |
| Pure functions | Bites | The calendar, the labels, the codec and the screens are pure; only the taps touch the room |
| Dependency rule | Bites | Temporal stays in `kyiv-time.ts`; the menu gets plain `CalendarDay`s |
| One source of truth | Bites | Weekday names live once in `texts.ts` (`weekdays.short`, `weekdays.on`); labels read them |
| OCP | Bites | The day codes add `MenuTime` kinds; `timeCode`/`timeOf` stay one switch each |
| Size caps | Bites | Split `pool-menu.ts` first (`pool-menu-data.ts`), per the plan |
| LSP, ISP, DIP, aggregates | Inert | — |

## Guard blindness

None claimed.

## Amendments

1. `closedByAuthorText(game, startsAt, mentions, now)`; `showClose` passes `room.clock()`.
2. `openingWhen`'s later-day branch replaces `openingOnDate`.
3. `daysUntil(now, day)` in `kyiv-time.ts` for the menu's labels.

## Defaults applied

- A date in the button data is `YYYYMMDD`; the day step lists the seven dates after today.
- The day's hour step reuses the other-time grid (00–23), then the minutes.

## Forks for you

None.
