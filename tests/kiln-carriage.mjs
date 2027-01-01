import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { commissions, forms } from '../public/journey/kiln/commissions.js';
import { course, courses, drives, navigator, start, advance, travel } from '../public/journey/kiln/carriage/road.js';
import { track } from '../public/journey/kiln/carriage/landscape.js';

// Forward label propagation independent of the suffix planner. At the
// same checkpoint two identical carts can differ only in elapsed time.
function quickest(road) {
  let frontier = [start(road)];
  for (const _ of road.stops) {
    const successors = new Map();
    for (const state of frontier) {
      for (const id of drives.keys()) {
        const out = advance(road, state, id);
        if (!out || out.stress > road.setting.limit) continue;
        const key = JSON.stringify([out.speed, out.energy, out.stress, out.pads]);
        const previous = successors.get(key);
        if (!previous || out.ticks < previous.ticks) successors.set(key, out);
      }
    }
    frontier = [...successors.values()];
  }
  frontier.sort((a, b) => a.ticks - b.ticks || a.stress - b.stress || b.pads - a.pads || b.energy - a.energy);
  return frontier[0];
}
let orders = 0;
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const row of rows) for (const order of commissions(row)) {
    for (const index of courses.keys()) {
      const road = course(order, index);
      const safe = travel(road, road.stops.map(() => 0));
      assert.equal(safe.status, 'delivered');
      assert.equal(safe.state.stress, 0);
      assert.equal(safe.state.ticks, road.stops.length * 6);
      assert.equal(safe.state.pads, road.setting.pads);
      orders++;
    }
  }
}

let samples = 0, broken = 0;
for (const [id, form] of forms.entries()) for (const index of courses.keys()) {
  const road = course({ form, seed: id * 366 + index * 71 + 205 }, index);
  const planner = navigator(road);
  const ideal = quickest(road);
  const best = travel(road, planner.best.moves);
  // Finish speed is not scored. Equal-cost arrivals can coast in at different speeds.
  for (const field of ['at', 'ticks', 'stress', 'pads', 'energy']) assert.equal(best.state[field], ideal[field]);
  assert.ok(best.state.speed >= 1 && best.state.speed <= 3);
  assert.equal(best.status, 'delivered');
  assert.ok(best.state.ticks < road.stops.length * 6);
  for (const state of best.frames) {
    const prediction = planner.solve({ ...state, ticks: state.ticks + 99 });
    assert.equal(prediction.ticks + state.ticks, ideal.ticks);
    assert.deepEqual(prediction.moves, planner.best.moves.slice(state.at));
    assert.ok(state.pads >= 0 && state.energy >= 0);
  }
  const first = start(road);
  assert.equal(advance(road, { ...first, pads: 0 }, 3), null);
  assert.equal(advance(road, { ...first, energy: 0 }, 2), null);
  assert.equal(advance(road, first, 4), null);
  assert.equal(advance(road, first, '1'), null);
  assert.equal(advance(road, best.state, 1), null);
  assert.equal(travel(road, [...planner.best.moves, 1]), null);
  let rush = start(road);
  while (rush.at < road.stops.length && rush.stress <= road.setting.limit) {
    rush = advance(road, rush, 2) || advance(road, rush, 1);
  }
  if (rush.stress > road.setting.limit) {
    broken++;
    assert.equal(planner.solve(rush), null);
    assert.equal(advance(road, rush, 0), null);
  }
  const ground = track(road);
  let level = 0;
  for (let i = 0; i < road.stops.length; i++) {
    assert.equal(ground(i * 75), level);
    assert.ok(Math.abs(ground(i * 75 - .01) - ground(i * 75 + .01)) < .001);
    level -= 12 * road.stops[i].grade;
  }
  assert.equal(ground(road.stops.length * 75 + 50), level);
  samples++;
}
assert.ok(broken > 0);
console.log('Safe cart routes', orders, 'optimality checks', samples, 'broken rushes', broken);

