# Phase 3: persona council on the plan (2026-12-04)

Scope: a stored menu state (migration 8 and its store), a text handler that reads people's
messages as a game's name, and the menu's new codes and screens; a new boundary plus storage plus
tests. Council: Linus Torvalds (data structures, layers, special cases), a Telegram bot veteran
(how a group types, edits and replies), Kent Beck (tests that pin the contract, small steps).
Standing questions: layers, smells and clean code, Linus; maintainability and clean architecture,
Kent; the failure mode to design first, the veteran.
Inputs: the recon and preflight notes beside this file, `design.md`, `technical.md`,
`src/pools/pool-menu.ts`, `pool-menu-taps.ts`, `src/bot.ts`, `src/context.ts`,
`src/shares/share-handlers.ts`, the menu tests and helpers. Opinions only.

## Verdicts

| Question | Linus | Telegram veteran | Kent Beck |
|---|---|---|---|
| What will hurt | `c` points at a row nobody owns; `typedName?` optional where it is required; `askGame` also purges; idempotent deletes through `commit`; a text handler in a file named for taps | The first side message ("ща") becomes the game and a second plain message can't fix it; links pass `trackShares` and reach the handler; an edit after saving that fails leaves the menu asking | Tests hard-code the wire format; `completingTap` can't open a typed game; abandoned rows; step 5 is five behaviours in one commit |
| What to change | Resolve the typed name before any screen; `forgetOldGames` apart from `askGame`; `write` for deletes; `src/pools/pool-menu-names.ts` in `FEATURES` after `poolMenu`; first message only, or replies only | Plain messages rename while the menu is on the name or seats step, within the window; skip links, mentions, quotes, external replies; edit first, save second; the newest waiting menu only | `press(stub, label)` in the helpers; one wire-format test per code; split step 5; test the purge and the newest-menu rule; one clock for the window; a link in the window still counts as a share |
| What will bite | "щас, 5 хв" becomes the game | The same, with no way to fix it by typing again | Two clocks: the room's and the message's date |

## Adopted

| What changes in the plan | Why (lens or persona) |
|---|---|
| The author's plain messages (no reply, quote or external reply; no link or mention) name the game while the menu is on its name step or the seats step a name led to, within 10 minutes of ✏️, and each one renames; tapping a seat ends that. A reply to the menu renames at any step while its row exists | The veteran: a side message can be fixed by the next one, and the menu always shows what the next message will do. It answers Linus's "щас, 5 хв" too |
| `menu_games.naming` (1 from ✏️ and after every name; 0 once a seat is tapped) holds the step | The veteran's rule needs the step, which the stateless buttons don't keep |
| A message with a `url`, `text_link` or `mention` entity, a `quote` or an `external_reply` is never a name; a link still counts as a share | The veteran and Kent: `trackShares` passes links on (`share-handlers.ts:28-30`) |
| Edit the menu first, save the name only once Telegram accepts the edit | The veteran: a failed edit leaves the menu asking, with nothing saved to block the next try |
| The plain path names the author's newest naming menu only | The veteran and Kent |
| `forgetOldGames(sql, before)` apart from `askGame`; `write` for `forgetGame`, `forgetOldGames` and the seat's `stopNaming`; `commit` for `askGame` and `nameGame` | Linus, and `src/context.ts:33-40` |
| The handler lives in `src/pools/pool-menu-names.ts` as `namingGames`, registered in `FEATURES` right after `poolMenu` | Linus: the taps file keeps the taps |
| The taps resolve a typed name before any screen, and show the game step when none is stored | Linus, in part (below) |
| `buttonData` and `press(stub, label)` move into `test/helpers/pools.ts`; tests act as a person does; one wire-format test per new code in the pure tests | Kent |
| The name's step splits into three commits: the reply; the plain path with its window, seat cut-off and newest menu; what isn't a name | Kent |
| One clock: the window is the room's clock against `asked_at`; tests date every message on that clock | Kent |
| Tests for the purge of an abandoned row and for the newest of two waiting menus | Kent |

## Not adopted, and why

- **A resolved screen type carrying the name** (Linus): the screens need the game's code for the
  buttons and its name for the text, so the type would carry both for one string; the taps resolve
  the name first and fall back to the game step, which keeps an unnamed `typed` state off the
  screens.
- **Replies only, or the first message only** (Linus): replies only leaves the half of the chat
  that types without replying stuck; first-message-only can't be fixed by typing again.
- **Dropping the 10-minute window for one expiry rule** (Linus): the window bounds what a plain
  message can name; the day-old purge bounds storage. Two jobs.
- **Renaming by editing the message** (the veteran): a new message renames while the menu is on the
  seats step; edits would need a column and an `edited_message` handler for a rare fix.
- **`openTypedFromMenu`** (Kent): no second test needs it yet; `press` covers this phase.
- **A copy line saying a reply works too** (the veteran): replies work without being announced;
  the shorter line reads better.
