#!/usr/bin/env node
// The mapped ground of a campus (public/app-ext/campus-ground.js, public/data/campus-ground-kaist.bin): every piece lies on its terrain
// triangle, nothing is torn or turned over, trees stand on the ground, and tiles of one campus share one level.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { readGround, shapeGround, coverGround, dressTile, onTrees, lotOf } from '../public/app-ext/campus-ground.js';
import { COVER_COL } from '../src/chunk-format.js';
import { lotGrid } from '../src/lot-grid.js';
import { layLots as lay } from '../public/app-ext/lot-lay.js';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url));
const file = read('public/data/campus-ground-kaist.bin'), tiles = readGround(new Uint8Array(zlib.inflateRawSync(file)));
assert.ok(file.length < 220e3, `the file grew to ${file.length} bytes`);
assert.deepEqual([...tiles.keys()].sort(), ['33,132', '33,133', '34,132', '34,133']);

// a sloping, wavy tile as buildTerrainTileMesh makes it
const W = 101, high = (x, z) => 40 + 5 * Math.sin(x / 70) + 4 * Math.cos(z / 90);
function terrain(tx, tz) {
  const pos = new Float32Array(W * W * 3), norm = new Float32Array(W * W * 3), col = new Float32Array(W * W * 3).fill(.25), idx = new Uint16Array(60000);
  for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k += 3) { const x = tx * 1000 + i * 10, z = tz * 1000 + j * 10; pos.set([x, high(x, z), z], k); norm.set([0, 1, 0], k); }
  for (let j = 0, p = 0; j < 100; j++) for (let i = 0; i < 100; i++, p += 6) { const a = j * W + i, c = a + W; idx.set([a, c, a + 1, a + 1, c, c + 1], p); }
  return { tx, tz, pos, norm, col, idx, bs: [tx * 1000 + 500, 40, tz * 1000 + 500, 710] };
}
let pieces = 0, trees = 0, bytes = 0;
for (const tile of tiles.values()) {
  const m = terrain(tile.tx, tile.tz), flat = m.pos.slice(), n0 = m.idx.length;
  shapeGround(tile, m, COVER_COL);
  const count = m.pos.length / 3, area = i => { const [a, b, c] = [0, 1, 2].map(k => m.idx[i + k] * 3), P = m.pos; return ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2])) / 2; };
  assert.ok(m.pos.every(Number.isFinite) && m.col.every(Number.isFinite) && m.norm.length === m.pos.length && m.col.length === m.pos.length);
  assert.ok(m.idx.every(i => i < count), 'every corner exists');
  let ground = 0;
  for (let i = 0; i < n0; i += 3) { const a = area(i); assert.ok(a > 49.9, 'the ground itself has no hole and faces up'); ground += a; }
  assert.ok(Math.abs(ground - 1e6) < 60);
  for (let i = n0; i < m.idx.length; i += 3) assert.ok(area(i) > -.02, 'cut pieces face up');
  const y = q => flat[q * 3 + 1];
  for (let v = W * W; v < count; v++) {
    const fx = Math.min(99.9999, m.pos[v * 3] / 10 - tile.tx * 100), fz = Math.min(99.9999, m.pos[v * 3 + 2] / 10 - tile.tz * 100), i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, a = j * W + i;
    const g = u + w <= 1 ? y(a) + (y(a + 1) - y(a)) * u + (y(a + W) - y(a)) * w : y(a + W + 1) + (y(a + W) - y(a + W + 1)) * (1 - u) + (y(a + 1) - y(a + W + 1)) * (1 - w);
    const d = m.pos[v * 3 + 1] - g;
    assert.ok(d > -.004 && d < .064, `a piece floats ${d} m`);
  }
  bytes += (count - W * W) * 32 + (m.idx.length - n0) * 4;
  pieces += (m.idx.length - n0) / 3; trees += tile.trees.length;
  for (const [x, z, h, kind] of tile.trees) assert.ok(Math.floor(x / 1000) === tile.tx && Math.floor(z / 1000) === tile.tz && h > 5 && h < 16 && kind < 3);
  const cover = new Uint8Array(105 * 105); cover[2 * 105 + 2] = 3;
  coverGround({ points: [[0, 32], [1, 32]] }, cover);
  assert.deepEqual([cover[2 * 105 + 2], cover[2 * 105 + 3]], [3, 32], 'water stays water');
}
assert.ok(pieces < 26e3, `${pieces} cut triangles`);
assert.ok(bytes < 1.7 * 1048576, `${bytes} more bytes on the graphics card`); // position 12, normal 8, colour 12, index 4
assert.ok(trees > 1000 && trees < 2000);

// the way through the game: fetch, dress, trees with their feet on the ground, paving instead of bare land
globalThis.document = { baseURI: 'http://game.test/' };
let asked = 0;
globalThis.fetch = async url => { asked++; assert.equal(String(url), 'http://game.test/data/campus-ground-kaist.bin'); return new Response(file); };
const planted = new Map(), stop = onTrees((key, points) => planted.set(key, points));
const far = terrain(0, 0), same = far.pos;
assert.equal((await dressTile(far, COVER_COL)).pos, same);
assert.equal(asked, 0, 'other places ask for nothing');
await Promise.all([dressTile(terrain(33, 132), COVER_COL), dressTile(terrain(34, 132), COVER_COL)]);
assert.equal(asked, 1);
assert.deepEqual([...planted.keys()].sort(), ['33,132', '34,132']);
for (const [x, z, , kind, foot] of planted.get('34,132')) assert.ok(Math.abs(foot - high(x, z)) < .3 && ['zelk', 'pine', 'gink'].includes(kind));
stop();
const [gx, gz] = [271, 1061], how = lotOf(gx, gz);
assert.ok(how, 'the middle of the campus is paved');
const layLots = (...a) => lay(lotGrid, ...a);
const texel = () => [...lotGrid.image.data.subarray((gz % 32 * 32 + gx % 32) * 4, (gz % 32 * 32 + gx % 32) * 4 + 3)];
layLots(gx >> 2, gz >> 2); assert.equal(texel()[2], 255, 'without buildings it counts as bare land');
layLots(gx >> 2, gz >> 2, [], [], lotOf); assert.deepEqual(texel(), [...how, 0]);

// one level: a terrain point on the edge of two tiles is raised to the same height by both
const pads = JSON.parse(read('public/data/korea-atlas.json')).cfg.pads.filter(p => tiles.has(p[0] + ',' + p[1]) && p[7]), level = new Map();
assert.equal(pads.length, 4);
let shared = 0;
for (const [tx, tz, q, cells, , , , y] of pads) for (const [d, rise] of cells) {
  const at = q + d, key = [tx * 100 + at % 105, tz * 100 + (at / 105 | 0)].join(), h = y + rise * .1;
  if (level.has(key)) { shared++; assert.ok(Math.abs(level.get(key) - h) < .101, `${key} torn by ${level.get(key) - h}`); } else level.set(key, h);
}
assert.ok(shared > 50);
console.log(`campus-ground ok: ${pieces} cut triangles, ${(bytes / 1048576).toFixed(2)} MB, ${trees} trees, ${shared} shared points on one level`);
