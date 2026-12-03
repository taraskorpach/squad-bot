---
needs: [2]
---

# Phase 3 — A typed game

**Goal:** The menu's game step gets ✏️ Інша гра: the author writes the game's name in reply to the menu, and the menu goes on to the seats with it.

**Outcome:** Any game can be gathered again from the menu, Dota 2 or Valorant, spaces and all: tap ✏️ Інша гра and reply with its name. Free. Low risk: one new table that holds a name only while its menu is open.

**Files to touch:**
- `src/chat/schema.ts` (migration 7), `src/pools/menu-store.ts` (new)
- `src/pools/pool-menu.ts`, `src/pools/pool-menu-taps.ts`, `src/texts.ts`
- `test/chat/schema.test.ts`, `test/pools/pool-menu.test.ts`, `test/pools/pool-menu-taps.test.ts`

## Implementation guidance

- **Migration first** (`technical.md` → *Storage: migration 7*), tested on an object holding
  migration 6's data. It is the one change a live object can't take back.
- **Then the pure parts**: the game codes `e` and `c` in the button data, the name step and its
  warning, the later steps with a typed name passed in, and `gameName`. `menuScreen` stays pure.
- **Then the taps and the reply**, through the object: ✏️ asks; the game step and ✖️ forget; the
  author's reply names (`commit`), anyone else's or a command's is left to `next()`; a `c` tap with
  no stored name falls back to the game step.
- Register nothing new in `src/bot.ts`: the reply handler joins `poolMenu`, which already sits
  after the commands. Check with a test through the production `FEATURES` that a reply still
  reaches it (`docs/specs/_ledger/gotcha-commands-end-the-feature-chain.md`).

## Deliverables

- [ ] Migration 7: `menu_games` keeps a menu's typed game by the menu's message id; migration 6's pools and events are untouched
- [ ] Button data and screens (pure): ✏️ Інша гра on the game step, the name step and its too-long warning, and the later steps showing a typed name (`e`, `c`), all under 64 bytes; `gameName` trims, collapses, refuses commands and over 32 characters
- [ ] ✏️ Інша гра shows the name step and remembers the menu waits; a tap back to the game step, or ✖️, forgets it
- [ ] The author's reply to that menu names the game and moves it to the seats step; a second reply renames; a too-long name shows the warning; another person's reply, a command, a late reply or a reply to any other message changes nothing
- [ ] A complete menu with a typed game opens its pool with that name, and the name is forgotten

## Phase-local notes

- The menu's edits are plain text, so a typed name goes into them unescaped; only the card and the
  messages under it are HTML.
