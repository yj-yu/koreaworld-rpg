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
import { runSociety } from '../research/seoulsim/society/index.mjs';
import { LLMBrain as SocLLM, ReplayBrain as SocReplay } from '../research/seoulsim/society/llm.mjs';
import { MemoryStream, jo } from '../research/seoulsim/society/memory.mjs';
import { deffuant } from '../research/seoulsim/society/diffusion.mjs';
import { normalizedAccuracy } from '../research/seoulsim/society/survey.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seoulsim-'));
const t0 = Date.now();

// 1. Byte identical reruns
const a = await main(parseArgs(['--agents', '15000', '--days', '2', '--seeds', '3', '--live', '40', '--society', '40', '--society-days', '2', '--quiet', '--out', path.join(tmp, 'a')]));
const b = await main(parseArgs(['--agents', '15000', '--days', '2', '--seeds', '3', '--live', '40', '--society', '40', '--society-days', '2', '--quiet', '--out', path.join(tmp, 'b')]));
assert.equal(a.manifest.summarySha256, b.manifest.summarySha256, 'summary must be identical across reruns');
for (const f of ['metrics-3.json', 'presence-3.csv', 'od-3.csv', 'contacts-3.csv', 'live-3.json', 'society-3.json']) assert.equal(fs.readFileSync(path.join(tmp, 'a', f), 'utf8'), fs.readFileSync(path.join(tmp, 'b', f), 'utf8'), f + ' differs');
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

