import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { corrections, placeKerbs, shiftPoint, tileKey } from '../scripts/bus/coach/kerbs.mjs';
import { joinCoach } from '../public/traffic-ext/bus-net.js';
import { SPEED } from '../public/traffic-ext/bus-service.js';
import { ridePoints } from '../public/app-ext/regional/access/coach-data.js';

const read = name => JSON.parse(readFileSync(new URL('../public/' + name + '.json', import.meta.url)));
const ix = read('bus/coach/index');
const guide = read('korea/coach-links/index');
const boards = guide.pages.flatMap(([, hash]) => read('korea/coach-links/' + hash));
assert.equal(boards.length, ix.s.length);

const tiles = new Map();
const expected = new Map();
for (const rule of corrections) {
  const [name, x, z, tx, tz, metres] = rule;
  const key = tileKey(x, z), [a, b] = shiftPoint(rule);
  assert.equal(tileKey(a, b), key);
  assert.ok(Math.abs(metres) <= 35 && Math.abs(metres) >= 1);
  const norm = Math.hypot(tx, tz);
  assert.ok(Math.abs((a - x) * tz - (b - z) * tx) / norm <= 1, name + ' changed side');
  assert.ok(Math.abs(((a - x) * tx + (b - z) * tz) / norm - metres * 10) <= 1);
  if (!tiles.has(key)) tiles.set(key, read('bus/coach/t_' + key));
  const found = tiles.get(key).s.filter(([u, v, dx, dz, id]) =>
    u === a && v === b && dx === tx && dz === tz && ix.s[id]?.[0] === name);
  assert.equal(found.length, 1, name);
  const id = found[0][4];
  assert.deepEqual(guide.places[id].slice(0, 3), ix.s[id], 'representative terminal pin');
  assert.ok(!expected.has(id), 'review each direction separately for ' + name);
  expected.set(id, { name, x, z, tx, tz, a, b, calls: 0 });
}
assert.equal(placeKerbs(ix.s, tiles).size, 0, 'rebaking the corrected tiles must be a no-op');

// Replay the small migration on the previous geometry. Every via point,
// direction, distance, service and neighbouring stop must stay byte-identical.
const previous = structuredClone(tiles);
for (const { s } of previous.values()) for (const point of s) {
  const p = expected.get(point[4]);
  if (!p || point[0] !== p.a || point[1] !== p.b) continue;
  point[0] = p.x;
  point[1] = p.z;
}
const before = joinCoach(ix, [...previous.values()]);
const after = joinCoach(ix, [...tiles.values()]);
assert.equal(before.size, after.size);
const affected = new Set();
for (const [id, route] of before) {
  const next = after.get(id);
  assert.deepEqual(next.calls, route.calls);
  const minute = SPEED[route.kind] * 60;
  for (const [i, a] of route.stops.entries()) {
    const b = next.stops[i];
    assert.equal(a.name, b.name);
    if (a.via) continue;
    assert.equal(Math.round(a.d / minute), Math.round(b.d / minute), id + ' changed minute');
    if (a.x !== b.x || a.z !== b.z) affected.add(id);
  }
}
assert.ok(affected.size > 0);
assert.equal(placeKerbs(ix.s, previous).size, tiles.size);
assert.deepEqual(previous, tiles);
const missing = structuredClone(tiles);
missing.delete([...tiles.keys()].at(-1));
assert.throws(() => placeKerbs(ix.s, missing), /recheck/);
assert.equal([...expected.values()].filter(p => p.name === '흥덕').length, 2);

function verify(point, id, kind) {
  const target = expected.get(id);
  if (!target) return;
  const { x, z, a, b, name } = target;
  assert.equal(point[0], name);
  const [u, v] = point.slice(3, 5);
  assert.ok(u !== Math.round(x / 10) || v !== Math.round(z / 10), name + ' retained the blocked point');
  if (kind === 9 && u === Math.round(a / 10) && v === Math.round(b / 10)) target.calls++;
}
for (const [id, rows] of boards.entries()) for (const row of rows) {
  for (const [at, [to]] of row[4].entries()) {
    if (!expected.has(id) && !expected.has(to)) continue;
    const [from, dest] = ridePoints(guide, id, { row, at });
    verify(from, id, row[0]);
    verify(dest, to, row[0]);
  }
}
for (const p of expected.values()) assert.ok(p.calls > 0, p.name + ' has no intercity call');
console.log('[PASS] coach kerbs, guide directions and unchanged neighbours', expected.size, 'directions', affected.size);
