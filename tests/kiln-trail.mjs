import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { museumRows, sources } from '../public/journey/museum-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { expedition, near, range, strategy } from '../public/journey/kiln/trail/survey.js';
import { passport } from '../public/journey/kiln/trail/passport.js';

function store() {
  const items = new Map();
  return { getItem: key => items.get(key) ?? null, setItem: (k, v) => items.set(k, v), items };
}

// Independent decision tree over arrays of candidates and measured
// distances. No use of the game's bit masks or optimal next question.
function depth(leg, remaining, cache = new Map()) {
  if (remaining.length === 1) return 0;
  const key = remaining.join('/');
  if (cache.has(key)) return cache.get(key);
  let best = Infinity;
  for (const { row, radius } of leg.rings) {
    const yes = [], no = [];
    for (const i of remaining) {
      const pin = leg.pins[i];
      const d = Math.ceil(Math.hypot(row.x - pin.x, row.z - pin.z));
      (d <= radius ? yes : no).push(i);
    }
    if (!yes.length || !no.length) continue;
    best = Math.min(best, 1 + Math.max(depth(leg, yes, cache), depth(leg, no, cache)));
  }
  cache.set(key, best);
  return best;
}

let venues = 0, stops = 0, possible = 0, tests = 0, largest = 0;
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  const reversed = rows.slice().reverse();
  const storage = store();
  const atlas = passport(rows, province, storage);
  assert.equal(atlas.route, null);
  for (const row of rows) {
    assert.ok(atlas.open(row));
    venues++;
    const route = atlas.route;
    assert.equal(route.stamp, expedition(reversed, row).stamp);
    assert.equal(new Set([row, ...route.legs.map(l => l.pins[l.target])]).size, 4);
    const scratch = store();
    let page = passport(rows, province, scratch);
    page.open(row);
    for (const [i, leg] of route.legs.entries()) {
      const destination = leg.pins[leg.target];
      assert.equal(page.play('stamp', destination), false);
      assert.equal(page.play('undo'), false);
      assert.equal(page.play(leg.rings.length), false);
      assert.equal(depth(leg, [...leg.pins.keys()]), leg.budget);
      assert.ok(Number.isFinite(leg.budget));
      const solve = strategy(leg.rings);
      let worst = 0;
      for (const id of leg.pins.keys()) {
        let mask = (1 << leg.pins.length) - 1;
        let n = 0;
        while (solve(mask).steps) {
          const ring = leg.rings[solve(mask).index];
          const inside = range(leg.pins[id], ring.row) <= ring.radius;
          mask &= inside ? ring.mask : ~ring.mask;
          assert.ok(++n <= leg.budget);
        }
        assert.equal(mask, 1 << id);
        worst = Math.max(worst, n);
        possible++;
      }
      assert.equal(worst, leg.budget);
      for (;;) {
        const reading = leg.read(page.page.logs[i]);
        if (reading.solved) break;
        const id = reading.hint.index;
        assert.ok(page.play(id));
        assert.equal(page.play(id), false);
        assert.ok(page.play('undo'));
        assert.ok(page.play(id));
        assert.ok(atlas.play(id));
        tests++;
      }
      assert.equal(page.play('stamp', null), false);
      assert.equal(page.play('stamp', { x: destination.x + 91, z: destination.z }), false);
      page = passport(reversed, province, scratch);
      assert.equal(page.mode, 'saved');
      assert.ok(page.play('stamp', destination));
      assert.equal(page.page.seals, i + 1);
      assert.ok(atlas.play('stamp', destination));
      stops++;
    }
    assert.equal(page.play('undo'), false);
  }
  const checked = passport(reversed, province, storage);
  assert.equal(checked.mode, 'saved');
  assert.equal(checked.visits.length, rows.length);
  assert.ok(checked.visits.every(visit => visit.seals === 3));
  const [key, raw] = [...storage.items][0];
  largest = Math.max(largest, raw.length);
  for (const poison of [entry => entry.seals++, entry => entry.logs[1] = [], entry => entry.stamp += 'x']) {
    const value = JSON.parse(raw);
    poison(value.entries[0][1]);
    const invalid = JSON.stringify(value);
    storage.setItem(key, invalid);
    const blocked = passport(rows, province, storage);
    assert.equal(blocked.mode, 'protected');
    blocked.open(rows[0]);
    assert.equal(storage.getItem(key), invalid);
  }
  const fresh = store();
  const a = passport(rows, province, fresh);
  const b = passport(rows, province, fresh);
  a.open(rows[0]);
  b.open(rows[1]);
  assert.equal(b.mode, 'stale');
  assert.equal(passport(rows, province, fresh).route.home, rows[0]);
  assert.equal(passport(rows, province, null).mode, 'temporary');
}
assert.equal(near({x:0,z:0},{x:90,z:0}), true);
console.log('[PASS] Survey', venues, 'routes,', stops, 'arrivals,', possible, 'hidden locations,', tests, 'questions,', largest, 'chars max');

