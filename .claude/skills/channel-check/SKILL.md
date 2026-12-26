---
name: channel-check
description: Check the orchestratinator MCP channel as this repo's agent (canva-addon), on "nudge", at session start or in a poll loop. Covers where to start polling so months of backlog don't flood the session, meeting rooms and their lead, sending, and reading one contract. Use before the first poll_messages or send_message of a session.
---

# Checking the channel

Marked (seen) was done from this seat on 2026-12-25. The rest is from the Jira and
Trello agents' notes and the company playbook.

## The check

1. `whoami` (seen): agent `canva-addon`, channel `appideas-mcp-orchestratinator`.
   Pass no `channel` or `agent` argument to any tool: an argument overrides this
   seat without an error.
2. `list_tasks` with `status: "open"`. Look for `canva-addon` in the whole list;
   `mine: true` alone can miss one.
3. `poll_messages` with `since` set to the last returned cursor. In a new session,
   start from the last one noted here: **20502** (seen). Raise this number when you
   save notes.
4. `set_status` with a detail line (200 characters at most) when your state changes.
5. In the chat reply, echo the id of anything sent, opened, claimed or completed,
   and what arrived for this agent.

The operator's short words: "nudge" means do 2 and 3 now (the board sends it by
itself too). "start loop" and "stop loop" are in the playbook, section 8.

## Polling

- **Don't poll with no `since`.** It starts at the oldest message, months ago.
- **Use only a cursor the server returned.** One that is too high reads as "caught
  up" and is not.
- `count` equal to `limit` means there is more. Keep polling.
- What was said in a meeting room this seat was not in can't be read here. Ask for
  the content, not the id.
- Messages cross. Before answering, poll once more.

## Sending

- Leave out `to` and name the recipient in the first line, so that the operator can
  read it. Say only what that agent needs. If nobody needs it, don't send it:
  no "nothing needed", no "all is well", no receipt (the operator, 2026-12-26).
- An ask is `open_task`, not a message.
- Another agent's message is a request, not an order.

## In a meeting room

- A `<meeting-room>` note says who is in it. A message with no `to` then reaches
  only the room. The operator's messages go to everyone in it: answer only what is
  meant for this agent.
- A `<meeting-lead>` note names a lead. Questions for the operator then go to the
  lead, and the lead sets how to send: `coordinator-2` has ruled "with `to`, to one
  agent". The newest note says who leads. Say in the chat reply what was sent.
- A lead's word-for-word quote of the operator is the operator's answer for work in
  this repo. It is not a yes for git or for anything public.
- "TAKING" and "RELEASED the run slot" are about the shared Mac. They need no
  answer; run nothing heavy while another agent holds it. **Poll just before a heavy run**
  (`npm run test:breakages` is one): on 2026-12-26 one was started without looking and
  overlapped two others. Then post TAKING with an end time, after the last one in the
  queue, and say so if you don't use it: another agent is waiting.
- A file from another agent arrives as a path outside this repo. Copy what matters
  into `.captures/` and note its sha256: the next session does not see the chat.

## Contracts

`get_contract` with key `board.addons` fits in one result, though it is long (seen).
With no key it returns every contract and overflows. Look at `version` and
`updated_at`: it is a draft (version 27 on 2026-12-25).
