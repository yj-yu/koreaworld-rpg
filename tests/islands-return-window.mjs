import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { edges, itineraries, next } from '../public/journey/islands/network.js';
import { piers } from '../public/journey/islands/piers.js';
import { prepare, remaining, validPlan } from '../public/journey/islands/connections.js';
import { rescue } from '../public/journey/islands/log.js';
import {
  before, lastConnection, localPier, mainlandOptions, matchingExit, visitWindow,
} from '../public/journey/islands/return-window.js';

// Compare the reverse search with the production forward planner on every
// connected pair. The next minute must be too late for the whole journey,
// even if a completely different route becomes preferable.
let pairs = 0;
for (const from of Object.keys(piers)) {
  for (const line of edges(from)) {
    for (let deadline = 0; deadline < 1440; deadline++) {
      const last = before(line, deadline);
      if (!last) {
        assert.ok(next(line, 0).end > deadline, line.id);
      } else {
        assert.ok(last.end <= deadline);
        assert.deepEqual(last, next(line, last.start));
        assert.ok(next(line, last.start + 1).end > deadline, line.id);
      }
    }
  }

  const earliest = itineraries(from, 0);
  for (const row of earliest) {
    pairs++;
    // A targeted journey must reproduce the same transfer choices and
    // exact arrival time, including when the first departure is tomorrow.
    for (const minute of [0, 405, 1090, 1680]) {
      const full = itineraries(from, minute).find(trip => trip.to === row.to);
      assert.deepEqual(itineraries(from, minute, { target: row.to }), [full]);
    }
    const last = lastConnection(from, row.to);
    if (row.end >= 1440) {
      assert.equal(last, null);
      continue;
    }
    assert.equal(last.from, from);
    assert.equal(last.to, row.to);
    assert.ok(validPlan(prepare(last)));
    assert.ok(last.end < 1440);
    for (const [i, leg] of last.legs.entries()) {
      if (i) assert.ok(last.legs[i - 1].end + 15 <= leg.start);
      assert.deepEqual(next(leg, leg.start), { start: leg.start, end: leg.end });
    }
    const lastChance = itineraries(from, last.start).find(q => q.to === row.to);
    const late = itineraries(from, last.start + 1).find(q => q.to === row.to);
    assert.ok(lastChance.end < 1440);
    assert.ok(late.end >= 1440, from + '/' + row.to);
  }
}

assert.equal(lastConnection('udo', 'pohang'), null);
assert.equal(lastConnection('wando', 'wando'), null);
assert.equal(lastConnection('unknown', 'udo'), null);
assert.equal(lastConnection('udo', 'seong', NaN), null);
assert.equal(lastConnection('udo', 'seong', 1440), null);
assert.equal(lastConnection('udo', 'seong', 419), null);
assert.equal(lastConnection('udo', 'seong', 420).start, 405);
assert.equal(before(null, 700), null);

// A long Yeosu transfer chain mixes ferries and land links. The deadline
// belongs to the last boat, not the first crossing or a transfer.
const crossing = lastConnection('yeokpo', 'sonjuk', 1075);
assert.deepEqual(crossing.legs.map(e => e.to), [
  'seogoji', 'ando', 'uhak', 'yusong', 'yeocheon', 'songgo',
  'jabong', 'gaedo', 'jedo', 'yeosu', 'sonjuk',
]);
assert.equal(crossing.start, 450);
assert.equal(crossing.end, 1075);
assert.equal(lastConnection('yeokpo', 'sonjuk', 1075, true), null);
assert.equal(lastConnection('yeokpo', 'sonjuk', 1074), null);