import { circuit, empty, apply, valid, matches, advice } from '../public/journey/kiln/woodcut/itinerary.js';
import { editions, print, carve, solutions } from '../public/journey/kiln/woodcut/plates.js';
import { register } from '../public/journey/kiln/woodcut/register.js';

// Independently place each block in forward order. For each permitted
// orientation test the visible pixels, without the reverse solver's pruning.
let arrangements = 0;
for (const design of editions) for (const n of [-1, 0, 1]) for (const mirror of [false, true]) {
  const masks = carve(design, n, mirror);
  const goal = print(masks, [0, 4, 8, 12]);
  assert.ok(goal.every(bits => bits !== 0n));
  const actual = new Set();
  function place(moves, used, layers) {
    if (used === 15) {
      arrangements++;
      if (layers.every((mask, index) => mask === goal[index])) actual.add(moves.join('/'));
      return;
    }
    for (let id = 0; id < 16; id++) {
      const block = id >> 2;
      if (used & (1 << block)) continue;
      const updated = layers.map((mask, i) => i === block ? masks[id] : mask & ~masks[id]);
      place([...moves, id], used | (1 << block), updated);
    }
  }
  place([], 0, [0n, 0n, 0n, 0n]);
  assert.deepEqual(new Set(solutions(masks, goal).map(path => path.join('/'))), actual);
}

let transfers = 0;
let circuits = 0, alternate = 0, longest = 0;
for (const [province, , url] of sources) {
  const rows = museumRows(JSON.parse(readFileSync(url)), province, { x: 0, z: 0 }, toWorld);
  const reversed = rows.slice().reverse();
  const storage = store();
  const book = register(rows, province, storage);
  for (const home of rows) for (const index of editions.keys()) {
    assert.ok(book.start(home, index));
    const { trip } = book.current;
    assert.equal(new Set([home, ...trip.stops]).size, 5);
    assert.equal(trip.stamp, circuit(reversed, home, index).stamp);
    assert.ok(trip.paths.length);
    circuits++;
    for (const shape of [0, 1, 2]) for (const offset of [-2, 0, 2]) {
      const model = transfer(trip, shape, offset);
      const guest = commission(model);
      assert.ok(guest);
      assert.deepEqual(unpack(guest.key), model);
      transfers++;
    }
    if (trip.paths.length > 1) alternate++;
    let shortest = Infinity;
    for (const candidate of trip.paths) {
      const pins = [home, ...candidate.moves.map(id => trip.stops[id >> 2]), home];
      const distance = pins.slice(1).reduce((sum, row, n) => sum +
        Math.ceil(Math.hypot(row.x - pins[n].x, row.z - pins[n].z)), 0);
      shortest = Math.min(shortest, distance);
      assert.equal(candidate.meters, distance);
      assert.deepEqual(print(trip.masks, candidate.moves), trip.goal);
    }
    assert.equal(advice(trip, []).meters, shortest);
    const bad = (trip.paths[0].moves[0] ^ 1);
    if (trip.paths.every(p => p.moves[0] !== bad)) assert.equal(advice(trip, [bad]).undo, 1);
    assert.equal(apply(trip, empty(trip), 'seal', home), null);
    assert.equal(apply(trip, empty(trip), 16, home), null);
    assert.equal(book.plan(16), false);
    assert.equal(apply(trip, empty(trip), 0, { x: Infinity, z: 0 }), null);
    for (let i = 0; i < 4; i++) {
      const action = advice(trip, book.current.entry.moves).next;
      const pin = trip.stops[action >> 2];
      if (!i) {
        assert.ok(book.plan(action));
        assert.equal(book.planned, action);
      }
      assert.equal(book.play(action, { x: pin.x + 91, z: pin.z }), false);
      assert.ok(book.play(action, pin));
      assert.equal(book.planned, null);
      assert.equal(book.plan(action), false);
      assert.equal(book.play(action, pin), false);
      assert.ok(valid(trip, book.current.entry));
    }
    assert.ok(matches(trip, book.current.entry.moves));
    assert.equal(book.play('seal', null), false);
    assert.ok(book.play('seal', home));
    assert.equal(book.play('lift', home), false);
    assert.deepEqual(book.current.entry.best, trip.paths[0].moves);
    assert.ok(book.play('again', home));
    assert.ok(book.current.entry.best);
    assert.equal(book.current.entry.moves.length, 0);
  }
  assert.equal(book.mode, 'saved');
  assert.ok(book.plan(11));
  const reopened = register(reversed, province, storage);
  assert.equal(reopened.planned, 11);
  assert.equal(reopened.mode, 'saved');
  assert.equal(reopened.works.length, rows.length * 3);
  assert.ok(reopened.works.every(w => w.entry.best));
  assert.equal(reopened.current.trip.stamp, book.current.trip.stamp);
  const [key, text] = [...storage.items][0];
  longest = Math.max(longest, text.length);
  book.start(rows[0], 0);
  reopened.start(reversed[0], 0);
  assert.equal(reopened.mode, 'stale');
  for (const bad of [{ moves: [0, 1] }, { best: [99] }, { sealed: true }, { stamp: 'different' }]) {
    const data = JSON.parse(text);
    Object.assign(data.pages[0][1], bad);
    const corrupt = JSON.stringify(data);
    storage.setItem(key, corrupt);
    const copy = register(rows, province, storage);
    assert.equal(copy.mode, 'protected');
    copy.start(rows[0], 1);
    assert.equal(storage.getItem(key), corrupt);
  }
}
assert.equal(circuits, venues * editions.length);
console.log('Print journey', circuits, 'circuits,', alternate, 'with alternatives,', arrangements, 'layouts,', longest, 'chars max');

