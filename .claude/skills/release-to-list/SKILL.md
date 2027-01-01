---
name: release-to-list
description: Take For Canva from ready to live on the public add-ons list, or make a new version after it is listed. Covers QA's audit, the operator's yes, the pull request and what to do after the merge. Use when QA's findings arrive, when asked to release or list a version, or when a listed version needs any change.
---

# Onto the public list

Done once from here, on 2026-12-26: For Canva 2.3.0, pull request 7 of the add-ons
repository. The commands are in Trello's skill,
`../orchestratinator-trello-addon/.claude/skills/release-to-list/SKILL.md`: read it whole,
and use `canva` for `trello`. This page is what is different, and what the first time showed.

## The order

1. **Raise the version first.** 2.3.0 is listed and never changes. The operator picks the
   number.
2. **QA.** The operator opens it. Leave `addon/` and `test/` still while QA measures. A
   finding that changes a file: fix it with a test and a breakage, and run every check
   (`build-the-addon`). If `addon/` changed, also `scripts/make-submission.sh <next number>`,
   and send that to `orchestratinator-add-ons`, `coordinator-2` and QA. QA's report, scripts
   and evidence are in QA's own repository, readable from here: its breakage lists show
   exactly what stayed green. Count its figures again before copying one into the report.
   QA measures the tree itself, so ask before repeating its long runs.
3. The report, `docs/qa-audit-<date>.md`, in the shape of the last one.
4. **Prepare without committing:** a fresh clone in `/tmp`, and the pull request's text in
   `.captures/`. Read each sentence of it against the README and `docs/testing.md`: the first
   draft said that putting pages of several designs together runs without asking.
5. The operator's go, **typed in this window**, naming the branch, commit, push and pull
   request. A quote on the channel is enough for work in this repo, not for that. If other
   add-ons wait too, the lead says whose turn it is: hold the yes until then.
6. At the turn: fetch the list's `main` again, branch, pack, and stop if the archive's sum is
   not QA's. Commit, `check --base`, push, open, each push a command of its own. The first
   push was answered "repeat the identical call once": the same command then went through. `check` and `judge` took about two minutes.
7. The operator merges. Download the archive and the four files from the
   list's `main` and compare them with `addon/`; in `index.json` the entries are under
   `addons`, each with its `manifest`. Then bring `CLAUDE.md`, `README.md`,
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
