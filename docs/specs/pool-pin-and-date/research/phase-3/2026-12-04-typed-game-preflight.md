# Phase 3 preflight — A typed game

Inputs: `phases/phase-3-typed-game.md`, the recon beside this note, the spec skill's `principles.md`.

## Findings that change the plan

1. **`pool-menu.ts` breaks the 250-line cap** (230 now; this phase and phase 4 add ~90). Split
   first: `src/pools/pool-menu-data.ts` takes the state (`MenuState`, `MenuTime`, `MenuSeats`,
   `CompleteMenu`, `MenuTap`, `menuFor`, `isComplete`) and its button data (`encodeMenu`,
   `encodeCancel`, `decodeMenu` and their codes); `pool-menu.ts` keeps the screens (`menuScreen`,
   `gameOf`). Its own commit, tests moved with it, green.
2. **A reply-only rule leaves half the chat stuck** (phase 2 council, the friend: "half of us will
   just type 'Dota 2' without replying"). The plan's rule: a reply to the menu, or the author's
   next message that replies to nothing, within 10 minutes of ✏️, while the menu waits. A reply to
   anything else is a side conversation and isn't a name. The step's copy says "наступним
   повідомленням", which both satisfy.
3. **The design says the name step's copy is "у відповідь на це повідомлення"**: it changes with
   finding 2, in design.md and the texts.

## Clean Code against phase 3

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Names | Bites | Game codes read as words in the state: `game: number | 'asking' | 'typed'`; `menuGame`, `askGame`, `nameGame`, `forgetGame`, `waitingMenuOf` in `menu-store.ts` |
| Functions small | Bites | The name handler is its own function, `nameFromMessage`, beside the tap handler; the `'typed'` lookup is one helper, `typedNameOf` |
| Errors | Bites | Edits go through `attempt`; the name commits through `commit` first |
| Tests: one concept | Bites | Separate cases: the reply, the next message, a side reply, another person, a command, too long, a second name, the window, back, cancel, open |

## Clean Architecture against phase 3

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Dependency rule | Bites | `pool-menu.ts` and `pool-menu-data.ts` stay pure; storage only in `menu-store.ts`; the taps file wires them |
| Plain data across boundaries | Bites | `menuGame` returns `{ authorId, game? }`, never a row |

## SOLID against phase 3

| Rule | Verdict | Concrete consequence |
|---|---|---|
| SRP | Bites | The menu's data, its screens and its storage are three modules, each with one reason to change |
| OCP | Bites | Phase 4's day codes go into `pool-menu-data.ts` without touching the screens' game logic |
| LSP, ISP, DIP | Inert | — |

## DDD against phase 3

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Ubiquitous language | Bites | "a typed game" in code and docs; the chat sees `✏️ Інша гра` |
| Invariants | Bites | `gameName` owns the name rule (1–32 code points, one line, no leading `/`); the store trusts it |

## Guard blindness

None claimed beyond the `FEATURES` order test, which runs the production list.

## Amendments

1. Split `pool-menu.ts` first (finding 1).
2. The name rule of finding 2, with `waitingMenuOf(sql, authorId, since)` for the next-message path.
3. The name step reads `Напиши назву гри наступним повідомленням.`

## Defaults applied

- The window is 10 minutes, the same as a late command.
- `gameName` lives in `pool-menu.ts` beside the screens that show the name.

## Forks for you

None.
