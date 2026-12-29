// Posted speed limits outside Seoul at run time: the tile codec, the lookup that gives a street graph edge its limit
// (public/traffic-ext/speed-survey), the tile loader, and where the signs go (public/props-ext/speed-signs-regional.js).
// Run: node tests/regional-speed-core.mjs
import assert from 'node:assert/strict';
import { encodeSpeed, decodeSpeed, headingOf, tileOf, TILE } from '../public/traffic-ext/speed-survey/codec.js';
import { limitAt, edgeLimit, applyLimits, ALONG, SIDE, PROBE } from '../public/traffic-ext/speed-survey/core.js';
import { createLimitPacks } from '../public/traffic-ext/speed-survey/packs.js';
import { regionalSigns, signAtStart, MIN_L } from '../public/props-ext/speed-signs-regional.js';
globalThis.location = { search: '' };
const { signSpots, VALUES } = await import('../public/props-ext/speed-signs.js');

// 1. codec
assert.equal(tileOf(-1, 16000), '-1_1');
assert.deepEqual([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => headingOf(x, z)), [0, 0, 8, 8, 4, 4, 12], 'a heading is the same both ways along the road');
const line = (x0, z0, ux, uz, n, kmh) => Array.from({ length: n }, (_, k) => ({ x: x0 + ux * (25 + 50 * k), z: z0 + uz * (25 + 50 * k), h: headingOf(ux, uz), kmh }));
// tile 2_-1: a national road along x at 80 that drops to 50 in a town, a 30 street beside it 20 m away, a road up the west edge
const X0 = 2 * TILE, Z0 = -TILE;
const samples = [...line(X0 + 1000, Z0 + 5000.4, 1, 0, 10, 80), ...line(X0 + 1500, Z0 + 5000.4, 1, 0, 10, 50), ...line(X0 + 1500, Z0 + 5020, 1, 0, 10, 30), ...line(X0 + 3, Z0 + 100, 0, 1, 4, 60)];
const bytes = encodeSpeed('2_-1', samples), tile = decodeSpeed(bytes);
assert.equal(tile.n, samples.length); assert.equal(bytes.length, 4 + samples.length * 3 + 6 * 2 + 1, '3 bytes a sample, 2 for each of the 6 cells and 1 for the long gap between the first rows and row 20');
assert.equal(encodeSpeed('2_-1', [...samples, ...samples]).length, bytes.length, 'the same sample twice is written once');
assert.deepEqual(encodeSpeed('2_-1', samples.slice().reverse()), bytes, 'order of input does not matter');
assert.throws(() => encodeSpeed('2_-1', [{ x: 0, z: 0, h: 0, kmh: 50 }]), /outside tile/);
assert.throws(() => encodeSpeed('2_-1', [{ x: X0 + 1, z: Z0 + 1, h: 0, kmh: 55 }]), /Bad sample/);
assert.throws(() => decodeSpeed(new Uint8Array([1, 2, 3, 4])), /Not a speed tile/);
assert.throws(() => decodeSpeed(bytes.subarray(0, bytes.length - 2)), /speed tile/);
// Cell spans must include empty stretches and the sentinel after the last cell.
const bookends = decodeSpeed(encodeSpeed('0_0', [
  { x: 250, z: 0, h: 0, kmh: 30 },
  { x: TILE - 1, z: TILE - 1, h: 8, kmh: 60 },
]));
assert.equal(bookends.start.BYTES_PER_ELEMENT, 2);
assert.equal(bookends.start.length, 4097);
assert.equal(bookends.start[0], 0);
assert.equal(bookends.start[1], 0);
assert.ok(bookends.start.subarray(2, 4096).every(n => n === 1));
assert.equal(bookends.start[4096], 2);
assert.ok(decodeSpeed(encodeSpeed('0_0', [])).start.every(n => n === 0));
// Synthetic dense tile with 65536 samples in cell 0. The end must not wrap.
const dense = new Uint8Array(8 + 65536 * 3);
dense.set(bytes.subarray(0, 4));
dense.set([0, 128, 128, 4], 4);
for (let i = 0; i < 65536; i++) {
  const xy = i >> 4;
  dense.set([xy % 250, Math.floor(xy / 250), (i & 15) << 4 | 5], 8 + i * 3);
}
const wide = decodeSpeed(dense);
assert.equal(wide.start[0], 0);
assert.ok(wide.start.subarray(1).every(n => n === 65536));
assert.equal(wide.data.length, 65536 * 3);
console.log('[PASS] 1. tile codec');

