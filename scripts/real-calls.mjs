// Makes real calls to Canva from a list, one after another, and keeps every
// answer. It holds no sign-in: it runs the caller script of whoever holds one.
//
//   node scripts/real-calls.mjs <caller script> <sign-in folder> <calls.json> <new answers folder> [--allow <tool> ...]
//
// calls.json is a list of { "tool", "arguments", "label"?, "take"? }. "take" keeps
// parts of an answer's text for later calls: { "copy": "\"id\":\"(D[^\"]+)\"" }
// lets a later argument say "{{copy}}". A call whose {{name}} is missing is skipped.
//
// The answers folder has to be new and git-ignored: under .captures/. A second
// run by mistake is refused, so no call is made twice. The tools that can use
// up an allowance are refused unless named with --allow, which needs the
// operator's yes each time. It ends with 1 when any call did not do its job.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TIMEOUT_MS = 270000; // the caller may wait two minutes for its turn, and two for Canva
const ALLOWANCE = ['create-design', 'generate-image', 'remove-background', 'resize-design'];
const captures = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.captures');

const say = (line) => process.stdout.write(`${line}\n`);
const stop = (line) => { process.stderr.write(`${line}\n`); process.exit(2); };
const args = process.argv.slice(2);
const at = args.indexOf('--allow');
const allowed = at < 0 ? [] : args.slice(at + 1);
const [caller, signIn, listFile, out, ...more] = at < 0 ? args : args.slice(0, at);
if (!out || more.length) stop('Give the caller script, the sign-in folder, the list of calls and a new answers folder.');
const answers = path.resolve(out);
if (path.relative(captures, answers).startsWith('..') || answers === path.resolve(captures)) stop('The answers folder has to be inside .captures/: answers hold what an account holds.');
if (existsSync(answers)) stop(`${out} is there already. A run is never made twice: name a new folder.`);
const calls = JSON.parse(readFileSync(listFile, 'utf8'));
const refused = calls.filter(({ tool }) => ALLOWANCE.includes(tool) && !allowed.includes(tool)).map(({ tool }) => tool);
if (refused.length) stop(`${refused.join(', ')} can use up an allowance in the account. Ask the operator, then name each with --allow.`);

const taken = new Map();
const fill = (text) => text.replace(/\{\{(\w+)\}\}/g, (whole, name) => (taken.has(name) ? taken.get(name) : whole));

/** What an answer means. A failure inside an answer that is not marked as an error is a failure too. */
function read(printed) {
  let answer = null;
  try { answer = JSON.parse(printed.slice(printed.indexOf('{'))); } catch { /* not an answer */ }
  const result = answer?.result;
  if (!result) return { state: 'NOT REACHED', text: printed.trim() };
  const text = (result.content || []).filter(({ type }) => type === 'text').map((part) => part.text).join('\n');
  if (/missing scopes?/i.test(printed)) return { state: 'MISSING SCOPE', text };
  if (result.isError) return { state: 'REFUSED', text };
  if (/"status"\s*:\s*"(failed|failure)"/i.test(text)) return { state: 'FAILED', text };
  return { state: 'ok', text };
}

mkdirSync(answers, { recursive: true });
let wrong = 0;
calls.forEach(({ tool, label, arguments: given = {}, take = {} }, index) => {
  const name = `${String(index + 1).padStart(2, '0')} ${tool}${label ? ` (${label})` : ''}`;
  const filled = JSON.parse(JSON.stringify({ user_intent: 'Testing an add-on', ...given }), (key, value) => (typeof value === 'string' ? fill(value) : value));
  const missing = JSON.stringify(filled).match(/\{\{\w+\}\}/);
  if (missing) {
    wrong += 1;
    say(`SKIPPED  ${name}: nothing was taken for ${missing[0]}`);
    return;
  }
  const { stdout } = spawnSync(process.execPath, [caller, 'call', signIn, 'canva', tool, JSON.stringify(filled)], { encoding: 'utf8', timeout: TIMEOUT_MS, stdio: ['ignore', 'pipe', 'inherit'] });
  writeFileSync(path.join(answers, `${String(index + 1).padStart(2, '0')}-${tool}.txt`), stdout || '', { mode: 0o600 });
  const { state, text } = read(stdout || '');
  for (const [key, pattern] of Object.entries(take)) {
    const found = new RegExp(pattern).exec(text);
    if (found) taken.set(key, found[1]);
  }
  if (state !== 'ok') wrong += 1;
  say(state === 'ok' ? `ok       ${name}` : `${state}  ${name}: ${text.replace(/https?:\/\/\S{50,}/g, '<address>').replace(/\s+/g, ' ').slice(0, 300)}`);
});
say(`${calls.length} calls, ${calls.length - wrong} did their job. Answers: ${out}`);
process.exitCode = wrong ? 1 : 0;
