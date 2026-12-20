// Open research kit (research/kit): agent adapters, tracks, record and replay, committed baseline and data snapshot.
import { python } from '../scripts/lib/python.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bench } from '../research/kit/bench.mjs';
import { compare } from '../research/kit/compare.mjs';
import { llmAgent, Meter, societyBrain } from '../research/kit/agent.mjs';
import { spearman } from '../research/kit/tasks.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const t0 = Date.now(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-')), q = { quick: true, quiet: true };
const run = async (agent, extra = {}) => (await bench({ agent, track: 'all', ...q, out: path.join(tmp, String(Math.random()).slice(2)), ...extra }));
const strip = r => JSON.stringify(Object.fromEntries(Object.entries(r.tracks).map(([k, T]) => [k, { ...T, agentCalls: undefined }])));

// 1. rule baseline is deterministic, and the committed full baseline matches the code
const a = await run('rule'), b = await run('rule');
assert.equal(strip(a.result), strip(b.result), 'same agent, same track, same numbers');
assert.equal(spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1); assert.equal(spearman([1, 2, 3], [3, 2, 1]), -1);
{
  const full = await bench({ agent: 'rule', track: 'all', quiet: true, out: path.join(tmp, 'full') });
  const committed = JSON.parse(fs.readFileSync('research/kit/baselines/rule/results.json', 'utf8'));
  assert.equal(JSON.stringify(committed.tracks), JSON.stringify(full.result.tracks), 'research/kit/baselines/rule is stale: rerun node research/kit/bench.mjs --agent rule --out research/kit/baselines/rule');
  const S = full.result.tracks.society.summary;
  assert.ok(S['news.reachFinal'].mean > 0.2 && S['survey.traitFidelity'].mean > 0.6, 'rule baseline is a sensible reference');
  assert.ok(Math.abs(full.result.tracks.daily.summary['timeUse.sleepHours10plus'].mean - 8.02) < 1.5);
}

// 2. a module agent changes the metrics it should, and only through valid answers
const c = await run('module:research/kit/examples/contrarian-agent.mjs');
const cs = c.result.tracks.society.summary, rs = a.result.tracks.society.summary;
assert.ok(cs['news.reachFinal'].mean < rs['news.reachFinal'].mean, 'no telling, less news reach');
assert.equal(cs['survey.answerEntropyBits'].mean, 0); assert.equal(cs['compliance.validShare'].mean, 1);
assert.equal(c.result.tracks.daily.summary['social.interactionsPerAgent'].mean, 0);
assert.match(compare([a.result, c.result]), /example-contrarian/);

// 3. invalid answers are counted and replaced by the rule answer
{
  const f = path.join(tmp, 'bad.mjs'); fs.writeFileSync(f, "export default { name: 'bad', ask: async ({ kind }) => kind === 'survey' ? { answer: 9 } : kind === 'plan' ? 'text' : null, decide: async () => ({ action: 'fly' }) };\n");
  const r = await run('module:' + f), T = r.result.tracks;
  assert.equal(T.society.summary['compliance.validShare'].mean, 0); assert.ok(T.society.perSeed[0].compliance.invalid > 0);
  assert.equal(T.society.summary['survey.traitFidelity'].mean, rs['survey.traitFidelity'].mean, 'invalid survey answers fell back to the rule answers');
  assert.equal(T.daily.summary['timeUse.sleepHours10plus'].mean, a.result.tracks.daily.summary['timeUse.sleepHours10plus'].mean);
}

