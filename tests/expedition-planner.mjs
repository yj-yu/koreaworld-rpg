import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPlanner} from '../public/journey/local-quiz/expedition/planner.js';
import {indexPlaces, restoreStops} from '../public/journey/local-quiz/expedition/itinerary.js';
import {chapters} from '../public/journey/local-quiz/expedition/chapters.js';
import {startSession} from '../public/journey/local-quiz/expedition/session.js';
import {journal} from '../public/journey/local-quiz/expedition/journal.js';

const pack = (id, dir) => JSON.parse(readFileSync(new URL(
  '../public/journey/local-quiz/' + dir + '/' + id + '.json', import.meta.url)));
const rows = [...pack('gw', 'packs'), ...pack('gw', 'extra')];
const index = indexPlaces(rows);
const places = [...index.values()].flat();
const seed = 'gw/custom';
const keyOf = option => option.place.key;
const keys = options => options.map(keyOf);
const find = (city, kind) => index.get(city).find(p => p.kind === kind).key;
const visited = find('강원 강릉시', 'market');
const attempted = new Set([visited]);

// Page a list of actual districts with one unavailable stop and one visit.
// An instrumented builder catches eager generation and repeated failed work.
const maps = places.filter(p => p.kind === 'map').reverse();
const unavailable = maps.find(p => p.cityId === '강원 강릉시');
const mapsOnly = new Map(maps.map(p => [p.cityId, [p]]));
assert.ok(maps.length >= 18);
const calls = new Set();
const builders = {
  map(input) {
    assert.ok(!calls.has(input.cityId), 'Built the same city twice');
    calls.add(input.cityId);
    return input.cityId === unavailable.cityId ? [] : chapters.map(input);
  },
};
const omitted = maps.find(p => p.cityId === '강원 고성군');
const pages = createPlanner({index: mapsOnly, builders, rows, seed, en: false, attempted: new Set([omitted.key])});
assert.equal(calls.size, 0);
assert.deepEqual(pages.page('unknown', false), {results: [], more: null});
assert.equal(calls.size, 0);
const first = pages.page('지도', true);
assert.equal(first.results.length, 8);
assert.equal(calls.size, 10); // eight shown, one unavailable, one lookahead
assert.ok(!calls.has(omitted.cityId));
assert.ok(calls.has(unavailable.cityId));
assert.ok(first.more > 8);
assert.deepEqual(pages.page('map', true), first);
assert.equal(pages.toggle(unavailable.key), false);
assert.equal(pages.toggle('unknown'), false);
assert.deepEqual(pages.selected(), []);
const second = pages.page('지도', true, first.more);
const expected = maps.filter(p => p !== omitted && p !== unavailable)
  .sort((a,b) => a.cityId.localeCompare(b.cityId, 'ko'));
assert.deepEqual(keys([...first.results, ...second.results]), expected.map(p => p.key));
assert.equal(second.more, null);
assert.equal(second.results.length, 8);
assert.equal(calls.size, maps.length - 1);
assert.equal(pages.page('고성', false).results[0].visited, true);
assert.equal(calls.size, maps.length);

for (const en of [false, true]) {
  const planner = createPlanner({index, builders: chapters, rows, seed, en, attempted});
  const search = text => planner.page(text, false).results;
  const label = en ? 'Gangneung / Gangneung Seongnam Market' : '강릉시 / 강릉성남시장';
  const match = search('  GANG-NEUNG   시장   Seong_nam  ');
  assert.deepEqual(keys(match), [visited]);
  assert.equal(match[0].label, label);
  assert.equal(match[0].visited, true);
  assert.deepEqual(keys(search('강릉시 ＳＥＯＮＧＮＡＭ deliveries')), [visited]);
  assert.deepEqual(search('강릉시 Seongnam museum'), []);
  assert.deepEqual(planner.page('강릉시 Seongnam', true).results, []);
  const first = planner.page('', false);
  const labels = first.results.map(r => r.label);
  assert.deepEqual(labels, [...labels].sort((a,b) => a.localeCompare(b, en ? 'en' : 'ko')));

  // Keep a visited stop selected even after filtering it out of the list.
  const stars = find('강원 영월군', 'starfix');
  const sky = search('영월 star navigation');
  assert.deepEqual(keys(sky), [stars]);
  const map = find('강원 고성군', 'map');
  assert.deepEqual(keys(search('강원 goseong 지도')), [map]);
  assert.deepEqual(search('경남 goseong 지도'), []);
  assert.equal(planner.toggle(visited), true);
  planner.page('', true);
  assert.equal(planner.earlier(visited), false);
  assert.equal(planner.earlier(stars), false);
  assert.equal(planner.toggle(stars), true);
  assert.equal(planner.toggle(map), true);
  const extra = find('강원 강릉시', 'heritage');
  assert.equal(planner.toggle(extra), false);
  assert.deepEqual(keys(planner.selected()), [visited, stars, map]);
  assert.equal(planner.earlier(map), true);
  assert.deepEqual(keys(planner.selected()), [visited, map, stars]);
  assert.equal(planner.toggle(visited), true);
  assert.equal(planner.toggle(extra), true);
  const order = [map, stars, extra];
  assert.deepEqual(keys(planner.selected()), order);
  const trip = planner.stops();
  assert.deepEqual(trip, restoreStops(order, index, chapters, rows, seed, en));
  assert.deepEqual(trip.map(s => s.key), order);
  const session = startSession(trip);
  while (session.current()) {
    assert.ok(session.answer(session.current().card.answer));
    assert.ok(session.advance());
  }
  const log = journal(null);
  assert.ok(log.finish('gw', session, Date.UTC(2027, 0, 1)));
  assert.deepEqual(log.stamps.map(s => s.key), order);
  assert.ok(log.stamps.every(s => s.correct === s.total));
}
console.log('Custom itineraries, bilingual search, lazy paging and completion verified');
