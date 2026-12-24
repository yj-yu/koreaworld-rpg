// Regional rivers and streams sit in a channel below their banks (src/korea-stream.js carveStreams, run by buildTerrain after smoothRiver).
// gpu-a shots-1214-p: Daejeon Daejeoncheon 36.32966,127.42912 / 36.32907,127.43011 drew a wide water slab at road level (the map river lowered the
// 10 m DEM by 1.1 m only and its waterway line stamp not at all; online 90 % of its water cells sat at or above the lowest bank within 30 m).
// 1. carveStreams on a synthetic grid: stream at bank level -> STREAM_DEPTH below its lowest bank within STREAM_BANK_R, level across the channel;
//    lakes, sea and land untouched; never raised; a non-bridge road over the stream turns it back to land at its height before the water pass;
//    a wide river keeps its deeper DEM bed in the middle. 2. A real offline tile (WorldCover river, Ulsan Taehwa): no river cell at bank level.
// Run: node tests/stream-channel.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const W = fileURLToPath(new URL('..', import.meta.url));
const K = await import('../src/korea-stream.js');
const { carveStreams, fillPits, STREAM_DEPTH, STREAM_BANK_R } = K;
assert.equal(STREAM_DEPTH, 3); assert.equal(STREAM_BANK_R, 30);

// 1. synthetic: n 40, 10 m cells, a stream 3 cells wide along x at rows 18..20, banks at 60 m falling 0.02 m per cell along x
const n = 40, cell = 10, N = n * n;
const mk = () => {
  const cover = new Uint8Array(N), heights = new Float32Array(N), inlandW = new Uint8Array(N), lakeYG = new Float32Array(N).fill(-1e9);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i; heights[q] = 60 - .02 * i; if (j >= 18 && j <= 20) { cover[q] = 3; inlandW[q] = 1; heights[q] -= 1.1; } }
  return { cover, heights, inlandW, lakeYG };
};
{
  const g = mk(), h0 = g.heights.slice(), before = g.heights.slice();
  const c = carveStreams(n, cell, 0, 0, g.cover, g.heights, h0, g.inlandW, g.lakeYG);
  assert.ok(c > 90, 'carved ' + c);
  for (let i = 4; i < n - 4; i++) {
    const bank = Math.min(...[17, 21].flatMap(j => [-3, -2, -1, 0, 1, 2, 3].map(a => before[j * n + i + a])));
    const w = [18, 19, 20].map(j => g.heights[j * n + i]);
    assert.ok(Math.max(...w) <= bank - STREAM_DEPTH + 1e-4, `col ${i}: water ${w} under bank ${bank} - 3`);
    assert.ok(Math.max(...w) - Math.min(...w) < .05, `col ${i}: level across the channel ${w}`);
    for (const j of [10, 17, 21, 30]) assert.equal(g.heights[j * n + i], before[j * n + i], 'land untouched');
  }
  for (let q = 0; q < N; q++) assert.ok(g.heights[q] <= before[q], 'never raised');
}
{ // lakes (own level) and sea (not inland) are not carved
  const g = mk(); for (let q = 0; q < N; q++) if (g.cover[q] === 3) g.lakeYG[q] = 59;
  const b = g.heights.slice(); assert.equal(carveStreams(n, cell, 0, 0, g.cover, g.heights, b.slice(), g.inlandW, g.lakeYG), 0); assert.deepEqual(g.heights, b);
  const s = mk(); s.inlandW.fill(0); const b2 = s.heights.slice(); assert.equal(carveStreams(n, cell, 0, 0, s.cover, s.heights, b2.slice(), s.inlandW, s.lakeYG), 0); assert.deepEqual(s.heights, b2);
}
{ // a non-bridge road across the stream at x = 200 m (half width 5 m): land again at its height before the water pass; water on either side still carved
  const g = mk(), h0 = new Float32Array(N); for (let q = 0; q < N; q++) h0[q] = 60 - .02 * (q % n);
  carveStreams(n, cell, 0, 0, g.cover, g.heights, h0, g.inlandW, g.lakeYG, [[200, 0, 200, 390, 5]]);
  for (const j of [18, 19, 20]) { const q = j * n + 20; assert.equal(g.cover[q], 0); assert.equal(g.inlandW[q], 0); assert.ok(Math.abs(g.heights[q] - h0[q]) < 1e-4); }
  for (const j of [18, 19, 20]) assert.equal(g.cover[j * n + 5], 3);
  assert.ok(g.heights[19 * n + 5] < 57.1, 'away from the road the channel is carved');
}
{ // a wide river (rows 5..34): cells near the banks are carved, the middle keeps a DEM bed that is already deeper
  const cover = new Uint8Array(N), heights = new Float32Array(N).fill(60), inlandW = new Uint8Array(N), lakeYG = new Float32Array(N).fill(-1e9);
  for (let j = 5; j <= 34; j++) for (let i = 0; i < n; i++) { const q = j * n + i; cover[q] = 3; inlandW[q] = 1; heights[q] = j >= 12 && j <= 27 ? 50 : 58.9; }
  carveStreams(n, cell, 0, 0, cover, heights, heights.slice(), inlandW, lakeYG);
  assert.ok(heights[6 * n + 20] <= 57 + 1e-4 && heights[20 * n + 20] === 50, `${heights[6 * n + 20]} ${heights[20 * n + 20]}`);
}

