// Wide pedestrian ways (class 6) are paved like a sidewalk but carry no kerb line and no tactile strip:
// road.1.1.glsl paints those by the distance from the kerb (the first texture coordinate), so the ways must start beyond them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

const shader = fs.readFileSync('data/shaders/streamer-shaders/road.1.1.glsl', 'utf8');
const strip = shader.match(/abs\(cw-([\d.]+)\)<([\d.]+)\+ax/);
assert.ok(strip, 'the shader paints a tactile strip');
const beyond = +strip[1] + +strip[2];

const read = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
let last;
globalThis.self = { postMessage(v) { last = v; } };
await import('../src/chunk-worker.js');
const { grid } = JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
await self.onmessage({ data: { type: 'init', grid, tables: WORKER_TABLES } });
let checked = 0;
for (const id of ['13_-9', '14_-9']) { // the park round the royal tomb Uireung
  const ways = decodeChunk(read(`public/chunks/c_${id}.bin`)).roads.filter(r => r.c === 6 && r.w >= 4);
  assert.ok(ways.length, `${id} has pedestrian ways`);
  await self.onmessage({ data: { type: 'build', lod: 'near', buffer: read(`public/chunks/c_${id}.bin`) } });
  assert.equal(last.type, 'built', last.message);
  const { pos, uv, detail } = last.road, scale = uv instanceof Float32Array ? 1 : NaN;
  for (const { pts, w } of ways) for (let e = 0; e < 2; e++) {
    const at = e ? pts.length - 2 : 0, x = pts[at], z = pts[at + 1];
    for (let i = 0; i < detail.length; i++) {
      if (Math.round(detail[i]) !== 1 || Math.abs(Math.hypot(pos[3 * i] - x, pos[3 * i + 2] - z) - w / 2) > .02) continue;
      assert.ok(uv[2 * i] * scale > beyond, `${id}: ${uv[2 * i]} m lies on the tactile strip`);
      checked++;
    }
  }
}
assert.ok(checked >= 20, `ends found ${checked}`);
console.log(`[PASS] pedestrian ways: ${checked} edge points of the paving start beyond ${beyond} m`);