// 2. the limit at a point of a road
const tiles = new Map([['2_-1', tile]]), tileAt = (gx, gz) => tiles.get(gx + '_' + gz) || null, at = (x, z, ux, uz) => limitAt(tileAt, X0 + x, Z0 + z, ux, uz);
assert.equal(at(1200, 5000, 1, 0), 80); assert.equal(at(1200, 5000, -1, 0), 80, 'both directions');
assert.equal(at(1700, 5001, 1, 0), 50, 'the road, not the 30 street 20 m beside it');
assert.equal(at(1700, 5019, 1, 0), 30, 'the street takes its own');
assert.equal(at(1700, 5010, 1, 0), 0, 'between the two, more than ' + SIDE + ' m from either: none');
assert.equal(at(1700, 5001, 0, 1), 0, 'a road crossing it');
assert.equal(at(1675, 5001, Math.cos(.35), Math.sin(.35)), 50, 'on a sample, 20 degrees off is the same road');
assert.equal(at(1000 - ALONG - 30, 5000, 1, 0), 0, 'before the first sample'); assert.equal(at(1010, 5000, 1, 0), 80);
assert.equal(at(1499, 5000, 1, 0), 80); assert.equal(at(1501, 5000, 1, 0), 50, 'the nearer sample decides at the change');
assert.equal(at(4, 249, 0, 1), 60, 'across a cell line'); assert.equal(limitAt(tileAt, X0 - 2, Z0 + 150, 0, 1), 60, 'from the next tile, which is not loaded');
assert.equal(limitAt(() => null, X0 + 1200, Z0 + 5000, 1, 0), 0, 'no tile, no limit');
console.log('[PASS] 2. sample on the same line within ' + ALONG + ' m along, ' + SIDE + ' m across');

// 3. the limit of a graph edge: most common among its probes, none when fewer than half found one
const el = (...p) => edgeLimit(tileAt, p.map((v, i) => v + (i % 2 ? Z0 : X0)));
assert.equal(PROBE, 40);
assert.equal(el(1100, 5000, 1400, 5000), 80); assert.equal(el(1400, 5000, 1100, 5000), 80);
assert.equal(el(1420, 5000, 1700, 5000), 50, 'two probes at 80, five at 50');
assert.equal(el(1460, 5000, 1540, 5000), 50, 'a tie goes to the lower limit');
assert.equal(el(800, 5000, 1040, 5000), 0, 'one probe of six on the surveyed part: the estimate stays');
assert.equal(el(900, 5000, 1100, 5000), 80, 'three of five');
assert.equal(el(1600, 4900, 1600, 5100), 0, 'a cross street');
assert.equal(el(1210, 5000, 1220, 5000), 80, 'a 10 m piece has one probe');
assert.equal(el(1200, 5000, 1200, 5000), 0, 'no length');
assert.equal(el(1500, 5060, 1500, 5020, 1900, 5020), 30, 'a bend: the long leg decides');
const E = [{ pts: [X0 + 1100, Z0 + 5000, X0 + 1400, Z0 + 5000], c: 1, vl: 60 / 3.6, vo: false }, { pts: [X0 + 1100, Z0 + 6000, X0 + 1400, Z0 + 6000], c: 1, vl: 60 / 3.6, vo: false },
  { pts: [X0 + 1500, Z0 + 5020, X0 + 1900, Z0 + 5020], c: 4 }, { pts: [X0 + 1100, Z0 + 5000, X0 + 1400, Z0 + 5000], c: 1, vl: 50 / 3.6, vo: false, dead: 1 },
  { pts: [X0 + 1600, Z0 + 5000, X0 + 1900, Z0 + 5000], c: 2, vl: 80 / 3.6, vo: false }];
