# Code Map — Pool Pin and Date

Load-bearing files this spec depends on or introduces. Only list files a new agent
needs to know exist to navigate the code — not every file that's touched.

## Introduced by this spec

| File | Role | Phase |
|------|------|-------|

## Existing files touched

| File | Why we care | Ledger |
|------|-------------|--------|

## External references

- Telegram Bot API: `pinChatMessage` (`disable_notification`), `unpinChatMessage` (without
  `message_id` it unpins the newest pin); callback data is at most 64 bytes.
