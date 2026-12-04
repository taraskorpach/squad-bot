# Phase 3 recon — A typed game

One wave, read inline: phases 1 and 2 read the menu end to end.

## The seam

- `src/pools/pool-menu.ts` (230 lines): `MenuState.game?: number` (`:25-26`), the game codec
  `(-|\d)` in `MENU_DATA` (`:52`), `decodeMenu`'s game check (`:85-87`), `isComplete` (`:101-108`),
  the game step (`:118-122`), `gameOf` (`:67-69`), `reachable` (`:172-176`).
- `src/pools/pool-menu-taps.ts` (98 lines): the tap handler (`:27-51`), `openFromMenu` passing
  `gameOf(state)` (`:66-73`), `showStep` (`:91-94`). The menu's message id is
  `ctx.callbackQuery.message.message_id` (`:63`).
- `src/bot.ts:22-32` `FEATURES`: `pooling` (commands) comes before `poolMenu`, so a command ends the
  chain before any text handler in `poolMenu` sees it.
- `src/chat/schema.ts`: migration 8 appends to `MIGRATIONS`.
- `src/texts.ts:109-128` `pool.menu`.
- Tests: `test/pools/pool-menu.test.ts` (162 lines, pure), `test/pools/pool-menu-taps.test.ts`
  (through the object; `menuOpened`, `menuTap`), `test/chat/schema.test.ts`;
  `test/helpers/updates.ts` `textMessage(text, { from, replyTo })` builds a reply whose
  `reply_to_message` is the bot's (`:57-68`).

## Reuse

- `room.commit` (`src/context.ts:24-31`) records the update with the change: the name's write.
- `attempt` for the menu's edits, as `showStep` does; a message handler edits the menu with
  `ctx.api.editMessageText(chat, menuId, …)`.
- The house store pattern: one `*-store.ts` per table, plain records out (`pool-store.ts`,
  `answer-store.ts`, `timer-store.ts`).

## Testing-issue estimate

- **`pool-menu.ts` crosses 250 lines** with this phase (~+30) and phase 4 (~+60). Split it first,
  as its own green commit: the state and its button data apart from the screens.
- `pool-menu-taps.ts` grows by the typed game's taps (~+25) and the name handler (~+40): ~165.
- The name handler sees every text message that reaches `poolMenu`: tests through the production
  `FEATURES` (`freshRoom()`) show a command and a shared link still reach their features.
