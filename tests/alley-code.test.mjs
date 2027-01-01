import assert from 'node:assert/strict';
import test from 'node:test';
import { decode, encode, merge, validate } from '../public/journey/save-code.js';
import { circuits } from '../public/journey/alley/circuits.js';
import { itinerary } from '../public/journey/alley/itinerary.js';
import { trail } from '../public/journey/alley/trail.js';

test('SWJ1 carries active multi-street walks in both encodings and rejects false checkpoints', async () => {
  const data = { cities: { 대전: 123 }, alleyBook: { circuits: {} } };
  for (const route of circuits) {
    const run = itinerary(route);
    for (const key of trail(run.game.block, run.game.state)) run.game.play(key);
    assert.ok(run.advance(0, true));
    run.game.play('watch');
    data.alleyBook.circuits[route.id] = run.snapshot();
  }
  for (const compress of [true, false]) {
    const code = await encode(data, { compress });
    const result = await decode(code);
    assert.deepEqual(result.dropped, []);
    assert.deepEqual(result.data, data);
    assert.deepEqual(merge(data, result.data), data);
  }
  const invalid = structuredClone(data);
  invalid.alleyBook.circuits.linen.legs[0][2].pop();
  assert.throws(() => validate(invalid));
});