// 5. Game bridge: street citizens are simulated people (public/npc/npc-sim.js), deterministic, with home and routine
{
  const { create } = await import('../public/npc/npc-sim.js');
  const raw = fs.readFileSync('public/data/citizens/capacity.bin'), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const dongs = JSON.parse(fs.readFileSync('public/data/seoul-dongs.json', 'utf8')), tpl = JSON.parse(fs.readFileSync('public/data/npc/templates.json', 'utf8'));
  const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
  const pool = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens.slice(0, 30);
  const tiles = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) tiles.push([-2 + dx, 1 + dz]);
  const people = () => { const S = create(buf, { dongs, toLL }); S.prep(tiles, 12.5, false); return Array.from({ length: 12 }, (_, s) => S.who(-2, 1, s, 12.5, false, pool)); };
  const A = people(), B2 = people();
  assert.ok(A.every(Boolean), 'a central chunk at noon has simulated people outside');
  assert.deepEqual(A.map(x => x.npc.uuid + x.npc.displayName), B2.map(x => x.npc.uuid + x.npc.displayName), 'same people for the same place and time');
  assert.equal(new Set(A.map(x => x.npc.uuid)).size, A.length, 'every crowd slot is a different person');
  for (const { npc, ar, act } of A) {
    assert.ok(tpl.ar.includes(ar), 'archetype ' + ar); assert.ok(tpl.ib[act], 'activity ' + act);
    assert.ok(npc.anchors.home.label.endsWith('집') && npc.plan.length >= 1 && npc.plan.at(-1)[1] === 24, 'home and full day plan');
    assert.ok(/^[가-힣]{3}$/.test(npc.displayName) && npc.sim.estimated === true);
    assert.ok(!hasAiPunct(npc.persona));
  }
  // 5b. Outside Seoul: a regional population from real building capacity (public/korea/cp_*.bin), national economy jobs
  {
    const J = p => JSON.parse(fs.readFileSync('public/data/' + p, 'utf8')), korea = [J('gov/korea-gov.json'), J('economy/national.json'), J('korea-demography.json'), J('npc/korea-capacity.json')];
    const RM = await import('../public/npc/region-pop.js'), zlib = await import('node:zlib');
    const kcap = k => { const f = 'public/korea/cp_' + k + '.bin'; if (!fs.existsSync(f)) return new Map(); const b = zlib.inflateRawSync(fs.readFileSync(f)); return RM.decodeKCap(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
    const at = (la, lo) => { const x = (lo - 126.978) * kx, z = -(la - 37.5665) * 110950, tx = Math.floor(x / 500), tz = Math.floor(z / 500), t = []; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) t.push([tx + dx, tz + dz]); return [tx, tz, t]; };
    const run = () => { const R = create(buf, { dongs, toLL, korea, regionMod: RM, kcap, econ: false }), [tx, tz, t] = at(35.1631, 129.1635); R.prep(t, 8.5, false); const out = []; for (let s = 0; s < 80 && out.length < 6; s++) { const q = R.who(tx, tz, s, 8.5, false, []); if (q) out.push(q); } return [R, out]; };
    // prep() seeds daily schedules from the Korean date. Use an ordinary
    // Wednesday, as in npc-seoul-crossing, so midnight cannot change the
    // real 08:30 Haeundae sample or the occupations of its first six slots.
    const now = Date.now;
    let first, second;
    try {
      Date.now = () => Date.UTC(2026, 11, 23, 0);
      first = run();
      second = run();
    } finally {
      Date.now = now;
    }
    const [R, Q] = first, [, Q2] = second;
    assert.ok(R.P !== R.seoul && R.P.region.label.startsWith('부산') && R.P.region.real, 'Haeundae uses a Busan population from real building capacity');
    assert.ok(Q.length >= 3, 'regional crowd slots get simulated people');
    assert.deepEqual(Q.map(q => q.npc.uuid), Q2.map(q => q.npc.uuid), 'regional people are deterministic');
    for (const { npc } of Q) {
      assert.ok(npc.uuid.startsWith('sim:r') && npc.persona.includes('부산') && npc.anchors.home.label.endsWith('집') && npc.plan.at(-1)[1] === 24, 'home, plan and region in the story');
      assert.ok(!hasAiPunct(npc.persona));
    }
    assert.ok(Q.some(q => /업종 부산 (?:일터|가게)/.test(q.npc.persona)), 'jobs and pay from the national economy');
    // homes only where the capacity file has residents
    const P = R.P; for (let i = 0; i < P.N; i += 97) assert.ok(P.cap.res[P.home[i]] > 0);
    // without the capacity index the kernel fallback still gives a population
    const K = create(buf, { dongs, toLL, korea: korea.slice(0, 3), regionMod: RM, econ: false }), [tx, tz, t] = at(35.1631, 129.1635); K.prep(t, 8.5, false);
    assert.ok(K.P.region && !K.P.region.real, 'kernel fallback');
    R.prep(tiles, 12.5, false); assert.equal(R.P, R.seoul, 'back in Seoul the Seoul population is used');
  }
  // 5c. The population worker (public/npc/pop-worker.js) builds the same Seoul population off the main thread
  {
    const got = []; globalThis.self = { postMessage: m => got.push(m) };
    await import('../public/npc/pop-worker.js');
    await self.onmessage({ data: { t: 'seoul', buf: buf.slice(0), count: 60000 } });
    const S1 = create(buf, { dongs, toLL }), Pw = structuredClone(got[0].P);
    assert.equal(got[0].t, 'seoul'); assert.deepEqual(Array.from(Pw.home.slice(0, 500)), Array.from(S1.P.home.slice(0, 500)), 'worker population equals the main thread one');
    delete globalThis.self;
  }
  // 6. Street social life: family (paired replicas of one model citizen) close together stop, greet and talk (4 short lines), logged
  const S = create(buf, { dongs, toLL }); S.so.J = JSON.parse(fs.readFileSync('public/data/npc/social.json', 'utf8'));
  const i0 = 123, mk = (k, x) => ({ isCrowd: true, x, z: 0, y: 0, hs0: 7 + k, npc: S.person(i0, k, 12.5, false, pool, false).npc });
  // a) family members who come out together walk side by side on the same path
  const wa = Object.assign(mk(0, 0), { pts: [0, 0, 50, 0], vi: 0, d: 1, yaw: 0, spd: 1.3 }), wb = Object.assign(mk(1, 30), { pts: [30, 0, 30, 50], vi: 0, d: 1 });
  S.tick([wa, wb], 0.6);
  assert.ok(wa._cp === wb && wb.pts === wa.pts && Math.hypot(wb.x - wa.x, wb.z - wa.z) < 1 && wb.spd === wa.spd, 'family walk together');
  assert.equal(S.so.log.at(-1)[6], 'fam_walk');
  S.so.n.fam = 0; S.so.log.length = 0; S.so.say.length = 0;
  // b) people already on screen who know each other stop and talk when they cross paths
  const fa = mk(0, 0), fb = mk(1, 4), far = mk(2, 400); fa._sj = fb._sj = far._sj = 1;
  S.tick([fa, fb, far], 0.6);
  assert.ok(fa.st && fb.st && fa.wt > 0 && fb.wt > 0, 'family members meet');
  assert.ok(Math.hypot(fb.st.x - fa.x, fb.st.z - fa.z) < 1.2, 'they stand face to face');
  assert.equal(S.so.log.length, 0, 'the walk to a meeting is not a conversation');
  assert.equal(S.so.say.length, 0);
  fb.x = fb.st.x; fb.z = fb.st.z;
  S.tick([fa, fb, far], .1);
  assert.equal(S.so.n.fam, 1); assert.equal(S.so.say.length, 4); assert.equal(S.so.log.length, 1);
  assert.ok(fa.npc.ties.some(t => t[1] === 'fam') && fa.npc.met[fb.npc.displayName] === 1, 'card data: ties and met');
  assert.ok(!far.st, 'far person keeps walking');
  S.tick([fa, fb, far], 0.6); assert.equal(S.so.n.fam, 1, 'no repeat while cooling down');
  for (const L of Object.values(S.so.J.lines)) for (const arr of Object.values(L)) for (const t of arr) assert.ok(!hasAiPunct(t));
  assert.ok(S.so.J.bubble <= 2.5, 'speech bubbles disappear quickly');
}

