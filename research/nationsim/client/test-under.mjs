// Underground block (tiles.py header flag bit5, roadpath.py subway trips): JS decoder and underAt against the
// Python fixture, readers that stop after the path block see the same records and waypoints, the feed marks
// agents in the subway (seg.under), npc-sim leaves them out of the crowd.
// Run: node research/nationsim/client/test-under.mjs   (fixture: python research/nationsim/tests/fixture_under.py)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTile, positionAt, underAt, start } from './nationsim-feed.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const buf = ab(fs.readFileSync(path.join(here, 'fixture-tile-under.bin')));
const plainBuf = ab(fs.readFileSync(path.join(here, 'fixture-tile-path.bin')));
const exp = JSON.parse(fs.readFileSync(path.join(here, 'fixture-under-expected.json'), 'utf8'));
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

// 1. decoder: waypoints, flags, positions and underAt equal Python
const T = decodeTile(buf), P = decodeTile(plainBuf);
assert.equal(T.flags, exp.flags); assert.equal(T.flags & 48, 48); assert.equal(P.flags & 32, 0);
let under = 0;
T.recs.forEach((r, i) => {
  const e = exp.recs[i];
  if (e.path === null) assert.equal(r.path, undefined);
  else e.path.forEach((v, k) => near(r.path[k], v, 1e-9, `rec ${i} path ${k}`));
  assert.deepEqual(r.ug ?? null, e.ug, `rec ${i} ug`);
  exp.query_ms.forEach((q, k) => {
    const [x, z] = positionAt(r, q);
    near(x, e.pos[k][0], 1e-6, `rec ${i} x`); near(z, e.pos[k][1], 1e-6, `rec ${i} z`);
    assert.equal(underAt(r, q), e.under[k], `rec ${i} under at ${q}`);
    under += e.under[k];
  });
});
assert.ok(under >= 10, 'some queries underground');

// 2. old readers: everything up to the end of the path block is the tile without the underground block (flag bit5
// aside); a path reader that ignores bit5 decodes the same records and waypoints
const a = new Uint8Array(buf), b = new Uint8Array(plainBuf);
assert.equal(a[5], b[5] | 32); assert.deepEqual(a.subarray(6, b.length), b.subarray(6)); assert.ok(a.length > b.length);
const old = a.slice(); old[5] &= ~32;
const O = decodeTile(old.buffer);
assert.deepEqual(O.recs, P.recs);
assert.deepEqual(T.recs.map(r => { const { ug, ...rest } = r; return rest; }), P.recs);

// 3. feed: seg.under while in the subway, no under field for records without the block
const hour = 10, utcAt = s => ((hour * 3600 + s) * 1000) * 25 / 1000;
let nowS = 60;
globalThis.fetch = async (u) => (String(u).endsWith(`nsim_${T.tx}_${T.tz}_${hour}.bin`) ? { ok: true, arrayBuffer: async () => buf } : { ok: false });
const c = [T.tx * 1000 + 500, T.tz * 1000 + 500];
const H = start({ staticBase: 'https://cdn.example/nsim', getPlayerXZ: () => c, nowMs: () => utcAt(nowS) });
for (let i = 0; i < 50 && H.busy(); i++) await new Promise(r => setTimeout(r, 5));
let segs = H.segmentsNear(c[0], c[1], 5000);
assert.equal(segs.find(s => s.id === 7).under, true, 'agent 7 in the subway at 60 s');
assert.ok(!('under' in segs.find(s => s.id === 123456)), 'no path, no under field');
nowS = 20; segs = H.segmentsNear(c[0], c[1], 5000);
assert.equal(segs.find(s => s.id === 7).under, false, 'agent 7 still walking at 20 s');
assert.equal(H.agent(7).under, false);
H.stop();

// 4. npc-sim (flag on): agents in the subway are not placed in the crowd
let search = '?nationsim=1', feedHandle = null;
globalThis.location = { get search() { return search; } };
globalThis.localStorage = { getItem: () => null };
globalThis.fetch = async () => { throw new Error('offline'); };
globalThis.__game = { get nationsim() { return feedHandle; } };
const { create } = await import('../../../public/npc/npc-sim.js');
const rd = p => fs.readFileSync(path.join(root, p));
const cap = ab(rd('public/data/citizens/capacity.bin')), dongs = JSON.parse(rd('public/data/seoul-dongs.json'));
const pool = JSON.parse(rd('public/data/npc/seoul-citizens.json')).citizens.slice(0, 30);
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const tiles = [[-2, 1]];
const mk = (id, u) => ({ id, activity: 'transit', archetype: 3, x: -2 * 500 + 100 + id, z: 600, ...(u === undefined ? {} : { under: u }) });
const all = [mk(1, true), mk(2, false), mk(3), mk(4, true)];
feedHandle = { segmentsNear: () => all, clock: () => ({ hour: 8.5, weekend: false }), busy: () => false };
const S = create(cap, { dongs, toLL }); S.prep(tiles, 8.5, false);
const ids = new Set(); for (let s = 0; s < 8; s++) { const q = S.who(-2, 1, s, 8.5, false, pool); if (q) ids.add(q.npc.sim.agent); }
assert.deepEqual([...ids].sort(), [2, 3], 'underground agents left out of the crowd');
console.log(`ok: ${T.recs.length} records, underground flags and underAt decoded like Python; old path readers unchanged; feed and npc-sim skip agents in the subway`);
