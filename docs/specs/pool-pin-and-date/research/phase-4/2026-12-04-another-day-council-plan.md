# Phase 4: persona council on the plan (2026-12-04)

Scope: a Kyiv calendar, later-day labels, new menu steps and codes, and the taps that open a pool
on a chosen date; pure logic plus button data plus one object path. Council: one of the seven
friends (what people tap and read), Linus Torvalds (data structures, special cases, names), Kent
Beck (tests that catch calendar bugs, small steps). Standing questions: layers, smells and clean
code, Linus; maintainability and clean architecture, Kent.
Inputs: the recon and preflight notes beside this file, `design.md`, `technical.md`,
`src/kyiv-time.ts`, `src/pools/pool-menu.ts`, `pool-menu-taps.ts`, `pool-rules.ts`,
`pool-format.ts`, `pool-messages.ts`, `pool-timers.ts`, the calendar, menu and message tests.
Opinions only.

## Verdicts

| Question | A friend | Linus | Kent Beck |
|---|---|---|---|
| What will hurt | "Завтра о 21" is still six taps; 18 of the 24 hours are never tapped; a later-day pool pinned for days covers tonight's; "збирає Мафія" is bad Ukrainian | A second copy of the time axis (`day-hour`, `day-minute`, `on` beside `other`, `other-hour`, `at`); `weekdayOf` on a union; `daysUntil` beside `daysFrom`; a check beside the date instead of a constructor; two "passed" rules and toasts | DST tests from a midday `now` pass with the 24-hour-step bug; nothing tests the relabel the Outcome promises; the helper can't open a later day; step 4 is two commits |
| What to change | Evening hours first after a day, the grid behind 🕓; `/join` must not land in Saturday's pool | A date prefix on the existing codes; `kyivDay(ms)` the one bridge; `calendarDay(…)` parsing; one `startOn`, one toast; an upper bound on a date | Tests with `now` near midnight across each change; a Fri-23:30-to-Sun case; split codes from screens; `on` in the helper and the drift test; the relabel through the alarm |
| What will bite | `/join` for tonight lands in Saturday's pool | A date with no upper bound opens a pool weeks away | A menu open past midnight: which rule a chosen day follows |

## Adopted

| What changes in the plan | Why (lens or persona) |
|---|---|
| One time axis: `other`, `other-hour` and `at` take an optional `day`; the day list is its own kind, and a chosen day its own step. On the wire a date prefix goes in front of the existing codes: `d` (the days), `dYYYYMMDD` (that day's step), `dYYYYMMDDo`, `dYYYYMMDDoHH`, `dYYYYMMDDHHMM` | Linus: no second hour and minute screen |
| A chosen day's step shows the evening's full hours, 18:00–23:00, one tap each, and 🕓 Інший час for the whole grid | The friend: "завтра о 21" in five taps, not six |
| `kyivDay(ms)` is the one bridge from an instant to a date; `calendarDay(y, m, d)` parses or gives nothing; `weekdayOf(day)` and `daysFrom(now, day)` take a `CalendarDay` | Linus |
| One rule and one toast: `startOn(day, time, now): number | 'passed'` in `pool-rules.ts`; the time step's hour is `startOn(today, …)`; the toast becomes `Цей час уже минув — обери інший` for both | Linus |
| A chosen date more than seven days ahead counts as passed: the day step comes back with fresh dates | Linus |
| A chosen day and time already gone is passed, with no hour of grace: the menu was left open, so fresh days are shown. 🕓 Інший час without a day keeps its grace | Kent: decided on purpose, tested with a clock crossing midnight |
| The relabel looks ahead to the first midnight that changes the label, not only the next one: `nextRelabel(pool, now)` | Kent's relabel test: a pool five days ahead would sleep through "завтра" and "сьогодні" in a quiet chat |
| Calendar tests from 23:30 on 30.03.2030 and 00:30 on 26.10.2030, from 01:30 Kyiv while UTC is a day behind; `calendarDay` refuses 30.02.2030, 29.02.2031, 13th months and takes 29.02.2032; a label case from Fri 23:30 to a Sun 00:30 start | Kent |
| The codes and the screens are separate commits; one literal `d…` string pins the 64 bytes, the rest round-trips | Kent |
| `PoolChoice.on` (a date) in the test helper, and the drift test walks 📅 → a date → 21:00 too | Kent |

## Not adopted, and why

- **Pinning a later-day pool only on its day** (the friend): Taras chose "одразу, як зараз".
- **`/join` going to the soonest pool** (the friend): Taras removed `/join` instead, "ми не
  користуємось цим взагалі"; it is its own small phase, 2a.
- **"збирає Мафію"** (the friend): the opening's grammar predates this spec and covers both games;
  a backlog idea.
- **`Завтра 20:00 / 21:00 / 22:00` on the time step itself** (the friend): it crowds a step that
  already holds today's hours; the evening hours after a day cover it in one more tap.
