import assert from 'node:assert/strict';
import { commissions } from '../public/journey/kiln/commissions.js';
import { navigator, travel } from '../public/journey/kiln/carriage/road.js';
import { roster, dispatcher, shifts, quotes } from '../public/journey/kiln/relay/dispatch.js';
import { dispatch, codec, schedule } from '../public/journey/kiln/relay/shift.js';
import { archive } from '../public/journey/kiln/journal/archive.js';

// Enumerate the six delivery assignments and all combinations of crew
// bids, without reading the planner's budget transitions or estimates.
function enumerate(grid, shift) {
  let min = Infinity, count = 0;
  const [a, b, c] = shift.order;
  for (const left of grid) for (const middle of grid) for (const right of grid) {
    if (new Set([left, middle, right]).size !== 3) continue;
    for (const x of left[a].offers) for (const y of middle[b].offers) for (const z of right[c].offers) {
      if (x.pads + y.pads + z.pads > shift.pads || x.energy + y.energy + z.energy > shift.energy) continue;
      min = Math.min(min, x.ticks + y.ticks + z.ticks);
      count++;
    }
  }
  return { min, count };
}

function checkShortRoute(road) {
  const short = { ...road, stops: road.stops.slice(0, 5) };
  const frontier = quotes(short);
  for (let i = 0; i < 4 ** 5; i++) {
    const moves = [...i.toString(4).padStart(5, '0')].map(Number);
    const result = travel(short, moves);
    if (result?.status !== 'delivered') continue;
    const { energy, pads, ticks } = result.state;
    assert.ok(frontier.some(q => q.energy <= short.setting.energy - energy &&
      q.pads <= short.setting.pads - pads && q.ticks <= ticks));
  }
}

let runs = 0, bids = 0, losses = 0;
for (let x = 0; x < 12; x++) {
  const row = { x: 73 * x, z: 91 - x };
  const book = { row, orders: commissions(row) };
  const grid = roster(book);
  for (const { road, offers } of grid.flat()) {
    assert.equal(offers[0].ticks, navigator(road).best.ticks);
    assert.ok(offers.some(q => !q.energy && !q.pads));
    checkShortRoute(road);
    for (const q of offers) {
      const actual = travel(road, [...q.script].map(Number));
      assert.equal(actual.status, 'delivered');
      assert.equal(actual.state.ticks, q.ticks);
      assert.equal(road.setting.energy - actual.state.energy, q.energy);
      assert.equal(road.setting.pads - actual.state.pads, q.pads);
      assert.ok(!offers.some(p => p !== q && p.ticks <= q.ticks && p.energy <= q.energy && p.pads <= q.pads));
      bids++;
    }
  }
  let raw = null;
  const storage = { getItem: () => raw, setItem: (_, text) => { raw = text; } };
  for (const [index, shift] of shifts.entries()) {
    const { min, count } = enumerate(grid, shift);
    runs += count;
    const engine = schedule(book, index);
    assert.equal(dispatcher(grid, shift).best, min);
    assert.equal(engine.best, min);
    const slot = archive(storage, book, 'relay', codec);
    slot.data.mode = index;
    const day = slot.data.days[index];
    assert.equal(dispatch(day, engine, '2/999'), false);
    for (let i = 0; i < 3; i++) {
      const run = engine.inspect(day.plan);
      const pick = run.choices.find(q => engine.inspect([...day.plan, q.id]).earliest === min);
      assert.ok(dispatch(day, engine, pick.id));
      assert.equal(dispatch(day, engine, pick.id), false);
      assert.equal(slot.commit(), 'saved');
      assert.deepEqual(archive(storage, book, 'relay', codec).data, slot.data);
    }
    assert.deepEqual(day.best, day.plan);
    const best = day.best.slice();
    day.plan = [];
    for (let i = 0; i < 3; i++) {
      const choices = engine.inspect(day.plan).choices;
      assert.ok(dispatch(day, engine, choices.at(-1).id));
    }
    const final = engine.inspect(day.plan);
    assert.equal(final.legs.reduce((sum, leg) => sum + leg.loss, 0), final.state.ticks - min);
    losses += final.state.ticks - min;
    assert.deepEqual(day.best, best);
    const old = raw;
    const tampered = JSON.parse(raw);
    tampered.data.days[index].best.pop();
    raw = JSON.stringify(tampered);
    assert.equal(archive(storage, book, 'relay', codec).mode, 'protected');
    raw = old;
  }
}
assert.ok(losses > 0);
console.log('[PASS] Moonware dispatch', bids, 'bids,', runs, 'feasible assignments, 36 shifts');
