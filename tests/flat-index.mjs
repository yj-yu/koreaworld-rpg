// The city indexes kept in flat arrays (road squares of the self-driving car, road name tiles) must answer
// exactly like the plain Map of arrays they replaced, in the same order, and stay far smaller.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { segmentCells } from '../public/traffic-ext/autopilot.js';
import { parseRoadNames } from '../src/traffic/road-names.js';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Self-driving car: every road segment is listed in each square its box touches.
const edges = Array.from({ length: 6000 }, (_, id) => {
  const pts = [(rnd() - .5) * 6000, (rnd() - .5) * 6000];
  for (let i = 0, n = 1 + rnd() * 6 | 0; i < n; i++) pts.push(pts.at(-2) + (rnd() - .5) * 90, pts.at(-1) + (rnd() - .5) * 90);
  return { id, pts, dead: rnd() < .05, ys: rnd() < .05 ? [1] : null };
});
const squares = new Map(), size = 16;
for (const e of edges) {
  if (e.dead || e.ys) continue;
  for (let i = 0; i + 3 < e.pts.length; i += 2) {
    const [ax, az, bx, bz] = e.pts.slice(i, i + 4).map(v => Math.floor(v / size));
    for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) for (let z = Math.min(az, bz); z <= Math.max(az, bz); z++) {
      const k = x + ',' + z;
      if (!squares.has(k)) squares.set(k, []);
      squares.get(k).push(e.id + ':' + i);
    }
  }
}
// The returned find() used to retain the builder's id, point and ordering
// buffers, more than doubling the size of the index on a trip through Seoul.
(await import('node:v8')).setFlagsFromString('--expose_gc');
const gc = (await import('node:vm')).runInNewContext('gc');
gc(); gc();
const before = process.memoryUsage().arrayBuffers;
// Keep the lookup alive while checking that construction memory is returned.
const transfer = ArrayBuffer.prototype.transfer;
let grid, released = 0;
try {
  if (transfer) ArrayBuffer.prototype.transfer = function (n) {
    if (n === 0) released += this.byteLength;
    return transfer.call(this, n);
  };
  grid = segmentCells(edges, size);
  if (transfer) assert.ok(released >= grid.edge.length * 14, 'release the temporary edge IDs, offsets and sort keys');
} finally {
  if (transfer) ArrayBuffer.prototype.transfer = transfer;
}
gc(); gc();
const retained = process.memoryUsage().arrayBuffers - before;
// Each entry needs its edge and point, each square its row and start.
// Leave room for the column index and unrelated small buffers.
const limit = grid.edge.byteLength + grid.point.byteLength + 8 * squares.size + 32768;
assert.ok(retained <= limit, `road index keeps ${retained} bytes, limit ${limit}`);
const read = (x, z) => { const out = []; for (let k = grid.find(x, z), end = grid.end; k < end; k++) out.push(grid.edge[k] + ':' + grid.point[k]); return out; };
for (const [k, list] of squares) assert.deepEqual(read(...k.split(',').map(Number)), list, 'square ' + k);
let empty = 0;
for (let i = 0; i < 5000; i++) {
  const x = Math.round((rnd() - .5) * 460), z = Math.round((rnd() - .5) * 460);
  if (squares.has(x + ',' + z)) continue;
  empty++;
  assert.deepEqual(read(x, z), []);
}
assert.ok(squares.size > 9000 && empty > 1000);
const none = segmentCells([], size);
assert.equal(none.find(0, 0), none.end);
if (transfer) {
  // Older browsers collect the scratch arrays themselves.
  let fallback;
  try {
    ArrayBuffer.prototype.transfer = undefined;
    fallback = segmentCells(edges, size);
  } finally { ArrayBuffer.prototype.transfer = transfer; }
  assert.deepEqual(fallback.edge, grid.edge);
  assert.deepEqual(fallback.point, grid.point);
}

// Road names: a tile answers for the 64 m squares its segments touch and no others.
const CELL = 64;
let cells = 0;
for (const name of fs.readdirSync('public/data/road-names').filter(f => f.endsWith('.bin')).slice(0, 12)) {
  const b = fs.readFileSync('public/data/road-names/' + name), R = parseRoadNames(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const want = new Map(), S = R.segs;
  for (let s = 0; s < S.length / 6; s++) {
    const [ax, az, bx, bz] = [...S.subarray(s * 6, s * 6 + 4)].map(v => Math.floor(v / CELL));
    for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) for (let z = Math.min(az, bz); z <= Math.max(az, bz); z++) {
      const k = x * 65536 + z;
      if (!want.has(k)) want.set(k, []);
      want.get(k).push(s);
    }
  }
  for (const [k, list] of want) {
    cells++;
    assert.deepEqual([...R.grid.get(k)], list, name + ' ' + k);
    for (const near of [k - 1, k + 1, k - 65536, k + 65536]) if (!want.has(near)) assert.ok(!R.grid.get(near), name + ' empty ' + near);
  }
}
console.log(`[PASS] flat indexes: ${squares.size} road squares and ${cells} road name squares like the plain ones`);
