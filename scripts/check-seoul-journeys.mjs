#!/usr/bin/env node
// A slower, optional cross-check against the published timetable. Run offline.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTransitRouter } from '../public/journey/transit-router.js';
import { readSubway } from '../public/journey/seoul-transit-core.js';

const read = name => JSON.parse(readFileSync(new URL('../public/data/' + name + '.json', import.meta.url), 'utf8'));
const seoul = read('subway-stations'), raw = read('seoul-subway-real');
const regional = read('regional-transit');
const router = createTransitRouter(seoul, regional, readSubway(raw));
const origins = ['서울역', '강남', '을지로3가', '잠실', '사당', '동대문역사문화공원', '강동', '고속터미널', '응암', '성수', '김포공항'];
const starts = [330, 480, 720, 1081, 1379, 1430, 1445]; // 05:30 through 00:05 the next morning
const ticks = 12; // five seconds per tick

// Decode the cumulative times separately so errors in the runtime decoder
// or the binary search for the next train cannot affect both calculations.
function timetable(day) {
  const trips = [];
  for (const [line, d, stops, departures] of raw.runs) if (d === day) {
    for (const code of departures) {
      let time = parseInt(code.slice(0, 3), 36);
      const at = [time];
      for (const delta of code.slice(3).match(/~[0-9a-z]{3}|[0-9a-z]/gi) || []) {
        time += parseInt(delta.replace('~', ''), 36);
        at.push(time);
      }
      assert.equal(at.length, stops.length, 'Malformed trip on Line ' + line);
      trips.push({ line, stops, at });
    }
  }
  assert.ok(trips.length, 'Missing trains on service day ' + day);
  return trips;
}

// One round per train. Scan every departure, then retain the earliest arrival
// at each downstream stop. The next round adds the four-minute transfer walk.
function scan(trips, previous, walk) {
  const arrivals = new Map();
  for (const { stops, at } of trips) {
    let aboard = false;
    for (let i = 0; i < stops.length; i++) {
      const stop = stops[i], time = at[i];
      if (aboard && time < (arrivals.get(stop) ?? Infinity)) arrivals.set(stop, time);
      if (!aboard && previous.has(stop) && previous.get(stop) + walk <= time) aboard = true;
    }
  }
  return arrivals;
}

// A good arrival bound alone could hide a shortcut. Replay each returned
// itinerary against directed links and the individual trains in the source.
const key = (line, a, b) => [line, a, b].join('/');
const links = new Set(), scheduled = new Set();
for (const data of [seoul, regional]) {
  for (const [line, pairs] of Object.entries(data.links)) for (const [a, b] of pairs) {
    links.add(key(line, a, b));
    if (!data.oneWay?.[line]?.some(([x, y]) => x === a && y === b)) links.add(key(line, b, a));
  }
  for (const [a, b] of data.walks || []) {
    links.add(key(null, a, b));
    links.add(key(null, b, a));
  }
}
for (const [line, , stops] of raw.runs) {
  for (let i = 1; i < stops.length; i++) scheduled.add(key(line, stops[i - 1], stops[i]));
}

function arrivalsByLink(trips) {
  const index = new Map();
  for (const trip of trips) {
    const { line, stops, at } = trip;
    for (let i = 1; i < stops.length; i++) {
      const link = key(line, stops[i - 1], stops[i]);
      if (!index.has(link)) index.set(link, new Map());
      const arrivals = index.get(link);
      if (!arrivals.has(at[i])) arrivals.set(at[i], []);
      arrivals.get(at[i]).push({ trip, i });
    }
  }
  return index;
}