{ // a gorge: 100 m of wall on one side, a low bank on the other; the water stays level across instead of climbing the wall
  const g = mk(); for (let j = 0; j < 18; j++) for (let i = 0; i < n; i++) g.heights[j * n + i] = 60 + (18 - j) * 12;
  for (let j = 21; j <= 26; j++) for (let i = 0; i < n; i++) { const q = j * n + i; g.cover[q] = 3; g.inlandW[q] = 1; g.heights[q] -= 1.1; }
  for (let i = 0; i < n; i++) g.heights[18 * n + i] = 75;
  carveStreams(n, cell, 0, 0, g.cover, g.heights, g.heights.slice(), g.inlandW, g.lakeYG);
  for (let i = 4; i < n - 4; i++) assert.ok(g.heights[18 * n + i] - g.heights[26 * n + i] < 8, `col ${i}: ${g.heights[18 * n + i]} at the wall, ${g.heights[26 * n + i]} at the low bank`);
}
{ // stray elevation pixels far below their neighbours are filled, also in touching pairs and at the tile edge; slopes, cliffs and valleys stay
  const h = new Int16Array(65536); for (let q = 0; q < 65536; q++) h[q] = 1000 + (q % 256) * 5 + ((q >> 8) > 128 ? 900 : 0) - ((q % 256) > 60 && (q % 256) < 64 ? 400 : 0);
  const want = h.slice(), pits = [0, 5000, 5001, 30000, 65535]; for (const q of pits) h[q] = -500;
  assert.equal(fillPits(h), pits.length);
  for (let q = 0; q < 65536; q++) assert.ok(Math.abs(h[q] - want[q]) <= (pits.includes(q) ? 20 : 0), `sample ${q}: ${h[q]} for ${want[q]}`);
}

// 2. offline tile with a WorldCover river (no map tiles in node): Ulsan Taehwa river
const manifest = JSON.parse(fs.readFileSync(path.join(W, 'public/chunks/manifest.json'), 'utf8'));
const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const f0 = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (!/^https?:/.test(s)) { const fp = path.join(W, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } }
  return new Response(null, { status: 404 });
};
const { decodeTerrainTile } = await import('../src/chunk-decode.js');
const kr = K.createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
const [x, z] = toXZ(35.5500, 129.3100), t = decodeTerrainTile(await kr.buildTerrain(Math.floor(x / 1000), Math.floor(z / 1000), undefined, false), 1);
globalThis.fetch = f0;
let wc = 0, atBank = 0;
for (let j = 3; j < t.n - 3; j++) for (let i = 3; i < t.n - 3; i++) {
  const q = j * t.n + i; if (t.cover[q] !== 3) continue; let b = 1e9;
  for (let bb = -3; bb <= 3; bb++) for (let a = -3; a <= 3; a++) { const p = q + bb * t.n + a; if (t.cover[p] !== 3) b = Math.min(b, t.heights[p]); }
  if (b > 1e8) continue; wc++; if (b - t.heights[q] < .5) atBank++;
}
assert.ok(wc > 200, 'Taehwa water cells ' + wc);
assert.ok(atBank / wc < .02, `Taehwa: ${atBank} of ${wc} river cells at bank level`);
assert.ok(!/[\u00b7\u2013\u2014]/.test(fs.readFileSync(new URL(import.meta.url), 'utf8')));
console.log(`[PASS] stream channel: streams carved ${STREAM_DEPTH} m under their lowest bank within ${STREAM_BANK_R} m and level across; lakes, sea and land untouched, never raised;`
  + ` a non-bridge road over a stream stays land, a wide river keeps its deeper bed; offline Taehwa tile ${wc} river cells, ${atBank} at bank level`);
