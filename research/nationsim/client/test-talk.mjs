// [NSIM] Integration step 4 (docs/research/NATION-SIM-GPU.md section 8): talking to a nationwide NPC.
// 1. npc-sim without a server: positions outside Seoul get the nationwide sigungu (korea-gov.json centres), not the
//    nearest Seoul dong; nsTalk on a feed without ask() gives the same person as nsAgent.
// 2. Live: starts research/nationsim/run_server.py and relay.py as child processes (free ports, only these PIDs are
//    ever killed, world clock pinned to Thursday 12:00 with --origin-utc-ms), asks two agents through the relay with
//    the feed client's ask(id) and checks the answer against the server population and the closed form engine
//    state (plans.state_at at the answer's game time), then builds the richer npc-sim person with nsTalk(id).
// Run: NSIM_PY=<python with numpy and websockets> node research/nationsim/client/test-talk.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PY, run, stop, killAll } from './live-process.mjs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { start } from './nationsim-feed.js';

const here = path.dirname(fileURLToPath(import.meta.url)), ns = path.resolve(here, '..'), root = path.resolve(ns, '../..');
const AGENTS = 40000, SEED = 3, SYN = '4x3';
const rd = f => fs.readFileSync(path.join(root, f)), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const toXZ = (la, lo) => [(lo - 126.978) * kx, (37.5665 - la) * 110950];
const bad = s => [0xb7, 0x2013, 0x2014].some(ch => s.includes(String.fromCharCode(ch)));
globalThis.location = { search: '?nationsim=1' }; globalThis.localStorage = { getItem: () => null };
globalThis.fetch = async () => { throw new Error('offline'); };
const { create } = await import('../../../public/npc/npc-sim.js');
const cap = ab(rd('public/data/citizens/capacity.bin')), dongs = JSON.parse(rd('public/data/seoul-dongs.json'));
const units = JSON.parse(rd('public/data/gov/korea-gov.json')).units;

// 1. nationwide names without a server ----------------------------------------------------------------------------
{
  const [bx, bz] = toXZ(35.1631, 129.1636), [sx, sz] = toXZ(37.4967, 127.0275); // Haeundae (Busan), Gangnam (Seoul)
  const g = { id: 77, activity: 'shop', archetype: 0, x: bx, z: bz, hx: bx, hz: bz, wx: sx, wz: sz, age: 6 };
  const feed = { segmentsNear: () => [g], clock: () => ({ hour: 15, weekend: false }), busy: () => false, agent: id => (id === 77 ? g : null) };
  const S = create(cap, { dongs, toLL, nationsim: true, feed: () => feed, units }), q = S.nsAgent(77);
  assert.equal(q.npc.sim.home, '부산 해운대구', 'home outside Seoul = nationwide sigungu: ' + q.npc.sim.home);
  assert.ok(/강남구/.test(q.npc.sim.work), 'work in Seoul keeps the Seoul dong: ' + q.npc.sim.work);
  assert.ok(q.npc.persona.includes('부산 해운대구') && !bad(q.npc.persona), q.npc.persona);
  const old = create(cap, { dongs, toLL, nationsim: true, feed: () => feed }).nsAgent(77); // no units yet (offline)
  assert.ok(!old.npc.sim.home.includes('부산'), 'without the units table the old Seoul guess stays: ' + old.npc.sim.home);
  const t = await S.nsTalk(77);
  assert.deepEqual([t.npc.uuid, t.npc.persona, t.npc.sim.home], [q.npc.uuid, q.npc.persona, q.npc.sim.home], 'no ask(): nsTalk = nsAgent');
  const replica = S.nsAgent(77, 1).npc;
  const card = { agent_id: 5412, name: '박하늘', sex: q.npc.sex === '여자' ? '남자' : '여자',
    age: 37, ksic16: '제조', ksco7: '사무', hobbies: ['산책'], estimated: true };
  feed.ask = async () => ({ id: 77, ko_persona: card });
  const rich = (await S.nsTalk(77)).npc;
  assert.equal(rich.uuid, q.npc.uuid);
  assert.equal(rich.sim.agent, 77);
  assert.equal(rich.koPersona.agent_id, 5412);
  assert.equal(rich.sim.estimated, true);
  assert.equal(rich.displayName, card.name);
  assert.equal(rich.age, card.age);
  assert.equal(rich.sex, card.sex);
  assert.equal(rich.occupation, '제조 사무');
  assert.equal(rich.hobbies_and_interests, '산책');
  const other = (await S.nsTalk(77, 1)).npc;
  assert.deepEqual([other.uuid, other.displayName, other.age, other.sex],
    [replica.uuid, replica.displayName, replica.age, replica.sex]);
  assert.notEqual(other.koPersona?.agent_id, card.agent_id);
  const off = create(cap, { dongs, toLL, nationsim: false, feed: () => { throw new Error('flag off must not read the feed'); } });
  assert.equal(await off.nsTalk(77), null);
  const stat = start({ staticBase: '', getPlayerXZ: () => [0, 0] });
  assert.equal(await stat.ask(1), null, 'static mode: ask resolves null'); stat.stop();
}

