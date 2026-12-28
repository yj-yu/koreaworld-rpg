import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { nearby, nearestForRoute } from '../public/journey/regional-pass/access/near.js';

const rad = Math.PI / 180;
const kinds = ['parking', 'toilet', 'library', 'info'];
const id = 'q42056';
const labels = ['강릉', '통영', '제주', '고성'];

// Independent spherical reference. Resolve a unit vector onto the observer's
// east, north and up axes instead of sharing the production haversine.
function reference(lat, lon, row) {
  const a = lat * rad, b = lon * rad;
  const x = Math.cos(row[3] * rad) * Math.cos(row[4] * rad);
  const y = Math.cos(row[3] * rad) * Math.sin(row[4] * rad);
  const z = Math.sin(row[3] * rad);
  const east = -Math.sin(b) * x + Math.cos(b) * y;
  const horizontal = x * Math.cos(b) + y * Math.sin(b);
  const north = Math.cos(a) * z - Math.sin(a) * horizontal;
  const up = Math.sin(a) * z + Math.cos(a) * horizontal;
  return {
    row,
    metres: 6371008.8 * Math.atan2(Math.hypot(east, north), up),
    bearing: (Math.atan2(east, north) / rad + 360) % 360,
  };
}

function expected(rows, lat, lon, kind, radius, limit) {
  const pool = rows.filter(r => r[0] === id && (!kind || r[1] === kind))
    .map(r => reference(lat, lon, r)).filter(r => r.metres <= radius)
    .sort((a, b) => a.metres - b.metres);
  const counts = new Map();
  return pool.filter(({ row }) => {
    const n = counts.get(row[1]) ?? 0;
    counts.set(row[1], n + 1);
    return n < limit;
  });
}

function check(actual, target) {
  assert.equal(actual.name, target.row[2]);
  assert.equal(actual.kind, target.row[1]);
  assert.equal(actual.lat, target.row[3]);
  assert.equal(actual.lon, target.row[4]);
  assert.ok(Math.abs(actual.metres - target.metres) < 1e-6);
  const angle = Math.abs(actual.bearing - target.bearing);
  assert.ok(Math.min(angle, 360 - angle) < 1e-6);
}

let seed = 309;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}

// Include an adjacent county with identical labels so district filtering
// cannot accidentally rely on the display name or the order of the pack.
for (const [i, [lat, lon]] of [[37.7556, 128.8961], [34.85, 128.43],
  [33.49, 126.53], [38.38, 128.47], [-42.2, 179.997], [89.91, -179.997]].entries()) {
  const rows = [];
  for (let j = 0; j < 1500; j++) {
    const x = lon + .08 * random() - .04;
    const row = [id, kinds[j % 4], labels[j % 4] + j, lat + .07 * random() - .035,
      x > 180 ? x - 360 : x < -180 ? x + 360 : x];
    rows.push(row);
    if (j % 10 === 0) rows.push(['other', row[1], row[2], lat, lon]);
  }
  const stops = Array.from({ length: 5 }, (_, j) =>
    ['지점 ' + j, 'Stop ' + j, lat + .01 * random(), lon]);
  for (const kind of [...kinds, undefined]) {
    for (const [limit, radius] of [[1, 100], [2, 800], [3, 2000], [1, 5000]]) {
      const chosen = nearby(rows, id, lat, lon, { kind, limit, radius });
      const target = expected(rows, lat, lon, kind, radius, limit);
      assert.equal(chosen.length, target.length, 'sample ' + i);
      chosen.forEach((p, j) => check(p, target[j]));
    }
    if (!kind) continue;
    const result = nearestForRoute(rows, { district: id, stops }, kind);
    const best = stops.map(([, , a, b], index) => ({
      index, item: expected(rows, a, b, kind, 2000, 1)[0],
    })).filter(r => r.item).sort((a, b) => a.item.metres - b.item.metres)[0];
    assert.equal(result.index, best.index);
    check(result, best.item);
  }
}

// Worst-case insertion order. Every new row qualifies and displaces an
// earlier row. Check the work directly without a flaky wall-clock gate.
const size = 60000;
const large = new Array(size);
for (let i = 0; i < size; i++) {
  large[i] = [id, kinds[i % 4], 'site ' + i, 37 + (size - i) / 4000000, 128];
}
Object.freeze(large);
const route = { district: id, stops: [
  ['북', 'North', 38, 128], ['남', 'South', 37, 128], ['동', 'East', 37, 128.5],
] };
const start = performance.now();
const result = nearby(large, id, 37, 128);
const best = nearestForRoute(large, route, 'parking');
const elapsed = performance.now() - start;
assert.equal(result.length, 12);
assert.deepEqual(result.map(p => p.name), large.slice(-12).reverse().map(r => r[2]));
assert.equal(best.name, 'site ' + (size - 4));
assert.equal(best.index, 1);

// A large query can materialize only the surviving distances and bearings.
// Instrument trig calls for one synchronous unit of work, then restore them.
const { asin, atan2 } = Math;
let distances = 0, directions = 0;
try {
  Math.asin = x => { distances++; return asin(x); };
  Math.atan2 = (x, y) => { directions++; return atan2(x, y); };
  assert.deepEqual(nearby(large, id, 37, 128), result);
  assert.deepEqual(nearestForRoute(large, route, 'parking'), best);
} finally {
  Math.asin = asin;
  Math.atan2 = atan2;
}
assert.ok(distances <= 13 && directions <= 13, 'compute headings and metres for winners only');
console.log('[PASS] independent spherical reference and ' + size +
  ' descending candidates, query + three stops ' + elapsed.toFixed(2) + ' ms');
