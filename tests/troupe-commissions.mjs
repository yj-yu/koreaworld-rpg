import assert from 'node:assert/strict';
import { calls } from '../public/journey/troupe/prompts.js';
import { scaffold, assess, cabinet, boxKey, premiere, slotCount } from '../public/journey/troupe/review.js';
import { decode, encode } from '../public/journey/troupe/score.js';
import { departure, advance, ticket, resumeTour } from '../public/journey/troupe/circuit.js';
import { lookup, opens } from '../public/journey/troupe/venues.js';

function memory(text = null) {
  return {
    getItem(key) { assert.equal(key, boxKey); return text; },
    setItem(key, value) { assert.equal(key, boxKey); text = value; },
  };
}
const storage = memory();
const shelf = cabinet(storage);
assert.equal(new Set(calls.map(call => call.id)).size, calls.length);
assert.equal(shelf.locked, false);
assert.equal(shelf.record(0, 'STD1'), false);
assert.equal(shelf.record(-1, null), false);
assert.equal(shelf.record(slotCount, null), false);
const plays = [];
for (const [i, call] of calls.entries()) {
  const code = scaffold(call);
  const score = decode(code);
  assert.ok(score);
  assert.equal(premiere(call.id, code), null);
  assert.equal(shelf.present(call.id, code), false);
  for (const [index, mark] of call.marks.entries()) {
    const cue = score.cues[index];
    const { left, right, beat, text, ...props } = mark;
    Object.assign(cue, props);
    Object.assign(cue.left, left);
    Object.assign(cue.right, right);
  }
  const report = assess(call, score);
  assert.equal(report.stars, 3);
  assert.equal(report.beats, call.budget);
  assert.ok(report.notes.every(note => note.passed && note.fields.every(field => field.met)));
  const finished = encode(score);
  plays.push(finished);
  assert.ok(shelf.present(call.id, finished));
  assert.ok(shelf.record(i % slotCount, finished));
  assert.ok(shelf.record(i % slotCount, null));
  assert.ok(shelf.revert());
  assert.equal(shelf.revert(), false);
  assert.equal(shelf.slots[i % slotCount], finished);
  const off = decode(finished);
  off.cues[0].beats++;
  assert.equal(assess(call, off).ready, false);
  assert.equal(premiere(call.id, encode(off)), null);
  const alternate = decode(finished);
  alternate.cues.at(-1).beats--;
  assert.equal(assess(call, alternate).stars, 2);
  assert.equal(shelf.present(call.id, encode(alternate)), false);
  const swapped = decode(finished);
  swapped.cast.reverse();
  assert.equal(assess(call, swapped).ready, false);
  const stage = lookup.get(call.house);
  let state = departure(stage.id, 3);
  const action = 'guest:' + call.id + '~' + finished;
  while (!opens(stage, state.day)) {
    assert.equal(advance(state, action), null);
    state = advance(state, 'mend');
  }
  const tour = advance(state, action);
  assert.equal(tour.fame, 4);
  assert.equal(tour.shows[0].index, call.id);
  assert.equal(tour.coins, state.coins + tour.guests - 6);
  assert.deepEqual(resumeTour(ticket(tour)), tour);
  assert.equal(resumeTour(ticket(tour).replace(finished, code)), null);
  assert.equal(advance(state, action + '~tail'), null);
}
assert.deepEqual(cabinet(storage).awards, shelf.awards);
assert.deepEqual(cabinet(storage).slots, shelf.slots);
const stale = cabinet(storage);
assert.ok(shelf.record(0, null));
const latest = storage.getItem(boxKey);
assert.ok(stale.record(1, null));
assert.ok(stale.locked);
assert.equal(storage.getItem(boxKey), latest);
for (const text of ['|', latest + '|broken', 'x'.repeat(22000), latest + '|launch:' + plays[0]]) {
  const invalid = memory(text);
  const book = cabinet(invalid);
  assert.equal(book.locked, true);
  assert.equal(book.awards.length, 0);
  assert.equal(book.slots.some(Boolean), false);
  assert.ok(book.record(0, plays[0]));
  assert.equal(invalid.getItem(boxKey), text);
}
const restricted = cabinet({ getItem: () => null, setItem() { throw Error('No space'); } });
assert.ok(restricted.present(calls[0].id, plays[0]));
assert.ok(restricted.locked);
assert.equal(restricted.awards.length, 1);
console.log(calls.length, 'commissions passed, including local shows, stale windows and corrupt storage');
