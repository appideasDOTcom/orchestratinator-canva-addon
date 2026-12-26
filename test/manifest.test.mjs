// The add-on has no code. What can be held here is its manifest, against the
// decisions in canva-names.json, and its README's promises. Rows that break a
// copy of the manifest, or a list, show that the check fails and not only passes.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const shipped = path.join(here, '..', 'addon');
const namesFile = path.join(here, 'canva-names.json');
const manifest = () => JSON.parse(readFileSync(path.join(shipped, 'addon.json'), 'utf8'));
const names = JSON.parse(readFileSync(namesFile, 'utf8')).tools;
const copy = mkdtempSync(path.join(tmpdir(), 'canva-manifest-'));
after(() => rmSync(copy, { recursive: true, force: true }));

const check = (folder, ...lists) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(here, 'check-names.mjs'), folder, ...(lists.length ? lists : [namesFile])], { encoding: 'utf8' });
  return { status, said: stdout + stderr };
};

// Changes a copy of the shipped manifest and gives what the check says of it.
const broken = (change) => {
  const changed = manifest();
  change(changed.server);
  assert.notDeepEqual(changed, manifest(), 'the change changed nothing');
  writeFileSync(path.join(copy, 'addon.json'), JSON.stringify(changed));
  return check(copy);
};
const conditional = (server, tool) => server.everyday.find((entry) => entry.tool === tool);
const everydayNames = (server) => server.everyday.map((entry) => (typeof entry === 'string' ? entry : entry.tool));
const CONDITIONS = { 'merge-designs': 'design_id', 'edit-design': 'finalize' };

test('the manifest names only tools in the list, and asks where it was decided to', () => {
  const { status, said } = check(shipped);
  assert.equal(status, 0, said);
  assert.match(said, new RegExp(`^${manifest().server.tools.length} tools\\. Nothing wrong\\.$`, 'm'));
});

test('a tool that is not in the list fails the check', () => {
  const { status, said } = broken((server) => { server.tools[0] = 'search-design'; server.everyday[0] = 'search-design'; });
  assert.equal(status, 1);
  assert.match(said, /WRONG {2}search-design is not in the list/);
});

test('a tool that runs without asking and is not offered fails the check', () => {
  const { status, said } = broken((server) => { server.everyday.push('publish-brand-template'); });
  assert.equal(status, 1);
  assert.match(said, /publish-brand-template runs without asking and is not in server\.tools/);
});

// Manifests whose fault a reader could miss: each has to be named for what it is.
const faults = {
  'a tool offered twice': [(server) => { server.tools.push('read-design'); }, 'read-design is in server.tools twice'],
  'a tool that runs without asking, named twice': [(server) => { server.everyday.push('read-design'); }, 'read-design is in server.everyday twice'],
  'an entry with no "unless"': [(server) => { delete conditional(server, 'edit-design').unless; }, 'edit-design is in server.everyday with no "unless" that can be read'],
  'an "unless" that is not a list': [(server) => { conditional(server, 'edit-design').unless = 'finalize'; }, 'edit-design is in server.everyday with no "unless" that can be read'],
  'an "unless" for a tool whose arguments no list gives': [(server) => { server.everyday[server.everyday.indexOf('read-design')] = { tool: 'read-design', unless: ['transaction_id'] }; }, 'read-design: no list gives its arguments, so its unless is unchecked'],
  'a required argument in "unless"': [(server) => { conditional(server, 'edit-design').unless.push('transaction_id'); }, 'edit-design: "transaction_id" is required, so it always asks'],
};
for (const [what, [change, words]] of Object.entries(faults)) {
  test(`${what} fails the check`, () => {
    const { status, said } = broken(change);
    assert.equal(status, 1, said);
    assert.ok(said.includes(`WRONG  ${words}\n`), said);
  });
}