// 7. AI society tier: components, ablation as negative control, LLM record and replay
{
  const so = m.society; assert.ok(so && so.dialogues > 0 && so.reflections > 0 && so.newsReachFinal > 0.05, 'society tier ran: ' + JSON.stringify(so));
  const ms = new MemoryStream(1, { reflectThreshold: 10 }); ms.add(0, '민수와 커피를 마셨다', 'chat', ['민수'], 4); ms.add(1, '비가 왔다', 'obs', [], 1); ms.add(50, '민수와 공원을 걸었다', 'chat', ['민수'], 6);
  assert.equal(ms.retrieve('민수 공원', 51, 1)[0].text, '민수와 공원을 걸었다', 'retrieval prefers recent, important, relevant');
  assert.ok(ms.due()); const ins = await ms.reflect(52, { ask: async (k, key, msg, fb) => fb() }); assert.ok(ins.length && ins[0].evidence.length, 'reflection cites evidence');
  assert.equal(jo('민수', '와', '과'), '민수와'); assert.equal(jo('지훈', '와', '과'), '지훈과');
  const tr = { agreeableness: 0.5, conscientiousness: 0.5 }; assert.deepEqual(deffuant(0.9, -0.9, tr, tr).slice(2), [false], 'bounded confidence ignores far opinions');
  assert.equal(normalizedAccuracy({ x: 1, y: 2 }, { x: 1, y: 3 }, { x: 1, y: 2 }).normalized, 1);
  const base = await runSociety(r0, { agents: { n: 30 }, engine: { days: 2 } }), off = await runSociety(r0, { agents: { n: 30, dialogue: false }, engine: { days: 2 } });
  assert.ok(base.metrics.dialogues > 0 && off.metrics.dialogues === 0);
  for (const [k, r] of Object.entries(off.metrics.newsReach)) assert.equal(r[r.length - 1], r[0], 'without dialogue news cannot spread: ' + k);
  for (const d of base.transcripts) for (const t of d.turns) assert.ok(!hasAiPunct(t.say));
  // LLM brain with a fake server for every component; replay reproduces the run without the server
  const srec = path.join(tmp, 'soc.jsonl');
  const fake = async (url, init) => { const b = JSON.parse(init.body), sys = b.messages[0].content; let o;
    if (/research interview/.test(sys)) o = { answer: '테스트 답변입니다.' }; else if (/expert summaries/.test(sys)) o = { psychologist: '가', economist: '나', sociologist: '다' };
    else if (/Rewrite the "what"/.test(sys)) { const n = b.messages[1].content.split('Items: ')[1].split('; ').length; o = { items: Array.from({ length: n }, () => ({ what: '계획' })) }; }
    else if (/conversation/.test(sys)) o = { turns: [{ who: 'A', say: '안녕' }, { who: 'B', say: '응' }], share: [], stanceA: 0.2, stanceB: 0.1 };
    else if (/insights/.test(sys)) o = { insights: [{ text: '통찰', evidence: [0] }] }; else o = { answer: 4 };
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(o) } }] }) }; };
  const L = new SocLLM({ fetchFn: fake, record: srec }), s1 = await runSociety(r0, { agents: { n: 12 }, engine: { days: 1 } }, L);
  assert.ok(L.calls > 0 && L.failures === 0, 'every component accepted the server answers');
  assert.ok(s1.transcripts.every(d => d.turns[0].say === '안녕') && s1.waves.w1.every(w => w.trust === 4));
  const s2 = await runSociety(r0, { agents: { n: 12 }, engine: { days: 1 } }, new SocReplay(srec));
  assert.equal(JSON.stringify(s2.metrics), JSON.stringify(s1.metrics), 'replay reproduces the LLM society run');
  assert.notEqual(base.configHash, off.configHash, 'config hash records the ablation');
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`seoulsim-research: ok (${Date.now() - t0} ms)`);
