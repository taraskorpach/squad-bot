# PR Opening — Pool Pin and Date

## Spec state

4 code phases planned, one PR: phase 1 pins the cards, phase 2 makes the menu the only way in,
phases 3 and 4 add ✏️ Інша гра and 📅 Інший день. Phases 2 and 3 ship together, so no deploy is
left without other games. Merging deploys the bot (main's `deploy` workflow); the first update
after the deploy runs migrations 7 and 8 on the live object. The command menu's `/pool` line changes only
when Taras runs `npm run telegram:configure -- --env .prod.vars webhook
https://squad-bot.taraskorpach03.workers.dev` after the deploy.

## Pre-PR checks

Scoped to the one Worker. Tick each before opening the PR, never straight to `main`.

- [ ] `npm run check` passes: Biome, `tsc --noEmit` for `src`, `test` and `scripts`, `wrangler types --check`
- [ ] `npm test` passes inside workerd, migrations 7 and 8 on old pools included
- [ ] `npx wrangler deploy --dry-run` bundles without errors
- [ ] Bot texts match `design.md` → *Screens and copy*, word for word
- [ ] Tried in the test group with `wrangler dev --tunnel` on a fresh start: a pool from the menu is pinned with no notification and unpinned by ✖️; `/pool cs2 5 21:00` opens the menu; ✏️ Інша гра named "Dota 2" by reply, and a reply from the second account that changes nothing; a pool through 📅 Інший день for the day after tomorrow, its card and `/pools`. One bot: point the webhook back at the Worker right after (README → *Local development*, step 5)
