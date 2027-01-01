// What all open grounds outside Seoul share: tiles, their store, plane geometry, surfaces that follow the ground, and the source lists
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { TILE, decodeTile, encodeTile, packPoints, tileName, tileReader, unpackPoints } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { LIFT, arc, line, rectangle, spacing } from '../public/grounds/drape.js';
import { frame } from '../public/countryside/hill/frame.js';
import { sculpt } from '../public/nature/kit.js';
import { readGrounds } from '../scripts/lib/grounds/source.mjs';
import { area, centroid, inside, placer, smallestRect } from '../scripts/lib/grounds/shapes.mjs';
import { writeGroup } from '../scripts/lib/grounds/pack.mjs';

const close = (a, b, e = 1e-6, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);

// tiles
const rows = [[0, 159999, -1, 63, 64, -64, -65, 1e9], [], [5]];
assert.deepEqual(decodeTile(encodeTile(rows)), rows);
// Exercise every one-byte value and both sides of the 28-bit decoder boundary.
const limits = [Array.from({ length: 128 }, (_, i) => i - 64), [-134217729, -134217728, 134217727, 134217728, -(2 ** 50), 2 ** 50]];
const packedLimits = encodeTile(limits), reader = tileReader(packedLimits), atFirst = reader.offset();
assert.deepEqual(reader.row(), limits[0]);
const atSecond = reader.offset();
assert.deepEqual(reader.row(), limits[1]);
reader.finish();
assert.deepEqual(reader.row([], atFirst), limits[0]);
assert.deepEqual(reader.row([], atSecond), limits[1]);
assert.throws(() => decodeTile(packedLimits.subarray(0, -1)), /early/);
assert.throws(() => encodeTile([[.5]]), /whole/);
assert.throws(() => decodeTile(encodeTile(rows).slice(0, -1)), /early/);
assert.throws(() => decodeTile(Uint8Array.of(...encodeTile(rows), 0)), /long/);
assert.throws(() => decodeTile(Uint8Array.of(1, 2, 3, 4, 0)), /not a tile/);
const points = [[-100.04, 20], [-90, 25.55], [-90, 25.55], [300, -4]];
unpackPoints(packPoints(points, -98.3, 21.7), 0, 4, -98.3, 21.7).forEach((p, i) => p.forEach((v, k) => close(v, points[i][k], .0501)));

// shapes: a turned rectangle comes back, whichever way its ring runs
for (const [long, wide, yaw] of [[105, 68, .4], [23.77, 10.97, 2.9], [28, 15, 1.2], [40, 40, .1]]) {
  const at = placer({ x: 5000, z: -300, yaw });
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(a * long / 2, b * wide / 2));
  for (const P of [ring, [...ring].reverse()]) {
    const r = smallestRect(P);
    [[r.x, 5000], [r.z, -300], [r.long, long], [r.wide, wide], [r.fill, 1]].forEach(([a, b]) => close(a, b, 1e-3));
    if (long !== wide) close(r.yaw, yaw, 1e-6);
    close(Math.abs(area(P)), long * wide, 1e-3);
    centroid(P).forEach((v, i) => close(v, [5000, -300][i], 1e-3));
    assert(inside(...at(long / 2 - .1, 0), P) && !inside(...at(long / 2 + .1, 0), P));
  }
}

// surfaces follow the ground and use few triangles where it is level
const on = H => frame({ x: 1000, z: 2000, yaw: .7 }, { H, free: () => true });
const field = { long: 100, wide: 64 };
assert.equal(spacing(on(() => 12).ground, field), 16);
assert.equal(spacing(on((x, z) => .05 * x - .02 * z).ground, field), 16, 'a slope is as flat as a level');
const rough = (x, z) => 20 + .8 * Math.sin(x / 9) * Math.cos(z / 11);
assert(spacing(on(rough).ground, field) < 8);
const S = sculpt();
const f = on(rough);
const step = rectangle(S, f, field, [.3, .5, .3]);
line(S, f, [[-50, -32], [50, -32], [50, 32], [-50, 32]], .12, [1, 1, 1], { closed: true, step });
line(S, f, arc(0, 0, 9.15), .12, [1, 1, 1], { closed: true, step });
const { p, v } = S.done();
for (let i = 0; i < p.length; i += 3) {
  const h = p[i + 1] - rough(p[i], p[i + 2]);
  assert(h > LIFT - .01 && h < LIFT + .05, `a surface point lies ${h} above the ground`);
}
for (let i = 0; i < v.length; i += 4) assert(v[i + 1] > 0, 'surfaces look up');
assert.equal(arc(0, 0, 5, 0, Math.PI, 12).length, 7);

