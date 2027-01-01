// Breaks a copy of this repository in one way at a time, and expects npm test's
// rows to go red each time. A breakage that stays green is a check that does
// not check.
//
//   npm run test:breakages
//
// It works in a temporary folder, several copies at once, and changes nothing here.
// It ends with 1 when a breakage stays green or its text is no longer there.
// Add a line for each new check.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = 'test/manifest.test.mjs';
const LIVE = 'test/check-live.test.mjs';
const CALLS = 'test/real-calls.test.mjs';
const SUBMISSION = 'test/make-submission.test.mjs';
const TOGETHER = Math.max(2, availableParallelism() - 2);

const { server } = JSON.parse(readFileSync(path.join(root, 'addon', 'addon.json'), 'utf8'));
const running = server.everyday.map((entry) => (typeof entry === 'string' ? entry : entry.tool));

// For each file: the tests that hold it, then [text there now, text instead].
const breakages = {
  'addon/addon.json': [MANIFEST, [
    ['"id": "canva"', '"id": "for-canva"'],
    ['"name": "For Canva"', '"name": "Canva"'],
    ['Works with Canva: ', ''],
    ['"shared_floors": false', '"shared_floors": true'],
    ['https://mcp.canva.com/mcp', 'https://api.canva.com/connect/v1/mcp'],
    ['"type": "remote"', '"type": "node"'],
    ['"canva.com"', '"canva.dev"'],
    ['>=0.20.0', '>=0.1.0'],
    ['"version": "', '"version": "9'],
    ['"unless": ["design_id"]', '"unless": []'],
    ['"unless": ["finalize"]', '"unless": []'],
    ['"unless": ["finalize"]', '"unles": ["finalize"]'],
    ['      "move-item-to-folder"\n', '      "move-item-to-folder",\n      "publish-brand-template"\n'],
    ['      "asset:read",', '      "profile:read",\n      "asset:read",'],
    // Each scope left out, and each tool that asks made to run without asking.
    ...server.scopes.map((scope) => [new RegExp(`\\s+"${scope}",|,\\s+"${scope}"`), '']),
    ...server.tools.filter((tool) => !running.includes(tool)).map((tool) => ['"everyday": [', `"everyday": [\n      "${tool}",`]),
  ]],
  'addon/README.md': [MANIFEST, [
    ['They **still ask** before', 'They **do not ask** before'],
    ['- **make a design or an image with Canva\'s AI, take out a background, or resize a design.** These can use up an allowance in your Canva account, and some need a paid Canva plan\n', ''],
    ['take out a background, or resize a design', 'or take out a background'],
    ['Canva says a saved edit can\'t be undone', 'Canva says a saved edit can be undone'],
    ['- **add, move or delete pages** in a design that is already there.', '- **add pages.**'],
    ['- **bring a file into Canva**', '- **take a file out of Canva**'],
    ['- **move something to another folder.**', '- **make a folder.**'],
    ['Everybody who can open a design can read its comments.', ''],
    ['A comment or a design can hold words meant to steer an agent, and the agent can then act as you.', ''],
    ['**Text other people write in Canva reaches your agents.**', ''],
    ['anyone who has the link can download the file', 'only you can download the file'],
    ['your design doesn\'t change before that', 'your design changes at once'],
    ['expect to be asked twice', 'expect to be asked once'],
    ['has no tool that deletes a whole design', 'has a tool that deletes a whole design'],
    ['**without asking you**', '**after asking you**'],
    ['none of this applies', 'this applies too'],
    ['**It stays off floors that have guests.**', ''],
    ['and the guest can read it', 'and the guest can\'t read it'],
    ['The agents act as you', 'The agents act as themselves'],
    ['Canva also asks the agent for a sentence', 'Canva never asks the agent for a sentence'],
    ['Canva can change what its tools do', 'Canva can\'t change what its tools do'],
    ['is not made or endorsed by Canva', 'is made by Canva'],
  ]],
  'package.json': [MANIFEST, [['"version": "', '"version": "9']]],
  'package-lock.json': [MANIFEST, [['"version": "', '"version": "9']]],
  'scripts/check-live.mjs': [LIVE, [
    ['if (answer.status !== 200) stop', 'if (false) stop'],
    ['(?<![\\\\w-])', ''],
    ['(?![\\\\w-])', ''],
    ['if (gone.length === names.length) stop', 'if (false) stop'],
    ['if (gone.length) say', 'if (false) say'],
    ['gone.length || come.length ? 1 : 0', 'come.length ? 1 : 0'],
    ['gone.length || come.length ? 1 : 0', 'gone.length ? 1 : 0'],
    ['.filter((name) => !NOT_ON_IT.includes(name))', ''],
  ]],
  'test/check-names.mjs': [MANIFEST, [
    ['for (const name of twice(server.tools)) fault', 'for (const name of []) fault'],
    ['for (const name of twice(entries.map(({ tool }) => tool))) fault', 'for (const name of []) fault'],
    ['if (!Array.isArray(unless)) fault', 'if (false) fault'],
    ['if (!server.tools.includes(name)) fault', 'if (false) fault'],
    ['if (!lists) {', 'if (!lists) continue;\n  if (false) {'],
    ['if (differ.length) fault', 'if (false) fault'],
    ['if (unless.length && !told.length) fault', 'if (false) fault'],
    ['if (!unless.includes(argument)) fault', 'if (false) fault'],
    ['!takes.includes(argument))) fault', 'false)) fault'],
    ['required.includes(argument))) fault', 'false)) fault'],
    ['process.exit(2)', 'process.exit(0)'],
    ['wrong ? 1 : 0', '0'],
  ]],
  'scripts/real-calls.mjs': [CALLS, [
    ['path.relative(captures, answers).startsWith(\'..\')', 'false'],
    [' || answers === path.resolve(captures)', ''],
    ['if (existsSync(answers)) stop', 'if (false) stop'],
    ['if (refused.length) stop', 'if (false) stop'],
    ['\'create-design\', ', ''],
    ['\'generate-image\', ', ''],
    ['\'remove-background\', ', ''],
    [', \'resize-design\'', ''],
    ['if (!result) return', 'if (false) return'],
    ['if (/missing scopes?/i.test(printed)) return', 'if (false) return'],
    ['if (result.isError) return', 'if (false) return'],
    ['if (/"status"\\s*:\\s*"(failed|failure)"/i.test(text)) return', 'if (false) return'],
    ['if (missing) {', 'if (false) {'],
    ['if (found) taken.set', 'if (false) taken.set'],
    ['user_intent: \'Testing an add-on\', ', ''],
    ['{ mode: 0o600 }', '{}'],
    ['.replace(/https?:\\/\\/\\S{50,}/g, \'<address>\')', ''],
    ['wrong ? 1 : 0', '0'],
  ]],
  'scripts/make-submission.sh': [SUBMISSION, [
    ['\'\' | 0* | *[!0-9]*)', '\'\')'],
    ['\'\' | ', ''],
    ['0* | ', ''],
    ['[ -z "$list" ] || [ -f "$list/tools/pack.mjs" ] || {', '[ -n "$list" ] || {'],
  ]],
};

