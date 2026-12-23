// A fast flight: tiles are prepared in small slices, and a tower keeps its glass when its tile turns from the distant level to the near one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { getWorkerBridges } from '../src/han-geo.js';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { initTerrainOverview, resumeCommit } from '../src/streamer.js';

const read = file => new Uint8Array(fs.readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
const { grid, terrain, mapRoads } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const ov = read(terrain.overview);
initTerrainOverview(grid, ov);
let msg;
globalThis.self = { postMessage: r => { msg = r; } };
globalThis.postMessage = self.postMessage;
await import('../src/chunk-worker.js');
await self.onmessage({data:{
  type:'init', grid, overview:decodeTerrainOverview(ov), hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:read('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js', import.meta.url).href
}});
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
console.log('[PASS] flight-streaming');