// writing, checking and reading a group
const dir = mkdtempSync(path.join(tmpdir(), 'grounds-'));
const items = [{ x: 100, z: 100, row: [1, 2] }, { x: 15990, z: 40, row: [3] }, { x: -20, z: 5, row: [4] }];
const meta = { source: 'test', release: '0' };
assert.deepEqual(writeGroup('b', items, meta, { dir }).differ, ['b_-1_0.bin', 'b_0_0.bin', 'index.json']);
assert.deepEqual(writeGroup('b', items, meta, { dir, check: true }).differ, []);
assert.deepEqual(writeGroup('b', items.slice(0, 2), meta, { dir, check: true }).differ, ['b_-1_0.bin', 'index.json']);
writeGroup('a', items.slice(0, 1), meta, { dir });
assert.deepEqual(readdirSync(dir).sort(), ['a_0_0.bin', 'b_-1_0.bin', 'b_0_0.bin', 'index.json']);

// A singleton and several rows of one square, straddling the 500 m and 16 km seams.
// The last tile would alias (1, -16384) if the second axis wrapped.
const edge = [
  [5, 0], [-1, 0], [-8, 0], [-501, 0], [-6, 0], [-510, 0], [0, 16384 * TILE],
].map(([x, z], i) => ({ x, z, row: [i] }));
writeGroup('edge', edge, meta, { dir });

// the store asks once for what is near, never for what is not there, and lets go of what is far
const asked = [];
let now = 0;
let fail = true;
const get = async name => {
  asked.push(name);
  if (name === 'b_0_0.bin' && fail) throw new Error('offline');
  const bytes = readFileSync(path.join(dir, name));
  return name.endsWith('.json') ? JSON.parse(bytes) : new Uint8Array(bytes);
};
const store = createStore('b', (row, x, z, i) => ({ x, z, r: 5, i, what: row[2] }), { get, clock: () => now });
const settle = () => new Promise(r => setTimeout(r, 5));
assert.deepEqual(store.near(50, 50, 200), []);
await settle();
store.near(50, 50, 200);
await settle();
assert.deepEqual(asked, ['index.json', 'b_-1_0.bin', 'b_0_0.bin']);
assert.deepEqual(store.near(50, 50, 200).map(s => s.what), [4]);
assert.equal(asked.length, 3, 'a failed tile rests');
[fail, now] = [false, 30000];
store.near(50, 50, 200);
await settle();
const both = store.near(50, 50, 200);
assert.deepEqual(both.map(s => s.what).sort(), [1, 4]);
assert(both.every((s, i) => s === store.near(50, 50, 200)[i]), 'the same objects every time');
assert.equal(store.near(50, 50, 20).length, 0);
store.near(60000, 50, 200);
assert.equal(store.tiles.size, 0);

const edges = createStore('edge', (row, x, z) => ({ x, z, r: 10, id: row[2] }), { get });
for (let i = 0; i < 4 && !edges.ready(0, 0); i++) await settle();
const view = edges.near(0, 0, 500);
assert.deepEqual(view.map(s => s.id), [3, 1, 2, 4, 0], 'tile, square, then row order, strict distance');
assert.equal(edges.near(-1, 0, 0)[0], view[1], 'a promoted row keeps its identity');
const nAsked = asked.length;
edges.near(TILE + 10, -16384 * TILE + 10, 10);
assert.equal(asked.length, nAsked, 'no request from a wrapped tile index');
edges.near(0, 16384 * TILE, 10);
await settle();
assert.deepEqual(edges.near(0, 16384 * TILE, 10).map(s => s.id), [6]);
edges.clear();
rmSync(dir, { recursive: true });
assert.equal(tileName('b', -1, 0), 'b_-1_0.bin');
assert.equal(TILE, 16000);

// the source lists
for (const [group, least] of [['pitches', 19000], ['tracks', 1200], ['playgrounds', 8000], ['golf', 7500], ['barriers', 17000]]) {
  const { items: all, source, release } = readGrounds(group);
  assert(all.length > least, group);
  assert(/OpenStreetMap/.test(source) && /^20\d\d-/.test(release));
  assert(all.every((s, i) => !i || s.id > all[i - 1].id), group + ' is sorted');
  assert(all.every(s => s.points.length > 1 && Math.hypot(...s.points[0]) > 11000), group + ' lies outside Seoul');
}
// a long tile is read in pieces: other work gets its turn, and nothing is there before all of it is
{
  const long = encodeTile(Array.from({ length: 1000 }, (_, q) => [q * 10, 0, q]));
  const parts = createStore('b', (row, x, z) => ({ x, z, r: 1, q: row[2] }), { get: async name => (name === 'index.json' ? { groups: { b: [0, 0] } } : long) });
  let turns = 0;
  while (!parts.ready(10, 10)) {
    assert.equal(parts.near(500, 0, 9999).length, 0);
    assert(++turns < 1000);
    await new Promise(done => { setTimeout(done); });
  }
  assert(turns >= 3, `${turns} turns for 1000 rows`);
  assert.deepEqual(parts.near(500, 0, 9999).map(s => s.q).sort((a, b) => a - b), Array.from({ length: 1000 }, (_, q) => q));
}

console.log('[PASS] shared parts of the open grounds outside Seoul');
