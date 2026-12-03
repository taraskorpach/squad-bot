# Phase 1 recon — Pinned cards

One wave, read inline: the create session had already read every file on the path.

## The seam

- `src/pools/pool-card.ts:56-81` `postCard`: sends the card (`attempt('pools: the card', …)`),
  `saveCard` (line 69), then the opening tags through `postUnderCard` (line 79). The pin goes
  between them. Called by `openPool` (`src/pools/pool-actions.ts:57`) and by the alarm's
  `post-card` action (`src/pools/pool-alarm.ts:19`).
- `src/pools/pool-actions.ts:146-155` `showClose`: `refreshCard`, then reads `cardState` and returns
  unless `closedBy === 'author'`. The unpin goes after the refresh, before that return. Called by
  `closePool` (alarm auto-close, `pool-actions.ts:158-166`) and `closeTap`
  (`src/pools/pool-callbacks.ts:100-110`).
- `src/pools/pool-alarm.ts:62-68` `giveUp` closes with a bare `closeOpenPool`: no `showClose`, so no
  unpin. Out of scope, as technical.md says.
- grammY: `pinChatMessage(chat_id, message_id, other?)`, `unpinChatMessage(chat_id, message_id?, other?)`
  (`node_modules/grammy/out/core/api.d.ts:916,927`); both resolve `true`.

## Reuse

- `attempt` (`src/chat/attempt.ts`) is the house wrapper for a call after the commit; both calls use
  it, as `refreshCard` and `postUnderCard` do.
- `room.api` and `room.chatId` (`RoomAccess`, `src/chat/room.ts:29-47`) serve handlers and the alarm
  alike, so one `pinCard(room, id)` covers both callers.

## Testing-issue estimate

- The fake (`test/helpers/telegram.ts:26-29,69-79`) already answers any method with `true`, and
  `telegram.fail(method, …)` refuses one call: no harness work.
- Call order is visible through `telegram.calls()`; `callsTo('pinChatMessage')` gives payloads.
- Tests touched: `test/pools/pool-handlers.test.ts` (opening), `test/pools/pool-alarm.test.ts`
  (late card, auto-close), `test/pools/pool-callbacks.test.ts` (✖️). None asserts the full call
  list on these paths, so the new calls break no existing assertion
  (`telegram.calls()` is asserted whole only where nothing is sent:
  `pool-handlers.test.ts:273`).
- Sizes: `pool-card.ts` is 125 lines, `pool-actions.ts` 166; both stay far under 250. The three test
  files are already over 250 lines (316, 215, 356); new cases add a few dozen lines.