// A replay after reopening must still represent a legal path, even
// when a previous attempt broke or when the player rewound several stops.
const { checkpoint, steer, garage, truck } = await import('../public/journey/kiln/carriage/garage.js');
const { choices, review } = await import('../public/journey/kiln/carriage/coach.js');
const { archive } = await import('../public/journey/kiln/journal/archive.js');
let inspected = 0;
for (let city = 0; city < 4; city++) {
  const row = { name: '테스트 공방', x: city * 72, z: city * 91 };
  const book = { row, orders: commissions(row) };
  const raw = new Map();
  const storage = { getItem: key => raw.get(key) ?? null, setItem: (key, value) => raw.set(key, value) };
  const state = archive(storage, book, 'cart', garage);
  for (const [slot, order] of book.orders.entries()) for (const idx of courses.keys()) {
    const road = course(order, idx);
    const run = state.data.routes[slot][idx];
    state.data.selected[slot] = idx;
    const engine = navigator(road);
    // A cautious run sets a baseline. Lost time for each step should
    // add up to the final difference relative to the optimal delivery.
    for (const _ of road.stops) assert.ok(steer(road, run, 0));
    const slow = review(road, engine, run);
    assert.ok(slow.personal);
    assert.ok(slow.largest?.lost > 0);
    let lost = 0;
    for (const { frame } of slow.analysis.slice(0, -1)) {
      const options = choices(road, engine, frame);
      assert.equal(Math.min(...options.filter(o => !o.reason).map(o => o.cost)), 0);
      lost += options[0].cost;
      for (const option of options) {
        if (option.reason) continue;
        const path = run.moves.slice(0, frame.at).concat(option.route);
        const result = travel(road, path);
        assert.equal(result.status, 'delivered');
        assert.equal(result.state.ticks, option.finish);
        inspected++;
      }
    }
    assert.equal(lost, run.best - engine.best.ticks);
    assert.equal(checkpoint(run, -1), false);
    assert.ok(checkpoint(run, 0));
    for (const id of engine.best.moves) assert.ok(steer(road, run, id));
    assert.deepEqual(run.later, []);
    assert.equal(run.best, engine.best.ticks);
    assert.equal(review(road, engine, run).largest, null);
    const mid = Math.floor(road.stops.length / 2);
    assert.ok(checkpoint(run, mid));
    assert.equal(state.commit(), 'saved');
    const copy = archive(storage, book, 'cart', garage);
    assert.equal(copy.mode, 'saved');
    assert.deepEqual(copy.data, state.data);
    const loaded = copy.data.routes[slot][idx];
    while (loaded.later.length) assert.ok(steer(road, loaded, loaded.later.at(-1), true));
    assert.deepEqual(loaded.moves, engine.best.moves);
    assert.equal(steer(road, loaded, 0), false);
    const empty = truck();
    assert.equal(steer(road, empty, undefined, true), false);
    assert.equal(steer(road, empty, 5), false);
  }
  const [[key, text]] = raw;
  for (const damaged of ['-1', '3'.repeat(10), '5', '0'.repeat(100), '1x']) {
    const value = JSON.parse(text);
    value.data.routes[0][0][2] = damaged;
    raw.set(key, JSON.stringify(value));
    const read = archive(storage, book, 'cart', garage);
    assert.equal(read.mode, 'protected');
    assert.equal(read.commit(), 'protected');
    assert.equal(raw.get(key), JSON.stringify(value));
  }
}
console.log('Cart coaching checked', inspected, 'safe alternatives and 36 restored routes');

import { yard, green, probe, neighbour, streets } from '../public/journey/kiln/yard/routes.js';
import { blank, play, codec, directions, replay, limit } from '../public/journey/kiln/yard/guide.js';

// Use the same itinerary in every rotated and reflected courtyard. A
// reflection swaps left and right, while the signal schedule is unchanged.
function reflect(path) {
  return path.replace(/[23]/g, digit => digit === '2' ? '3' : '2');
}
const routes = new Map();
let deliveries = 0, blocked = 0, signals = 0;
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  for (const row of rows) for (const order of commissions(row)) {
    for (const index of streets.keys()) {
      const map = yard(order, index);
      const key = [index, map.initial.phase, ...map.stops.map(id => map.tiles[id])].join('/');
      const flip = order.seed & 4;
      if (!routes.has(key)) {
        const solve = directions(map);
        const path = solve(map.initial);
        assert.ok(path && path.length < limit);
        routes.set(key, flip ? reflect(path) : path);
        const result = replay(map, path);
        assert.ok(result.done);
        const game = blank();
        result.frames.slice(0, -1).forEach((state, i) => {
          assert.equal(solve(state), path.slice(i));
          assert.ok(play(map, game, Number(path[i])));
          for (const turn of [2, 3]) {
            const handle = neighbour(state.cart, state.dir);
            const nextDir = (state.dir + (turn === 2 ? 3 : 1)) % 4;
            const corner = neighbour(handle, nextDir);
            const tip = neighbour(state.cart, nextDir);
            const obstacle = [tip, corner].some(id => id === -1 || map.tiles[id] === '#' ||
              !green(map.tiles[id], state.phase));
            assert.equal(!!probe(map, state, turn).next, !obstacle);
            if (obstacle) blocked++;
          }
          if (index && Number(path[i]) === 4) signals++;
        });
        assert.equal(game.best, path);
        assert.equal(play(map, game, 1), false);
        assert.ok(play(map, game, 'back'));
        const book = { orders: [order] };
        const save = codec.fresh(book);
        save[0][index] = game;
        const restored = codec.decode(book, structuredClone(save))[0][index];
        assert.ok(play(map, restored, 'redo'));
        assert.equal(restored.path, path);
        assert.ok(play(map, restored, 'clear'));
        assert.equal(restored.best, path);
        assert.equal(restored.future, '');
        for (const field of ['path', 'future', 'best']) {
          const bad = structuredClone(save);
          bad[0][index][field] = path + '0';
          assert.throws(() => codec.decode(book, bad));
        }
      }
      const steps = routes.get(key);
      const result = replay(map, flip ? reflect(steps) : steps);
      assert.ok(result?.done, row.name);
      assert.equal(result.state.cart, map.stops.at(-1));
      deliveries++;
    }
  }
}
assert.ok(signals && blocked);
assert.equal(deliveries, orders);
assert.equal(neighbour(7, 1), -1);
assert.equal(neighbour(8, 3), -1);
const crossing = yard({ seed: 47 }, 1);
assert.equal(replay(crossing, '4'.repeat(limit + 1)), null);
assert.equal(replay(crossing, '0x1'), null);
assert.equal(play(crossing, blank(), 'redo'), false);
console.log('Alley deliveries', deliveries, 'routes', routes.size, 'signal waits', signals, 'blocked swings', blocked);

