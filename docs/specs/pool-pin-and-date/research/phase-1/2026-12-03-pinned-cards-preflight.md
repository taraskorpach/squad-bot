# Phase 1 preflight — Pinned cards

Inputs: `phases/phase-1-pinned-cards.md`, `research/phase-1/2026-12-03-pinned-cards-recon.md`, the
spec skill's `principles.md`. A two-file chunk whose seam the recon read in full: mostly `Inert`.

## Findings that change the plan

1. **`showClose` returns before it could unpin.** `src/pools/pool-actions.ts:149` returns unless
   `closedBy === 'author'`, so the unpin must come between the `cardState` read and that check,
   with its own `messageId` guard. The phase file says "before the author's message", which is
   right; the early return is what makes the order matter.
2. **Nothing else.** The plan's claims about the code hold: `postCard` saves at `pool-card.ts:69` and
   tags at `:79`; both closes reach `showClose` (`pool-actions.ts:164`, `pool-callbacks.ts:109`);
   the give-up close at `pool-alarm.ts:66` doesn't.

## Clean Code against phase 1

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Intention-revealing names | Bites | `pinCard` / `unpinCard` beside `postCard` / `refreshCard`; the `attempt` labels follow `'pools: the card edit'`: `'pools: pinning the card'`, `'pools: unpinning the card'` |
| Functions do one thing | Bites | `postCard` stays the card's whole posting (send, save, pin, tags), one line longer, ~27 lines |
| No flag arguments | Inert | — |
| Errors | Bites | Both calls go through `attempt` (`src/chat/attempt.ts:5`), which logs and returns `undefined`; nothing reads their result |
| Boundaries | Bites | grammY's `unpinChatMessage(chat_id, message_id?)` takes an optional id; `unpinCard(room, messageId: number)` narrows it, so the house never calls the id-less form |
| Tests: one concept each | Bites | Separate cases for pin order, refused pin, ✖️ unpin, auto-close unpin, late-posted card |

## Clean Architecture against phase 1

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Dependency rule | Inert | `pool-actions.ts` already calls `pool-card.ts` (`refreshCard`); the unpin follows the same edge |
| Humble object at the edge | Bites | The Telegram calls stay in `pool-card.ts`, the module that already owns the card's Telegram I/O |

## SOLID against phase 1

| Rule | Verdict | Concrete consequence |
|---|---|---|
| SRP | Inert | One actor: how the card shows in the chat |
| OCP, LSP, ISP | Inert | — |
| DIP | Inert | `RoomAccess.api` is the existing port for both callers (`src/chat/room.ts:29-47`) |

## DDD against phase 1

| Rule | Verdict | Concrete consequence |
|---|---|---|
| Ubiquitous language | Bites | "card" stays the word (`postCard`, `cardState`); no "message pin" vocabulary |
| Invariants | Inert | Nothing is stored about a pin |

## Guard blindness

The plan's only enforcement claim is the type of `unpinCard`. It guards calls through `unpinCard`
and nothing else: a direct `room.api.unpinChatMessage(chatId)` elsewhere would still compile. No
lint rule is proposed, so the guard isn't cited for more than it covers.

## Seam and testability

No deltas from the recon: the fake answers both methods, `telegram.fail` refuses one, no file
crosses 250 lines in `src/`.

## Amendments

1. In `showClose`, read `cardState` after `refreshCard`, `return` when there is none, unpin when
   `pool.messageId` is defined, then keep the author check.

## Defaults applied

- Pin before the opening tags, so Telegram's "pinned" line sits under the card.
- A refused unpin isn't retried by a later tap on the closed card.

## Forks for you

None.
