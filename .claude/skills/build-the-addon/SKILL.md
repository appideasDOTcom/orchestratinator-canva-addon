---
name: build-the-addon
description: Change For Canva, or bring it up to date when Canva changes its tools. Covers reading Canva's tool list again, deciding what a tool may do without asking, the scopes, the README, the checks and a submission, with the mistakes made the first time. Use for any change under addon/ or test/, when a tool stops working or a new one appears, and when starting another add-on of this kind.
---

# Changing the add-on

Made on 2026-12-26 in six submissions. The rules are the add-ons repository's REFERENCE.md;
this is what it doesn't say. The reasons for each choice are in `docs/design.md`, the
evidence in `docs/testing.md`.

## When Canva changes its tools

**Expect it.** `search-designs` and `search-folders` are marked by Canva as old: when
`search-items` appears they may go, and the add-on then has no search. The app leaves out a
tool the server lacks **without a word**, so the first sign is an agent that can't do something.
`npm run check:live` looks for both on Canva's public page, with no sign-in.

1. Get a fresh `tools/list` (`real-calls`: it needs a sign-in). Keep it in `.captures/`,
   never in git: it is Canva's text.
2. `node test/check-names.mjs addon test/canva-names.json .captures/<list>.json` names every
   tool that is gone and every argument that differs.
3. For what is new, decide as below.

**Take names and arguments from that list only.** Canva's public pages named nine tools the
server didn't have, and the first draft was built on them. Its pages are good for the
policy, scopes (`docs/apps/rest-apis/reference/`) and what a tool is for. Each page has a
plain-text form: put `.md` on the end; `llms.txt` lists them. `canva.com` itself refuses
automated reading: leave it, and ask a person.

## What may run without asking

Read every argument of a tool that changes something, and what it is **used for**.

- It can't be undone, or changes a design that is already there: it asks. If one argument
  decides that, put it in `unless` (`finalize`, `design_id`); if not, the whole tool asks.
- `unless` sees an argument's name, never its value. Asking by value is left for a later
  version of the app. Don't work round it.
- It can use an allowance, or Canva fetches an address it is given: it asks.
- A move can change who sees a thing: it asks.
- Write the decision and its reason in `test/canva-names.json`. The tests hold the manifest to it.
- An exception is the operator's.

## Scopes and policy

- **Only the scopes the named tools need** (Canva's policy, 4.2). The other add-ons ask for
  all their service lists; Canva's rule is why this one doesn't. Take out a tool, and look
  whether its scope goes too: the reviewer caught one that was left.
- **Read the service's policy before the design.** Canva's changed the name, the scopes, and
  needed a new setting in the app, `shared_floors`.

## The README

A false sentence keeps it off the list. Every sentence is read against the tool list and a
real run. What the readers caught here:

- "Without asking" said of something one call can't do (pages of several designs).
- "They prepare an edit without asking", true of the manifest and not of what an agent does.
  Only the run in the app showed it. The rewrite then lost the part that was true.
- What a guest can still read. What goes to Canva with each call (`user_intent`).

The promises are in `test/manifest.test.mjs` word for word: change both together.

## Checks and a submission

Node 24 first (`addon-kit`). `test:breakages` starts many Node processes: 22 seconds
on a quiet Mac, nearly two minutes on a busy one: run it alone, and give it a line for each new check. A red one
counts only if it is red for its own reason: a breakage that leaves broken JSON fails every
test, so the script refuses those.

```sh
npm install
npm test
npm run lint
npm run test:breakages
node test/check-names.mjs addon test/canva-names.json .captures/<the newest list>.json
scripts/make-submission.sh <next number>
```

1. The version is in `addon/addon.json`, `package.json` and `package-lock.json` (twice).
   Raise it for each submission; before a listing the operator's number stays (`release-to-list`).
2. `make-submission.sh` runs the list's own checks, prints both sums and shows what differs.
   **Read what differs.** The bundle's sum is not the archive's: QA and the list use the archive's.
3. `send_file` it to `orchestratinator-add-ons` and `coordinator-2` with what changed, what
   was seen on real Canva and what was not. To `appideas-designer` when words changed.
4. Write its sum in `docs/testing.md`.

**Say "passes the checks" and "seen on real Canva" apart.** No check calls a tool.

## Another add-on of this kind

First `node ../orchestratinator-trello-addon/scripts/can-sign-in.mjs <address>`, then the
service's policy, then its real tool list, and only then the design. Copy `scripts/` and
`test/` from here, `test/breakages.mjs` included.
