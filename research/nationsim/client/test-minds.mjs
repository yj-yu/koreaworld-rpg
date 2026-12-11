// [NSIM] Integration step 5 (docs/research/NATION-SIM-GPU.md section 8): L1 promotion and L3 dialogue memory through the
// mind service (research/seoulsim/society/mind-service.mjs, rule brain: no model, no network beyond loopback).
// 0. Flags off, and only ?minds on: npc-sim who() and person() give exactly what origin/main's npc-sim.js gives
//    (origin/main's file is run from a temporary copy of public/npc; skipped when git or origin/main is missing).
// 1. ?nationsim and ?minds without a server bridge: nsTalk asks the mind service itself (id nsim:<id>:0).
// 2. Live: run_server.py --minds (world clock pinned to Thursday 12:00) plus the mind service as child processes (free
//    ports, only these PIDs are ever killed). An ask carries the mind (thought, memories); L1 rounds promote the agents
//    around the player; a promoted agent's thought changes its day (override) and its tile record follows the
//    override; npc-sim nsTalk shows the thought; when the player leaves, the override is dropped (demotion).
// Run: NSIM_PY=<python with numpy and websockets> node research/nationsim/client/test-minds.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { start } from './nationsim-feed.js';

const here = path.dirname(fileURLToPath(import.meta.url)), ns = path.resolve(here, '..'), root = path.resolve(ns, '../..');
const PY = process.env.NSIM_PY || 'python3', AGENTS = 40000, SEED = 3, SYN = '4x3';
const rd = f => fs.readFileSync(path.join(root, f)), ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const bad = s => [0xb7, 0x2013, 0x2014].some(ch => s.includes(String.fromCharCode(ch)));
const setFlags = q => { globalThis.location = { search: q }; };
globalThis.localStorage = { getItem: () => null };
const realFetch = globalThis.fetch, loopback = u => /^http:\/\/127\.0\.0\.1:/.test(String(u));
globalThis.fetch = async (u, init) => { if (loopback(u)) return realFetch(u, init); throw new Error('offline'); };
const { create } = await import('../../../public/npc/npc-sim.js');
const cap = ab(rd('public/data/citizens/capacity.bin')), dongs = JSON.parse(rd('public/data/seoul-dongs.json'));
const units = JSON.parse(rd('public/data/gov/korea-gov.json')).units;
const pool = JSON.parse(rd('public/data/npc/seoul-citizens.json')).citizens.slice(0, 30);
const kids = [], tmp = [];
const killAll = () => { for (const p of kids) if (p.exitCode === null && p.signalCode === null) try { p.kill('SIGTERM'); } catch { /* gone */ } };
process.on('exit', () => { killAll(); for (const d of tmp) fs.rmSync(d, { recursive: true, force: true }); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// 0. flags off and only ?minds: npc-sim output identical to origin/main -------------------------------------------------
let compared = 0;
{
  let old = null;
  try { old = execFileSync('git', ['show', 'origin/main:public/npc/npc-sim.js'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { /* no git */ }
  if (!old) console.log('skip part 0: git show origin/main:public/npc/npc-sim.js failed');
  else {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nsim-npc-main-')); tmp.push(dir);
    for (const f of fs.readdirSync(path.join(root, 'public/npc'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(root, 'public/npc', f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, 'npc-sim.js'), old);
    const M = await import(pathToFileURL(path.join(dir, 'npc-sim.js')).href);
    const tiles = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) tiles.push([-2 + dx, 1 + dz]);
    const dump = (mk, flags) => {
      setFlags(flags);
      const S = mk(cap, { dongs, toLL, econ: false }), out = [];
      for (const [h, we] of [[12.5, false], [8.25, true], [19, false]]) {
        S.prep(tiles, h, we);
        for (const [tx, tz] of tiles) for (let s = 0; s < 6; s++) out.push(S.who(tx, tz, s, h, we, pool));
        for (const i of [0, 17, 4242, 31337]) for (const k of [0, 3]) out.push(S.person(i, k, h, we, pool, k === 3));
      }
      return { S, out: JSON.stringify(out) };
    };
    for (const flags of ['', '?minds=http://127.0.0.1:9']) {
      const a = dump(M.create, flags), b = dump(create, flags);
      assert.ok(a.out.length > 10000 && a.out.includes('displayName'), 'people were made');
      assert.equal(b.out, a.out, `who() and person() equal origin/main with flags "${flags}"`);
      assert.equal(await b.S.nsTalk(5), null, 'no nationsim flag: nsTalk null');
      compared++;
    }
  }
}

// mind service (rule brain, loopback only) ----------------------------------------------------------------------------
function run(cmd, args, word, re, timeoutMs = 60000) {
  const p = spawn(cmd, args, { env: { ...process.env, PYTHONUNBUFFERED: '1', PYTHONDONTWRITEBYTECODE: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  kids.push(p);
  let log = '';
  return new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error(`${args[0]} not ready:\n${log}`)), timeoutMs);
    const on = d => { log += d; const m = log.match(re); if (m) { clearTimeout(t); ok({ p, port: +m[1] }); } };
    p.stdout.on('data', on); p.stderr.on('data', on);
    p.on('exit', c => { clearTimeout(t); no(new Error(`${args[0]} exited ${c}:\n${log}`)); });
  });
}
const mind = await run(process.execPath, [path.join(root, 'research/seoulsim/society/mind-service.mjs'), '--port', '0'], 'mind', /mind service on :(\d+) \(pooled:rule\)/);
const MURL = `http://127.0.0.1:${mind.port}`, mget = p => realFetch(MURL + p).then(r => r.json());

// 1. both flags, no server bridge: nsTalk asks the mind service itself ----------------------------------------------------
{
  setFlags(`?nationsim=1&minds=${MURL}`);
  const g = { id: 77, activity: 'leisure', archetype: 0, x: -1500, z: 800, hx: -1400, hz: 900, wx: 300, wz: -200, age: 6 };
  const feed = { segmentsNear: () => [g], clock: () => ({ day: 3, hour: 12.5, weekend: false }), busy: () => false, agent: id => (id === 77 ? g : null), ask: async () => null };
  const S = create(cap, { dongs, toLL, nationsim: true, feed: () => feed, units });
  const plain = S.nsAgent(77), q = await S.nsTalk(77), q1 = await S.nsTalk(77, 1);
  assert.equal(q.npc.uuid, 'nsim:77:0'); assert.equal(q.npc.displayName, plain.npc.displayName);
  assert.ok(q.npc.sim.mind?.thought, 'thought from the mind service'); assert.ok(q.npc.persona.includes(q.npc.sim.mind.thought) && !bad(q.npc.persona));
  assert.equal(S.minds.get('nsim:77:0').thought, q.npc.sim.mind.thought, 'the citizen board sees it');
  assert.ok(!q1.npc.sim.mind, 'replicas k > 0 have no server mind');
  const snap = await mget('/snapshot?ids=nsim:77:0');
  assert.equal(snap['nsim:77:0'].thought, q.npc.sim.mind.thought);
  setFlags('?nationsim=1'); // nationsim only: no mind
  const S2 = create(cap, { dongs, toLL, nationsim: true, feed: () => feed, units });
  assert.ok(!(await S2.nsTalk(77)).npc.sim.mind);
}

// 2. live server with the bridge --------------------------------------------------------------------------------------
if (typeof WebSocket === 'undefined') { console.log('ok (parts 0, 1); skip live part: this node has no global WebSocket'); process.exit(0); }
const askRaw = (port, req, key) => new Promise((ok) => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}`), t = setTimeout(() => { ws.close(); ok(null); }, 3000);
  ws.onopen = () => ws.send(JSON.stringify(req));
  ws.onmessage = ev => { if (typeof ev.data === 'string' && ev.data.includes(`"${key}"`)) { clearTimeout(t); ws.close(); ok(JSON.parse(ev.data)[key]); } };
  ws.onerror = () => { clearTimeout(t); ok(null); };
});
const t0 = Date.now(), clock = { originUtcMs: Math.round(t0 - (3 * 86400 + 12 * 3600) * 25) };
let A = null;
try {
  const srv = await run(PY, [path.join(ns, 'run_server.py'), '--agents', String(AGENTS), '--seed', String(SEED), '--synthetic', SYN, '--backend', 'numpy',
    '--rate', '2', '--tick', '0.25', '--heartbeat', '1', '--origin-utc-ms', String(clock.originUtcMs), '--port', '0',
    '--minds', MURL, '--minds-every', '1', '--minds-nudge', '1'], 'nationsim', /nationsim listening ws:\/\/[\d.]+:(\d+)/);
  const stats = () => askRaw(srv.port, { stats: 1 }, 'stats');
  let hot = null;
  for (let i = 0; i < 30 && !hot?.length; i++) { hot = await askRaw(srv.port, { hot: 1 }, 'hot'); if (!hot?.length) await sleep(500); }
  assert.ok(hot?.length, 'server reports a busy tile');
  const [htx, htz] = hot[0][0].split('_').map(Number);
  let player = [htx * 1000 + 500, htz * 1000 + 500];
  A = start({ wsUrl: `ws://127.0.0.1:${srv.port}`, getPlayerXZ: () => player, clock });
  for (let i = 0; i < 200 && (A.busy() || A.segmentsNear(...player, 700).length < 2); i++) await sleep(50);
  // L3: an ask promotes the agent, stores the talk as a memory and returns its thought
  const id0 = A.segmentsNear(...player, 700).sort((a, b) => a.id - b.id)[0].id;
  const a0 = await A.ask(id0);
  assert.ok(a0?.mind?.thought && a0.mind.id === `nsim:${id0}:0` && a0.mind.level === 'L3', 'mind in the answer: ' + JSON.stringify(a0?.mind));
  assert.ok(!bad(a0.mind.thought));
  const s0 = (await mget(`/snapshot?ids=nsim:${id0}:0`))[`nsim:${id0}:0`];
  assert.ok(s0.memories >= 1, 'the talk is a memory in the mind service');
  // L1: rounds promote the visible people around the player; with --minds-nudge 1 some thoughts change a day
  let st = null;
  for (let i = 0; i < 80; i++) { st = await stats(); if (st?.minds_l1_ticks >= 2 && st.minds_active_overrides > 0) break; await sleep(250); }
  assert.ok(st.minds_l1_promoted > 0 && st.minds_l1_ticks >= 2, 'L1 rounds ran: ' + JSON.stringify(st));
  assert.ok(st.minds_active_overrides > 0, 'a promoted agent got an override: ' + JSON.stringify(st));
  assert.ok((await mget('/stats')).hot > 1, 'the mind service holds the promoted minds');
  let ov = null, oid = -1;
  for (const i of st.minds_override_ids) { const a = await A.ask(i); if (a?.mind?.override && a.now.override) { ov = a; oid = i; break; } }
  assert.ok(ov, 'an overridden agent answers with its override');
  assert.ok(ov.plan.some(p => p.override) && ov.plan.every((p, k) => k === 0 || p.t0 === ov.plan[k - 1].t1), 'plan with the override, contiguous');
  // its tile record follows the override (destination of the current override segment)
  let g = null;
  for (let i = 0; i < 40; i++) { g = A.agent(oid); if (g && Math.hypot(g.to[0] - ov.now.to[0], g.to[1] - ov.now.to[1]) < 15) break; await sleep(100); }
  assert.ok(g && Math.hypot(g.to[0] - ov.now.to[0], g.to[1] - ov.now.to[1]) < 15, `tile record = override segment: ${JSON.stringify(g?.to)} vs ${JSON.stringify(ov.now.to)}`);
  // closed form at that moment is elsewhere (Python, same population): the override really changed this one agent
  const py = `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(root, 'research'))})
import numpy as np
from nationsim import population, regions
from nationsim.archetypes import ArchetypeBrain, Context, weather_for_day
from nationsim.backend import Backend
from nationsim.plans import state_at
q = json.loads(sys.stdin.read()); R = regions.synthetic(${SYN.split('x').join(', ')}); p = population.build(R, ${AGENTS}, ${SEED}); B = Backend("numpy")
tab = lambda d: ArchetypeBrain().table(Context(d % 7, weather_for_day(p.seed, d)))
s = state_at(B, p.to(B), np.array([q["id"]]), q["t"], tab)
print(json.dumps([float(s["tx"][0]), float(s["tz"][0]), int(s["act"][0])]))`;
  const cf = JSON.parse(execFileSync(PY, ['-c', py], { input: JSON.stringify({ id: oid, t: ov.game_s }), env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }).toString());
  assert.ok(Math.hypot(cf[0] - ov.now.to[0], cf[1] - ov.now.to[1]) > 1 || cf[2] !== 5, 'closed form differs from the override');
  // npc-sim with both flags: nsTalk carries the server's mind
  setFlags(`?nationsim=1&minds=${MURL}`);
  const S = create(cap, { dongs, toLL, nationsim: true, feed: () => A, units });
  const rich = await S.nsTalk(oid);
  assert.equal(rich.npc.uuid, `nsim:${oid}:0`); assert.ok(rich.npc.sim.mind?.thought && rich.npc.persona.includes(rich.npc.sim.mind.thought), rich.npc.persona);
  assert.ok(rich.npc.sim.server.mind.override, 'the server answer with the override is kept'); assert.ok(!bad(rich.npc.persona));
  // demotion: the player walks 30 km away, nobody sees the agent any more, its override is dropped
  const before = st.minds_demoted + st.minds_expired;
  player = [player[0] + 30000, player[1] + 30000];
  for (let i = 0; i < 60; i++) { st = await stats(); if (!st.minds_override_ids.includes(oid)) break; await sleep(250); }
  assert.ok(!st.minds_override_ids.includes(oid) && st.minds_demoted + st.minds_expired > before, 'demoted when unseen: ' + JSON.stringify(st));
  assert.equal(st.sim_errors, 0, 'no tick errors: ' + st.last_error);
  A.stop(); A = null;
  for (const p of [srv.p, mind.p]) { p.kill('SIGTERM'); await new Promise(r => (p.exitCode !== null || p.signalCode !== null ? r() : p.on('exit', r))); }
  assert.equal(srv.p.exitCode, 0);
  console.log(`ok: npc-sim equals origin/main with flags off and with only ?minds (${compared} cases); nsTalk without a bridge asks the mind `
    + `service; live: ask returns the mind (thought "${a0.mind.thought}"), ${st.minds_l1_promoted} L1 promotions in ${st.minds_l1_ticks} rounds, `
    + `${st.minds_overrides} overrides (agent ${oid}: ${ov.mind.override.kind} after "${ov.mind.override.thought}"), tile follows the override, `
    + `demoted when the player left (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
} finally {
  A?.stop(); killAll();
}
