import assert from 'node:assert/strict';
import { galas, festival, housePlot, restoreGala } from '../public/journey/troupe/gala.js';
import { location } from '../public/journey/troupe/optics.js';
import { restoreLights } from '../public/journey/troupe/lighting.js';

assert.equal(housePlot(-1), null);
assert.equal(housePlot(2.5), null);
assert.equal(festival('missing'), null);
assert.equal(new Set(galas.map(call => call.id)).size, galas.length);
const winners = [];
for (const call of galas) {
  const run = festival(call.id);
  assert.equal(run.stats.slack, call.allowance);
  assert.equal(run.take(), false);
  assert.equal(run.rewind(), false);
  let i = 0;
  while (run.game) {
    assert.ok(run.restart());
    const board = housePlot(call.order[i]);
    assert.equal(board.par, run.game.par);
    for (let j = 0; j < board.par; j++) {
      const before = run.stats;
      assert.equal(before.complete, false);
      assert.ok(run.game.rotate(run.game.hint()));
      assert.equal(run.stats.remaining, before.remaining - 1);
      assert.equal(run.stats.turns, before.turns + 1);
      assert.equal(run.stats.slack, call.allowance);
      const loaded = restoreGala(run.code);
      assert.deepEqual(loaded.stats, run.stats);
      assert.equal(loaded.game.state, run.game.state);
    }
    assert.ok(run.take());
    assert.equal(run.index, ++i);
    const last = run.receipts.at(-1);
    assert.equal(last.stars, 3);
    assert.equal(restoreLights(last.code).report.complete, true);
    assert.equal(restoreGala(run.code).index, i);
  }
  assert.equal(run.stats.turns, run.par);
  assert.equal(run.stats.stars, 3);
  assert.equal(run.stats.complete, true);
  assert.equal(run.restart(), false);
  assert.equal(run.take(), false);
  const win = run.code;
  winners.push(win);
  assert.equal(restoreGala(win + '/-'), null);
  assert.equal(restoreGala(win.slice(0, -1)), null);
  assert.ok(run.rewind());
  assert.ok(run.game.report.complete);
  assert.ok(run.take());
  assert.equal(run.code, win);
}

const over = festival('night');
const previous = over.game.state;
const knob = over.game.plan.knobs[0];
for (let i = 0; i < 4; i++) assert.ok(over.game.rotate(knob));
assert.equal(over.game.state, previous);
assert.equal(over.stats.slack, -2);
for (const at of over.game.route()) assert.ok(over.game.rotate(at));
assert.equal(over.game.report.complete, true);
assert.equal(over.take(), false);
const fake = over.code + '/-';
assert.equal(restoreGala(fake), null);
assert.ok(over.restart());
assert.equal(over.stats.slack, 2);
assert.equal(restoreGala('STG1/night/' + location(knob).repeat(121)), null);
for (const invalid of ['STG1/roof/-', 'STG1/roof', 'STG1/night/Z3', 'STG1/roof///', null, undefined]) {
  assert.equal(restoreGala(invalid), null);
}
console.log(winners.length, 'lighting festivals completed and restored');

const { departure, advance, resumeTour, ticket } = await import('../public/journey/troupe/circuit.js');
const { libraryOfLights } = await import('../public/journey/troupe/festival-desk.js');
const { lookup, opens } = await import('../public/journey/troupe/venues.js');
let raw = null;
const storage = { getItem: () => raw, setItem: (key, text) => { raw = text; } };
const book = libraryOfLights(storage);
assert.ok(!book.locked);
for (const win of winners) {
  const run = restoreGala(win);
  book.save(run);
  assert.ok(run.rewind());
  book.save(run);
  const restored = libraryOfLights(storage);
  assert.equal(restored.resume(run.call.id).code, run.code);
  assert.ok(restored.winners.some(winner => winner.code === win));
  const place = lookup.get(run.call.home);
  let state = departure(place.id, 1);
  while (!opens(place, state.day)) state = advance(state, 'mend');
  const action = 'gala:' + win;
  assert.equal(advance(state, 'gala:' + run.code), null);
  const performed = advance(state, action);
  assert.equal(performed.wear, 4);
  assert.equal(performed.fame, 3);
  assert.equal(performed.coins, state.coins + performed.guests - 8);
  assert.deepEqual(resumeTour(ticket(performed)), performed);
  assert.equal(advance({ ...state, items: ['case'] }, action).wear, 2);
}
const protectedBook = libraryOfLights(storage);
const original = raw;
raw = original + '|Bbad';
assert.ok(libraryOfLights(storage).locked);
protectedBook.save(restoreGala(winners[0]));
assert.ok(protectedBook.locked);
assert.equal(raw, original + '|Bbad');
