// A fast flight: tiles are prepared in small slices, and a tower keeps its glass when its tile turns from the distant level to the near one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { CHUNK_SIZE, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { finish } from '../public/lib/tile-ready.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { initTerrainOverview, resumeCommit, roadCells } from '../src/streamer.js';
import { Group, MeshBasicMaterial, Object3D, Scene } from 'three';
import { createShellPool } from '../src/shell-pool.js';
import { facadeGrid } from '../src/facade-grid.js';

const read = file => new Uint8Array(fs.readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
const { grid, terrain, mapRoads } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const ov = read(terrain.overview);
initTerrainOverview(grid, ov);
let msg;
globalThis.self = { postMessage: r => { msg = r; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
const first = {
  type:'init', grid, overview:decodeTerrainOverview(ov), hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:read('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js', import.meta.url).href
};
await self.onmessage({ data: { ...first } });
assert.equal(msg.type, 'ready');

// Slices go on until the deadline. A late finish waits for the next frame, once, and the tile is not prepared again.
{
  let t = 0, made = 0;
  const now = () => t;
  const job = n => ({ prep: (function* () { for (let i = 0; i < n; i++) { made++; t += .1; yield; } return 'tile'; })() });
  const it = job(8);
  it.late = .18;
  assert.equal(resumeCommit(it, 1.17, now).done, false, 'finished after the late point');
  assert.equal(made, 8, 'a frame spends its whole share on slices');
  t = 16; it.late = 16.18;
  assert.deepEqual(resumeCommit(it, 17.17, now), { done: true, value: 'tile' });
  assert.equal(made, 8);
  const long = job(100);
  t = 0; long.late = .18; made = 0;
  assert.equal(resumeCommit(long, 1.17, now).done, false);
  assert.ok(made >= 11 && made <= 13, 'stops at the deadline: ' + made);
  const small = job(1);
  t = 0; small.late = .18;
  assert.equal(resumeCommit(small, 1.17, now).value, 'tile', 'an early finish is shown at once');
  assert.equal(resumeCommit(job(50), Infinity, now).value, 'tile', 'no deadline, no waiting');
}

// Gangnam Station has glass towers. Both levels must paint them with the glass material: as plain walls they were grey from afar
// and turned blue green all at once.
const [tx, tz] = [8, 15], glass = {};
for (const lod of ['near', 'mid']) {
  self.onmessage({ data: { type:'build', id:1, key: tx + ',' + tz, lod, buffer: read(`chunks/c_${tx}_${tz}.bin`),
    demBuf: read(`chunks/height_${Math.floor(tx / 2)}_${Math.floor(tz / 2)}.bin`) } });
  assert.equal(msg.type, 'built');
  const g = msg.glass, tones = new Set();
  assert.ok(g, lod + ' tile without glass');
  for (let i = 0; i < g.col.length; i += 3) tones.add([g.col[i], g.col[i + 1], g.col[i + 2]].map(v => Math.round(v * 20)).join());
  glass[lod] = tones;
}
const same = [...glass.near].filter(c => glass.mid.has(c)).length;
console.log('[info] glass tones near', glass.near.size, 'mid', glass.mid.size, 'shared', same);
assert.ok(same > glass.near.size / 2, 'the same towers at both levels');

// The builder finishes a tile for the shared buffers, with the very numbers the page would work out in its own frames.
{
  const file = f => read('chunks/' + f), box = JSON.stringify, floats = a => a && [...new Uint32Array(a.buffer, a.byteOffset, a.byteLength / 4)];
  const ask = { type:'build', id:1, key: tx + ',' + tz, lod:'near' };
  const files = () => ({ buffer: file(`c_${tx}_${tz}.bin`), demBuf: file(`height_${Math.floor(tx / 2)}_${Math.floor(tz / 2)}.bin`) });
  await self.onmessage({ data:{ ...ask, ...files() } });
  const plain = msg;
  assert.ok(!plain.wall.cut && !plain.wall.packed && !plain.facadeGrid, 'other readers of the builder get what they always got');
  assert.ok(!('roadCells' in plain) && !('bounds' in plain));
  await self.onmessage({ data:{ ...first, ready:1 } });
  await self.onmessage({ data:{ ...ask, ...files() } });
  const done = msg, scene = new Scene();
  const settle = g => { let s; do s = g.next(); while (!s.done); return s.value; };
  const { coll, bounds, roadCells: cells } = structuredClone({ coll: done.coll, bounds: done.bounds, roadCells: done.roadCells });
  assert.deepEqual(cells, settle(roadCells(tx, tz, plain.roadSegs, true)));
  assert.equal(bounds.n, coll.length);
  assert.equal(bounds.f, coll[0], 'the bounds still refer to the delivered list after postMessage');
  assert.equal(bounds.l, coll.at(-1));
  for (const [axis, reduce] of [['x0', Math.min], ['z0', Math.min], ['x1', Math.max], ['z1', Math.max]])
    assert.equal(bounds[axis], reduce(...plain.coll.map(b => b[axis])));
  assert.deepEqual(done.facadeGrid, settle(facadeGrid([plain.wall, plain.det, plain.glass, plain.shop], true)));
  let cut = 0;
  for (const k of ['wall', 'det', 'glass', 'shop', 'road']) {
    if (!plain[k]) { assert.ok(!done[k]); continue; }
    for (const a of ['pos', 'norm', 'col', 'uv', 'idx']) assert.equal(box(floats(done[k][a])), box(floats(plain[k][a])), k + ' ' + a);
    const [a, b] = [plain[k], done[k]].map(p => settle(createShellPool(new Group(), scene).prepare(k, new MeshBasicMaterial(), true, true, p, new Object3D(), true)));
    assert.equal(box(floats(b.runs)), box(floats(a.runs)), k + ' runs');
    assert.deepEqual(b.q.map(j => floats(j[2]).length), a.q.map(j => floats(j[2]).length));
    a.q.forEach((j, i) => assert.equal(box(floats(b.q[i][2])), box(floats(j[2])), k + ' stream ' + i));
    if (b.runs) cut++;
  }
  assert.ok(cut >= 3, 'large packs are cut: ' + cut);
}
// A ready but empty road index must be distinguishable from an older builder's raw tile.
{
  const build = (x, size = CHUNK_SIZE, lod = 'near') => {
    const tile = { tx: -1, tz: 0, lod, coll: Array(47).fill({}), roadSegs: [{ c: 1, w: 4, pts: [[x, 65], [-497, 65]] }] };
    finish(tile, [], size);
    return structuredClone(tile);
  };
  const remote = build(-563);
  assert.deepEqual(remote.roadCells, new Set([-29 * 131072 + 3, -28 * 131072 + 3]));
  assert.equal(remote.bounds, undefined);
  assert.equal(build(-450).roadCells, null);
  assert.equal(build(-563, null).roadCells, undefined);
  assert.equal(build(-563, CHUNK_SIZE, 'mid').roadCells, undefined);
}
console.log('[PASS] flight-streaming');
