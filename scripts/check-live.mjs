// Holds the add-on's tools to the page where Canva writes down its server's
// tools, as it is right now. It signs in to nothing.
//
//   node scripts/check-live.mjs [<the page's address>]
//
// It ends with 1 when a tool the add-on names is no longer on the page. The page
// is documentation, and has named tools the server didn't have: so a tool gone
// from it is a warning, and one still on it is no proof. Arguments are not read.
// What the server gives a signed-in person is held by test/check-names.mjs.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TIMEOUT_MS = 30000;
const address = process.argv[2] || 'https://www.canva.dev/docs/apps/mcp/tools.md';
// Tools the page doesn't name (read 2027-01-01), though the server had them on
// 2026-12-26. Nothing here can miss them.
const NOT_ON_IT = ['edit-design', 'read-design'];
// A name that isn't there yet, and what it means when it is.
const AWAITED = { 'search-items': 'search-designs and search-folders are to give way to it, so a new version of the add-on is due' };
const say = (line) => process.stdout.write(`${line}\n`);
const stop = (line) => { say(`WRONG  ${line}`); process.exit(1); };

let text;
try {
  const answer = await fetch(address, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (answer.status !== 200) stop(`${address} answered ${answer.status}`);
  text = await answer.text();
} catch (error) {
  stop(`${address} could not be read: ${error.message}`);
}

// A name stands alone: "search-designs" is not in a longer one.
const onPage = (name) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(text);
const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'addon');
const names = JSON.parse(readFileSync(path.join(folder, 'addon.json'), 'utf8')).server.tools.filter((name) => !NOT_ON_IT.includes(name));
const gone = names.filter((name) => !onPage(name));
if (gone.length === names.length) stop(`${address} names none of the tools: it is another page now`);
if (gone.length) say(`WRONG  Canva no longer names: ${gone.join(', ')}`);
const come = Object.keys(AWAITED).filter(onPage);
for (const name of come) say(`WRONG  Canva has ${name}: ${AWAITED[name]}`);
say(`Not on the page, so not looked for: ${NOT_ON_IT.join(', ')}`);
say(`${names.length - gone.length} of ${names.length} tools are at ${address}`);
process.exitCode = gone.length || come.length ? 1 : 0;
