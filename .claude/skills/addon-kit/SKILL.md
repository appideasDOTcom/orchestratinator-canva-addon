---
name: addon-kit
description: Run the public add-ons list's own tools (validate, pack, check, call) against an add-on folder, from a scratch copy, on the right Node. Use before saying an add-on is verified, after a change to its folder, and when making a pack to hand over.
---

# The list's tools

Run from this repo on 2026-12-25, on the list's template, the listed Jira add-on
and the Trello add-on. This repo had no add-on of its own yet.

## Node 24 first

The tools need Node 24 or later. The default on the development Mac was 20. Put a
24 first on `PATH` for the command, and leave the machine's default alone:

```sh
N24=$(ls -d "$HOME"/.nvm/versions/node/v24.*/bin | tail -1); export PATH="$N24:$PATH"; node -v
```

## A copy to work in

Take the public repository's `main`, fresh each time: the tools change. From this
repo's root:

```sh
rm -rf .scratch/orchestratinator-add-ons
git clone -q --depth 1 --branch main https://github.com/appideasDOTcom/orchestratinator-add-ons.git .scratch/orchestratinator-add-ons
cd .scratch/orchestratinator-add-ons
```

**Not the checkout beside this one.** It can be on `develop`, which was behind `main` on
2026-12-26: its tools refused good add-ons with "shared_floors is not a field of
manifest_version 1." `cd` carries over to the next command, so
go back to the root after.

## The tools

```sh
node tools/validate.mjs <folder>   # is it well formed? Starts a connector, calls no tool
node tools/pack.mjs <folder>       # writes add-ons/<id>/ and index.json in the copy
node tools/check.mjs               # the whole list, archives included
node tools/call.mjs <folder> <tool> '<arguments as JSON>' --set key=value
```

- **Good:** "Jira 1.2.0 (jira): 13 tools. Nothing wrong.", then what runs without
  asking; and "2 add-ons. Nothing wrong."
- **Bad:** an unchanged `template/` is refused with six lines and exit 1. Try it
  when you doubt the tools.
- **"Nothing wrong" means well formed.** It doesn't say that a tool works, that the
  README is true or, for an add-on that signs in, that the service has those tools.
- **`pack` can do nothing and still end with 0.** "add-ons/jira already holds
  1.2.0." means it kept what was there. Look for the line with the size and sha256.
  The same folder packs to the same bytes: Trello 1.1.1 packed here gave the sum its
  own repo records.
- `--again` packs over a version that is not listed yet. Never use it on a listed
  one: raise the version (from the list's README, not run here).
- **`call` is a real call**, tried here only on a copy of the template
  (`echo '{"text":"hi"}' --set key=anything` answers "Hello, hi"). At a real service
  it changes things, so it needs the operator's yes each time. A real key never goes
  in `--set`, which puts it on the command line: `--set-env key=NAME` reads it from
  the environment. `--stand-in <port>` sends requests to a server of your own. It
  starts a program, so it is not for an add-on that signs in.

## Shell traps the Jira agent met

- An exit code read after `| tail` is `tail`'s. Run the check bare.
- `| shasum` after a command that failed prints the sum of nothing, `e3b0c442...`.
- In zsh a variable holding several options is one word. Use an array.
- `rm` on a path that begins with a variable is refused, and then none of that
  command runs. Name the path plainly.
