// The ground of a tile is put together a patch at a time (src/meter-mesh.js refineSteps, src/streamer.js buildTerrainTileMesh): the mesh
// has to be the one made in a single go, and frames have to get their turn in between.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { decodeBaseTile } from '../src/chunk-base.js';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { refineMeter, refineSteps, decodeMeter } from '../src/survey-surface.js';
import { buildTerrainTileMesh, decodeSurfaceTile, dryHanBank, lowTiles } from '../src/streamer.js';
import { HAN_RIVER_SPINE, setHanRiverData } from '../src/hanriver.js';

let seed = 3;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// 1. A tile of 20 x 20 cells of 10 m with four surveyed patches of 50 m, one of them painted: the numbers of the formula, corner by corner
const size = 20, W = size + 1, base = { tx: 0, tz: 0, pos: new Float32Array(W * W * 3), norm: new Float32Array(W * W * 3), col: Float32Array.from({ length: W * W * 3 }, random), idx: new Uint16Array(size * size * 6), bs: [0, 0, 0, 1] };
for (let j = 0, q = 0; j < size; j++) for (let i = 0; i < size; i++) { const a = j * W + i; for (const v of [a, a + W, a + 1, a + 1, a + W, a + W + 1]) base.idx[q++] = v; }
for (let v = 0; v < W * W; v++) { base.pos[v * 3] = v % W * 10; base.pos[v * 3 + 2] = Math.floor(v / W) * 10; base.norm[v * 3 + 1] = 1; }
const patch = painted => { const h = new Int16Array(painted ? 2601 + 326 : 2601); for (let t = 0; t < 2601; t++) h[t] = Math.round(Math.sin(t / 300) * 400 + random() * 9); if (painted) for (let t = 2601; t < h.length; t++) h[t] = Math.floor(random() * 65536) - 32768; return h; };
const fine = new Map([[0, patch(0)], [1, patch(1)], [2048 * 2 + 1, patch(0)], [2048 * 3 + 3, patch(1)]]);
const PAVING = [null, [.155, .16, .165], [.355, .327, .283], [.32, .117, .085]];
const whole = refineMeter(base, fine, 0, 0, size), n0 = base.pos.length / 3;
let at = n0;
for (let j = 0; j < size; j += 5) for (let i = 0; i < size; i += 5) {
  const h = fine.get(i / 5 * 2048 + j / 5); if (!h) continue;
  for (let z = 0; z <= 50; z++) for (let x = 0; x <= 50; x++, at++) {
    const t = z * 51 + x, u = Math.min(4, Math.floor(x / 10)), v = Math.min(4, Math.floor(z / 10)), rx = x / 10 - u, rz = z / 10 - v, q = ((j + v) * W + i + u) * 3, C = base.col;
    if (x > 0 && x < 50 && z > 0 && z < 50) { // seams may line up the rim
      const nx = (h[t - 1] - h[t + 1]) / 200, nz = (h[t - 51] - h[t + 51]) / 200, k = 1 / Math.sqrt(1 + nx * nx + nz * nz);
      assert.deepEqual([...whole.pos.subarray(at * 3, at * 3 + 3)], [i * 10 + x, h[t] / 100, j * 10 + z].map(Math.fround));
      assert.deepEqual([...whole.norm.subarray(at * 3, at * 3 + 3)], [nx * k, k, nz * k].map(Math.fround));
    }
    const ink = h.length > 2601 && PAVING[h[2601 + (t >> 3)] >> (t & 7) * 2 & 3];
    for (let c = 0; c < 3; c++) { const plain = (1 - rz) * ((1 - rx) * C[q + c] + rx * C[q + c + 3]) + rz * ((1 - rx) * C[q + W * 3 + c] + rx * C[q + W * 3 + c + 3]); assert.equal(whole.col[at * 3 + c], Math.fround(ink ? plain * .14 + ink[c] * .86 : plain)); }
  }
}
for (const compact of [false, true, 'packed']) {
  const it = refineSteps(base, fine, 0, 0, size, compact); let steps = 0, r; while (!(r = it.next()).done) steps++;
  assert.ok(steps >= fine.size + 1, `${steps} steps`); assert.deepEqual(r.value, refineMeter(base, fine, 0, 0, size, compact));
}

