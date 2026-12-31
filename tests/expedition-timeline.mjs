import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {townName} from '../public/journey/local-quiz/towns.js';
import {provinces} from '../public/journey/local-quiz/load.js';
import {chapters} from '../public/journey/local-quiz/expedition/chapters.js';
import {indexPlaces, subjects} from '../public/journey/local-quiz/expedition/itinerary.js';
import {assignment, missions} from '../public/journey/local-quiz/expedition/campaign.js';
import {fieldNotes, bindNotes} from '../public/journey/local-quiz/expedition/timeline.js';

const card = question => ({question, answer: 1, options: ['Red', 'Blue', 'Green'], why:'A colour'});
const fixture = [{stop: {cards: ['One','Two','Three','Ｏｎｅ', ' One '].map(card)}}];
assert.deepEqual(fieldNotes(fixture, [1,1], () => 'Here'), []);
const short = fieldNotes(fixture, [1,1,0,2,2], () => 'Here');
assert.deepEqual(short.map(n => n.question), ['Two','Three']);
assert.equal(bindNotes(short, 'test'), null);

function play(notes, seed, mode) {
  const game = bindNotes(notes, seed);
  const {rounds} = game.read();
  assert.ok(rounds >= 2 && rounds <= 5);
  const order = [];
  for (let i = 0; i < rounds; i++) {
    const {placed, current} = game.read();
    order.push(current);
    assert.equal(placed.length, i + 1);
    for (const bad of [-1,1.5,'0',null,NaN,placed.length + 1]) assert.equal(game.insert(bad), null);
    if (mode === 'assist') {
      assert.ok(game.hint());
      assert.equal(game.hint(), false);
    }
    const rank = notes.indexOf(current);
    const slot = placed.filter(n => notes.indexOf(n) < rank).length;
    if (mode === 'miss') {
      for (let j = 0; j < slot; j++) {
        assert.equal(game.insert(j).after, placed[j]);
        assert.equal(game.insert(j), null);
        assert.equal(game.read().low, j + 1);
      }
      for (let j = placed.length; j > slot; j--) {
        assert.equal(game.insert(j).before, placed[j - 1]);
        assert.equal(game.insert(j), null);
        assert.equal(game.read().high, j - 1);
      }
    }
    assert.equal(game.insert(slot).added, current);
    assert.equal(game.read().helped, false);
  }
  const end = game.read();
  assert.equal(end.current, undefined);
  assert.equal(game.insert(0), null);
  assert.equal(game.hint(), false);
  assert.equal(end.clean, mode === 'perfect' ? rounds : 0);
  assert.equal(new Set(end.placed).size, rounds + 1);
  assert.deepEqual(end.placed, notes.filter(n => end.placed.includes(n)));
  for (const note of notes) if (note.missed) assert.ok(end.placed.includes(note));
  return order;
}

let routes = 0;
for (const {id} of provinces) {
  const rows = ['packs', 'extra'].flatMap(d => JSON.parse(
    readFileSync(new URL('../public/journey/local-quiz/' + d + '/' + id + '.json', import.meta.url))));
  const index = indexPlaces(rows);
  for (const mission of missions) {
    for (const en of [false, true]) {
      const seed = id + '/' + mission.id;
      const stops = assignment(mission.kinds, index, chapters, rows, seed, en, []);
      if (!stops.length) continue;
      const answers = stops.flatMap(s => s.cards.map((c,i) => i ? c.answer : (c.answer + 1) % 3));
      const visits = stops.map(stop => ({stop}));
      const label = s => townName(s.cityId, en) + ' / ' +
        (s.row ? s.row[en ? 3 : 2] : subjects[s.kind][Number(en)]);
      const original = JSON.stringify({stops, answers});
      const notes = fieldNotes(visits, answers, label);
      if (en) assert.doesNotMatch(JSON.stringify(notes), /[가-힣]/);
      const order = play(notes, seed, 'perfect');
      assert.deepEqual(play(notes, seed, 'miss'), order);
      assert.deepEqual(play(notes, seed, 'assist'), order);
      play(notes.filter(n => n.visit === 0), seed, 'perfect');
      assert.equal(JSON.stringify({stops, answers}), original);
      routes++;
    }
  }
}
assert.ok(routes > 0);
console.log('Field notes, chronology, gap elimination and assisted rounds passed', routes);
