// The two short one-way links in the junction share opposing worker pads.
// Keep the local fallback unless both outer crossings fit the rendered roads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { applyHdPaint } from '../public/traffic-ext/hd-paint.js';

let msg;
globalThis.self = { postMessage: m => { msg = m; } };
await import('../src/chunk-worker.js');
const { grid } = JSON.parse(readFileSync('public/chunks/manifest.json'));
self.onmessage({data:{type:'init',grid,tables:WORKER_TABLES}});
const buf = name => Uint8Array.from(readFileSync('public/chunks/' + name + '.bin')).buffer;
self.onmessage({data:{
  type:'build', lod:'near', buffer:buf('c_6_19'), demBuf:buf('height_3_9'), nbBufs:[buf('c_6_18')]
}});
assert.equal(msg.type, 'built', msg.message);
const originalFetch = globalThis.fetch;
globalThis.fetch = async url => new Response(readFileSync(url));
const hd = await hdChunk({tx:6,tz:19}).finally(() => { globalThis.fetch = originalFetch; });
const west = hd.crossings.filter(([x,z]) => Math.hypot(x-3078,z-9536) < 4);
const east = hd.crossings.filter(([x,z]) => Math.hypot(x-3121,z-9515) < 4);
for (const crossings of [west, east, [...west,...east]]) {
  const road = structuredClone(msg.road);
  const result = applyHdPaint(road, {crossings});
  assert.ok(result.crossings > 0);
  assert.equal(result.replaced, crossings === west || crossings === east ? 0 : 4);
}
console.log('[PASS] Seoul Arts Center retains both outer crossings without overlapping centre stripes');