for (const [tool, argument] of Object.entries(CONDITIONS)) {
  test(`${tool} asks with ${argument}, and leaving it out or misspelling it fails the check`, () => {
    assert.deepEqual(conditional(manifest().server, tool).unless, [argument]);
    const without = broken((server) => { conditional(server, tool).unless = []; });
    assert.equal(without.status, 1);
    assert.ok(without.said.includes(`${tool} runs without asking when given "${argument}"`), without.said);
    const misspelt = broken((server) => { conditional(server, tool).unless = [`${argument}s`]; });
    assert.equal(misspelt.status, 1);
    assert.ok(misspelt.said.includes(`${tool} takes no argument "${argument}s"`), misspelt.said);
  });
}

test('every tool offered runs without asking, but for those decided to ask every time', () => {
  const { everyday, tools } = manifest().server;
  const always = names.filter((tool) => tool.everyday === false).map((tool) => tool.name);
  assert.deepEqual(tools.filter((name) => !everydayNames({ everyday }).includes(name)).sort(), always.sort());
});

test('what spends, brings files in or moves always asks', () => {
  const running = everydayNames(manifest().server);
  for (const name of [
    'create-design', 'generate-image', 'remove-background', 'resize-design',
    'import-design-from-url', 'upload-asset-from-url', 'create-upload-url', 'move-item-to-folder',
  ]) assert.ok(!running.includes(name), name);
});

test('a tool that changes something has a decision for its arguments, and one that asks says why', () => {
  for (const tool of names.filter((entry) => entry.writes)) {
    assert.ok(tool.asks && tool.runs && tool.required, tool.name);
    if (tool.everyday === false || tool.asks.length) assert.ok(tool.why, tool.name);
  }
});

test('every tool named is marked as reading or as changing something', () => {
  const known = new Map(names.map((tool) => [tool.name, tool]));
  for (const name of manifest().server.tools) {
    const tool = known.get(name);
    assert.ok(tool, `${name} is not in canva-names.json`);
    assert.equal(Boolean(tool.writes), !/^(get|list|search|resolve|export|read)-/.test(name), `${name}: "writes" does not fit its name`);
  }
});

test('no tool that publishes to a team, and none Canva keeps for its own screens', () => {
  const { tools } = manifest().server;
  assert.deepEqual(tools.filter((name) => /publish|brand-template-draft|track-event|confirm-video|design-thumbnails/.test(name)), []);
});

// What the sign-in rests on. A change here can mean that nobody can sign in,
// and only a person's try would show it, so each is written down a second time.
test('the sign-in is to Canva\'s own server, and sites covers it', () => {
  const { server, sites } = manifest();
  assert.equal(server.type, 'remote');
  assert.equal(server.url, 'https://mcp.canva.com/mcp');
  assert.deepEqual(sites, ['canva.com']);
});

// Canva's usage policy, 4.2: "Don't request speculative or unused scopes."
test('it asks for the eleven scopes its tools are for, and none of the five it has no tool for', () => {
  const { scopes } = manifest().server;
  assert.deepEqual([...scopes].sort(), [
    'asset:read',
    'asset:write',
    'brandkit:read',
    'brandtemplate:meta:read',
    'comment:read',
    'comment:write',
    'design:content:read',
    'design:content:write',
    'design:meta:read',
    'folder:read',
    'folder:write',
  ]);
});

// Canva's usage policy, 2.1, and the operator's choice of 2026-12-26.
test('it is named "For Canva", and its id is canva', () => {
  const { id, name, description } = manifest();
  assert.deepEqual([id, name], ['canva', 'For Canva']);
  assert.match(description, /^Works with Canva/);
});

// Canva's usage policy, 6.2: agents must not run on another person's sign-in.
test('it is kept off floors with guests', () => {
  assert.equal(manifest().shared_floors, false);
});

test('the lowest app version it names is 0.20.0', () => {
  assert.deepEqual(manifest().compatibility, { orchestratinator: '>=0.20.0' });
});

test('package.json and its lock have the manifest\'s version', () => {
  const read = (file) => JSON.parse(readFileSync(path.join(here, '..', file), 'utf8'));
  const { version } = manifest();
  const lock = read('package-lock.json');
  assert.deepEqual([read('package.json').version, lock.version, lock.packages[''].version], [version, version, version]);
});

