---
name: release-to-list
description: Take For Canva from ready to live on the public add-ons list, or make a new version after it is listed. Covers QA's audit, the operator's yes, the pull request and what to do after the merge. Use when QA's findings arrive, when asked to release or list a version, or when a listed version needs any change.
---

# Onto the public list

**Not done from here yet.** Trello's agent did it for Trello 1.1.1. Its skill,
`../orchestratinator-trello-addon/.claude/skills/release-to-list/SKILL.md`, has the
commands; read it whole. This page is what is different for Canva.

## The order

1. **QA first.** The operator opens it. Leave `addon/` and `test/` still while QA measures.
2. A finding that changes a file: fix it with a test, run every check (`build-the-addon`),
   `scripts/make-submission.sh <next number>`, send it to `orchestratinator-add-ons`,
   `coordinator-2` and QA. **Until 2.3.0 is listed the number stays 2.3.0**, by the
   operator's word. `make-submission.sh` then still packs, because the list does not hold it.
3. The operator's go, **typed in this window**, naming the branch, commit, push and pull
   request. A quote on the channel is enough for work in this repo, not for that.
4. The pull request, by Trello's commands, with `canva` for `trello` and "For Canva 2.3.0"
   in the title. Start from the public repository's **`main`**. The archive's sha256 has to
   be the one in `docs/testing.md` for the last submission.
5. Four add-ons are waiting together. If another is merged first, start again from the new
   `main` and pack again: `index.json` has changed.
6. The operator merges. Then compare the live archive's sha256, bring `CLAUDE.md`,
   `docs/testing.md` and the memory up to date, and tell the operator the test items can go
   (`docs/testing.md`, "Left in the operator's account").

## To say in the pull request

What runs without asking and what asks; that an edit asks twice; that it stays off floors
with guests, and that a later guest can read what agents wrote before; what was never seen to
work: `create-design-from-brand-template` (no template), `resize-design` and
`remove-background` (refused by the account's plan).

## After it is listed

A listed version never changes, its README included. A change is a new version, and the
operator picks the number.
