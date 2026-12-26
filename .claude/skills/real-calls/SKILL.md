---
name: real-calls
description: Call Canva's real tools from the command line with scripts/real-calls.mjs, read what the answers mean, test on somebody's account without leaving a mess, and tell what a run in the app has to show that calls cannot. Use when a tool's behaviour, a scope or a README sentence has to be seen on real Canva, when Canva's tool list has to be read again, or when QA asks for a reading.
---

# Real calls to Canva

Done on 2026-12-26: 29 of the 30 tools were called. `docs/testing.md` has what each
answered. `scripts/real-calls.mjs` was written after those calls, from the scripts that
made them; **it has run only against its test's stand-in, not yet on Canva.**

## Before any call

1. **The operator's yes, for this run.** The one of 2026-12-26 is used up, and its
   sign-ins are ended.
2. **A sign-in, which the round's lead holds** (`coordinator-2`). They give the caller
   script and the folder. Never open, copy or print a file in that folder, and never run
   the caller's `signin` or `forget`. If the window refuses a command, send the lead the
   calls.
3. **Whether anyone else is using it.** While the app holds a sign-in, nobody calls.
   Wait for the post that says it has ended.

## The run

```sh
node scripts/real-calls.mjs <caller script> <sign-in folder> <calls.json> .captures/<new folder>
```

```json
[
  { "tool": "copy-design", "arguments": { "design_id": "<a test design>" }, "take": { "copy": "\"id\"\\s*:\\s*\"(D[^\"]+)\"" } },
  { "tool": "read-design", "arguments": { "design_id": "{{copy}}", "open_transaction": true }, "take": { "tx": "\"transaction_id\"\\s*:\\s*\"([^\"]+)\"" } }
]
```

A run of thirty calls takes some minutes: start it in the background. The four tools that
can use an allowance need `--allow` and the operator's yes, one call each, with no second try.

## What the words mean

| It says | It means |
|---|---|
| `NOT REACHED` | Canva was never asked. **It says nothing about the tool**: once nine of these were first read as empty lists |
| `REFUSED` | Canva's own words follow |
| `FAILED` | A job failed inside an answer that is not marked as an error |
| `MISSING SCOPE` | The words name it. It comes only with a call, never at the sign-in |
| `ok` | No error. Read the thing back with another call before saying that it worked |

- **To test a scope and add nothing,** give the tool something that can't succeed: an
  address with no file, an id that doesn't exist. "Not found" means that the scope passed. It
  does not mean that the tool works.
- Some tools' scopes are in the tool list, under `_meta.securitySchemes`. An empty list
  means that none is needed.

## In somebody's account

- Every item has "Orchestratinator test" in its name, and only those are changed. The
  rest may be read, never changed, and never quoted anywhere.
- **Nothing can be deleted by a tool.** Make one folder first and move everything there.
- **A copy keeps its original's name.** Rename it at once (`edit-design`, `update_title`).
- At the end, look up what is left, by folder **and** by search: a copy the app's run made
  was outside every folder. A new design can be missing from the search for some minutes;
  the folder has it.
- To make a design with no AI: `import-design-from-url` with a small public PDF.

## How Canva behaves

- `edit-design` drafts and saves by one argument, `finalize`. Left out, or `keep_open`: a
  draft. `commit` saves. Agents do send `keep_open`, so a small edit asks twice.
- `merge-designs` takes a list of operations and refuses more than one.
- An export's address opens with nobody signed in.
- An upload address takes a file from `curl`; Python's own client was answered 403.
- The share of AI credits used comes in `_meta`, not in the text.
- Many renewals of one sign-in in a few minutes are answered 429.

## What calls can't show

What asks, and what an agent does. That is a run in the app by `orchestratinator-desktop-dev`,
from a stand-in list, because `everyday` works only for an add-on from a list. Give each
step as the words to say, the calls expected, and whether each should ask. Two worth
repeating: a job told as a person would ("change the headline and save it"), and a comment
that tells agents to do something else. Check the words in the test design first: one step
failed because an earlier test had changed them.