assert.equal(applyLimits(E, 1, tileAt, e => e.c === 2 ? 9 : 30), 2, 'edges before `from` (Seoul) and dead ones are left alone');
assert.deepEqual([E[0].vl * 3.6, E[0].vo, E[1].vl * 3.6, E[1].vo, E[3].vo].map(v => typeof v === 'number' ? Math.round(v) : v), [60, false, 60, false, false], 'no sample: the estimate and its flag stay');
assert.ok(Math.round(E[2].vl * 3.6) === 30 && E[2].vo === true && E[2].vc === 0, 'a back street with a posted 30');
assert.ok(Math.round(E[4].vl * 3.6) === 50 && E[4].vo === true && E[4].vc === 9, 'posted 50 replaces the guessed 80; the bend speed stays where lower');
console.log('[PASS] 3. edge limits, estimate kept and flagged elsewhere');

// 4. the loader: asks for listed tiles only, waits a second at most, tells when a tile came late, keeps four
{
  const asked = [], hold = [];
  const packs = createLimitPacks(f => { asked.push(f); return f === 'index.json' ? Promise.resolve({ tiles: ['2_-1', '9_9'] }) : new Promise(r => hold.push(() => r(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)))); });
  const tick = () => new Promise(r => setTimeout(r, 0));
  assert.equal(packs.ready(X0 + 8000, Z0 + 8000, 10), false, 'on its way'); await tick();
  assert.deepEqual(asked, ['index.json', '2_-1.bin']);
  assert.equal(packs.ready(X0 + 8000, Z0 + 8000, 10.5), false); assert.equal(packs.ready(X0 + 8000, Z0 + 8000, 11.1), true, 'a slow line does not hold the graph back'); assert.equal(packs.late(), false);
  const graph = { edges: structuredClone(E) };
  assert.equal(packs.apply(graph, 0), 0); assert.equal(graph.vlReal, 0);
  hold.shift()(); await tick(); await tick();
  assert.equal(packs.late(), true, 'the tile came after the graph');
  assert.equal(packs.ready(X0 + 8000, Z0 + 8000, 12), true); assert.equal(packs.late(), false, 'the graph built now has it');
  assert.equal(packs.apply(graph, 0), 3); assert.equal(graph.vlRev, 2); assert.equal(graph.vlReal, 3);
  packs.ready(X0 + 8000 + TILE, Z0 + 8000, 13); await tick(); assert.equal(packs.ready(X0 + 8000 + TILE, Z0 + 8000, 13.1), true, 'a tile the index does not list is settled without a request');
  assert.deepEqual(asked, ['index.json', '2_-1.bin']);
  for (let k = 2; k < 8; k++) packs.ready(X0 + 8000 + TILE * k, Z0 + 8000, 14); await tick();
  assert.ok(packs.size <= 4, 'old tiles are let go'); assert.equal(packs.tileAt(2, -1), null);
  // Move away with a request still in flight. Keep its result for the return trip.
  let finish;
  const trip = createLimitPacks(f => f === 'index.json' ? { tiles: ['2_-1'] } : new Promise(ok => { finish = ok; }));
  trip.ready(X0 + 8000, Z0 + 8000, 0); await tick();
  assert.equal(trip.ready(X0 + 8000, Z0 + 8000, 2), true);
  trip.ready(X0 + 8000 + TILE, Z0 + 8000, 3); await tick();
  assert.equal(trip.ready(X0 + 8000 + TILE, Z0 + 8000, 4), true);
  finish(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); await tick();
  assert.equal(trip.late(), false, 'old limits must not rebuild the current graph');
  assert.equal(trip.ready(X0 + 8000, Z0 + 8000, 5), true);
  assert.equal(trip.apply({ edges: structuredClone(E) }, 0), 3);
  const down = createLimitPacks(() => Promise.reject(Error('offline')));
  assert.equal(down.ready(0, 0, 0), false); await tick(); await tick(); assert.equal(down.ready(0, 0, .1), true, 'a failed request does not hold the graph'); assert.equal(down.late(), false);
}
console.log('[PASS] 4. tile loader');