// 4. external program over JSON lines, recorded, then replayed without the program
{
  const f = path.join(tmp, 'agent.mjs');
  fs.writeFileSync(f, "import readline from 'node:readline';\nreadline.createInterface({ input: process.stdin }).on('line', l => { const r = JSON.parse(l); let out = null;\n  if (r.type === 'hello') out = { name: 'node-cmd' }; else if (r.type === 'ask' && r.kind === 'survey') out = { answer: Math.min(5, r.fallback.answer + 1) }; else if (r.type === 'decide' && r.options.includes('watch_tv')) out = { action: 'watch_tv', reason: 'tv' };\n  process.stdout.write(JSON.stringify({ id: r.id, out }) + '\\n'); });\n");
  const r1 = await run(`cmd:node ${f}`, { record: true });
  assert.equal(r1.result.agent, 'node-cmd'); assert.ok(r1.result.tracks.society.perSeed[0].compliance.used > 0 && r1.result.tracks.daily.perSeed[0].compliance.used > 0);
  const rec = path.join(r1.out, 'record-society-1.jsonl'), rec2 = path.join(r1.out, 'record-daily-1.jsonl');
  assert.ok(JSON.parse(fs.readFileSync(rec, 'utf8').split('\n')[0]).header);
  const s2 = await bench({ agent: 'replay:' + rec, track: 'society', ...q, out: path.join(tmp, 'rp1') }), d2 = await bench({ agent: 'replay:' + rec2, track: 'daily', ...q, out: path.join(tmp, 'rp2') });
  assert.equal(JSON.stringify(s2.result.tracks.society.summary), JSON.stringify(r1.result.tracks.society.summary), 'replay reproduces the society run');
  assert.equal(JSON.stringify(d2.result.tracks.daily.summary), JSON.stringify(r1.result.tracks.daily.summary), 'replay reproduces the daily run');
  // python example, when python is installed
  let py;
  try {
    execFileSync(python, ['--version'], { stdio: 'ignore' });
    // cmd: takes a shell command. Let the shell expand the quoted path
    // instead of interpolating its contents as command text.
    py = process.env.PYTHON ? (process.platform === 'win32' ? '"%PYTHON%"' : '"$PYTHON"') : python;
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (py) { const p = await run(`cmd:${py} research/kit/examples/python_agent.py`, { track: 'society' }); assert.equal(p.result.agent, 'example-python'); assert.equal(p.result.tracks.society.summary['compliance.validShare'].mean, 1); }
  // a program that dies: the run finishes on rule answers and reports errors
  // a program that dies at start fails loudly; one that dies mid run finishes on rule answers and reports errors
  await assert.rejects(run(`cmd:node -e "process.exit(3)"`, { track: 'society' }), /exited/);
  const g = path.join(tmp, 'dies.mjs'); fs.writeFileSync(g, "import readline from 'node:readline';\nlet n = 0; readline.createInterface({ input: process.stdin }).on('line', l => { const r = JSON.parse(l); if (++n > 20) process.exit(1); process.stdout.write(JSON.stringify({ id: r.id, out: null }) + '\\n'); });\n");
  const dead = await run(`cmd:node ${g}`, { track: 'society' });
  assert.ok(dead.result.tracks.society.perSeed[0].compliance.errors > 100);
}

// 5. OpenAI compatible server (fake), API key only from the environment and never written out
{
  process.env.KIT_API_KEY = 'secret-test-key-123';
  let auth = null; const fake = async (url, init) => { auth = init.headers.authorization; const b = JSON.parse(init.body), sys = b.messages[0].content; return { json: async () => ({ choices: [{ message: { content: JSON.stringify(/survey/.test(sys) ? { answer: 2 } : {}) } }] }) }; };
  const ag = llmAgent({ fetchFn: fake, kinds: ['survey'], apiKey: process.env.KIT_API_KEY }), m = new Meter(ag), br = societyBrain(ag, m);
  const o = await br.ask('survey', 'k', [{ role: 'system', content: 'survey' }], () => ({ answer: 4 }), j => Number.isInteger(j.answer));
  assert.equal(o.answer, 2); assert.equal(auth, 'Bearer secret-test-key-123');
  assert.equal((await br.ask('plan', 'k2', [{ role: 'system', content: 'x' }], () => ({ items: [] }))).items.length, 0, 'kinds outside the list keep rule answers');
  const r = await run('rule', { record: true });
  for (const f of fs.readdirSync(r.out)) assert.ok(!fs.readFileSync(path.join(r.out, f), 'utf8').includes('secret-test-key'), f);
  delete process.env.KIT_API_KEY;
}

// 6. synthetic data snapshot matches the code, docs and examples follow the punctuation rule
execFileSync(process.execPath, ['research/kit/export-data.mjs', '--check'], { stdio: 'pipe' });
for (const f of ['README.md', 'agent.mjs', 'tasks.mjs', 'bench.mjs', 'examples/python_agent.py', 'data/personas-example.md']) assert.ok(!hasAiPunct(fs.readFileSync(path.join('research/kit', f), 'utf8')), f);
assert.match(fs.readFileSync('research/kit/data/manifest.json', 'utf8'), /synthetic/);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`research-kit: ok (${Date.now() - t0} ms)`);