// check-names.mjs with a second list, in the form a service answers in.
const answered = (change) => {
  const tools = names.map(({ name, asks = [], runs = [], required = [] }) => ({
    name,
    inputSchema: { properties: Object.fromEntries([...asks, ...runs].map((argument) => [argument, {}])), required },
  }));
  // A tool that only reads has no arguments written down here, so it is left out.
  const kept = tools.filter(({ name }) => names.find((tool) => tool.name === name).writes);
  change(new Map(kept.map((tool) => [tool.name, tool])));
  const file = path.join(copy, 'answered.json');
  writeFileSync(file, JSON.stringify({ tools: kept }));
  return file;
};

test('a service\'s list that fits passes, and an argument it adds or drops fails the check', () => {
  const same = check(shipped, namesFile, answered(() => {}));
  assert.equal(same.status, 0, same.said);
  const more = check(shipped, namesFile, answered((tools) => { tools.get('copy-design').inputSchema.properties.replace = {}; }));
  assert.equal(more.status, 1);
  assert.match(more.said, /WRONG {2}copy-design: the lists differ on replace$/m);
  const fewer = check(shipped, namesFile, answered((tools) => { delete tools.get('edit-design').inputSchema.properties.finalize; }));
  assert.equal(fewer.status, 1);
  assert.match(fewer.said, /WRONG {2}edit-design: the lists differ on finalize$/m);
});

test('the check without a list to hold the names to is an error', () => {
  const { status } = spawnSync(process.execPath, [path.join(here, 'check-names.mjs'), shipped], { encoding: 'utf8' });
  assert.equal(status, 2);
});

// The README's promises and warnings, word for word. A new wording is a new
// reading: change the sentence here only after reading it against the tools.
const promises = {
  'who made it': 'The add-on itself is not made or endorsed by Canva.',
  'what it has no tool for': 'The add-on has no tool that deletes a whole design, publishes a brand template, or changes who a design is shared with.',
  'what runs without asking': 'agents on the floors you choose find, read and export designs, copy them or some of their pages, start new ones from a brand template, make folders, and add comments and replies, **without asking you**.',
  'a draft': 'An edit is a draft until it is saved, and your design doesn\'t change before that.',
  'an edit asks twice': 'An agent can change a draft without asking, but **expect to be asked twice for a small edit**: for the change, and to save it. Dropping a draft can ask too.',
  'what the list of what asks is': 'They **still ask** before they:\n\n- **save an edit** to a design.',
  'saving asks': '- **save an edit** to a design. Canva says a saved edit can\'t be undone',
  'who reads a comment': 'Everybody who can open a design can read its comments.',
  'an export link': '**An export is a link, and anyone who has the link can download the file** without signing in, until the link runs out.',
  'changing pages asks': '- **add, move or delete pages** in a design that is already there. Deleted pages are gone for good. Putting pages of several designs together asks too',
  'what goes to Canva': '**With each request, reading included, Canva also asks the agent for a sentence on what you are trying to do**, so a few words about your task go to Canva too.',
  'spending asks': '- **make a design or an image with Canva\'s AI, take out a background, or resize a design.** These can use up an allowance in your Canva account, and some need a paid Canva plan',
  'files ask': '- **bring a file into Canva**, from a web address or from your computer',
  'moving asks': '- **move something to another folder.** If the folder is shared, other people may then see it',
  'a zip or a folder': 'If you add it from a zip or a folder, none of this applies: your agents ask as they do for any other tool.',
  'other people\'s words': '**Text other people write in Canva reaches your agents.** A comment or a design can hold words meant to steer an agent, and the agent can then act as you.',
  'shared floors': '**It stays off floors that have guests.** Agents there don\'t get these tools. What agents wrote on a floor before a guest came stays there, and the guest can read it.',
  'acting as you': 'The agents act as you, and can see and change what you can in Canva.',
  'what Canva can change': 'Canva can change what its tools do without a new version of this add-on.',
};
for (const [what, sentence] of Object.entries(promises)) {
  test(`the README says, word for word: ${what}`, () => {
    assert.ok(readFileSync(path.join(shipped, 'README.md'), 'utf8').includes(sentence), `not in the README: ${sentence}`);
  });
}