// Every fold path occurs once in a full rotation of samples. Other
// solutions to a sample can reach different destinations as well.
import { manifest, loadParcel, parcelRoute } from '../public/journey/kiln/bojagi/manifest.js';
import { fold, spread, wrapping } from '../public/journey/kiln/bojagi/fold.js';

function parcelTests() {
  const row = { name: '달그릇', x: 93, z: 42 };
  const book = { row, orders: commissions(row) };
  const store = new Map();
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const record = archive(storage, book, 'parcel', manifest);
  const stale = archive(storage, book, 'parcel', manifest);
  const codes = [];
  for (let i = 0; i < 256; i++) {
    const code = i.toString(4).padStart(4, '0');
    if (parcelRoute(book.orders[0], code)) codes.push(code);
  }
  assert.equal(codes.length, 96);
  const surfaces = codes.map(code => [...code].map(Number).reduce(fold, spread()));
  for (const [slot, order] of book.orders.entries()) {
    const routes = record.data[slot];
    const seen = new Set();
    for (let round = 0; round < 96; round++) {
      const sample = wrapping(order, round);
      const key = JSON.stringify(sample.target);
      const code = codes[surfaces.findIndex(sheet => JSON.stringify(sheet) === key)];
      const route = loadParcel(routes, order, round, code);
      assert.ok(route);
      seen.add(route.index);
      const { pads, energy } = route.parcel.extra;
      assert.equal(pads + energy, 2);
      const original = course(order, route.index);
      assert.equal(route.setting.pads, original.setting.pads + pads);
      assert.equal(route.setting.energy, original.setting.energy + energy);
      assert.equal(original.stops[3].wind, 0);
      assert.equal(Math.abs(route.stops[3].wind), 1);
      const { run } = routes.get(code);
      for (const _ of route.stops) assert.ok(steer(route, run, 0));
      assert.ok(Number.isFinite(run.best));
      assert.ok(checkpoint(run, 3));
      // Re-boarding the same parcel must not wipe its checkpoint.
      loadParcel(routes, order, round, code);
      assert.equal(routes.get(code).run, run);
      const wrong = codes[surfaces.findIndex(sheet => !sample.matches(sheet))];
      assert.equal(loadParcel(routes, order, round, wrong), null);
    }
    assert.equal(seen.size, 3);
    assert.equal(routes.size, 96);
  }
  assert.equal(record.commit(), 'saved');
  const reopened = archive(storage, book, 'parcel', manifest);
  assert.equal(reopened.mode, 'saved');
  assert.deepEqual(reopened.data, record.data);
  const [key, original] = [...store.entries()][0];
  assert.ok(original.length < 24000);
  stale.data[0].set(codes[0], reopened.data[0].get(codes[0]));
  assert.equal(stale.commit(), 'stale');
  assert.equal(store.get(key), original);
  for (const corrupt of [
    row => row[0][0] = '0000', row => row[0][1] = 96,
    row => row[0][2] = '444', row => row[0][3] = '0'.repeat(15),
    row => row[0][4] = '00', row => row[1] = row[0],
  ]) {
    const value = JSON.parse(original);
    corrupt(value.data[0]);
    const bad = JSON.stringify(value);
    store.set(key, bad);
    const protectedRun = archive(storage, book, 'parcel', manifest);
    assert.equal(protectedRun.commit(), 'protected');
    assert.equal(store.get(key), bad);
  }
  console.log('Parcel delivery', 3 * codes.length, 'journeys, full manifest', original.length, 'chars');
}
parcelTests();
