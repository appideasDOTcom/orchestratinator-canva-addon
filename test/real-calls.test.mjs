// real-calls.mjs against a stand-in caller. Nothing here reaches Canva.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const captures = path.join(root, '.captures');
mkdirSync(captures, { recursive: true });
const work = mkdtempSync(path.join(captures, 'test-real-calls-'));
after(() => rmSync(work, { recursive: true, force: true }));

// Answers as the round's caller does: a line of its own first, then the JSON.
const caller = path.join(work, 'caller.mjs');
writeFileSync(caller, `
const [what, folder, id, tool, given] = process.argv.slice(2);
const args = JSON.parse(given);
const answer = (text, isError) => console.log('a line first\\n' + JSON.stringify({ result: { content: [{ type: 'text', text }], isError } }, null, 1));
if (what !== 'call' || folder !== 'held' || id !== 'canva') process.exit(9);
if (tool === 'copy-design') answer('{"design":{"id":"DCOPY"}}');
else if (tool === 'read-design') answer(JSON.stringify(args));
else if (tool === 'import-design-from-url') answer('{"job":{"status":"failed"}}');
else if (tool === 'get-design-pages') answer('Not found', true);
else if (tool === 'export-design') answer('Gone: https://files.example/' + 'a'.repeat(60) + ' was the link', true);
else if (tool === 'list-comments') answer('Missing scopes: [comment:read]', true);
else if (tool === 'search-designs') console.log(JSON.stringify({ ok: false, why: 'unreachable' }));
else answer('{}');
`);
let runs = 0;
const run = (calls, { out, more = [] } = {}) => {
  runs += 1;
  const list = path.join(work, `calls-${runs}.json`);
  const folder = out ?? path.join(work, `answers-${runs}`);
  writeFileSync(list, JSON.stringify(calls));
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(root, 'scripts', 'real-calls.mjs'), caller, 'held', list, folder, ...more], { encoding: 'utf8' });
  return { status, said: stdout + stderr, folder };
};

test('a part of one answer is given to a later call, and both answers are kept', () => {
  const { status, said, folder } = run([
    { tool: 'copy-design', arguments: { design_id: 'D1' }, take: { copy: '"id":"(D[^"]+)"' } },
    { tool: 'read-design', arguments: { design_id: '{{copy}}' } },
  ]);
  assert.equal(status, 0, said);
  assert.deepEqual(readdirSync(folder), ['01-copy-design.txt', '02-read-design.txt']);
  const kept = readFileSync(path.join(folder, '02-read-design.txt'), 'utf8');
  assert.match(kept, /DCOPY/);
  assert.match(kept, /user_intent/);
});

for (const [tool, state] of [
  ['import-design-from-url', 'FAILED'],
  ['get-design-pages', 'REFUSED'],
  ['list-comments', 'MISSING SCOPE'],
  ['search-designs', 'NOT REACHED'],
]) {
  test(`an answer that is no success is not called one: ${state}`, () => {
    const { status, said } = run([{ tool }]);
    assert.equal(status, 1);
    assert.match(said, new RegExp(`^${state} {2}01 ${tool}`, 'm'));
  });
}

test('a call whose part was never taken is skipped, not sent', () => {
  const { status, said, folder } = run([{ tool: 'read-design', arguments: { design_id: '{{copy}}' } }]);
  assert.equal(status, 1);
  assert.match(said, /SKIPPED {2}01 read-design/);
  assert.deepEqual(readdirSync(folder), []);
});

for (const tool of ['create-design', 'generate-image', 'remove-background', 'resize-design']) {
  test(`${tool} is refused, and nothing before it is sent, unless it is allowed by name`, () => {
    const no = run([{ tool: 'copy-design' }, { tool }]);
    assert.equal(no.status, 2);
    assert.match(no.said, /Ask the operator/);
    assert.ok(!existsSync(no.folder));
    assert.equal(run([{ tool }], { more: ['--allow', tool] }).status, 0);
  });
}

test('a long address in an answer is kept in its file and not printed', () => {
  const { status, said, folder } = run([{ tool: 'export-design' }]);
  assert.equal(status, 1);
  assert.match(said, /^REFUSED {2}01 export-design: Gone: <address> was the link$/m);
  assert.ok(!said.includes('files.example'), said);
  assert.match(readFileSync(path.join(folder, '01-export-design.txt'), 'utf8'), /files\.example/);
});

// Windows keeps no such mode.
test('an answer can be read by nobody else on the computer', { skip: process.platform === 'win32' }, () => {
  const { folder } = run([{ tool: 'copy-design' }]);
  assert.equal(statSync(path.join(folder, '01-copy-design.txt')).mode & 0o777, 0o600);
});

test('a folder that is there already, or is outside .captures, is refused', () => {
  const first = run([{ tool: 'copy-design' }]);
  assert.equal(run([{ tool: 'copy-design' }], { out: first.folder }).status, 2);
  const outside = run([{ tool: 'copy-design' }], { out: path.join(root, 'answers') });
  assert.equal(outside.status, 2);
  assert.match(outside.said, /inside \.captures/);
  const itself = run([{ tool: 'copy-design' }], { out: captures });
  assert.equal(itself.status, 2);
  assert.match(itself.said, /inside \.captures/);
});
