#!/usr/bin/env node
// SeoulSim research engine: determinism, validation floor, population synthesis, autonomy tier, LLM record and replay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { main, parseArgs } from '../research/seoulsim/run.mjs';
import { run, loadInputs } from '../research/seoulsim/engine.mjs';
import { liveDay, UtilityBrain, LLMBrain, ReplayBrain } from '../research/seoulsim/autonomy.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seoulsim-'));
const t0 = Date.now();

// 1. Byte identical reruns
const a = await main(parseArgs(['--agents', '15000', '--days', '2', '--seeds', '3', '--live', '40', '--quiet', '--out', path.join(tmp, 'a')]));
const b = await main(parseArgs(['--agents', '15000', '--days', '2', '--seeds', '3', '--live', '40', '--quiet', '--out', path.join(tmp, 'b')]));
assert.equal(a.manifest.summarySha256, b.manifest.summarySha256, 'summary must be identical across reruns');
for (const f of ['metrics-3.json', 'presence-3.csv', 'od-3.csv', 'contacts-3.csv', 'live-3.json']) assert.equal(fs.readFileSync(path.join(tmp, 'a', f), 'utf8'), fs.readFileSync(path.join(tmp, 'b', f), 'utf8'), f + ' differs');
const man = JSON.parse(fs.readFileSync(path.join(tmp, 'a', 'manifest.json'), 'utf8'));
for (const k of ['public/data/citizens/capacity.bin', 'research/seoulsim/data/living-pop-gu-2025.json', 'research/seoulsim/data/targets.json']) assert.match(man.inputs[k], /^[0-9a-f]{64}$/);

// 2. Validation floor and synthesis sanity
const m = a.per[0];
assert.ok(m.presence.calibration.nrmse < 0.05, 'calibration should converge: ' + m.presence.calibration.nrmse);
assert.ok(m.presence.holdout.pearson > 0.95, 'held out presence r: ' + m.presence.holdout.pearson);
assert.ok(m.presence.deltaPearson > 0.75, 'held out change from 03:00 r: ' + m.presence.deltaPearson);
const hs = m.population.householdSizeShare; hs.census2025.forEach((v, k) => assert.ok(Math.abs(hs.simulated[k] - v) < 0.04, `household size ${k + 1}: ${hs.simulated[k]} vs ${v}`));
assert.ok(m.population.inboundCommuterAgents > 0);
assert.ok(m.contacts.meanPerPersonDay > 2 && m.contacts.meanPerPersonDay < 30, 'contacts per day ' + m.contacts.meanPerPersonDay);
assert.ok(m.network.edges > 0 && m.network.clustering > 0 && m.network.clustering <= 1);
assert.ok(m.live.sleepHoursPerAgent > 6 && m.live.sleepHoursPerAgent < 10.5, 'sleep ' + m.live.sleepHoursPerAgent);
assert.equal(m.presence.hourlyCpc.length, 24, 'two weekdays give 24 weekday hours');
const text = fs.readFileSync(path.join(tmp, 'a', 'REPORT.md'), 'utf8');
assert.ok(!hasAiPunct(text), 'report must not use middle dot or dashes');

// 3. Remote work lowers work contacts
const inputs = loadInputs();
const r0 = run({ agents: 12000, days: 2, seed: 5 }, inputs), r1 = run({ agents: 12000, days: 2, seed: 5, wfh: 0.5 }, inputs);
assert.ok(r1.M.contacts.meanByLayer.work < r0.M.contacts.meanByLayer.work * 0.8, 'remote work should cut work contacts');

// 4. LLM brain: salient decisions go to the server, records replay exactly, failures fall back
const focus = []; for (let i = 0; i < r0.P.N0 && focus.length < 25; i += 97) focus.push(i);
const rec = path.join(tmp, 'llm.jsonl');
let calls = 0;
const fakeFetch = async (url, init) => { calls++; const body = JSON.parse(init.body); const opts = body.messages[1].content.match(/Options: (.*)\.$/)[1].split(', ').map(s => s.split(' (')[0]); const pick = opts.includes('chat') ? 'chat' : opts[opts.length - 1]; return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ action: pick, reason: 'test' }) } }] }) }; };
const L1 = await liveDay(r0, focus, { brain: new LLMBrain({ fetchFn: fakeFetch, record: rec }) });
assert.ok(calls > 0, 'some decisions should be salient');
const L2 = await liveDay(r0, focus, { brain: new ReplayBrain(rec) });
assert.deepEqual(L2.timeline, L1.timeline, 'replay reproduces the LLM run');
const L3 = await liveDay(r0, focus, { brain: new LLMBrain({ fetchFn: async () => { throw new Error('down'); } }) });
const L4 = await liveDay(r0, focus, { brain: new UtilityBrain() });
assert.deepEqual(L3.timeline, L4.timeline, 'server failure falls back to the utility brain');

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`seoulsim-research: ok (${Date.now() - t0} ms)`);
