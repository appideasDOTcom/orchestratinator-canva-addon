#!/bin/sh
# Packs addon/ with the add-ons list's own tools and bundles it as a numbered
# submission. It writes nothing outside this repository's git-ignored folders.
#
#   scripts/make-submission.sh <number> [<the add-ons repository>]
#
# The add-ons repository is the public one's main, fetched fresh, when no folder
# is given. A checkout beside this one can be on an older branch, whose tools
# refuse a good add-on. Node 24 or later must be the node on PATH. It ends with
# the two sums to send, and with what differs from the submission before it.
set -eu

number=${1:-}
case "$number" in
  '' | 0* | *[!0-9]*) echo "Give the submission number, such as 6."; exit 2 ;;
esac
root=$(cd "$(dirname "$0")/.." && pwd)
public=https://github.com/appideasDOTcom/orchestratinator-add-ons.git
list=${2:-}
[ -z "$list" ] || [ -f "$list/tools/pack.mjs" ] || { echo "No add-ons repository at $list."; exit 2; }

id=$(node -p "require('$root/addon/addon.json').id")
version=$(node -p "require('$root/addon/addon.json').version")
copy="$root/.scratch/list-copy"
out="$root/.captures/submissions"
bundle="$out/$id-$version-submission-$number.tgz"
[ ! -e "$bundle" ] || { echo "$bundle is there already. A submission is never made twice: use the next number."; exit 2; }

rm -rf "$copy"
mkdir -p "$copy" "$out"
if [ -n "$list" ]; then
  rsync -a --exclude .git "$list/" "$copy/"
else
  git clone -q --depth 1 --branch main "$public" "$copy"
  echo "The list's main, $(git -C "$copy" rev-parse --short HEAD)"
fi

cd "$copy"
node tools/validate.mjs "$root/addon"
node tools/pack.mjs "$root/addon" | tee "$root/.scratch/pack.out"
# pack ends with 0 when it kept an older pack. Only this line says it packed.
grep -q "$id-$version.tgz, .* sha256 " "$root/.scratch/pack.out" || { echo "pack made nothing: the list already holds $id $version. Raise the version."; exit 1; }
node tools/check.mjs
COPYFILE_DISABLE=1 tar czf "$bundle" index.json "add-ons/$id"
cd "$root"

echo
echo "Bundle:  $(shasum -a 256 "$bundle" | cut -d' ' -f1)  ${bundle#"$root"/}"
echo "Archive: $(tar xzOf "$bundle" "add-ons/$id/$id-$version.tgz" | shasum -a 256 | cut -d' ' -f1)  $id-$version.tgz"

before=$(ls "$out"/"$id"-*-submission-"$((number - 1))".tgz 2>/dev/null | head -1 || true)
if [ -n "$before" ]; then
  rm -rf "$root/.scratch/before" "$root/.scratch/after"
  mkdir -p "$root/.scratch/before" "$root/.scratch/after"
  tar xzf "$before" -C "$root/.scratch/before"
  tar xzf "$bundle" -C "$root/.scratch/after"
  echo
  echo "Against ${before##*/}:"
  for file in addon.json README.md LICENSE icon.svg; do
    if cmp -s "$root/.scratch/before/add-ons/$id/$file" "$root/.scratch/after/add-ons/$id/$file"; then
      echo "  $file: the same"
    else
      echo "  $file: differs"
      diff "$root/.scratch/before/add-ons/$id/$file" "$root/.scratch/after/add-ons/$id/$file" | sed 's/^/    /' || true
    fi
  done
else
  echo "No submission $((number - 1)) is kept here to compare with."
fi
