// Checks the JS decoder against the Python fixture. Run: node research/nationsim/client/test-decode.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import { decodeTile, positionAt, gameMsFromUtc, start } from './nationsim-feed.js';

const here = dirname(fileURLToPath(import.meta.url));
const raw = readFileSync(join(here, 'fixture-tile.bin'));
const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const exp = JSON.parse(readFileSync(join(here, 'fixture-expected.json'), 'utf8'));
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

const t = decodeTile(buf);
assert.equal(t.tx, exp.tx); assert.equal(t.tz, exp.tz); assert.equal(t.flags, exp.flags);
assert.equal(t.snapMs, exp.snap_ms); assert.deepEqual(t.density, exp.density);
near(t.agentScale, exp.agent_scale, 1e-4, 'agentScale');
assert.equal(t.recs.length, exp.recs.length);
t.recs.forEach((r, i) => {
  const e = exp.recs[i];
  for (const k of ['id', 'act', 'arch', 'dest', 'flags']) assert.equal(r[k], e[k], `rec ${i} ${k}`);
  for (const k of ['fx', 'fz', 'tx', 'tz']) near(r[k], e[k], 1e-6, `rec ${i} ${k}`);
  for (const k of ['t0', 't1']) assert.equal(r[k], e[k], `rec ${i} ${k}`);
  const [px, pz] = positionAt(r, exp.query_ms);
  near(px, e.px, 1e-6, `rec ${i} px`); near(pz, e.pz, 1e-6, `rec ${i} pz`);
});
assert.throws(() => decodeTile(new ArrayBuffer(56)));
assert.equal(gameMsFromUtc(90000), 3.6e6); // 90 real seconds = one game hour

// start(): static fallback (no wsUrl), fetch mocked, never throws
const utcNow = exp.query_ms * 25 / 1000; // real ms that maps to the fixture query time
const urls = [];
globalThis.fetch = async (url) => {
  urls.push(url);
  return url.endsWith(`nsim_${exp.tx}_${exp.tz}_${exp.hour}.bin`) ? { ok: true, arrayBuffer: async () => buf } : { ok: false };
};
const center = [exp.tx * 1000 + 500, exp.tz * 1000 + 500];
const h = start({ staticBase: 'https://cdn.example/nsim', getPlayerXZ: () => center, nowMs: () => utcNow });
await new Promise(r => setTimeout(r, 20));
assert.equal(urls.length, 9);
const segs = h.segmentsNear(center[0], center[1], 2000);
assert.equal(segs.length, exp.recs.filter(e => Math.hypot(e.px - center[0], e.pz - center[1]) <= 2000).length);
assert.ok(segs.every(s => typeof s.id === 'number' && typeof s.activity === 'string'));
h.stop();
const bad = start({ getPlayerXZ: () => { throw new Error('boom'); } });
assert.deepEqual(bad.segmentsNear(0, 0, 10), []);
bad.stop();
console.log(`ok: ${t.recs.length} records decoded, positions match Python, start() static fallback works`);
