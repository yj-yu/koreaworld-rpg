// Path block (tiles.py header flag bit4, roadpath.py): JS decoder and positionAt against the Python fixture, old
// readers still read the same records, the feed's segmentsNear follows the waypoints, npc-sim carries the route.
// Run: node research/nationsim/client/test-path.mjs   (fixture: python research/nationsim/tests/fixture_path.py)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTile, positionAt, start } from './nationsim-feed.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const pathBuf = ab(fs.readFileSync(path.join(here, 'fixture-tile-path.bin')));
const identBuf = ab(fs.readFileSync(path.join(here, 'fixture-tile-ident.bin')));
const exp = JSON.parse(fs.readFileSync(path.join(here, 'fixture-path-expected.json'), 'utf8'));
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

// 1. decoder: waypoints and positions equal Python; every other field equal to the tile without the block
const T = decodeTile(pathBuf), I = decodeTile(identBuf);
assert.equal(T.flags, exp.flags); assert.equal(T.flags & 16, 16); assert.equal(I.flags & 16, 0);
assert.equal(T.recs.length, exp.recs.length);
let withPath = 0;
T.recs.forEach((r, i) => {
  const e = exp.recs[i], o = I.recs[i];
  for (const k of ['id', 'act', 'arch', 'dest', 'flags', 'fx', 'fz', 'tx', 'tz', 't0', 't1', 'hx', 'hz', 'wx', 'wz', 'age']) assert.equal(r[k], o[k], `rec ${i} ${k}`);
  if (e.path === null) assert.equal(r.path, undefined, `rec ${i} no path`);
  else {
    withPath++;
    assert.equal(r.path.length, e.path.length + 3, `rec ${i} path length (+ 'to')`);
    e.path.forEach((v, k) => near(r.path[k], v, 1e-9, `rec ${i} path ${k}`));
    assert.deepEqual(r.path.slice(-3), [r.tx, r.tz, 1], 'path ends at to');
  }
  exp.query_ms.forEach((q, k) => {
    const [x, z] = positionAt(r, q);
    near(x, e.pos[k][0], 1e-6, `rec ${i} x at ${q}`); near(z, e.pos[k][1], 1e-6, `rec ${i} z at ${q}`);
  });
});
assert.equal(withPath, 2);
// the L shaped route: at the corner's g the agent is at the corner, never on the straight line through the block
const r0 = T.recs[0], at = f => positionAt(r0, r0.t0 + f * (r0.t1 - r0.t0));
near(at(r0.path[5])[0], r0.path[3], 1e-6, 'corner x'); near(at(r0.path[5])[1], r0.path[4], 1e-6, 'corner z');
assert.deepEqual(at(1), [r0.tx, r0.tz]); assert.deepEqual(at(5), [r0.tx, r0.tz]); assert.deepEqual(at(-1), [r0.path[0], r0.path[1]]);

// 2. old readers: header and records are byte for byte the tile without the block (only flag bit4 differs), so a
// reader that knows neither block (v1) or only the identity block decodes the same records
const a = new Uint8Array(pathBuf), b = new Uint8Array(identBuf);
assert.equal(a[5], b[5] | 16);
assert.deepEqual(a.subarray(0, 5), b.subarray(0, 5)); assert.deepEqual(a.subarray(6, b.length), b.subarray(6));
const old = a.slice(); old[5] &= ~16; // what a reader that ignores bit4 sees
assert.deepEqual(decodeTile(old.buffer).recs, I.recs);

// 3. feed: segmentsNear positions follow the waypoints, seg.path is passed through, agent(id) too
const hour = 10, utcAt = s => ((hour * 3600 + s) * 1000) * 25 / 1000;
let nowS = 30;
globalThis.fetch = async (u) => (String(u).endsWith(`nsim_${T.tx}_${T.tz}_${hour}.bin`) ? { ok: true, arrayBuffer: async () => pathBuf } : { ok: false });
const c = [T.tx * 1000 + 500, T.tz * 1000 + 500];
const H = start({ staticBase: 'https://cdn.example/nsim', getPlayerXZ: () => c, nowMs: () => utcAt(nowS) });
for (let i = 0; i < 50 && H.busy(); i++) await new Promise(r => setTimeout(r, 5));
const s7 = H.segmentsNear(c[0], c[1], 3000).find(s => s.id === 7), p7 = positionAt(r0, (hour * 3600 + nowS) * 1000);
assert.ok(s7, 'agent 7 near'); assert.deepEqual(s7.path, r0.path, 'segment carries the path');
near(s7.x, p7[0], 1e-6, 'feed x'); near(s7.z, p7[1], 1e-6, 'feed z');
assert.equal(s7.z, r0.path[1], 'on the first street (z constant) at 30 s');
const a7 = H.agent(7); near(a7.x, p7[0], 1e-6, 'agent x');
H.stop();

// 4. npc-sim (flag on): a feed agent with a path gets sim.at and sim.route; without a path nothing changes
let search = '?nationsim=1', feedHandle = null;
globalThis.location = { get search() { return search; } };
globalThis.localStorage = { getItem: () => null };
globalThis.fetch = async () => { throw new Error('offline'); };
globalThis.__game = { get nationsim() { return feedHandle; } };
const { create } = await import('../../../public/npc/npc-sim.js');
const rd = p => fs.readFileSync(path.join(root, p));
const cap = ab(rd('public/data/citizens/capacity.bin')), dongs = JSON.parse(rd('public/data/seoul-dongs.json'));
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const g = { id: 7, activity: 'transit', archetype: 3, x: s7.x, z: s7.z, hx: -3200, hz: 2100, wx: 4400, wz: 7600, age: 7 };
for (const withP of [true, false]) {
  const gg = withP ? { ...g, path: r0.path } : g;
  feedHandle = { segmentsNear: () => [gg], clock: () => ({ hour: 10, weekend: false }), busy: () => false, agent: id => (id === 7 ? gg : null) };
  const q = create(cap, { dongs, toLL }).nsAgent(7);
  if (withP) { assert.deepEqual(q.npc.sim.at, [g.x, g.z]); assert.equal(q.npc.sim.route, r0.path); } else assert.ok(!('route' in q.npc.sim) && !('at' in q.npc.sim));
}
console.log(`ok: ${T.recs.length} records, ${withPath} with waypoints decoded and walked like Python; old readers see the same records; feed and npc-sim follow the path`);
