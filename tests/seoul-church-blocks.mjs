// Seoul church fronts (public/props/church-blocks.js placeSeoulSteps): real chunks built by the chunk worker.
//   One front per church, on the outside of a mapped church, its porch clear of roads and buildings, a bounded number of boxes,
//   and the table of roof crosses the same as the baked rows.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';

const CHUNKS = (process.env.CHUNKS || '-14_2,-12_1,-9_1,-11_0,-6_1,-9_-2').split(',').map(k => k.split('_').map(Number));
const origFetch = globalThis.fetch;
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const [tx, tz] of CHUNKS) {
    const b = fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`);
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } });
    assert.equal(last?.type, 'built');
    built.push({ tx, tz, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js'), rp = await import('../src/rooftop-props.js');
const { make } = await import('../public/props/church-blocks.js');
const CB = make({ ...sp, THREE, rnd: rp.rnd, insideWithMargin: rp.insideWithMargin }), H = () => 0;
const slot = JSON.parse(fs.readFileSync('public/chunks/bake-meta.json', 'utf8')).names.indexOf('church-cross');
const baked = JSON.parse(fs.readFileSync('public/chunks/bake.json', 'utf8')).filter(r => r[0] === slot);
assert.equal(CB.crosses.length, baked.length, 'run scripts/bake-seoul-churches.mjs');
baked.forEach((r, i) => { const c = CB.crosses[i]; assert.ok(Math.hypot(c.x - r[1], c.y - r[2], c.z - r[3]) < .1 && Math.abs(c.s - (r[5] ?? 1)) < .01, 'cross table is current'); });
let fronts = 0, porches = 0, towers = 0, most = 0;
for (const c of built) {
  const cc = new ChunkCollider(); cc.setChunk(`${c.tx},${c.tz}`, c.coll);
  const bl = c.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b)), bAt = sp.gridIndex(bl, b => [b.x0 - .4, b.z0 - .4, b.x1 + .4, b.z1 + .4]);
  const rd = sp.run(sp.roadIndex(c.roadSegs, 9, undefined, .3)), ctx = { ...c, H, rd, bAt }, all = sp.run(CB.placeSeoulSteps(ctx)), used = new Set();
  assert.deepEqual(sp.run(CB.placeSeoulSteps(ctx)), all, 'deterministic');
  for (const w of all) {
    for (const q of w.church) assert.ok(q.s.every(v => v > 0) && q.s.concat(q.x, q.y, q.z).every(Number.isFinite));
    if (!w.top) continue; // a civic spire: its cross only
    const own = bl.find(b => b.k === 5 && sp.pip(w.x - w.nx * .3, w.z - w.nz * .3, b.pts));
    assert.ok(own && !sp.pip(w.x + w.nx * .3, w.z + w.nz * .3, own.pts), 'on the outside of a church');
    assert.ok(!used.has(own), 'one front'); used.add(own);
    assert.ok(CB.crosses.some(q => sp.pip(q.x, q.z, own.pts)), 'a mapped church');
    for (const q of w.church) {
      const d = (q.x - w.x) * w.nx + (q.z - w.z) * w.nz, u = Math.abs((q.x - w.x) * w.nz - (q.z - w.z) * w.nx);
      assert.ok(d + q.s[2] / 2 > (w.tower ? -1 : 0) && d + q.s[2] / 2 < 3.4, 'stands before the wall');
      assert.ok(u < w.l / 2 + .1 && (q.roll || u + q.s[0] / 2 < w.l / 2 + .12), 'inside the wall');
    }
    if (process.env.DUMP) console.log([w.x, w.z, w.l, w.top, w.nx, w.nz].map(v => +v.toFixed(2)).join(' '), w.clear, w.tower, w.church.length, w.col.join());
    fronts++; porches += w.clear; towers += w.tower; most = Math.max(most, w.church.length);
  }
}
assert.ok(fronts >= 4, `fronts ${fronts}`);
assert.ok(porches >= 1, `porches ${porches}`);
assert.ok(most <= 190, `boxes on one front ${most}`);
console.log(`Seoul church blocks: fronts ${fronts}, porches ${porches}, towers ${towers}, at most ${most} boxes on a front, ${CB.crosses.length} roof crosses. ALL PASS`);
