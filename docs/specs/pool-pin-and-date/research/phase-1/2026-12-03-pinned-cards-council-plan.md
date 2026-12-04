# Phase 1: persona council on the plan (2026-12-03)

Scope: two Telegram calls on the card's life (pin on post, unpin on close) and the tests that hold
them, in the card's I/O module and the close path. Council: Linus Torvalds (layers, special cases,
smells), Kent Beck (tests that pin the contract, small steps), a Telegram bot veteran (how pinning
fails in real groups). Standing questions: maintainability and clean architecture, Kent; layers,
smells and clean code, Linus; the failure mode to design first, the veteran.
Inputs: the recon and preflight notes beside this file, `design.md`, `technical.md`,
`src/pools/pool-card.ts`, `pool-actions.ts`, `pool-callbacks.ts`, `pool-alarm.ts`, `src/bot.ts`,
`test/helpers/telegram.ts`, the three pool test files. Opinions only.

## Verdicts

| Question | Linus | Kent Beck | Telegram veteran |
|---|---|---|---|
| What will hurt | The unpin wedged into `showClose` (pool-actions.ts:146-155), copying the `messageId` guard `refreshCard` already has (pool-card.ts:89-90) and reading the state twice | An order test that locks every call; a late-card test that could pass on a hard-coded id; no test for a refused unpin | A refused unpin is final: closed pools are never visited again (bot.ts:35-38), so a dead card stays pinned |
| What to change | The card module owns everything Telegram does to the card; pin and unpin private there | Pin and unpin as two red-green commits; assert the pin's place relative to the card and the first tag; ✖️'s unpin in its own test | Treat a failed unpin unlike a failed pin; pin after the tags, which matter more; don't claim the bot isn't told the "pinned" line's id |
| What will bite | An admin bot without `can_pin_messages` fails every pin silently (`isAdmin`, telegram.ts:109-110) | A closed card left pinned for good, by a refused unpin, the give-up close (pool-alarm.ts:66) or an adopted card | The same: the friends tap the bar, land on a closed pool, and ask "де пул?" |

## Adopted

| What changes in the plan | Why (lens or persona) |
|---|---|
| The pool remembers its card is pinned: migration 7 adds `pools.pinned` (0 for every pool so far), set once Telegram accepts the pin | Kent and the veteran: an unpin with no second try leaves exactly the state the feature promises won't happen |
| The alarm owns the unpin: a closed pool whose card is pinned has one timer action, `unpin`, due at once, retried after 1, 2 and 4 minutes, then given up; it clears `pinned` when Telegram accepts | The veteran's asymmetry, in the house idiom: the alarm already owns a card that didn't post (`pool-timers.ts:38-40`). It also covers the give-up close and survives an eviction between the close and the call |
| `showClose` doesn't change; the alarm, armed by the close's commit (`commitClose` calls `room.arm()`), runs the unpin right after the close's task in the same serial queue (`chat-room.ts:46-48`) | Linus: no guard copied into `pool-actions.ts`, no second state read |
| `pinCard` stays private to `pool-card.ts`; `unpinCard(room, pool)` lives there too and writes the flag; `pool-alarm.ts` calls it | Linus: the card module owns the card's Telegram life and its bookkeeping |
| The pin goes after the opening tags | The veteran: the tags are the notification and go out once; a cosmetic call mustn't delay them or spend the rate budget first |
| Pin and unpin land as separate red-green commits; the pin's place is asserted relative to the card and the first tag, not as the whole call list; the late card's pin is checked against the stored card id; ✖️'s unpin, the auto-close's unpin and a refused unpin's retries each get their own test | Kent |
| design.md drops "the bot isn't told the line's id" as a reason; deleting the line needs a right the bot doesn't have, which is enough | The veteran |

## Not adopted, and why

- **A race between two ✖️ taps** (Linus): there is none. `closeTap` reads and commits with no `await`
  between (`pool-callbacks.ts:101-107`), and updates and the alarm run one at a time in the object's
  queue (`chat-room.ts:36-49`); a second tap finds the pool closed.
- **Requiring `can_pin_messages` in `isAdmin`, so the welcome asks for it** (Linus): outside this
  chunk. The bot is a pin-only admin in both chats (README → *Go live*), and a refused pin is logged.
  Backlog candidate.
- **Unpinning before the final card edit** (the veteran): the alarm's retries cover a failure, so
  the order no longer decides whether the card comes down.
- **Reading "message to unpin not found" as success** (the veteran): its wording is unverified. A
  card unpinned by hand or deleted costs three retries and a give-up line in the log.
- **`closeCard(room, poolId)` with `refreshCard` returning its state** (Linus): with the alarm owning
  the unpin, `showClose` keeps its shape and needs neither.