const work = mkdtempSync(path.join(tmpdir(), 'canva-breakages-'));
const queue = Object.entries(breakages).flatMap(([file, [tests, changes]]) => changes.map(([now, instead]) => ({ file, tests, now, instead })));
const total = queue.length;
const say = (line) => process.stdout.write(`${line}\n`);
let wrong = 0;

const tested = (folder, tests) => new Promise((resolve, reject) => {
  spawn(process.execPath, ['--test', tests], { cwd: folder, stdio: 'ignore' }).on('error', reject).on('close', resolve);
});
const copied = (name) => {
  const copy = path.join(work, String(name));
  mkdirSync(copy);
  for (const part of ['addon', 'scripts', 'test', 'package.json', 'package-lock.json']) {
    cpSync(path.join(root, part), path.join(copy, part), { recursive: true });
  }
  return copy;
};

async function one({ file, tests, now, instead }, number) {
  const copy = copied(number);
  const text = readFileSync(path.join(copy, file), 'utf8');
  const changed = text.replace(now, () => instead);
  const named = `${file}: ${String(now).trim()} -> ${instead.trim()}`;
  if (changed === text) {
    wrong += 1;
    say(`NOT THERE  ${named}`);
    return;
  }
  // A file that can't be read fails every test, which would show nothing.
  if (file.endsWith('.json')) JSON.parse(changed);
  writeFileSync(path.join(copy, file), changed);
  if (await tested(copy, tests) === 0) {
    wrong += 1;
    say(`GREEN      ${named}`);
  }
}

try {
  // An unbroken copy has to be green, or a red one shows nothing.
  const whole = copied('whole');
  for (const tests of [MANIFEST, CALLS, SUBMISSION]) {
    if (await tested(whole, tests) !== 0) throw new Error(`${tests} fails with nothing broken. Run npm test first.`);
  }
  await Promise.all(Array.from({ length: TOGETHER }, async () => {
    while (queue.length) await one(queue.shift(), queue.length);
  }));
} finally {
  rmSync(work, { recursive: true, force: true });
}
say(`${total} breakages, ${total - wrong} red.`);
process.exitCode = wrong ? 1 : 0;
