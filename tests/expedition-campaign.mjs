import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {provinces} from '../public/journey/local-quiz/load.js';
import {chapters} from '../public/journey/local-quiz/expedition/chapters.js';
import {indexPlaces, prepare, restoreStops, subjects} from '../public/journey/local-quiz/expedition/itinerary.js';
import {
  assignment, mastered, missions, progress, retryRoute,
} from '../public/journey/local-quiz/expedition/campaign.js';

for (const [total, threshold] of [[3, 2], [4, 3], [5, 4]]) {
  for (let correct = 0; correct <= total; correct++) {
    assert.equal(mastered({correct, total}), correct >= threshold);
  }
}
assert.equal(new Set(missions.map(m => m.id)).size, missions.length);
for (const mission of missions) {
  for (const pair of [mission.title, mission.story]) {
    assert.match(pair[0], /[가-힣]/);
    assert.doesNotMatch(pair[1], /[가-힣]/);
    assert.ok(pair[1].trim());
  }
  assert.equal(new Set(mission.kinds).size, mission.kinds.length);
  assert.ok(mission.kinds.every(k => subjects[k] && chapters[k]));
  const [first, second] = mission.kinds;
  const failed = {region: 'gw', kind: first, correct: 3, total: 5};
  const passed = {...failed, correct: 4};
  const unrelated = {...passed, region: 'cb', kind: second};
  const stamps = [unrelated, failed, passed, {...passed}];
  assert.deepEqual(progress(mission, stamps, 'gw'), {done: 1, missing: mission.kinds.slice(1)});
  assert.deepEqual(progress(mission, stamps, 'cb'), {done: 1, missing: mission.kinds.filter(k => k !== second)});
  assert.deepEqual(progress(mission, stamps, 'gg'), {done: 0, missing: mission.kinds});
}

const keys = stops => stops.map(s => s.key);
const seats = stops => stops.map(s => s.cards.map(c => c.answer));
const base = new URL('../public/journey/local-quiz/', import.meta.url);
const available = new Set();
let routes = 0;
for (const {id} of provinces) {
  const rows = ['packs', 'extra'].flatMap(d => JSON.parse(readFileSync(new URL(d + '/' + id + '.json', base))));
  const index = indexPlaces(rows);
  const all = [...index.values()].flat();
  for (const mission of missions) {
    const seed = id + '/' + mission.id;
    const run = (en, stamps = []) => assignment(mission.kinds, index, chapters, rows, seed, en, stamps);
    const stops = run(false);
    // No badge route if the pack has no source for even one step. Look
    // up availability directly, including builders that decline the row.
    const supported = mission.kinds.every(kind => all.some(p =>
      p.kind === kind && prepare(p, chapters, rows, seed, false)));
    assert.equal(stops.length, supported ? mission.kinds.length : 0, seed);
    if (!supported) {
      assert.deepEqual(run(true), []);
      continue;
    }
    routes++;
    available.add(mission.id);
    assert.deepEqual(stops.map(s => s.kind), mission.kinds);
    assert.equal(new Set(keys(stops)).size, stops.length);
    assert.deepEqual(run(false), stops);
    assert.deepEqual(keys(run(true)), keys(stops));
    assert.deepEqual(seats(run(true)), seats(stops));
    assert.deepEqual(restoreStops(keys(stops), index, chapters, rows, seed, false), stops);

    const stamps = stops.map(({key, kind, cards}) =>
      ({key, kind, region: id, day: '2026-12-31', correct: cards.length, total: cards.length}));
    assert.deepEqual(progress(mission, stamps, id), {missing: [], done: stops.length});
    assert.deepEqual(retryRoute(index, chapters, rows, seed, false, stamps), []);
    stamps[0].correct = 0;
    assert.deepEqual(progress(mission, stamps, id), {missing: [stops[0].kind], done: stops.length - 1});
    const retrySeed = seed + '/retry';
    const retry = retryRoute(index, chapters, rows, retrySeed, false, stamps);
    assert.deepEqual(keys(retry), [stops[0].key]);
    assert.deepEqual(retry, restoreStops(keys(retry), index, chapters, rows, retrySeed, false));
    assert.deepEqual(seats(retry), seats(retryRoute(index, chapters, rows, retrySeed, true, stamps)));
    assert.deepEqual(run(false, stamps).map(s => s.kind), mission.kinds);
  }
}
assert.deepEqual(available, new Set(missions.map(m => m.id)));

// Controlled source layout. A different district beats an unseen venue
// in the same town. For equally new districts an unvisited venue wins.
const site = (cityId, kind, key) => ({cityId, kind, key, row: null});
const index = new Map([
  ['A', [site('A', 'guide', 'start'), site('A', 'meal', 'local'), site('A', 'meal', 'backup')]],
  ['B', [site('B', 'meal', 'away'), site('B', 'meal', 'other'), site('B', 'disabled', 'broken')]],
]);
const build = ({random}) => Array.from({length: 3}, () =>
  ({question: 'Question ' + random(), correct: 'X', wrong: ['Y', 'Z'], why: 'Explanation'}));
const builders = {guide: build, meal: build, disabled: () => []};
const schedule = (seed, visited) => assignment(['guide', 'meal'], index, builders, [], seed, true, visited);
for (let i = 0; i < 15; i++) {
  const seed = 'visit/' + i;
  assert.deepEqual(keys(schedule(seed, [{key: 'away'}])), ['start', 'other']);
  assert.equal(schedule(seed, [{key: 'away'}, {key: 'other'}])[1].cityId, 'B');
  for (const kind of ['disabled', 'absent']) {
    assert.deepEqual(assignment(['guide', kind], index, builders, [], seed, false, []), []);
  }
}

// Compare fractions, not raw counts. An old 2/5 precedes a new 2/5,
// and both precede a 2/4. Invalid and retired sites cannot use a slot.
const stamp = (key, correct, total, day) => ({key, correct, total, day: '2026-12-0' + day});
const records = [
  stamp('backup', 2, 4, 1), stamp('retired', 0, 4, 2), stamp('away', 2, 5, 5),
  stamp('start', 1, 3, 6), stamp('other', 2, 3, 7), stamp('local', 2, 5, 2), stamp('broken', 0, 3, 1),
];
const original = structuredClone(records);
const retry = seed => retryRoute(index, builders, [], seed, true, records);
assert.deepEqual(keys(retry('first')), ['start', 'local', 'away']);
assert.deepEqual(keys(retry('second')), keys(retry('first')));
assert.notEqual(retry('first')[0].cards[0].question, retry('second')[0].cards[0].question);
assert.deepEqual(records, original);
assert.deepEqual(retryRoute(index, builders, [], 'none', false, []), []);
console.log('Campaign assignments and retries verified across', routes, 'province missions.');