// A 15 minute transfer is allowed. The trip via Jodo is still viable at
// exactly 15:45 but one minute of extra sightseeing misses the connection.
const jodo = lastConnection('gwan', 'paeng');
assert.deepEqual(jodo.legs.map(e => [e.from, e.start, e.end]), [
  ['gwan', 945, 990], ['chang', 1005, 1045],
]);
const outbound = itineraries('paeng', 0).find(q => q.to === 'gwan');
const stay = jodo.start - outbound.end;
assert.equal(visitWindow(outbound, stay).sameDay, true);
assert.equal(visitWindow(outbound, stay).spare, 0);
assert.equal(visitWindow(outbound, stay + 1).sameDay, false);
assert.equal(visitWindow(outbound, stay + 1).spare, -1);
assert.equal(visitWindow(outbound, 0), null);
assert.equal(visitWindow(undefined, 60), null);

// A same-day departure that leaves less than the minimum visit is
// unusable, including when the first leg back is an on-island transfer.
for (const [from, to, minute, gap] of [
  ['seong', 'udo', 1050, 0], ['seong', 'udo2', 1050, 0],
  ['udo', 'seong', 1065, 0], ['udo2', 'seong', 1065, 0],
  ['jeju', 'udo', 935, 0], ['jeju', 'udo2', 935, 0],
  ['udo', 'jeju', 825, 10], ['udo2', 'jeju', 825, 10],
  ['chuja', 'seong', 690, 10],
]) {
  const [there] = itineraries(from, minute, { target: to });
  assert.equal(lastConnection(to, from).start - there.end, gap);
  const visit = visitWindow(there, 15);
  assert.equal(visit.sameDay, false);
  assert.equal(visit.last, null, from + '/' + to);
  assert.equal(visit.spare, null);
  assert.ok(visit.back.end >= 1440);
}

const late = itineraries('wando', 1397).find(q => q.to === 'udo');
assert.ok(late.end > 1440);
assert.equal(visitWindow(late, 60).sameDay, false);
// Do not truncate a date before adding the requested stay.
assert.ok(visitWindow(late, 240).back.legs[0].start >= late.end + 240);

// At 11:31 the traveller has missed the 11:30 crossing to Jeju.
// The unrestricted planner can use Wando, then go back to sea and
// reach Jeju earlier. An exit search ends on reaching Wando, but the
// later Chuja to Jeju sailing still connects to Nokdong and Mokpo.
for (const minute of [690, 691, 705, 706]) {
  const choices = mainlandOptions('chuja', minute, 'nok');
  assert.deepEqual(choices.map(q => q.to), ['wando', 'nok', 'mokpo']);
  for (const q of choices.slice(1)) {
    assert.deepEqual(q.legs.map(e => e.from), ['chuja', 'jeju']);
    assert.equal(q.home, q.to === 'nok');
    assert.equal(q.last, null);
    assert.ok(q.end > 1440);
    assert.deepEqual(matchingExit(q, minute).stops, ['chuja', 'jeju', q.to]);
  }
}
assert.deepEqual(itineraries('udo', 390, { target: 'pohang' }), []);
assert.deepEqual(itineraries('udo', 390, { target: 'udo' }), []);
assert.equal(visitWindow({ legs: [{}], to: 'udo', end: 100 }, 60), null);

const exits = mainlandOptions('udo', 360, 'wando');
assert.deepEqual(exits.map(q => q.to), ['wando', 'nok', 'mokpo']);
assert.equal(exits[0].home, true);
assert.equal(exits[0].last.start, 735);
assert.deepEqual(exits[0].last.legs.map(e => !!e.land), [false, true, false]);
assert.deepEqual(matchingExit(exits[0], 360).stops, ['udo', 'seong', 'jeju', 'wando']);
assert.equal(matchingExit(exits[0], 800), null);
assert.equal(matchingExit(exits[0], NaN), null);
assert.equal(matchingExit(null, 360), null);
const onFoot = mainlandOptions('seong', 360, 'wando')[0];
assert.ok(onFoot.legs[0].land);
assert.ok(matchingExit(onFoot, 361));
assert.equal(matchingExit(onFoot, 900), null);
assert.deepEqual(mainlandOptions('wando', 360), []);
assert.deepEqual(mainlandOptions('x', 360), []);
assert.deepEqual(mainlandOptions('udo', Infinity), []);

