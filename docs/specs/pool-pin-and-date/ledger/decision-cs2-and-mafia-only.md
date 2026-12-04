---
kind: decision
applies-to: [general]
created: 2026-12-04T12:05:00+02:00
---

# The menu offers CS2 and Мафія only; no other game can be opened

With the typed `/pool` gone (phase 2), the menu's game buttons are the only games. Phase 3 planned
✏️ Інша гра, a name typed after the button, and was dropped before any code: Taras, 2026-12-04,
«приберем цей пункт з кастом варіантом, хай буде просто cs2 та мафія».

So a new game means a new entry in `texts.pool.menu.games` (up to ten fit the one-digit code), not
a name step. The research on taking a typed name, and why replies alone wouldn't do in this chat,
is in `research/phase-3/` if it is ever wanted again.
