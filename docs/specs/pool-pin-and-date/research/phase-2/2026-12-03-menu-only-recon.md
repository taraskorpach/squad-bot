# Phase 2 recon — The menu only

One wave, read inline: the create session and phase 1 read every file on the path.

## The seam

- `src/pools/pool-handlers.ts:20-45` `pooling.command('pool')`: a blank match replies with the menu
  (`:23-28`), anything else parses (`:29-34`) and opens (`:35-44`). After: always the menu.
- `src/pools/pool-args.ts` (68 lines): `parsePoolArgs` (only `pool-handlers.ts:29` calls it),
  `startOf` (`pool-handlers.ts:42`, `pool-menu-taps.ts:7,90`), `POOL_SIZES` (`pool-menu.ts:6,189`).
- `src/pools/pool-messages.ts:56-66` `argsErrorText`, and its `PoolArgsError` import (`:6`); only
  `pool-handlers.ts:32` calls it.
- `src/texts.ts`: `commandMenu.pool` (`:30`), `pool.menu.pickGame` (`:113`), `pool.replies.badSize`,
  `badTime`, `badToken` (`:133-136`). `scripts/telegram-setup.ts:14-17` builds `COMMAND_MENU` from
  `texts.commandMenu`; `test/scripts/telegram-setup.test.ts:31` asserts the `/pool` line.
- Tests that open a pool by a typed `/pool …`: `test/pools/pool-handlers.test.ts` (13 calls),
  `pool-callbacks.test.ts` (`poolOf` at `:30`, the adopted card at `:154`), `pool-alarm.test.ts`
  (`opened` at `:28` and five direct calls). `pool-menu-taps.test.ts:45` sends a bare `/pool`,
  which stays. `test/pools/pool-args.test.ts` tests the parser and `startOf`.
- Docs: `docs/specs/mvp/design.md` (the `/pool` grammar row, the start-time row, the three `/pool`
  error rows, the command menu, the pool's life diagram); `docs/specs/pool-menu/design.md` (the
  bare-`/pool` row, games by command, the game screen, the core flow's last line); README's
  `webhook` note.

## Reuse

- The menu's completing tap opens a pool through `openPool` (`pool-menu-taps.ts:53-78`), replying
  to the `/pool` its `reply_to_message` names; `encodeMenu` (`pool-menu.ts:72`) builds its data,
  and `tap()` (`test/helpers/updates.ts:123`) the update. The tests' helper is that one tap.

## Testing-issue estimate

- **The double-tap guard** claims `menu:{message_id}` for a minute (`pool-menu-taps.ts:20,65`). A
  helper that reuses one menu id opens one pool a minute: `/join`'s two pools and `/pools`' three
  need a fresh id per tap. `updates.ts` keeps its id counter private (`:33-34`).
- **The opening's date** is the room's clock for a tap (`pool-menu-taps.ts:45,71`), the message's
  for a typed `/pool`. `pool-handlers.test.ts` (`roomKnowing`, clock a second after the message)
  and `pool-callbacks.test.ts` (`poolOf`, clock fixed a minute after) assert the opening dated by
  the message (`:95-117`, `:75`): their clocks must sit at the opening when the tap lands.
- **Games:** the menu has CS2 and Мафія (`texts.ts:112`); tests using `cs2`, `dota` and `lol`
  change names, and assertions on `cs2` read `CS2`.
- **A failing card** (`pool-handlers.test.ts:200-211`, `pool-alarm.test.ts`'s late card, the adopted
  card): a helper that also posted the menu would spend `telegram.fail('sendMessage')` on it. One
  tap, no `/pool` message, keeps the failure on the card.
- The tap adds `answerCallbackQuery` and `deleteMessage` calls; only the pin-order test reads every
  call, and relatively.
