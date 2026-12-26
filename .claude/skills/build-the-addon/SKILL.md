---
name: build-the-addon
description: The whole job of making the Canva add-on, in order. Covers deciding between a sign-in and a connector, reading the service's tool list, deciding what runs without asking, the README, tests, the run on a real account, submissions and getting listed, with what the Jira and Trello add-ons learned and which of their files to copy. Use when starting the design, before writing addon.json or a connector, and before each submission or release.
---

# Making the add-on

**Steps 1 to 6 were done for Canva on 2026-12-26**, and part of 7: `docs/design.md`
and `docs/testing.md` have what was seen. The steps themselves are still as the Jira
and Trello add-ons' notes say, read on 2026-12-25. What Canva taught: its public
pages name tools its server doesn't have, so take names from the server's list only. When a step has been done here,
rewrite it with what was seen. The rules are the add-ons repository's REFERENCE.md;
this is the order, and what that page doesn't say.

The two examples are the sibling folders `../orchestratinator-trello-addon` and
`../orchestratinator-jira-addon`, both read-only. **Trello is the one to copy
from**: it is the later, and it was built as a sign-in from the start. In the Jira
repo the add-on is `drafts/jira-0.2.0/`; its `addon/`, `docs/jira-tools-design.md`,
connector tests and stand-in belong to a version that was replaced.

## 1. What will people ask for?

Write down what a person would say to an agent, in Canva's own words, before
looking at tools. Get the operator's word on it. Then count what a person must type
and how often they are asked, and cut both.

## 2. Can Canva be signed in to?

From public pages only, with nobody signed in:

1. Find Canva's MCP server in Canva's own documentation. `https://mcp.canva.com/mcp`
   is an address **from memory, not checked**.
2. Run Trello's script on it. It registers nothing and signs in to nothing:

   ```sh
   node ../orchestratinator-trello-addon/scripts/can-sign-in.mjs <the server's address>
   ```

   It must show that a program can register itself with no secret, PKCE S256, and
   https addresses throughout. It prints the scopes, and the hosts `sites` must
   cover. Before believing a no, read which part it names. A yes is on paper: ask
   `coordinator-2` to run the app's own check.
3. Look for what the script can't see: whether Canva takes a return to
   `127.0.0.1`, whether it admits only programs it has approved, whether a company's
   administrator must allow it, and what a paid plan changes.
4. **Only if one of those fails:** a connector on Canva's public REST API, from the
   list's `template/connector.js`. REFERENCE.md's "The connector" is then the page
   that matters. Get one tool working on a real account before writing the rest.

## 3. The tool list needs a person

Only a sign-in gives the service's `tools/list`. For Trello `coordinator-2` ran the
script and the operator pressed. Keep the answer in `.captures/` with its sha256,
never in git: it is another company's text.

Each try costs the operator a press. For Trello, fewer scopes than the server
listed left the consent page's button disabled, with no error; all of them worked.
REFERENCE.md asks for as few as the tools need, so if that happens, say in the
README what the page lists and which of it gets no tool.

## 4. Which tools, and which run without asking

- Name the few that do the job. Leave out any tool that runs other tools by name.
- For each tool that changes something, read **every argument** and what it is
  *used for*, not the description and not the service's own hints. REFERENCE.md,
  "Which tools belong in it", has the questions. Three arguments were missed for
  Jira and one for Trello by reading too quickly.
- `unless` sees which arguments a call gives, not their values. If tools choose
  what they do by an `action` value, one action can't ask while another runs. Tell
  the list's owner and `coordinator-2`; don't work round it.
- An exception to "nothing that can't be undone runs unasked" is the operator's.
- Write each decision in a names file and hold the manifest to it with a test:
  `test/trello-names.json`, `test/check-names.mjs` and `test/manifest.test.mjs`.

To look for in Canva when the list is read (questions, not findings): does an edit
replace a design with no way back, does anything publish or share, does an export
or a generated design use up a paid allowance, and do links it returns expire.

## 5. The README

People read it before they add the add-on, and a false sentence keeps it off the
list. Trello's `addon/README.md` is the shape. It must say what runs without
asking, what still asks, and what can be lost; that text other people wrote reaches
the agents; that people invited to a floor use the service as the person who signed
in; that the service can change its tools without a new version; and that the add-on
is not made or endorsed by the service.

- Say only what was seen, or what the service's own page says. Name no button
  nobody has seen.
- Read the "still ask" sentence against `unless`, word by word. QA's one high
  finding on Jira was that sentence promising too much.
- The icon is asked of `appideas-designer`: a mark of our own, never the logo.

## 6. Checks

The repo's own tests and lint (Trello's `package.json` and `eslint.config.mjs` are
the pattern), `check-names.mjs` against the captured list, then the list's
`validate`, `pack` and `check` (the `addon-kit` skill). None of them calls a tool.
**Report "passes the checks" and "seen on the real service" separately.** Every
test of Jira's connector passed, and search then failed on the first real site.

## 7. The run on a real account

In an account or team the operator has named for it. Trello's `docs/testing.md` has
the form: a numbered table giving what to ask, the tool, what to expect, and
whether it should ask. The desktop app's developer ran it in the app, after the
operator signed in.

- `everyday` works only for an add-on from a list, so run it from a stand-in list.
- Use awkward names: two things with one name, quotes, words of a search language.
- Everything it makes has a name starting `orch-test`; it touches nothing else.
- For each "a person can undo this" in the README, have a person undo it.
- Also run it once as a user would: tell an agent only the job, not the tools.

## 8. Submissions and the list

- A submission is numbered and whole, with a raised version each time. Trello's
  `scripts/make-submission.sh` packs, bundles, prints both sums and shows what
  differs from the last one. Send it with `send_file` to `orchestratinator-add-ons`
  and `coordinator-2`, with what changed and what was seen on the real service.
- Record each one's size and sha256 in `docs/testing.md`.
- `appideas-qa` audits before the release. Fix, raise the version, send again.
- Ask the operator for the version number of the one for the list. After that one
  is listed it never changes.
- Listing is a pull request, so it needs the operator's yes, naming the branch,
  commit, push and pull request. The Jira repo's `release-to-list` skill has the
  steps. The operator merges.

## What Canva's server taught (seen 2026-12-26)

- **A call's schema can promise more than the server does.** `merge-designs` takes a
  list of operations and refuses more than one.
- **A tool list can carry scopes.** Some tools have `_meta.securitySchemes`. An empty
  list there means the tool needs none. Look before asking for a sign-in.
- **To test a scope and add nothing,** give the tool something that can't succeed: an
  address with no file, an id that doesn't exist. A scope fault shows, a "not found"
  means it passed. It doesn't show that the tool works.
- **A refusal can be an answer that isn't marked as an error.** A failed import has
  `isError` unset and `"status":"failed"` in its text. Read the text.
- **An empty answer from a script is not an answer.** Nine calls once failed before they
  reached Canva, on a renewal answered 429, and the script printed them as "no items".
- **Read the design back after each change.** A new design can be missing from
  `search-designs` for some minutes; `list-folder-items` has it at once.
- **Copies keep the name.** Rename a copy at once (`edit-design`, `update_title`), or two
  test items can't be told apart by name.
- **Before the round ends, look up what is left in the account,** by folder and by
  search. What the notes said was not all of it.
- An upload address takes a file from `curl`; Python's own client was answered 403.
