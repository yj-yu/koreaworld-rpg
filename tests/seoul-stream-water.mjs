// The narrow Ui stream in Beon-dong used to disappear behind its own bed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setHanRiverData } from '../src/hanriver.js';
import { buildTerrainTileMesh, decodeSurfaceTile } from '../src/streamer.js';
import { encodeTerrainTile } from '../src/chunk-format.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
setHanRiverData(JSON.parse(read('data/han-river.json')));

async function check(buf) {
  const tile = decodeSurfaceTile(buf), original = structuredClone(tile);
  const { pos, idx, lake } = await buildTerrainTileMesh(buf, true, true, null, tile);
  assert.deepEqual(tile, original, 'collision and cached terrain stay unchanged');
  const { cell, n, halo, cover, heights } = tile, w = n - 2 * halo;
  const grid = v => (Math.floor(v / w) + halo) * n + v % w + halo;
  const ys = new Map(), vertices = [], keys = new Set();
  for (let k = 0; k < lake.pos.length; k += 3) {
    const x = (lake.pos[k] - pos[0]) / cell, z = (lake.pos[k + 2] - pos[2]) / cell;
    const v = z * w + x, y = lake.pos[k + 1];
    assert.ok(Number.isFinite(y) && !keys.has(x + ',' + z), 'one finite height per position');
    keys.add(x + ',' + z);
    let ground;
    if (Number.isInteger(x) && Number.isInteger(z)) {
      ground = pos[v * 3 + 1];
      ys.set(v, y);
    } else {
      // Extra samples must be on the shared diagonal of the ground faces.
      assert.equal(x % 1, .5);
      assert.equal(z % 1, .5);
      const i = 6 * (Math.floor(z) * (w - 1) + Math.floor(x));
      const [a, b] = idx.subarray(i + 3, i + 5);
      ground = (pos[3 * a + 1] + pos[3 * b + 1]) / 2;
      assert.ok(Math.abs(ground - y) >= .149);
    }
    vertices.push({ x, z, depth: y - ground });
  }
  let wet = 0;
  for (let v = 0; v < w * w; v++) {
    const q = grid(v), ground = pos[3 * v + 1];
    if (cover[q] === 3) {
      assert.ok(ys.get(v) > ground + .149, 'water clears the bed');
      wet++;
    } else {
      assert.equal(ground, heights[q], 'dry land stays in place');
      if (ys.has(v)) assert.ok(ys.get(v) < ground - .149, 'bank paths stay dry');
    }
  }
  // Each water triangle lies in one terrain face. Measure the turns of
  // the actual shoreline where the two surfaces intersect.
  const area = new Float32Array(idx.length / 3), shore = new Map();
  function crossing(i, j) {
    const k = Math.min(i, j) + ',' + Math.max(i, j);
    if (!shore.has(k)) {
      const a = vertices[i], b = vertices[j], t = a.depth / (a.depth - b.depth);
      shore.set(k, { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z), next: [] });
    }
    return shore.get(k);
  }
  for (let k = 0; k < lake.idx.length; k += 3) {
    const tri = Array.from(lake.idx.subarray(k, k + 3));
    const [a, b, c] = tri.map(i => vertices[i]);
    const x = Math.floor((a.x + b.x + c.x) / 3), z = Math.floor((a.z + b.z + c.z) / 3);
    const q = z * w + x, f = 2 * (z * (w - 1) + x);
    const side = idx[3 * f + 3] === q ? p => (p.x - x) - (p.z - z) : p => p.x - x + (p.z - z) - 1;
    const s = [a, b, c].map(side);
    assert.ok(Math.min(...s) >= 0 || Math.max(...s) <= 0, 'no triangle cuts the terrain diagonal');
    const size = (b.z - a.z) * (c.x - a.x) - (c.z - a.z) * (b.x - a.x);
    assert.ok(size === .5 || size === 1, 'upward winding, no degenerate faces');
    area[f + (Math.max(...s) > 0 ? 1 : 0)] += size;
    const edges = [];
    tri.forEach((i, j) => {
      const other = tri[(j + 1) % 3];
      if (vertices[i].depth * vertices[other].depth < 0) edges.push(crossing(i, other));
    });
    if (edges.length) {
      edges[0].next.push(edges[1]);
      edges[1].next.push(edges[0]);
    }
  }
  for (let i = 0; i < idx.length; i += 3) {
    const count = idx.subarray(i, i + 3).filter(v => cover[grid(v)] === 3).length;
    // With only one wet corner the far dry half can be omitted.
    const a = area[i / 3];
    assert.ok(count === 0 ? a === 0 : a === 1 || (count === 1 && a === .5), 'cover each wet face once');
  }
  let sharp = 0;
  for (const p of shore.values()) {
    if (p.x === 0 || p.z === 0 || p.x === w - 1 || p.z === w - 1) continue;
    assert.equal(p.next.length, 2, 'no open edges inside the tile');
    const [a, b] = p.next;
    const u = p.x - a.x, v = p.z - a.z, s = b.x - p.x, t = b.z - p.z;
    if (Math.abs(Math.atan2(u*t - v*s, u*s + v*t)) > 35 * Math.PI / 180) sharp++;
  }
  return { ys, wet, sharp, w, depth: v => ys.get(v) - pos[3 * v + 1] };
}

const ui = await check(read('chunks/height_5_-8.bin'));
assert.ok(ui.wet > 250);
const suyu = await check(read('chunks/height_4_-9.bin'));
console.log('Turns above 35 degrees, Beon and Suyu', ui.sharp, suyu.sharp);
assert.ok(ui.sharp < 8 && suyu.sharp < 18, 'few sharp turns on the two reaches of Ui stream');

// A skew channel with one bank lower than the sampled bed crosses a tile edge.
function channel(tx) {
  const n = 105, heights = new Float32Array(n * n), cover = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const d = j - 52 - .41 * (100 * (tx - 5) + i - 2), q = j * n + i;
    const wet = Math.abs(d) < 1.25;
    heights[q] = wet ? 18 : d < 0 ? 19 : 17.8;
    cover[q] = wet ? 3 : 2;
  }
  return encodeTerrainTile({ tx, tz: -8, heights, cover });
}
const left = await check(channel(4)), right = await check(channel(5));
let seam = 0;
for (let v = 0; v < right.w ** 2; v += right.w) {
  const y = right.ys.get(v);
  assert.equal(left.ys.get(v + right.w - 1), y);
  if (y !== undefined) seam++;
}
assert.ok(seam >= 4);

// Intersect the rendered bed and water along each column. A straight channel
// should advance smoothly even as its raster mask steps between two rows.
let previous;
for (let x = 0; x < right.w; x++) {
  const edges = [];
  for (let z = 1; z < right.w; z++) {
    const v = z * right.w + x;
    const a = right.depth(v - right.w), b = right.depth(v);
    if (a * b < 0) edges.push(z - 1 + a / (a - b));
  }
  assert.equal(edges.length, 2, 'one connected channel');
  const width = edges[1] - edges[0];
  assert.ok(width > 2 && width < 3, '25 m cross-section within half a cell');
  if (previous) edges.forEach((edge, i) => {
    assert.ok(Math.abs(edge - previous[i] - .41) < .25, 'bank stays within a quarter cell of its expected step');
  });
  previous = edges;
}
console.log('[PASS] Ui stream,', ui.wet, 'wet vertices, dry banks, matching triangles and shared edge');