for (const [id, p] of Object.entries(piers)) {
  if (!p.island) {
    assert.equal(localPier(p), null);
    continue;
  }
  assert.equal(localPier(p).id, id);
  assert.ok(rescue({}, p));
  for (const time of [0, 390, 660, 1080, 1439]) {
    const options = mainlandOptions(id, time);
    assert.ok(options.length, id);
    const exits = new Set(options.map(q => q.to));
    for (const [home, port] of Object.entries(piers)) {
      if (port.island) continue;
      const back = rescue({ home }, p);
      assert.ok(exits.has(back), id + ' via ' + home + ' returned to ' + back);
      if (exits.has(home)) assert.equal(back, home);
      else assert.equal(back, rescue({}, p));
    }
    for (const route of options) {
      assert.ok(route.legs.every(e => piers[e.from].island));
      assert.ok(!piers[route.to].island);
      assert.equal(Boolean(route.last), route.end < 1440);
      const plan = matchingExit(route, time);
      assert.ok(validPlan(plan));
      assert.equal(remaining(plan, time).end, route.end);
    }
  }
}
// Outside the terminal's 180 m boarding area, the road side must not
// offer a return from a different island across the water.
const offset = (id, x, z) => ({
  lat: piers[id].lat - z / 110950,
  lon: piers[id].lon + x / 88237.38,
});
for (const [id, x, z] of [
  ['sammok', 0, 300], ['jangbong', 1560, 0], ['deok', 0, 520],
  ['janggo', 1960, -160], ['ui', 1200, 920],
]) {
  const other = offset(id, x, z);
  assert.equal(localPier(other), null, id);
  assert.equal(rescue({}, other), null, id);
}
for (const [id, x, z] of [
  ['jangbong', -6680, -3200], ['deok', -5160, -4960],
  ['janggo', 480, -1720], ['ui', -3400, 3040],
]) {
  assert.equal(localPier(offset(id, x, z)).id, id);
}

// Walk connected dry cells in the game terrain, independently of the
// rectangular recovery bounds. Jongdal and Hado are on Jeju even where
// Haumokdong is closer across open water. Udo keeps both departure points.
const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const position = (x, z) => ({ lat: origin.lat - z / origin.kz, lon: origin.lon + x / origin.kx });
function checkCoast(x, z, allowed) {
  const seen = new Set(), cells = [];
  function add(a, b) {
    if (a < -7600 || a > 1500 || b < 445000 || b > 455000) return;
    const key = a + ',' + b;
    if (seen.has(key)) return;
    seen.add(key);
    if (lcAt(a, b) < 13) cells.push([a, b]);
  }
  add(x, z);
  for (const [a, b] of cells) {
    const pier = localPier(position(a, b));
    assert.ok(allowed.includes(pier?.id), [a, b, pier?.id].join(','));
    for (const dx of [-40, 0, 40]) for (const dz of [-40, 0, 40]) add(a + dx, b + dz);
  }
  return cells.length;
}
// Regional search pins for Jongdal Port and Udo Elementary, snapped to 40 m.
assert.ok(checkCoast(-5880, 451480, ['seong']) > 5000);
assert.ok(checkCoast(-2000, 450600, ['udo', 'udo2']) > 3500);
assert.equal(localPier(position(-6525, 448956)).id, 'seong'); // Hado fishing village
assert.equal(localPier(position(-2245, 448468)).id, 'udo2'); // Jeonheul watchtower
assert.equal(localPier(position(-1407, 451597)).id, 'udo'); // Udobong
assert.deepEqual(localPier(piers.seong.hall), { id: 'seong', metres: 0 });

assert.equal(localPier(null), null);
assert.equal(localPier({ lat: NaN, lon: 126 }), null);
console.log('Island return windows passed', pairs, 'reachable pairs');
