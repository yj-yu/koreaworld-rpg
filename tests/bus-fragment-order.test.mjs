import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { joinTiles, joinCoach } from '../public/traffic-ext/bus-net.js';

const read = name => JSON.parse(readFileSync(new URL('../public/bus/' + name + '.json', import.meta.url)));

test('reversed and overlapping fragments preserve source ties, gaps and distance origins', () => {
  const row = parts => ['town', '23', 4, '읍내', '마을', 0, 0, [480, 500, 2], 0, 0, parts];
  const a = {
    s: [[30, 40, 0, 1000, 'A'], [60, 80, 0, 1000, 'B']],
    r: [row([[8, 500, 0], [3, 20, 0, 1]])],
  };
  const b = {
    s: [[0, 0, 1000, 0, 'C'], [30, 40, 1000, 0, 'D']],
    r: [row([[2, 10, 0, 1], [3, 30, 0]])],
  };
  const tiles = [a, b];
  const original = structuredClone(tiles);
  const { stops } = joinTiles(tiles.values(), { x: 0, z: 0, reach: 1 }).get('town');
  assert.deepEqual(stops.map(s => [s.i, s.d, s.name]), [
    [2, 100, 'C'], [3, 200, 'A'], [3, 106.25, 'D'], [3, 300, 'C'],
    [4, 206.25, 'B'], [8, 5000, 'A'],
  ]);
  assert.notEqual(stops[1], stops[5]);
  assert.deepEqual(tiles, original);
});

test('coaches sharing waypoints keep separate point objects, headings, offsets and calls', () => {
  const ix = { s: [['시외버스터미널'], ['종점']], r: [['1', 9, [0, 1], 1, [540, 600, 3], 10]] };
  const t = {
    s: [[0, 0, -100, 0, 0], [30, 40, 0, 100], [60, 80, 100, 0, 1]],
    w: [[[2], [1, 8, 100, 0, 2, 50]], [[0, 1], [0, 0, 0, 1, 5, 20]]],
  };
  const result = joinCoach(ix, [t].values(), { x: 0, z: 0, reach: 1 });
  // A rider can be far from every waypoint. Selecting by run alone must
  // collect all parts of that direction and not share results between calls.
  const rider = joinCoach(ix, [t], { ride: 'coach:1' });
  assert.deepEqual([...rider], [['coach:1', result.get('coach:1')]]);
  assert.notEqual(rider.get('coach:1'), result.get('coach:1'));
  assert.equal(joinCoach(ix, [t], { ride: 'coach:2' }).size, 0);
  assert.deepEqual([...result.keys()], ['coach:1', 'coach:0']);
  const a = result.get('coach:0'), b = result.get('coach:1');
  assert.deepEqual(a.calls, [0, 1]);
  assert.deepEqual(b.calls, [1, 0]);
  assert.notEqual(a.stops[1], b.stops[1]);
  assert.deepEqual(a.stops.map(s => [s.i, s.via, s.tx, s.tz, s.d]),
    [[0, 0, -1, 0, 0], [1, 1, 0, 1, 5.1], [2, 0, 1, 0, 500]]);
  assert.deepEqual(b.stops.map(s => [s.i, s.via, s.name, s.d]),
    [[5, 0, '시외버스터미널', 200], [6, 1, '', 205.1], [8, 0, '종점', 1000]]);
});

test('a one-shot tile iterator produces the same selected routes as the complete regional survey', t => {
  const ix = read('coach/index');
  let routes = 0, points = 0;
  for (const id of ['jeolla', 'jeju', 'gangwon', 'chungcheong', 'gyeongnam', 'gyeongbuk', 'coach']) {
    const coach = id === 'coach';
    const keys = coach ? ix.t : read(id + '/index');
    // A real dense tile and its neighbours, in reverse file order.
    const files = keys.map(k => [k, read(id + '/t_' + k)]);
    const [key, tile] = files.reduce((a, b) => a[1].s.length > b[1].s.length ? a : b);
    const [x, z] = key.split('_').map(Number);
    const near = new Map(files.filter(([k]) => {
      const [i, j] = k.split('_').map(Number);
      return Math.abs(x - i) <= 1 && Math.abs(z - j) <= 1;
    }).reverse());
    const join = coach ? (tiles, a) => joinCoach(ix, tiles, a) : joinTiles;
    const [sx, sz] = tile.s[Math.floor(tile.s.length / 2)];
    const area = { x: sx / 10, z: sz / 10, reach: 1500 };
    const visible = s => Math.abs(area.x - s.x) < area.reach && Math.abs(area.z - s.z) < area.reach;
    const all = [...join(near.values())];
    const expected = all.filter(([, r]) => r.stops.some(visible));
    assert.ok(expected.length, id + ' ' + key);
    assert.deepEqual([...join(near.values(), area)], expected, id);
    const ride = all.at(-1);
    assert.deepEqual([...join(near.values(), { ride: ride[0] })], [ride]);
    routes += expected.length;
    for (const [, r] of expected) points += r.stops.length;
  }
  t.diagnostic(JSON.stringify({ routes, points }));
});
