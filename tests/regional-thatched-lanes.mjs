// Earth lanes of the two thatched villages (Naganeupseong, Seongeup): node tests/regional-thatched-lanes.mjs
//  1. inside the korea-atlas.json cfg.hanok circles of kind 3 every lane narrower than 6 m is class 6 with RFLAG_BUSLANE (bare earth for the
//     worker), the 6.5 m through road of Seongeup stays class 3, and no lane beyond the circles carries the mark on class 6
//  2. the circle with a fifth value 1 (houses north of the Seongeup wall, asphalt lots in the satellite picture) keeps its paved roads
//  3. src/chunk-worker.js draws a marked lane as a soft-edged trail in the light earth colour, never as a paved footway
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { CHUNK_SIZE, RFLAG_BUSLANE, ROOF_PALETTE, decodeChunk } from '../src/chunk-format.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const PUB = path.join(import.meta.dirname, '../public');
const manifest = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8')), O = manifest.origin;
const ATLAS = JSON.parse(fs.readFileSync(path.join(PUB, 'data/korea-atlas.json'), 'utf8'));
const circles = ATLAS.cfg.hanok.filter(c => c[3] === 3).map(([la, lo, r, , paved]) => ({ x: (lo - O.lon) * O.kx, z: (O.lat - la) * O.kz, r, paved }));
// Kind 3 also marks single thatched houses (r 15 m), which have no lanes of their own.
const villages = circles.filter(c => c.r > 100);
assert.equal(villages.filter(c => !c.paved).length, 2);
assert.equal(villages.filter(c => c.paved).length, 1);
globalThis.fetch = async url => {
  const m = String(url).match(/(korea-overview\.bin|korea-atlas\.json|korea\/.*)$/), f = m && path.join(PUB, m[1].startsWith('korea/') ? m[1] : 'data/' + m[1]);
  if (!f || !fs.existsSync(f)) return { ok: false, status: 404 };
  const b = fs.readFileSync(f);
  return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), json: async () => JSON.parse(b) };
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
await kr.readyP;
const inside = (c, x, z) => Math.hypot(x - c.x, z - c.z) < c.r;
for (const c of villages) {
  let earth = 0, paved = 0, through = 0;
  for (let tx = Math.floor((c.x - c.r) / CHUNK_SIZE); tx <= Math.floor((c.x + c.r) / CHUNK_SIZE); tx++) for (let tz = Math.floor((c.z - c.r) / CHUNK_SIZE); tz <= Math.floor((c.z + c.r) / CHUNK_SIZE); tz++) {
    for (const r of decodeChunk((await kr.buildChunk(tx, tz)).raw).roads) {
      const P = r.pts, marked = r.c === 6 && !!(r.flags & RFLAG_BUSLANE);
      let len = 0, near = false;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const x = (P[i] + P[i + 2]) / 2, z = (P[i + 1] + P[i + 3]) / 2;
        near ||= circles.some(q => !q.paved && Math.hypot(x - q.x, z - q.z) < q.r + 1);
        if (inside(c, x, z)) len += Math.hypot(P[i + 2] - P[i], P[i + 3] - P[i + 1]);
      }
      if (marked) { earth += len; assert.ok(near, 'an earth lane touches an earth village'); }
      else if (r.c >= 3 && r.c <= 6) { if (r.w >= 6) through += len; else paved += len; }
    }
  }
  if (c.paved) assert.ok(earth < 250 && paved + through > 600, `paved quarter: earth ${earth | 0} m, paved ${paved + through | 0} m`);
  else assert.ok(earth > 2000 && paved < .03 * earth, `village: earth ${earth | 0} m, paved lanes left ${paved | 0} m`);
}
const W = fs.readFileSync(path.join(import.meta.dirname, '../src/chunk-worker.js'), 'utf8');
assert.match(W, /c == 6 && r\.u \? w \/ 50 : 0;/);
assert.match(W, /lin\(c == 6 && rCode \? \[/);
assert.match(W, /c == 6 && !rCode && w >= 4\) ribbon/);
// a village chunk builds in the real worker with the served tables
let last = null, ready; const up = new Promise(r => ready = r);
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') ready(); } };
const v = villages[0], raw = (await kr.buildChunk(Math.floor(v.x / CHUNK_SIZE), Math.floor(v.z / CHUNK_SIZE))).raw;
await import('../src/chunk-worker.js');
self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: JSON.parse(fs.readFileSync(path.join(PUB, 'data/worker-tables.json'), 'utf8')), roofPalette: ROOF_PALETTE } });
await up; last = null;
self.onmessage({ data: { type: 'build', lod: 'near', buffer: raw } });
assert.equal(last?.type, 'built', JSON.stringify(last)?.slice(0, 200));
console.log('[PASS] regional-thatched-lanes: earth lanes in Naganeupseong and Seongeup, paved quarter kept');