const eps = 1e-6;
let segments = 0, timed = 0;
function replay(route, from, to, minute, index, label) {
  let stop = from, time = minute, rides = 0, onLine = false;
  for (const leg of route.legs) {
    const { ids, offsets, line, departure, arrival } = leg;
    assert.ok(ids.length >= 2 && ids.length === offsets.length && ids[0] === stop, label);
    assert.ok(offsets[0] === 0 && Math.abs(leg.wait - (departure - time)) < eps, label);
    assert.ok(departure + eps >= time + (onLine && line ? 4 : 0), 'Short connection ' + label);
    if (line) rides++;
    let previous = [];
    for (let j = 1; j < ids.length; j++) {
      segments++;
      const link = key(line, ids[j - 1], ids[j]);
      assert.ok(links.has(link) && offsets[j] >= offsets[j - 1], 'Invalid segment ' + link + ' ' + label);
      if (!scheduled.has(link)) { previous = []; continue; }
      timed++;
      const start = (departure + offsets[j - 1]) * ticks, end = (departure + offsets[j]) * ticks;
      const exact = Math.round(end);
      assert.ok(Math.abs(end - exact) < eps, 'Between timetable ticks ' + label);
      const candidates = index.get(link)?.get(exact) || [];
      previous = candidates.filter(({ trip, i }) => {
        const depart = trip.at[i - 1];
        if (depart + eps < start || (j === 1 && Math.abs(depart - start) > eps)) return false;
        if (!previous.length) return true;
        // Line 2 can change train numbers at the end of a full circuit.
        return previous.some(p => (p.trip === trip && p.i + 1 === i) ||
          (line === '2' && i === 1 && p.i === p.trip.stops.length - 1 &&
            p.trip.stops[0] === ids[j - 1] && ids[j] !== ids[j - 2]));
      });
      assert.ok(previous.length, 'No matching train on ' + link + ' ' + label);
    }
    assert.ok(Math.abs(arrival - departure - offsets.at(-1)) < eps, label);
    stop = ids.at(-1); time = arrival; onLine = !!line;
  }
  assert.ok(Math.max(0, rides - 1) === route.transfers && stop === to, 'Transfer count or destination ' + label);
  assert.ok(Math.abs(time - route.arrival) < eps && Math.abs(time - minute - route.minutes) < eps, label);
}

// The full router can beat these bounds using other links or more transfers.
// It must never miss an option available on the timetable alone.
const counts = [0, 0, 0];
let journeys = 0, late = 0, trains = 0;
for (const day of [1, 2, 3]) {
  const trips = timetable(day), index = arrivalsByLink(trips);
  trains += trips.length;
  for (const name of origins) {
    const from = seoul.stations.find(s => s.name === name)?.id;
    assert.ok(from, 'Missing origin ' + name);
    for (const minute of starts) {
      const rounds = [scan(trips, new Map([[from, minute * ticks]]), 0)];
      for (let i = 0; i < 2; i++) rounds.push(scan(trips, rounds.at(-1), 4 * ticks));
      const destinations = new Set(rounds.flatMap(a => [...a.keys()]));
      if (minute === 480) assert.ok(destinations.size > 1, 'Missing morning service at ' + name);
      for (const to of destinations) if (to !== from) {
        const times = rounds.map(a => a.get(to) ?? Infinity);
        const changes = times.findIndex(Number.isFinite);
        const fast = router.route(from, to, { day, minute, mode: 'fast' });
        const few = router.route(from, to, { day, minute, mode: 'fewest' });
        const label = JSON.stringify({ from, to, day, minute, times });
        assert.ok(fast && few, 'Missing journey ' + label);
        assert.ok(fast.arrival * ticks <= Math.min(...times) + 1e-6, 'Missed earlier train ' + label);
        assert.ok(few.transfers < changes || (few.transfers === changes && few.arrival * ticks <= times[changes] + 1e-6),
          'Missed simpler journey ' + label);
        assert.ok(fast.arrival <= few.arrival + 1e-6 && few.transfers <= fast.transfers, 'Inconsistent modes ' + label);
        replay(fast, from, to, minute, index, label);
        replay(few, from, to, minute, index, label);
        counts[changes]++;
        journeys++;
        if (minute >= 1379) late++;
      }
    }
  }
  console.log('Checked service day', day, 'cumulative journeys', journeys);
}
console.log('[PASS] Seoul timetable bounds', { trains, journeys, late, byTransfers: counts, segments, timed });
