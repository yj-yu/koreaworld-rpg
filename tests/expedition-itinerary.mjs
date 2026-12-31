import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {provinces} from '../public/journey/local-quiz/load.js';
import {chapters} from '../public/journey/local-quiz/expedition/chapters.js';
import {
  dayInKorea, indexPlaces, plan, prepare, restoreStops, sequence, subjects, synthetic,
} from '../public/journey/local-quiz/expedition/itinerary.js';

assert.equal(dayInKorea(Date.parse('2026-12-31T14:59:59.999Z')), '2026-12-31');
assert.equal(dayInKorea(Date.parse('2026-12-31T15:00:00Z')), '2027-01-01');
assert.equal(dayInKorea(Date.parse('2028-02-28T15:00:00Z')), '2028-02-29');
const draws = seed => Array.from({length: 100}, sequence(seed));
assert.deepEqual(draws('제주 🌾'), draws('제주 🌾'));
assert.notDeepEqual(draws('제주 🌾'), draws('제주'));
assert.ok(draws('').every(draw => draw >= 0 && draw < 1));
assert.deepEqual(Object.keys(chapters).sort(), Object.keys(subjects).sort());

const row = ['강원 고성군', 'market', 'name', 'name', 'fact', 'fact', 'register', '12'];
const other = ['경남 고성군', ...row.slice(1)];
const fake = [...row];
fake[1] = 'map';
const grouped = indexPlaces([row, [...row], other, fake, null, [], [...row, 'long'], [...row.slice(0, 7), ' ']]);
assert.equal(grouped.size, 2);
const places = [...grouped.values()].flat();
assert.equal(new Set(places.map(p => p.key)).size, places.length);
for (const group of grouped.values()) {
  assert.deepEqual(group.filter(p => p.row).map(p => p.kind), ['market']);
  assert.deepEqual(new Set(group.filter(p => !p.row).map(p => p.kind)), synthetic);
  for (const p of group) assert.deepEqual(JSON.parse(p.key), p.row ? [p.cityId, 'register', '12'] : [p.cityId, p.kind]);
}

// Normalize all choices before counting. The source can supply a spare
// distractor, but duplicate spellings alone must never create a new seat.
const item = {question: 'Which?', why: 'First', correct: 'A B', wrong: ['C', 'D']};
const pack = (part, n = 3) => Array(n).fill(part);
const prepareWith = parts => prepare(places[0], {market: () => parts}, [row], 'test', true);
for (const invalid of [null, pack(item, 2), pack(item, 6), pack(null), pack({...item, why: ' '}),
  pack({...item, wrong: ['Ａ   b', 'C']}), pack({...item, wrong: 'CD'}), pack({...item, wrong: ['C', 0]})]) {
  assert.equal(prepareWith(invalid), null);
}
const replacement = prepareWith(pack({...item, wrong: ['Ａ   b', 'C', 'D']}, 5));
for (const card of replacement.cards) {
  assert.equal(card.options[card.answer], 'A B');
  assert.deepEqual([...card.options].sort(), ['A B', 'C', 'D']);
}
assert.equal(prepare(places[0], {}, [], 'seed', false), null);

const seed = '2026-12-31';
const keys = route => route.map(stop => stop.key);
const seats = route => route.map(stop => [stop.key, stop.cards.map(card => card.answer)]);
const base = new URL('../public/journey/local-quiz/', import.meta.url);
const tried = new Set();
let hosts = 0;
for (const {id} of provinces) {
  const [primary, extra] = ['packs', 'extra'].map(d => JSON.parse(readFileSync(new URL(d + '/' + id + '.json', base))));
  const rows = [...primary, ...extra];
  const index = indexPlaces(rows);
  const route = opts => plan(index, chapters, rows, {seed, en: false, ...opts});
  const stops = route({});
  assert.equal(stops.length, 3);
  assert.equal(new Set(stops.map(p => p.cityId)).size, Math.min(3, index.size));
  assert.equal(new Set(stops.map(p => p.kind)).size, 3);
  assert.deepEqual(stops, route({}));
  assert.deepEqual(seats(stops), seats(route({en: true})));
  assert.deepEqual(restoreStops(keys(stops).reverse(), index, chapters, rows, seed, false), [...stops].reverse());
  assert.equal(restoreStops([...keys(stops).slice(0, 2), 'retired'], index, chapters, rows, seed, false), null);
  assert.equal(restoreStops(keys(stops), index, {}, rows, seed, false), null);

  const visited = new Set(keys(stops));
  const fresh = route({avoid: visited});
  assert.equal(fresh.length, 3);
  assert.ok(fresh.every(p => !visited.has(p.key)));
  for (const count of [-1, 0, 2.5, 4, '3']) assert.deepEqual(route({count}), []);
  assert.deepEqual(route({cityId: 'missing'}), []);
  assert.deepEqual(route({kind: 'missing'}), []);

  for (const cityId of index.keys()) {
    hosts++;
    const local = route({cityId});
    assert.equal(local.length, 3, cityId);
    assert.equal(new Set(keys(local)).size, 3);
    assert.ok(local.every(stop => stop.cityId === cityId));
    const one = route({cityId, kind: 'harvest'});
    assert.equal(one.length, 1);
    assert.deepEqual(route({cityId, kind: 'harvest', avoid: new Set(keys(one))}), one);
    assert.deepEqual(seats(local), seats(restoreStops(keys(local), index, chapters, rows, seed, true)));
  }
  // Exercise constrained routes even for kinds that rarely appear in
  // random draws. Some provinces have no compatible source for a topic.
  for (const kind of Object.keys(subjects)) {
    const focused = route({kind, count: 2});
    if (focused.length) tried.add(kind);
    assert.ok(focused.length <= 2 && focused.every(stop => stop.kind === kind));
    assert.deepEqual(seats(focused), seats(route({kind, count: 2, en: true})));
    for (const stop of focused) for (const card of stop.cards) {
      assert.ok(card.question && card.why);
      assert.equal(new Set(card.options).size, 3);
      assert.ok(card.options[card.answer]);
    }
  }
  const onlyPrimary = indexPlaces(primary);
  const added = [...index.values()].flat().find(p => p.row && extra.includes(p.row));
  if (added) assert.equal(restoreStops([added.key], onlyPrimary, chapters, primary, seed, true), null);
}
assert.equal(hosts, 153);
assert.deepEqual(tried, new Set(Object.keys(subjects)));
console.log('Itineraries, filters and bilingual restoration checked in', hosts, 'districts.');
