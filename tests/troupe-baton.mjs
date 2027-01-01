import assert from 'node:assert/strict';
import { revues } from '../public/journey/troupe/revues.js';
import { people } from '../public/journey/troupe/roster.js';
import { cueBooks } from '../public/journey/troupe/cue-books.js';
import { beatMoves, beatPreview, conduct, downbeat, reviewBeats, incidents } from '../public/journey/troupe/baton.js';
import { prepareConcert, rehearsal, batonOptions, performanceEntry, concertHistory } from '../public/journey/troupe/prompt-book.js';
import { lookup, opens } from '../public/journey/troupe/venues.js';
import { advance, departure, ticket, resumeTour } from '../public/journey/troupe/circuit.js';
import { roster } from '../public/journey/troupe/ensemble.js';

assert.deepEqual(Object.keys(cueBooks).sort(), revues.map(call => call.id).sort());
const seen = new Set();
const titles = new Set();
let performances = 0, rehearsed = 0;
let cheers = 0, exact = 0, missed = 0;
for (const call of revues) {
  for (const note of cueBooks[call.id]) {
    assert(incidents.some(row => row.id === note.event));
    assert(note.trade !== note.support);
    assert(!titles.has(note.text[1]));
    titles.add(note.text[1]);
    seen.add(note.event);
  }
  const team = people.slice(0, call.slots.length).map(row => row.id);
  let state = departure(call.towns[0], 7);
  for (const id of team) state = advance(state, 'crew:join.' + id);
  while (!opens(lookup.get(state.at), state.day)) state = advance(state, 'mend');
  const prepared = prepareConcert(state, call, team);
  assert(prepared.show);
  const { show, token, event } = prepared;
  const start = downbeat(show);
  assert.equal(beatPreview(show, start, { lead: 0, helper: 0, style: 0 }).error, 'invalid');
  for (const item of [
    { lead: 0, helper: -2, style: 1 },
    { lead: -1, helper: 0, style: 2 },
    { lead: 0, helper: 2.5, style: 2 },
    { lead: 0, helper: -1, style: 3 },
  ]) assert.equal(conduct(show, start, item), null);
  const accent = conduct(show, start, { lead: 0, helper: 1, style: 1 });
  assert.equal(accent.energy[0], start.energy[0] - 2);
  assert.equal(accent.energy[1], start.energy[1] - 1);
  assert.equal(beatPreview(show, accent, { lead: 0, helper: -1, style: 2 }).error, 'barred');
  const pause = conduct(show, accent, { lead: 1, helper: -1, style: 2 });
  assert.equal(pause.energy[1], start.energy[1]);
  assert.equal(pause.energy[0], start.energy[0] - 1);
  assert.equal(pause.barred, -1);
  assert.equal(beatPreview(show, { ...start, energy: start.energy.map(() => 0) },
    { lead: 0, helper: 1, style: 0 }).error, 'spent');
  for (const text of ['0', '00', '000', '0x3', '0.1', '4x1', '0x10x0', '0x0'.repeat(10)]) {
    assert.equal(rehearsal(show, text), null);
  }
  for (const strategy of ['chain', 'reserve', 'exact']) {
    const run = rehearsal(show);
    while (!run.report.complete) {
      const before = structuredClone(run.current);
      const choices = batonOptions(show, run.current, strategy);
      assert.deepEqual(run.current, before);
      assert.equal(choices.length, beatMoves(show, run.current).length);
      const option = choices[0];
      assert(choices.every(row => row.rating <= option.rating));
      const test = option.result;
      const note = show.notes[run.index];
      assert.equal(test.power, test.primary + test.role + test.secondary + test.rapport + test.surprise + test.technique);
      assert.equal(test.hit, test.power >= note.threshold || test.cheer);
      assert.equal(test.perfect, test.power === note.threshold);
      if (test.cheer) cheers++;
      if (test.perfect) exact++;
      if (!test.hit) missed++;
      assert(run.play(option.move));
      rehearsed++;
      assert.deepEqual(run.current.energy, test.energy);
      assert(run.current.energy.every((energy, i) => energy >= 0 && energy <= show.castList[i].stamina));
      assert.equal(run.current.points, before.points + test.points);
      assert.deepEqual(rehearsal(show, run.tape).current, run.current);
      if (option.follow) assert(conduct(show, run.current, option.follow));
    }
    assert.equal(beatMoves(show, run.current).length, 0);
    assert.equal(run.play({ lead: 0, helper: -1, style: 0 }), false);
    const text = token + '~' + run.tape;
    const command = 'concert:' + text;
    const replay = performanceEntry(state, text);
    assert.deepEqual(replay.run.report, run.report);
    assert.equal(advance(state, command + '0x2'), null);
    assert.equal(advance(state, command.slice(0, -3)), null);
    assert.equal(advance(state, command + '~'), null);
    assert.equal(advance(departure(state.at, state.month), command), null);
    const after = advance(state, command);
    assert(after);
    assert.equal(after.wear, state.wear + event.wear);
    assert.equal(after.day, state.day + 1);
    assert.equal(after.coins - state.coins, event.income + after.guests - event.guests);
    assert.equal(concertHistory(after).length, 1);
    assert.equal(concertHistory(after)[0].points, run.report.points);
    assert.equal(roster(after).history[0].stars, run.report.stars);
    assert.equal(after.shows[0].stars, reviewBeats(show, run.current).stars);
    assert.deepEqual(resumeTour(ticket(after)), after);
    assert(run.seek(0));
    assert.equal(run.report.complete, false);
    assert(run.seek(run.length - 1));
    assert.deepEqual(run.current, replay.run.current);
    assert(run.seek(0));
    assert(run.play({ lead: 1, helper: -1, style: 2 }));
    assert.equal(run.length, 2);
    assert.equal(run.seek(2), false);
    performances++;
  }
}
assert.equal(seen.size, incidents.length);
assert.equal(performances, 36);
assert(exact > 0);
console.log('Conducting', titles.size, 'cues,', performances, 'shows,', rehearsed, 'beats,', cheers, 'cheers,', missed, 'misses');
