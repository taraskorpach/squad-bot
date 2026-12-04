# PR Opening — Pool Pin and Date

## Spec state

4 phases planned, one PR: phase 1 pins the cards, phase 2 makes the menu the only way in, phase 4
adds 📅 Інший день; phase 3 (✏️ Інша гра) was dropped before any code, so only CS2 and Мафія open.
Merging deploys the bot (main's `deploy` workflow); the first update after the deploy runs
migration 7 on the live object. The command menu's `/pool` line changes only
when Taras runs `npm run telegram:configure -- --env .prod.vars webhook
https://squad-bot.taraskorpach03.workers.dev` after the deploy.

PR #10 · taraskorpach/pin-polls-future-date

## Pre-PR checks

Scoped to the one Worker. Tick each before opening the PR, never straight to `main`.

- [x] `npm run check` passes: Biome, `tsc --noEmit` for `src`, `test` and `scripts`, `wrangler types --check` — 2026-12-04, 108 files, types up to date
- [x] `npm test` passes inside workerd, migration 7 on old pools included — 2026-12-04, 42 files, 608 tests
- [x] `npx wrangler deploy --dry-run` bundles without errors — 2026-12-04, 339.72 KiB (gzip 71.38 KiB)
- [x] Bot texts match `design.md` → *Screens and copy*, word for word — 2026-12-04, every screen, label, message and toast checked against `src/texts.ts` and the tests
- [ ] Tried in the test group with `wrangler dev --tunnel` on a fresh start: a pool from the menu is pinned with no notification and unpinned by ✖️; `/pool cs2 5 21:00` opens the menu; a pool through 📅 Інший день for the day after tomorrow, its card and `/pools`. One bot: point the webhook back at the Worker right after (README → *Local development*, step 5)
