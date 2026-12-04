# Phase 2 preflight — The menu only

Inputs: `phases/phase-2-menu-only.md`, the recon beside this note, the spec skill's
`principles.md`. A removal plus a test-harness change: mostly `Inert`.

## Findings that change the plan

1. **No checker finds leftover exports.** The phase file says "`tsc` and Biome's unused-code checks
   find what's left". `tsconfig.json` has no `noUnusedLocals`, and Biome's recommended preset
   doesn't flag an unused export. A forgotten `argsErrorText` or `PoolArgsError` would ship.
   The guard is a grep for each removed name after the change.
2. **The helper needs a fresh menu id per pool** (`pool-menu-taps.ts:65`, recon). The plan names
   `openFromMenu` but not this; without it `/join` and `/pools` tests open one pool, not two or
   three.
3. **Some tests date the opening by the command** (`pool-handlers.test.ts:95-117`,
   `pool-callbacks.test.ts:75`). They keep their assertions only if the room's clock reads the
   opening time when the tap lands; `poolOf` moves its clock from the opening to the taps.

## Clean Code against phase 2

| Rule | Verdict | Concrete consequence |
|---|---|---|
| No dead code | Bites | `parsePoolArgs`, `PoolArgs`, `PoolArgsError`, `ParsedPoolArgs`, `argsErrorText`, `badSize`, `badTime`, `badToken`, `MAX_GAME_LENGTH`, `TIME`, `TIME_LIKE`, `SIZE`, `DEFAULT_GAME`, `DEFAULT_SIZE` all go |
| Names | Bites | The helper says what it does: `openFromMenu` (opens through the menu's tap), `menuTap` for the update alone |
| One thing per function | Bites | `pooling.command('pool')` shrinks to its first branch, ~8 lines |
| Tests: one concept | Bites | The bare-`/pool` test (`pool-menu-taps.test.ts:45`) and a new "`/pool` with text opens the menu" test |

## Clean Architecture against phase 2

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Dependency rule | Bites | `startOf` moves to `pool-rules.ts`, which gains its first import, `occurrencesAround` from `src/kyiv-time.ts`: pure on pure |
| Policy vs detail | Inert | — |

## SOLID against phase 2

| Rule | Verdict | Concrete consequence |
|---|---|---|
| SRP | Bites | `pool-rules.ts` owns the time-of-day rule beside `closingTime`; `pool-menu.ts` owns `POOL_SIZES` with the seat buttons it bounds |
| OCP, LSP, ISP, DIP | Inert | — |

## DDD against phase 2

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Ubiquitous language | Bites | "the menu" is the one way in; the command menu's line becomes `Відкрити пул` |

## Guard blindness

See finding 1: no unused-export check exists, so the plan can't cite one.

## Seam and testability

Deltas from the recon: none beyond findings 2 and 3.

## Amendments

1. After the removal, grep `src`, `test` and `scripts` for every removed name; none may remain.
2. `test/helpers/pools.ts`: `menuTap(choice)` builds the completing tap with a fresh menu id and a
   fresh `/pool` id; `openFromMenu(stub, choice)` sends it and returns the `/pool` id. Export a
   fresh-id function from `updates.ts` for it.
3. `poolOf` and `roomKnowing` take the opening's time from the room's clock: open at `OPENED_AT`,
   then move the clock where the old fixed clock sat.

## Defaults applied

- `startOf` lives in `pool-rules.ts`; its tests move into `test/pools/pool-rules.test.ts`.
- `/pool` with text replies with the same menu as a bare `/pool`; the text isn't read at all.

## Forks for you

None.