// 2. live server and relay ------------------------------------------------------------------------------------------
if (typeof WebSocket === 'undefined') { console.log('ok (part 1); skip live part: this node has no global WebSocket'); process.exit(0); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const askRaw = (port, req, key) => new Promise((ok) => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}`), t = setTimeout(() => { ws.close(); ok(null); }, 3000);
  ws.onopen = () => ws.send(JSON.stringify(req));
  ws.onmessage = ev => { if (typeof ev.data === 'string' && ev.data.includes(`"${key}"`)) { clearTimeout(t); ws.close(); ok(JSON.parse(ev.data)[key]); } };
  ws.onerror = () => { clearTimeout(t); ok(null); };
});

const t0 = Date.now(), clock = { originUtcMs: Math.round(t0 - (3 * 86400 + 12 * 3600) * 25) };
let A = null;
try {
  const srv = await run([path.join(ns, 'run_server.py'), '--agents', String(AGENTS), '--seed', String(SEED), '--synthetic', SYN, '--backend', 'numpy',
    '--rate', '2', '--tick', '0.25', '--heartbeat', '1', '--origin-utc-ms', String(clock.originUtcMs), '--port', '0'], 'nationsim listening');
  const rel = await run([path.join(ns, 'relay.py'), '--upstream', `ws://127.0.0.1:${srv.port}`, '--port', '0'], 'relay listening');
  let hot = null;
  for (let i = 0; i < 30 && !hot?.length; i++) { hot = await askRaw(srv.port, { hot: 1 }, 'hot'); if (!hot?.length) await sleep(500); }
  assert.ok(hot?.length, 'server reports a busy tile');
  const [htx, htz] = hot[0][0].split('_').map(Number), cx = htx * 1000 + 500, cz = htz * 1000 + 500;
  A = start({ wsUrl: `ws://127.0.0.1:${rel.port}`, getPlayerXZ: () => [cx, cz], clock });
  for (let i = 0; i < 200 && (A.busy() || A.segmentsNear(cx, cz, 700).length < 2); i++) await sleep(50);
  const segs = A.segmentsNear(cx, cz, 700).sort((a, b) => a.id - b.id), ids = [segs[0].id, segs[segs.length - 1].id];
  // two asks in flight at once (request ids keep them apart), plus an unknown id
  const [a1, a2, none] = await Promise.all([A.ask(ids[0]), A.ask(ids[1]), A.ask(AGENTS + 5)]);
  assert.ok(a1 && a2, 'answers through the relay'); assert.equal(none, null, 'unknown id: null');
  assert.deepEqual([a1.id, a2.id], ids);

  // truth from Python: the same population (seed) and the closed form state at the answer's game time
  const py = `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(root, 'research'))})
import numpy as np
from nationsim import population, regions
from nationsim.archetypes import ArchetypeBrain, Context, weather_for_day, COLS
from nationsim.backend import Backend
from nationsim.plans import state_at, DAY
w, h = ${SYN.split('x')[0]}, ${SYN.split('x')[1]}
R = regions.synthetic(w, h); p = population.build(R, ${AGENTS}, ${SEED}); B = Backend("numpy"); pv = p.to(B); brain = ArchetypeBrain()
tab = lambda d: brain.table(Context(d % 7, weather_for_day(p.seed, d)))
out = {}
for q in json.loads(sys.stdin.read()):
    i, t = q["id"], q["game_s"]
    st = lambda tt: state_at(B, pv, np.array([i]), tt, tab)
    s = st(t); d = int(t // DAY)
    mids = []
    for sg in q["plan"]:
        m = st(d * DAY + 0.5 * (max(sg["t0"], -DAY + 1) + min(sg["t1"], 2 * DAY - 1)))
        mids.append([int(m["day"][0]), int(m["seg"][0]), float(m["t0"][0]), float(m["t1"][0])])
    out[i] = {"home": [float(p.home_x[i]), float(p.home_z[i])], "work": [float(p.work_x[i]), float(p.work_z[i])],
              "age": int(p.age[i]), "arch": int(p.arch[i]), "region": R.keys[int(p.region[i])], "weather": weather_for_day(p.seed, d),
              "now": [int(s["day"][0]), int(s["seg"][0]), float(np.float32(s["t0"][0])), float(np.float32(s["t1"][0]))], "mids": mids,
              "params": [round(float(v), 4) for v in tab(d)[int(p.arch[i])]], "cols": list(COLS)}
print(json.dumps(out))`;
  const truth = JSON.parse(execFileSync(PY, ['-c', py], { input: JSON.stringify([a1, a2]), env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }).toString());
  let segsChecked = 0;
  for (const a of [a1, a2]) {
    const T = truth[a.id];
    assert.deepEqual([a.home, a.work, a.age_band.band, a.archetype.id, a.region.key], [T.home, T.work, T.age, T.arch, T.region], `identity ${a.id}`);
    assert.equal(a.day, 3); assert.equal(a.context.weekday, 3); assert.equal(a.context.weather, T.weather);
    assert.deepEqual(T.cols.map(c => a.params[c]), T.params, `archetype parameters of the day ${a.id}`);
    assert.deepEqual([a.now.day, a.now.seg, a.now.t0, a.now.t1], T.now, `engine state = closed form ${a.id}`);
    a.plan.forEach((sg, k) => { const [d, seg, s0, s1] = T.mids[k]; if (d === a.day) { assert.deepEqual([seg, s0, s1], [k, sg.t0, sg.t1], `plan segment ${k} of ${a.id}`); segsChecked++; } });
    if (a.now.day === a.day) assert.equal(a.plan[a.now.seg].t0, a.now.t0);
    // segment of the feed tile equals the answer's current segment (same server, same moment up to one tick)
    const g = A.agent(a.id); assert.ok(g, 'agent still in the feed'); assert.deepEqual([g.hx, g.hz].map(v => Math.round(v / 10)), a.home.map(v => Math.round(v / 10)));
  }
  assert.ok(segsChecked >= 4, `plan segments checked against state_at: ${segsChecked}`);

  // npc-sim: the richer person from the answer (region from the server, today's plan, the day)
  const S = create(cap, { dongs, toLL, nationsim: true, feed: () => A, units });
  const plain = S.nsAgent(ids[0]), rich = await S.nsTalk(ids[0]);
  assert.equal(rich.npc.uuid, plain.npc.uuid); assert.equal(rich.npc.displayName, plain.npc.displayName);
  assert.equal(rich.npc.sim.home, `${a1.region.sido} ${a1.region.sigungu}`, 'home region named by the server');
  assert.ok(rich.npc.persona.includes('오늘은 목요일') && rich.npc.persona.includes('지금은') && !bad(rich.npc.persona), rich.npc.persona);
  assert.ok(rich.npc.plan.length >= 1 && rich.npc.plan.every(r => r[0] >= 0 && r[1] <= 24 && r[0] < r[1]), 'plan rows from the server plan');
  assert.equal(rich.npc.sim.server.id, ids[0]);

  A.stop(); A = null;
  for (const p of [rel.p, srv.p]) await stop(p);
  assert.equal(rel.p.exitCode, 0); assert.equal(srv.p.exitCode, 0);
  console.log(`ok: nationwide sigungu names offline; two agents asked through the relay match the server population and the closed form `
    + `state (${segsChecked} plan segments); e.g. ${rich.npc.persona} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
} finally {
  A?.stop(); killAll();
}
