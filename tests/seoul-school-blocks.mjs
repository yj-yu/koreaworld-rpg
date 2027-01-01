// Seoul school buildings (public/props/school-blocks.js placeSeoulSteps): two real chunks in Mapo, built by the chunk worker.
//   One entrance side per building, paint clear of the glass, columns and porch on the outside, the porch clear of roads and buildings,
//   a bounded number of boxes, and nothing at all without a school yard near by.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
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
  for (const [tx, tz] of [[-12, -1], [-11, 0]]) {
    const b = fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`);
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } });
    assert.equal(last?.type, 'built');
    built.push({ tx, tz, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js'), rp = await import('../src/rooftop-props.js');
const { make } = await import('../public/props/school-blocks.js');
const SY = make({ ...sp, THREE, rnd: rp.rnd });
const H = () => 0;
let doors = 0, most = 0;
for (const c of built) {
  const cc = new ChunkCollider(); cc.setChunk(`${c.tx},${c.tz}`, c.coll);
  const bl = c.coll.filter(b => sp.isBldg(b)).flatMap(b => cc.quads(b)), bAt = sp.gridIndex(bl, b => [b.x0 - .4, b.z0 - .4, b.x1 + .4, b.z1 + .4]);
  const rd = sp.run(sp.roadIndex(c.roadSegs, 9, undefined, .3)), ctx = { ...c, H, rd, bAt };
  const all = sp.run(SY.placeSeoulSteps(ctx, manifest.playgrounds));
  assert.ok(all.length, 'school walls found');
  assert.deepEqual(sp.run(SY.placeSeoulSteps(ctx, manifest.playgrounds)), all, 'deterministic');
  assert.equal(sp.run(SY.placeSeoulSteps(ctx, {})).length, 0, 'no yard, no school');
  for (const w of all) {
    const own = bl.find(b => b.k === 4 && sp.pip(w.x - w.nx * .3, w.z - w.nz * .3, b.pts));
    assert.ok(own && !sp.pip(w.x + w.nx * .3, w.z + w.nz * .3, own.pts), 'on the outside of a school building');
    const rows = Math.max(1, Math.round((own.top - .9) / 3.6)), fh = (own.top - .9) / rows;
    for (const q of w.school) {
      assert.ok(q.s.every(v => v > 0) && q.s.concat(q.x, q.y, q.z).every(Number.isFinite));
      const d = (q.x - w.x) * w.nx + (q.z - w.z) * w.nz, u = Math.abs((q.x - w.x) * w.nz - (q.z - w.z) * w.nx);
      assert.ok(d + q.s[2] / 2 > .05 && d - q.s[2] / 2 > -.2 && d + q.s[2] / 2 < 3.8, 'stands before the wall');
      assert.ok(u + q.s[0] / 2 < w.l / 2 + .01, 'inside the wall');
      if (q.s[0] > 8 && q.s[2] < .15) for (let r = 0; r < rows; r++) assert.ok(q.y - q.s[1] / 2 >= (r + .9) * fh - 1e-6 || q.y + q.s[1] / 2 <= (r + .16) * fh + 1e-6, 'paint leaves the glass free');
    }
    if (w.front && w.door !== null) {
      doors++;
      const ax = w.x + w.nz * w.door, az = w.z - w.nx * w.door;
      for (const e of [-3.7, 0, 3.7]) for (const d of [.7, 2.4, 4.5]) {
        const x = ax + w.nz * e + w.nx * d, z = az - w.nx * e + w.nz * d;
        assert.ok(!rd(x, z, .2, 7) && !bAt(x, z).some(b => sp.pip(x, z, b.pts)), 'porch clear');
      }
    }
    most = Math.max(most, w.school.length);
  }
  if (process.env.DUMP) console.log(all.map(w => [w.x | 0, w.z | 0, w.l | 0, w.nx.toFixed(2), w.nz.toFixed(2), w.front, w.door, w.school.length].join(' ')).join('\n'));
}
assert.ok(doors >= 2, `entrances ${doors}`);
assert.ok(most <= 140, `boxes on one wall ${most}`);
console.log(`Seoul school blocks: entrances ${doors}, at most ${most} boxes on a wall. ALL PASS`);
