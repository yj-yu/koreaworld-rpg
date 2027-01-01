import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {provinces} from '../public/journey/local-quiz/load.js';
import {missions, assignment, progress} from '../public/journey/local-quiz/expedition/campaign.js';
import {chapters} from '../public/journey/local-quiz/expedition/chapters.js';
import {indexPlaces, restoreStops} from '../public/journey/local-quiz/expedition/itinerary.js';
import {startSession} from '../public/journey/local-quiz/expedition/session.js';

const ids = ['water', 'powerLab', 'reuse', 'stageLab', 'pressLab', 'photoLab', 'gamesLab'];
const labs = missions.filter(m => ids.includes(m.id));
assert.equal(labs.length, ids.length);
assert.equal(new Set(labs.flatMap(m => m.kinds)).size, 21);
const base = new URL('../public/journey/local-quiz/', import.meta.url);
let routes = 0;
for (const {id} of provinces) {
  const rows = ['packs', 'extra'].flatMap(d => JSON.parse(readFileSync(new URL(d + '/' + id + '.json', base))));
  const index = indexPlaces(rows);
  for (const mission of labs) {
    const seed = id + '/lab/' + mission.id;
    const stops = assignment(mission.kinds, index, chapters, rows, seed, false, []);
    assert.deepEqual(stops.map(s => s.kind), mission.kinds);
    const translated = restoreStops(stops.map(s => s.key), index, chapters, rows, seed, true);
    let session = startSession(stops);
    const questions = stops.flatMap(s => s.cards);
    assert.equal(questions.length, 15);
    for (const [i, card] of questions.entries()) {
      const en = translated[Math.floor(i / 5)].cards[i % 5];
      assert.deepEqual(en.options, card.options);
      assert.equal(en.answer, card.answer);
      assert.doesNotMatch(en.question + en.why, /[가-힣]/);
      assert.match(card.question, /모의 실습/);
      assert.ok(card.why.endsWith(' = ' + card.options[card.answer]));
      assert.ok(session.answer((card.answer + Number(i % 5 === 0)) % 3));
      if (i === 7) session = startSession(translated, JSON.parse(JSON.stringify(session.snapshot())));
      assert.ok(session.advance());
    }
    assert.equal(session.summary().correct, 12);
    assert.ok(session.review());
    let retries = 0;
    while (session.current()) {
      const {card} = session.current();
      assert.ok(session.answer(card.answer));
      assert.ok(session.advance());
      retries++;
    }
    assert.equal(retries, 3);
    const stamps = session.summary().visits.map(({correct}, i) =>
      ({region: id, kind: stops[i].kind, correct, total: 5}));
    assert.equal(progress(mission, stamps, id).done, 3);
    assert.equal(session.summary().correct, 12);
    routes++;
  }
}

// Exercise both ends of every range, including zero remainders and ties.
for (const kind of labs.flatMap(m => m.kinds)) {
  for (const random of [() => 0, () => 1 - Number.EPSILON]) {
    const steps = chapters[kind]({en: true, random});
    assert.equal(steps.length, 5);
    for (const {question, correct, wrong, why} of steps) {
      assert.equal(new Set([correct, ...wrong]).size, 3);
      assert.doesNotMatch([question, correct, ...wrong, why].join(' '), /undefined|NaN|Infinity/);
      assert.match(correct, /^[0-9,]+( [^ ]+)?$/);
    }
  }
}
console.log('Workshop routes completed in both languages:', routes);