import { puzzle, reverse, rules, straight } from '../public/journey/kiln/folding/hinges.js';
import { change, records } from '../public/journey/kiln/folding/record.js';
import { transfer } from '../public/journey/kiln/folding/screen.js';
import { commission, unpack } from '../public/journey/kiln/blueprint.js';

function foldingTests() {
  const rows = museumRows(JSON.parse(readFileSync(sources[0][2])), sources[0][0], { x: 0, z: 0 }, toWorld);
  const trip = circuit(rows, rows[0], 0);
  const files = store();
  const rack = records(trip, files);
  const rival = records(trip, files);
  let states = 0;
  for (const mode of rules.keys()) {
    const game = puzzle(trip, mode);
    const path = rack.data.paths[mode];
    const seen = new Set([straight.join()]);
    const queue = [{ row: straight, cost: 0 }];
    for (const { row, cost } of queue) {
      const position = game.find(row);
      assert.equal(position.distance, cost);
      if (cost) {
        const next = reverse(row, game.spans[position.hint]);
        assert.equal(game.find(next).distance, cost - 1);
      }
      for (const [a, b] of game.spans) {
        if (mode === 1) assert.ok(b - a <= 1);
        if (mode === 2) assert.equal(a, 0);
        const next = row.slice();
        next.splice(a, b - a + 1, ...row.slice(a, b + 1).reverse().map(n => -n));
        assert.deepEqual(reverse(next, [a, b]), row);
        if (seen.has(next.join())) continue;
        seen.add(next.join());
        queue.push({ row: next, cost: cost + 1 });
      }
    }
    assert.equal(seen.size, 120 * 32);
    states += seen.size;
    assert.equal(change(game, path, -1), false);
    assert.equal(change(game, path, 'redo'), false);
    while (game.play(path.moves).distance) {
      assert.ok(change(game, path, game.play(path.moves).hint));
    }
    assert.equal(path.best.length, game.opening.distance);
    assert.equal(change(game, path, 0), false);
    assert.ok(change(game, path, 'undo'));
    assert.equal(rack.commit(), 'saved');
    const restored = records(trip, files);
    assert.deepEqual(restored.data, rack.data);
    assert.ok(change(game, path, 'redo'));
    assert.deepEqual(game.play(path.moves).row, straight);
    assert.ok(change(game, path, 'restart'));
    assert.equal(path.best.length, game.opening.distance);
    assert.equal(rack.commit(), 'saved');
  }
  rival.data.mode = 1;
  assert.equal(rival.commit(), 'stale');
  const [key, raw] = [...files.items][0];
  for (const corrupt of [
    p => p.later.push(999), p => p.best.pop(), p => p.moves.push('0'),
    p => p.moves.push(...Array(65).fill(0)), p => p.moves.push(...p.best, 0),
  ]) {
    const record = JSON.parse(raw);
    corrupt(record.data.page.paths[0]);
    const bad = JSON.stringify(record);
    files.setItem(key, bad);
    const read = records(trip, files);
    assert.equal(read.mode, 'protected');
    read.data.mode = 1;
    read.commit();
    assert.equal(files.getItem(key), bad);
  }
  console.log('Folding screen', states, 'positions and verified undo timelines');
}
foldingTests();
console.log('Printable pottery designs verified', transfers);