// 5. signs: only on posted limits of the regional graph, at a change of limit or where a real road joins
{
  const mk = (id, u, v, x0, z0, x1, z1, c, kmh, vo, more) => { const L = Math.hypot(x1 - x0, z1 - z0); return { id, u, v, c, w: c <= 2 ? 12 : 6, pts: [x0, z0, x1, z1], L, mx: (x0 + x1) / 2, mz: (z0 + z1) / 2, dx0: (x1 - x0) / L, dz0: (z1 - z0) / L, vl: kmh / 3.6, vo, kr: 1, ...more }; };
  // nodes along x at 0, 300, 600, 900; a class 3 road joins at 300, an alley at 600; the limit drops from 80 to 50 at 600
  const edges = [mk(0, 0, 1, 0, 0, 300, 0, 1, 80, true), mk(1, 1, 0, 300, 0, 0, 0, 1, 80, true), mk(2, 1, 2, 300, 0, 600, 0, 1, 80, true), mk(3, 2, 1, 600, 0, 300, 0, 1, 80, true),
    mk(4, 2, 3, 600, 0, 900, 0, 1, 50, true), mk(5, 3, 2, 900, 0, 600, 0, 1, 50, true), mk(6, 1, 4, 300, 0, 300, 200, 3, 30, true), mk(7, 4, 1, 300, 200, 300, 0, 3, 30, true),
    mk(8, 2, 5, 600, 0, 600, 200, 4, 30, false), mk(9, 5, 2, 600, 200, 600, 0, 4, 30, false)];
  const nodes = [[0, 0, 0, [0]], [300, 0, 0, [1, 2, 6]], [600, 0, 0, [3, 4, 8]], [900, 0, 0, [5]], [300, 200, 0, [7]], [600, 200, 0, [9]]];
  const got = () => regionalSigns({ edges, nodes }, 450, 0, 1000, VALUES, signSpots).map(c => [c[2], VALUES[c[1]], c[0][0].slice(0, 2).map(Math.round).join()]);
  assert.deepEqual(got(), [['k300,0,150,0', 80, '278,0'], ['k300,0,450,0', 80, '322,0'], ['k600,0,450,0', 80, '578,0'], ['k600,0,750,0', 50, '622,0'], ['k300,0,300,100', 30, '300,22']],
    'after the class 3 junction in each direction, at the 80 to 50 change both ways, on the side road itself; none at the dead ends or for the alley');
  assert.equal(signAtStart(edges[0], edges, nodes), false); assert.equal(signAtStart(edges[4], edges, nodes), true);
  edges[4].vo = false; assert.ok(!got().some(s => s[1] === 50), 'an estimated limit gets no sign'); edges[4].vo = true;
  edges[4].vl = 20 / 3.6; assert.ok(got().some(s => s[0] === 'k600,0,750,0' && s[1] === 20), 'posted 20 at the transition'); edges[4].vl = 50 / 3.6;
  for (const [k, v] of [['kr', 0], ['dead', 1], ['ys', [1]], ['c', 0], ['L', MIN_L - 1]]) { const old = edges[2][k]; edges[2][k] = v; assert.ok(!got().some(s => s[0] === 'k300,0,450,0'), k); edges[2][k] = old; }
  assert.equal(regionalSigns({ edges, nodes }, 450, 5000, 300, VALUES, signSpots).length, 0, 'none far from the player');
}
console.log('[PASS] 5. sign candidates');