// 2. Stored heights: differences from the left, the first of a row from the row above, whole centimetres that may wrap
const rows = patch(0), raw = new Uint8Array(10 + 5202), view = new DataView(raw.buffer); view.setUint32(0, 0x59444d31); view.setUint16(4, 1, true); view.setInt16(6, -7, true); view.setInt16(8, 9, true); rows[100] = 32000; rows[101] = -32000;
for (let j = 0; j < 2601; j++) { const d = rows[j] - (j ? rows[j % 51 ? j - 1 : j - 51] : 0) & 65535; raw[10 + j] = d & 255; raw[10 + 2601 + j] = d >> 8; }
const read = decodeMeter(raw, 0); assert.deepEqual([...read.keys()], [-7 * 2048 + 9]); assert.deepEqual(read.get(-7 * 2048 + 9), rows);

// 3. The banks of the Han: every reach of the river asked for every cell, the share of water within 40 m counted cell by cell
setHanRiverData(JSON.parse(readFileSync('public/data/han-river.json', 'utf8')));
const O = SEOUL_ORIGIN, line = HAN_RIVER_SPINE.map(([la, lo, w]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, w * .5 + 150]);
const reaches = line.slice(1).map((b, i) => [line[i][0], line[i][1], b[0], b[1], Math.max(line[i][2], b[2])]).concat([[-16800, -4680, -17150, -5080, 350]]);
const apart = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2; };
function plain({ n, cell, halo: h, heights: H, cover: CV, x0, z0 }) {
  const Z = new Uint8Array(n * n), W = new Uint8Array(n * n), wf = new Float32Array(n * n), last = n - 1, reach = i => Math.min(4, last - i, i <= h + 1 ? 2 * h - i : 4);
  for (let q = 0; q < n * n; q++) {
    const x = x0 + q % n * cell, z = z0 + Math.floor(q / n) * cell, e = Math.min(...reaches.map(r => Math.sqrt(apart(x, z, r)) - r[4] + 150)); if (e > 150) continue; Z[q] = 1;
    if ((CV[q] === 1 || CV[q] === 11) && x >= -3890 && x <= -3820 && z >= 3220 && z <= 3420) CV[q] = 2;
    if (CV[q] !== 3 || x >= -11100 && x <= -10990 && z >= -140 && z <= -50) continue;
    const bam = x > -5700 && x < -2300 && z > 1900 && z < 5100;
    if (bam && H[q] >= 5.8 && apart(x, z, [-4640, 2680, -4100, 2865]) < 105 * 105) H[q] = 3.2;
    if ((e >= 0 || bam) && H[q] >= 5.8) CV[q] = 2;
    W[q] = H[q] < 5.8 ? 1 : 0;
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i; if (!Z[q]) continue; let s = 0, c = 0;
    for (let b = -reach(last - j); b <= reach(j); b++) for (let a = -reach(last - i); a <= reach(i); a++) if (a * a + b * b <= 16) { s += W[q + b * n + a]; c++; }
    const f = s / c, k = CV[q], nat = k === 2 || k === 6 || k === 8;
    if (!f) { if (k === 6) CV[q] = 2; continue; } wf[q] = f;
    if (f >= .5) { if (W[q] || nat) { CV[q] = 3; H[q] = Math.min(H[q], 3.55 - (f - .5) * 8); } }
    else if (W[q]) { CV[q] = 2; H[q] = 3.55 + (.5 - f) * 16; } else if (nat) { H[q] = Math.min(H[q], 3.55 + (.5 - f) * 16); if (k === 6) CV[q] = 2; }
  }
  return { heights: H, cover: CV, wf };
}
const files = readdirSync('public/chunks').filter(f => f.startsWith('height_')), file = f => { const b = readFileSync('public/chunks/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
let banks = 0;
for (const f of files) {
  if (banks === 9) break;
  const [tx, tz] = f.slice(7, -4).split('_').map(Number); if (!reaches.some(r => Math.max(r[0], r[2]) > tx * 1000 && Math.min(r[0], r[2]) < tx * 1000 + 1000 && Math.max(r[1], r[3]) > tz * 1000 && Math.min(r[1], r[3]) < tz * 1000 + 1000)) continue;
  const buf = file(f), base = decodeBaseTile(buf, 1); if (banks % 3 === 1) for (let q = 0; q < base.cover.length; q++) { base.cover[q] = [3, 3, 2, 6, 8, 4, 1][Math.floor(random() * 7)]; base.heights[q] = random() * 12; } // a wild mixture as well
  const want = plain({ ...base, heights: base.heights.slice(), cover: base.cover.slice() }), got = dryHanBank({ ...base, heights: base.heights.slice(), cover: base.cover.slice() });
  assert.deepEqual(got.wf, want.wf, f); assert.deepEqual(got.cover, want.cover, f); assert.deepEqual(got.heights, want.heights, f); banks++;
  // The road worker gets a copy of the tile the game has decoded, the same as one of its own
  const tile = decodeSurfaceTile(buf), [own] = lowTiles([buf]), [cold] = lowTiles([buf.slice(0)]); assert.deepEqual(own, cold); if (own) { assert.notEqual(own.heights, tile.heights); assert.deepEqual(own.heights, tile.heights); assert.notEqual(own.cover, tile.cover); }
  // A tile without a bank to lay paths on (outside `own`, as everywhere out of Seoul): nothing is copied for it
  { const far = buf.slice(0), live = decodeSurfaceTile(far), slice = Float32Array.prototype.slice, bytes = Uint8Array.prototype.slice; let copies = 0;
    Float32Array.prototype.slice = function (...a) { copies++; return slice.apply(this, a); }; Uint8Array.prototype.slice = function (...a) { copies++; return bytes.apply(this, a); };
    try { assert.deepEqual(lowTiles([far], new Set()), []); } finally { Float32Array.prototype.slice = slice; Uint8Array.prototype.slice = bytes; }
    assert.equal(copies, 0, f + ' copied for no bank'); assert.ok(live.heights.length && live.cover.length, 'the game keeps its grid'); assert.deepEqual(lowTiles([far], new Set()), []);
    // ... and a grid decoded only to find that out leaves memory at once
    const made = []; const F = Float32Array, spy = new Proxy(F, { construct(T, a) { const x = new T(...a); made.push(x); return x; } });
    globalThis.Float32Array = spy; try { assert.deepEqual(lowTiles([buf.slice(0)], new Set()), []); } finally { globalThis.Float32Array = F; }
    assert.ok(made.some(x => x.byteLength === 0) && !made.some(x => x.length === live.heights.length), f + ' decode for no bank left in memory'); }
}
assert.equal(banks, 9);

// 4. A whole tile while the game runs: the same as at once, with other work coming in between
const heavy = file(files.reduce((a, b) => statSync('public/chunks/' + b).size > statSync('public/chunks/' + a).size ? b : a));
let turns = 0, live = true; const other = () => { turns++; if (live) setImmediate(other); }; setImmediate(other);
const grid = decodeSurfaceTile(heavy), sliced = await buildTerrainTileMesh(heavy, false, true, null, grid); live = false;
assert.ok(turns >= 5, `${turns} turns for others`);
assert.deepEqual(sliced, await buildTerrainTileMesh(heavy, true, true, null, grid));
console.log(`PASS terrain-steps (${fine.size} patches, ${banks} banks, ${turns} turns for others while a tile was made)`);
