// make-submission.sh's checks before it packs. The packing itself needs the
// add-ons repository, and is not run here.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'make-submission.sh');
// The folder does not exist, so a number that got past the check says so.
const run = (number) => {
  const { status, stdout, stderr } = spawnSync('sh', [script, number, '/no-such-folder'], { encoding: 'utf8' });
  return { status, said: stdout + stderr };
};

for (const number of ['', 'five', '5a', '0', '08', '-1']) {
  test(`"${number}" is refused as a submission number before anything is done`, () => {
    const { status, said } = run(number);
    assert.equal(status, 2, said);
    assert.match(said, /Give the submission number/);
  });
}

test('a number is taken, and then the list is looked for', () => {
  const { status, said } = run('10');
  assert.equal(status, 2, said);
  assert.match(said, /No add-ons repository at \/no-such-folder/);
});
