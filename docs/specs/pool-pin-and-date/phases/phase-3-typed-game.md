---
needs: [2]
---

# Phase 3 — A typed game (dropped)

> **Dropped on 2026-12-04, before any code.** Taras: «приберем цей пункт з кастом варіантом, хай буде просто cs2 та мафія». The plan below, and the research in `research/phase-3/`, stay as the record of what was weighed.

**Goal:** The menu's game step gets ✏️ Інша гра: the author writes the game's name in reply to the menu, and the menu goes on to the seats with it.

**Outcome:** Dropped: the menu keeps CS2 and Мафія only, and no other game can be opened (Taras, 2026-12-04).

**Files to touch:**
- `src/chat/schema.ts` (migration 8), `src/pools/menu-store.ts` (new)
- `src/pools/pool-menu.ts`, `src/pools/pool-menu-taps.ts`, `src/texts.ts`
- `test/chat/schema.test.ts`, `test/pools/pool-menu.test.ts`, `test/pools/pool-menu-taps.test.ts`

## Implementation guidance

- **Migration first** (`technical.md` → *Storage: migration 8*), tested on an object holding
  migration 7's data. It is the one change a live object can't take back.
- **Then the pure parts**: the game codes `e` and `c` in the button data, the name step and its
  warning, the later steps with a typed name passed in, and `gameName`. `menuScreen` stays pure.
- **Then the taps and the reply**, through the object: ✏️ asks; the game step and ✖️ forget; the
  author's reply names (`commit`), anyone else's or a command's is left to `next()`; a `c` tap with
  no stored name falls back to the game step.
- Register nothing new in `src/bot.ts`: the reply handler joins `poolMenu`, which already sits
  after the commands. Check with a test through the production `FEATURES` that a reply still
  reaches it (`docs/specs/_ledger/gotcha-commands-end-the-feature-chain.md`).

## Deliverables
- [x] Dropped before any code (Taras, 2026-12-04): the menu keeps CS2 and Мафія only


## Phase-local notes

- The menu's edits are plain text, so a typed name goes into them unescaped; only the card and the
  messages under it are HTML.
