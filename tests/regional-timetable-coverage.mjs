// node tests/regional-timetable-coverage.mjs
// 시간표 원본과 역 근처에서 휴대폰이 실제로 읽는 타일을 비교한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TileSet, TILE } from '../scripts/regional-trains/cut-tiles.mjs';
import { decodeTile, keysNear } from '../public/props-ext/timetable/store.js';
import { finish, listPasses, nearest, timeAt } from '../public/props-ext/timetable/passes.js';
import { departuresAt } from '../public/props-ext/timetable/departures.js';

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));
const src = read('data/transit/regional-trains.json');
const index = read('public/data/regional-trains.json');
const tiles = new Map(index.tiles.map(key => [key, decodeTile(read('public/korea/tt_' + key + '.json'))]));
const expected = index.stations.map(() => []);
src.trains.forEach(([, , , , stops], train) => stops.forEach(([st, arr, dep], i) => {
  expected[st].push({ train, arr, dep, departure: i < stops.length - 1 });
}));

// Never invent calls on a missing section of track, or confuse the return
// to Hongseong with the first departure of the same train at the same station.
const missing = new Set(['군위', '추암']);
let count = 0, total = 0, complete = 0;
const compare = (a, b) => a.train - b.train || a.arr - b.arr;
for (const [st, [name, x, z]] of index.stations.entries()) {
  const local = keysNear(x, z).map(k => tiles.get(k)).filter(Boolean);
  const seen = [];
  for (const t of local) for (const p of t.passes) for (let i = 0; i < p.calls.length; i += 3) {
    if (p.calls[i] === st) seen.push({ train: p.train, arr: p.calls[i + 1], dep: p.calls[i + 1] + p.calls[i + 2] });
  }
  const calls = expected[st];
  total += calls.length;
  count += seen.length;
  if (seen.length !== calls.length && missing.has(name)) {
    assert.equal(seen.length, 0, name + ' needs mapped track first');
    continue;
  }
  assert.deepEqual(seen.sort(compare), calls.map(({ train, arr, dep }) => ({ train, arr, dep })), name);
  complete++;
  for (let wd = 0; wd < 7; wd++) {
    const want = calls.filter(c => c.departure && (src.trains[c.train][2] >> wd & 1))
      .map(c => [c.train, c.dep]).sort();
    const got = departuresAt(local, index, st, { min: 0, wd, day: 1, n: Infinity });
    assert.deepEqual(got.map(d => [d.train, d.dep]).sort(), want, name + ' weekday ' + wd);
  }
}

// Andong rounds down at the end of a Float32 way. At Eumseong the
// station centre and the track carrying the dwell are in adjacent tiles.
for (const [name, key, no] of [['안동', '9_6', 706], ['음성', '3_4', 1752]]) {
  const station = index.stations.findIndex(([label]) => label === name);
  const pos = i => index.stations[i].slice(1);
  const tile = tiles.get(key);
  const train = index.trains.findIndex(row => row[1] === no);
  const pass = tile.passes.find(p => p.train === train && p.calls[0] === station);
  assert.ok(pass?.back && pass.calls[2] > 0, name);
  const { p, D, L } = tile.ways[pass.way];
  const pts = Array.from(D, (_, i) => [p[2 * i], p[2 * i + 1]]);
  const run = { pts, D, L };
  const { passes } = finish(listPasses([run], [tile], ...pos(station), pos));
  assert.equal(passes.find(item => item.train === train).t, pass.calls[1] + pass.calls[2], name);
  assert.equal(nearest(p, D, ...pos(station)).s, L, name);
}

// The last few metres after Hayang must not undo the dwell, even
// when the onward track is missing and the tile ends at arrival.
for (const tile of tiles.values()) for (const pass of tile.passes) {
  const { p, D, L } = tile.ways[pass.way];
  const knots = [];
  for (let i = 0; i < pass.calls.length; i += 3) {
    const [, x, z] = index.stations[pass.calls[i]], arr = pass.calls[i + 1];
    const { s } = nearest(p, D, x, z);
    assert.ok(s >= 0 && s <= L);
    knots.push([s, arr, arr + pass.calls[i + 2]]);
  }
  if (!knots.length) continue;
  const end = timeAt(pass, L, pass.back ? 0 : L, knots);
  assert.ok(end >= knots.at(-1)[2], 'departure before tile exit for train ' + pass.train);
}

// A gap before the station must not turn dwell into additional travel time.
// The train waits at 12:10, departs at 12:12 and crosses the border at 12:17.
const set = new TileSet();
set.add(0, [
  { pts: [[100, 50], [TILE - 500, 50]], dep: 720, arr: 730, straight: true },
  { pts: [[TILE - 500, 50], [TILE + 500, 50]], dep: 732, arr: 742 },
], [[0, 720, 720, 100, 50], [1, 730, 732, TILE - 500, 50], [2, 742, 742, TILE + 500, 50]]);
assert.deepEqual(set.tiles.get('0_0').passes[0].slice(2), [730, 737, 1, 730, 2]);
assert.deepEqual(set.tiles.get('1_0').passes[0].slice(2), [737, 742, 2, 742, 0]);

// The close endpoint crosses a tile boundary. The distant one cannot be
// associated by time alone, even though the two are on the same train.
const edge = new TileSet();
edge.add(1, [{ pts: [[-60, 5], [-600, 5]], dep: 300, arr: 310 }],
  [[0, 300, 300, 5, 5], [1, 310, 310, 20, 5]]);
assert.deepEqual(edge.tiles.get('-1_0').passes[0].slice(4), [0, 300, 0]);
console.log('Regional timetable coverage', { count, total, complete, stations: index.stations.length });
