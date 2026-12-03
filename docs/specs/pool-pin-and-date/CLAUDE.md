---
created: 2026-12-03T18:49:00+02:00
updated: 2026-12-03T18:49:00+02:00
status: draft
area: [bot]
domain: [pools]
scope: [feature]
related:
  - mvp: /pool, the card, its timers and its copy come from its phases 6–8; this spec pins the card and retires the typed /pool
  - pool-menu: the menu this spec makes the only way in, and extends with a typed game and later days
---

# Pool Pin and Date Spec

A pool's card is pinned, silently, as soon as it posts, and unpinned when the pool closes. `/pool`
opens only the menu now: the typed `/pool гра розмір час` goes. Two buttons take over what the
typed form could do and more: ✏️ Інша гра takes any game's name in reply to the menu, and
📅 Інший день opens a pool for tomorrow or any day of the coming week.

## Files

| File | Purpose |
|------|---------|
| `design.md` | Decisions, the pin's life, the menu's new steps, copy, edge cases |
| `technical.md` | Pin and unpin calls, the menu's button data, migration 7, the Kyiv calendar, files and tests |
| `progress.md` | Thin index of phases (checkboxes + pointers) |
| `pr-opening.md` | PR-readiness gate — spec state + pre-PR checks (not a phase) |
| `code-map.md` | Load-bearing files inventory |
| `phases/` | Per-phase detail — one entry per phase, flat file or folder |
| `ledger/INDEX.md` | Forward-propagating learnings — scan here first |
| `in-flight/` | Ephemeral pending state, one file per phase (on-demand) |
| `reviews/` | Collegium review snapshots (on-demand) |
| `research/` | Deep research output snapshots (on-demand) |

## Relationship to code

This spec is a *design document*, not a live mirror. For ground truth:
- `/CLAUDE.md` — Ukrainian in the chat, English in code and docs
- `docs/specs/mvp/design.md` — the pool card, its copy and rules; `docs/specs/pool-menu/design.md` —
  the menu, which this spec extends
- `src/pools/` — the pools feature: menu, card, buttons, timers; `src/kyiv-time.ts` — the Kyiv
  calendar; `src/chat/schema.ts` — the migrations
