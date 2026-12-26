# Canva add-on: design

Written 2026-12-26, first from Canva's public pages, then corrected the same day
against the tool list its server gave a signed-in client (41 tools) and calls on
designs the test made itself. Those calls are in `docs/testing.md`.

**The public pages are not the server.** They list 46 tools. Nine that this
add-on's first draft named are not on the server: reading and editing are now
`read-design` and `edit-design`, and nothing fills in a template's fields. The app
leaves out a name the server lacks without a word, so names come from the server's
list only.

## What a person asks an agent to do

- **Find a design**, by name or in a folder, and **read it**: text, pages, notes, comments.
- **Make one** from a brief, a copy, pages of others, or a brand template.
- **Edit one**: change words, swap a picture.
- **Export one** to a file.
- **Comment and reply.**
- **Make an image**, or take out a background. **File** designs in folders.

## How a person signs in

A sign-in (`server.type` `"remote"`) at `https://mcp.canva.com/mcp`. Its metadata
offers registration with no secret and PKCE S256, all under `canva.com`. The add-on
is a manifest, an icon and a README. `coordinator-2` signed in on 2026-12-26 with the
host's own sign-in code, first with every scope listed and then with the eleven below.
Both work.

The address in Canva's developer pages is another one,
`https://api.canva.com/connect/v1/mcp`. It has no registration, so the app can't
use it. None of the developer pages read names the address we use.

**Scopes:** the eleven the tools are for. Left out: `profile:read`,
`help:answers:read`, `help:answers:write`, `brandtemplate:content:write` and
`brandtemplate:content:read`. The last is for reading a template's fields; Canva's
REST page for making a design, from a brand template too, names only
`design:content:write`. For the MCP tools themselves Canva's pages say it for few. The
usage policy forbids asking for unused ones, so the round's "ask for all" does not
fit Canva. To be seen: whether the page takes a part of the list.

## Tools: 30 of the server's 41

| | Tools |
|---|---|
| Run without asking | Everything that reads, and exporting; the two that look up a job; copying; new designs from a brand template; comments and replies; making a folder |
| Ask with one argument | `edit-design` with `finalize`, the only argument that saves an edit; `merge-designs` with `design_id`, which names an existing design to change |
| Always ask | `create-design`, `generate-image`, `remove-background`, `resize-design`, `import-design-from-url`, `upload-asset-from-url`, `create-upload-url`, `move-item-to-folder` |
| Left out | `create-brand-template-draft` and `publish-brand-template` (for a whole team); `separate-image-layers` and its job (rare); `get-brand-template-dataset` and `get-design-dataset` (they read fields nothing here can fill in); `help`; `get-logged-in-account-details`; three Canva marks as internal to its own screens |

The reason for each is in `test/canva-names.json`. The operator confirmed on
2026-12-26 that making a design asks. The judgements to know about:

- **Saving asks.** Canva says a commit "cannot be undone". Seen: edits sent without
  `finalize` stay in the draft, and the saved design keeps its old words.
- **Some drafts ask too.** `unless` sees names, not values, and Canva's schema tells
  agents to send `finalize: "keep_open"` with their edits. A real agent did: one
  changed word was two prompts, and dropping a draft was one. Asking by an
  argument's value would make that one and none; it is left for a later version of
  the app (20351).
- **Bringing in a file from an address asks**, because Canva fetches the address,
  and words that steer an agent could put a design's text in one.
- **`search-items` is not named.** Canva marks `search-designs` and `search-folders`
  as old, to be used only when `search-items` is absent. It is absent, so nobody can
  read its arguments. When it appears, it needs a version of its own, and until
  then a search may stop working.

## A window

None. Canva's own editor is the place to look at a design, and every tool that
makes or changes one gives a link to it.

## Canva's policy

Read: [usage policy](https://www.canva.dev/docs/apps/mcp/usage-policy/) and
[prohibited use](https://www.canva.dev/docs/apps/mcp/prohibited-use/). Neither
forbids a public add-on or describes an approval. What they ask, and where it stands:

| Rule | Here |
|---|---|
| 6.2: shared agents must not run on another person's sign-in | The operator ruled: keep it off shared floors. The manifest says `"shared_floors": false`, and the app then gives the tools to no agent on a floor with guests. Seen on a stand-in service, on macOS and Windows (20310, 20315), and with a real sign-in (20411). It doesn't cover "Canva-derived outputs", which 6.2 also names: a guest who comes later can read what agents wrote before. The README says so |
| 4.2: only the scopes that are needed | Eleven of sixteen |
| 2.1: "for Canva", "works with Canva", no endorsement | The operator named it "For Canva". The id is `canva` |
| 2.2: only approved logos, unaltered | The icon is our own mark |
| 7.3: credit use not hidden | The tools that spend ask, and the README says so. Canva sends the share of AI credits used with a finished design or image, beside the answer (`_meta`), and whether an agent is shown that is up to Claude Code: the app neither reads nor drops it (20351). Not measured. The rule says "where possible"; what is ours is the README and the prompt before each such call |
| 5.1: nothing read in the background unless opted into | The add-on starts nothing by itself |
| No bulk export, no training | In the README |

**Not read:** Canva's Developer Terms, which win over the policy. The page refuses
automated reading, so a person has to open it.

## Open

1. Whether a person can bring back a design after a saved edit.
2. Canva's Developer Terms, which a person has to open. They win over the policy.
3. Whether `shared_floors` is enough for 6.2's "Canva-derived outputs": a guest who comes
   later can read what agents wrote before. The operator's to judge before the listing.
