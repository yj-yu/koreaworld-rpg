// [NSIM] Integration step 3 (docs/research/NATION-SIM-GPU.md section 8): two players see the same NPCs.
// Starts research/nationsim/run_server.py and relay.py as child processes (free ports, only these PIDs are ever
// killed), connects two independent feed clients (nationsim-feed.js start() with a ws URL) through the relay at
// nearby positions, and checks at the same game time: same agent ids and positions in the shared tiles, the same
// identity strings from npc-sim's person logic, and identity facts equal to the server population (home, work, age).
// Run: NSIM_PY=<python with numpy and websockets> node research/nationsim/client/test-two-players.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { start } from './nationsim-feed.js';

if (typeof WebSocket === 'undefined') { console.log('skip: this node has no global WebSocket'); process.exit(0); }
const here = path.dirname(fileURLToPath(import.meta.url)), ns = path.resolve(here, '..'), root = path.resolve(ns, '../..');
const PY = process.env.NSIM_PY || 'python3', AGENTS = 40000, SEED = 3, SYN = '4x3';
const kids = [];
const killAll = () => { for (const p of kids) if (p.exitCode === null && p.signalCode === null) try { p.kill('SIGTERM'); } catch { /* gone */ } };
process.on('exit', killAll);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function run(args, word, timeoutMs = 60000) {
  const p = spawn(PY, args, { env: { ...process.env, PYTHONUNBUFFERED: '1', PYTHONDONTWRITEBYTECODE: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  kids.push(p);
  let log = '';
  return new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error(`${args[0]} not ready:\n${log}`)), timeoutMs);
    const on = d => { log += d; const m = log.match(new RegExp(word + ' ws://([\\d.]+):(\\d+)')); if (m) { clearTimeout(t); ok({ p, port: +m[2] }); } };
    p.stdout.on('data', on); p.stderr.on('data', on);
    p.on('exit', c => { clearTimeout(t); no(new Error(`${args[0]} exited ${c}:\n${log}`)); });
  });
}
const ask = (port, req, key) => new Promise((ok) => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}`), t = setTimeout(() => { ws.close(); ok(null); }, 3000);
  ws.onopen = () => ws.send(JSON.stringify(req));
  ws.onmessage = ev => { if (typeof ev.data === 'string' && ev.data.includes(`"${key}"`)) { clearTimeout(t); ws.close(); ok(JSON.parse(ev.data)[key]); } };
  ws.onerror = () => { clearTimeout(t); ok(null); };
});

const t0 = Date.now();
// world clock origin so that the run starts at 12:00 of game day 3 (a Thursday): people are out on the streets
const clock = { originUtcMs: Math.round(t0 - (3 * 86400 + 12 * 3600) * 25) };
let A = null, B = null;
try {
  const srv = await run([path.join(ns, 'run_server.py'), '--agents', String(AGENTS), '--seed', String(SEED), '--synthetic', SYN, '--backend', 'numpy',
    '--rate', '2', '--tick', '0.25', '--heartbeat', '1', '--origin-utc-ms', String(clock.originUtcMs), '--port', '0'], 'nationsim listening');
  const rel = await run([path.join(ns, 'relay.py'), '--upstream', `ws://127.0.0.1:${srv.port}`, '--port', '0'], 'relay listening');
  let hot = null;
  for (let i = 0; i < 30 && !hot?.length; i++) { hot = await ask(srv.port, { hot: 1 }, 'hot'); if (!hot?.length) await sleep(500); }
  assert.ok(hot?.length, 'server reports a busy tile');
  const [htx, htz] = hot[0][0].split('_').map(Number), cx = htx * 1000 + 500, cz = htz * 1000 + 500;
  // player A in the busiest tile, player B 600 m east (next tile): their 3x3 areas share 6 tiles
  const url = `ws://127.0.0.1:${rel.port}`;
  let pin = null; const nowMs = () => pin ?? Date.now();
  A = start({ wsUrl: url, getPlayerXZ: () => [cx, cz], nowMs, clock });
  B = start({ wsUrl: url, getPlayerXZ: () => [cx + 600, cz], nowMs, clock });
  for (let i = 0; i < 200 && (A.busy() || B.busy() || !A.segmentsNear(cx, cz, 700).length || !B.segmentsNear(cx, cz, 700).length); i++) await sleep(50);
  await sleep(1500);

  // same game time on both clients; the shared hot tile (plus margin, still inside both areas)
  let best = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    pin = Date.now();
    const a = A.segmentsNear(cx, cz, 450), b = B.segmentsNear(cx, cz, 450), ma = new Map(a.map(g => [g.id, g])), mb = new Map(b.map(g => [g.id, g]));
    const ids = new Set([...ma.keys(), ...mb.keys()]), both = [...ma.keys()].filter(id => mb.has(id));
    const sameSnap = both.every(id => A.agent(id).snapMs === B.agent(id).snapMs) && a.every(g => !mb.has(g.id) || A.agent(g.id).tile === B.agent(g.id).tile);
    const r = { a, b, ma, mb, both, jac: both.length / Math.max(1, ids.size), sameSnap, exact: sameSnap && ma.size === mb.size && both.length === ma.size, T: pin };
    if (!best || r.exact > best.exact || (r.exact === best.exact && r.jac > best.jac)) best = r;
    pin = null;
    if (r.exact) break;
    await sleep(300);
  }
  const { ma, mb, both } = best;
  assert.ok(ma.size >= 20, `enough people in the shared tile: ${ma.size}`);
  assert.ok(best.jac >= 0.9, `same agent ids (Jaccard ${best.jac.toFixed(3)}, ${ma.size} vs ${mb.size})`);
  assert.ok(best.exact, 'at one game time both clients hold the same snapshots and exactly the same ids');
  let maxD = 0;
  for (const id of both) {
    const p = ma.get(id), q = mb.get(id);
    maxD = Math.max(maxD, Math.hypot(p.x - q.x, p.z - q.z));
    for (const k of ['activity', 'archetype', 'hx', 'hz', 'wx', 'wz', 'age']) assert.equal(p[k], q[k], `agent ${id} ${k}`);
    assert.equal(typeof p.hx, 'number', 'live tiles carry the identity block');
  }
  assert.ok(maxD <= 1e-6, `same positions at the same game time (max ${maxD} m)`);

  // identity strings from npc-sim on two independent instances (one per player)
  globalThis.location = { search: '?nationsim=1' }; globalThis.localStorage = { getItem: () => null };
  globalThis.fetch = async () => { throw new Error('offline'); };
  const { create } = await import('../../../public/npc/npc-sim.js');
  const cap = (b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))(fs.readFileSync(path.join(root, 'public/data/citizens/capacity.bin')));
  const dongs = JSON.parse(fs.readFileSync(path.join(root, 'public/data/seoul-dongs.json')));
  const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
  const SA = create(cap, { dongs, toLL, nationsim: true, feed: () => A }), SB = create(cap, { dongs, toLL, nationsim: true, feed: () => B });
  const row = q => [q.npc.uuid, q.npc.displayName, q.npc.age, q.npc.sex, q.npc.occupation, q.npc.family_type, q.npc.sim.home, q.npc.sim.work, q.npc.persona].join('|');
  pin = best.T;
  const sample = both.slice(0, 200);
  for (const id of sample) assert.equal(row(SA.nsAgent(id)), row(SB.nsAgent(id)), `identity of agent ${id}`);
  const one = SA.nsAgent(sample[0]);
  pin = null;

  // identity facts equal what the server population holds (rebuilt from the same seed): home and work within the
  // 10 m quantisation, age band and archetype exact
  const py = `import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(root, 'research'))})
from nationsim import population, regions
w, h = ${SYN.split('x')[0]}, ${SYN.split('x')[1]}
p = population.build(regions.synthetic(w, h), ${AGENTS}, ${SEED})
ids = json.loads(sys.stdin.read())
print(json.dumps({i: [float(p.home_x[i]), float(p.home_z[i]), float(p.work_x[i]), float(p.work_z[i]), int(p.age[i]), int(p.arch[i])] for i in ids}))`;
  const truth = JSON.parse(execFileSync(PY, ['-c', py], { input: JSON.stringify(sample), env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }).toString());
  let maxE = 0;
  for (const id of sample) {
    const g = ma.get(id), [hx, hz, wx, wz, age, arch] = truth[id];
    maxE = Math.max(maxE, Math.abs(g.hx - hx), Math.abs(g.hz - hz), Math.abs(g.wx - wx), Math.abs(g.wz - wz));
    assert.equal(g.age, age, `age band ${id}`); assert.equal(g.archetype, arch, `archetype ${id}`);
  }
  assert.ok(maxE <= 5.0001, `home and work equal the server population within 5 m (max ${maxE.toFixed(2)} m)`);

  A.stop(); B.stop(); A = B = null;
  for (const p of [rel.p, srv.p]) { p.kill('SIGTERM'); await new Promise(r => (p.exitCode !== null ? r() : p.on('exit', r))); }
  assert.equal(rel.p.exitCode, 0); assert.equal(srv.p.exitCode, 0);
  console.log(`ok: two players via one relay, shared tile ${hot[0][0]}: ${ma.size} agents, same ids and positions at the same game time, `
    + `${sample.length} identities equal on both clients and to the server population (max ${maxE.toFixed(1)} m); e.g. ${one.npc.persona} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
} finally {
  A?.stop(); B?.stop(); killAll();
}
