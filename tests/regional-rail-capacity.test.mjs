import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trainGuide } from '../public/app-ext/regional/access/train-guide.js';
import { trainStop } from '../public/app-ext/regional/access/rail-data.js';
import { rankPairs, rankStationPairs } from '../public/app-ext/regional/access/link-pairs.js';

const { places } = JSON.parse(readFileSync('public/korea/rail-links/direct.json'));
const station = name => trainStop(places.find(p => p[0] === name));

function guide(t) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url);
    return new Response(readFileSync(url));
  });
  const ctx = { signal: new AbortController().signal, enN: s => s };
  const run = (command, state, value = 0) => trainGuide(command, String(value), state.access, ctx);
  return { requests, run };
}

test('one remaining stop admits Monday train 1760 without losing timetable alternatives', async t => {
  const { requests, run } = guide(t);
  const stops = ['강릉역', '봉양역', '각계역', '목포역'].map(station);
  const leg = await run('trainleg', { access: { stops } }, 1);
  assert.equal(requests.length, 1, 'select from the compact graph without opening boards');
  const { results } = leg.access;
  assert.equal(results.length, 8);
  assert.ok(results.every((p, i) => !i || p.total >= results[i - 1].total));
  const index = results.findIndex(p => places[p.from][0] === '봉양역' && places[p.to][0] === '대전역');
  assert.notEqual(index, -1);
  assert.equal(results[index].start, 0);
  const ride = await run('trainpair', leg, index);
  assert.match(ride.head, /1760, 19:21 → 21:27/);
  const changed = await run('trainadd', ride);
  assert.deepEqual(changed.access.stops, [...stops.slice(0, 2), station('대전역'), ...stops.slice(2)]);
  assert.equal(requests.length, 2);

  // These eight closer pairs all need two insertions. Keep the same list
  // when it fits in full or when a full itinerary is only browsing.
  const open = await run('trainleg', { access: { stops: stops.slice(1, 3) } });
  const full = await run('trainleg', { access: { stops: [...stops, station('부산역')] } }, 1);
  assert.deepEqual(full.access.results, open.access.results);
  assert.ok(open.access.results.every(p => p.start && p.end));
  assert.deepEqual(results.slice(0, 7), open.access.results.slice(0, 7));
  const timetable = await run('trainpair', full);
  assert.ok(timetable.access.calls.length);
  assert.doesNotMatch(timetable.head, /access:trainadd/);
});

test('both endpoint directions work and the 30 km cutoff is inclusive', () => {
  const from = ['start', '', 'p', 0, 0], to = ['end', '', 'p', 100000, 0];
  const stops = Array.from({ length: 9 }, (_, i) => ['near', i + 1, 0]);
  stops.push(['near end', 99999, 0], ['end', 100000, 0], ['start', 0, 0],
    ['far end', 70000, 0], ['outside', 69999, 0]);
  const near = (i, visit) => { if (i < 9) visit(9); };
  const all = (i, visit) => {
    near(i, visit);
    if (i === 8) visit(10);
    if (i === 11) { visit(12); visit(13); }
  };
  assert.deepEqual(rankStationPairs(stops, from, to, near, 1), rankPairs(stops, from, to, near));
  const choices = rankStationPairs(stops, from, to, all, 1);
  assert.deepEqual(choices.map(p => p.to), [9, 9, 9, 9, 9, 9, 10, 12]);
  assert.deepEqual(choices.map(p => p.total), [2, 3, 4, 5, 6, 7, 9, 30000]);
});

test('a transfer only needs one slot when both endpoint pins are already stations', async t => {
  const { run } = guide(t);
  const stops = ['강릉역', '동대구역', '가남역', '목포역'].map(station);
  const options = async pins => {
    const leg = await run('trainleg', { access: { stops: pins } }, 1);
    return run('trainxto', await run('trainxfrom', await run('trainx', leg)));
  };
  const list = await options(stops);
  const trip = await run('trainxadd', list);
  assert.deepEqual(trip.access.stops, [...stops.slice(0, 2), station('충주역'), ...stops.slice(2)]);
  const full = await options([...stops, station('부산역')]);
  assert.deepEqual(full.access.options, list.access.options);
  assert.doesNotMatch(full.head, /access:trainxadd/);
});
