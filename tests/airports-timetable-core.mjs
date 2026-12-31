// Real flight timetable logic: next departures over midnight and the weekend, the game's
// gate cycle on top of it, and the hook in the existing flight service.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decode, nextDepartures, hourBlock, gateFlight, weekly, destinations, clockText } from '../public/airports/timetable-core.js';
import { loadAbroad, loadTimetable, useTimetable, realFlight } from '../public/airports/timetable.js';
import { schedule, boardRow, followTimetable, period, departure } from '../public/airports/service.js';
import { airports } from '../public/airports/layout.js';

const kst = text => Date.parse(text + '+09:00') / 1000;
const show = f => `${clockText(f.min)} ${f.to} ${f.no}`;

// A small field: two flights every day, one more on weekdays, one more at weekends.
const toy = decode({ release: 'toy', sampled: ['2026-12-23', '2026-12-26'], airports: ['AAA', 'BBB', 'CCC'],
  dep: { AAA: [370, 1, 11, 3, 600, 2, 12, 1, 615, 1, 13, 3, 1310, 2, 14, 2] } });

// 2026-12-23 is a Wednesday, 12-25 a Friday, 12-26 a Saturday, 12-27 a Sunday, 12-28 a Monday.
assert.deepEqual(nextDepartures(toy, 'AAA', kst('2026-12-23T09:00:00'), 3).map(show), ['10:00 CCC 12', '10:15 BBB 13', '06:10 BBB 11']);
assert.equal(nextDepartures(toy, 'AAA', kst('2026-12-23T10:00:00'), 1)[0].no, 12, 'a flight leaving this minute still counts');
assert.equal(nextDepartures(toy, 'AAA', kst('2026-12-23T10:00:01'), 1)[0].no, 13);
const overnight = nextDepartures(toy, 'AAA', kst('2026-12-23T23:59:59'), 2);
assert.deepEqual(overnight.map(show), ['06:10 BBB 11', '10:00 CCC 12'], 'after the last flight comes tomorrow');
assert.equal(overnight[0].at, kst('2026-12-24T06:10:00'));
assert.deepEqual(nextDepartures(toy, 'AAA', kst('2026-12-25T10:20:00'), 4).map(show),
  ['06:10 BBB 11', '10:15 BBB 13', '21:50 CCC 14', '06:10 BBB 11'], 'Friday night runs into the weekend list');
assert.deepEqual(nextDepartures(toy, 'AAA', kst('2026-12-27T22:00:00'), 2).map(show), ['06:10 BBB 11', '10:00 CCC 12'], 'Sunday night into Monday');
assert.equal(nextDepartures(toy, 'AAA', kst('2026-12-26T00:00:00'), 1)[0].at, kst('2026-12-26T06:10:00'), 'KST midnight, not UTC');
assert.deepEqual(nextDepartures(toy, 'BBB', 0, 3), [], 'no departures, no flights');
assert.equal(weekly(toy, 'AAA', 'BBB'), 14);
assert.equal(weekly(toy, 'AAA', 'CCC'), 5 + 2);
assert.deepEqual(destinations(toy, 'AAA'), ['BBB', 'CCC']);

// The gate cycle boards the flights of the clock hour in turn, and the next hour that has any when this one is empty.
assert.deepEqual(hourBlock(toy, 'AAA', kst('2026-12-23T10:59:59')).map(show), ['10:00 CCC 12', '10:15 BBB 13']);
assert.deepEqual(hourBlock(toy, 'AAA', kst('2026-12-23T07:00:00')).map(show), ['10:00 CCC 12', '10:15 BBB 13']);
assert.deepEqual(hourBlock(toy, 'AAA', kst('2026-12-23T11:00:00')).map(show), ['06:10 BBB 11'], 'tomorrow morning after the last hour');
assert.deepEqual(hourBlock(toy, 'AAA', kst('2026-12-26T11:00:00')).map(show), ['21:50 CCC 14']);
assert.deepEqual(hourBlock(toy, 'BBB', 0), []);
const turn = (sec, terminal, terminals) => gateFlight(toy, 'AAA', sec, 120, terminal, terminals).no;
const ten = kst('2026-12-23T10:00:00');
assert.deepEqual([0, 120, 240, 3480].map(s => turn(ten + s)), [12, 13, 12, 13]);
assert.deepEqual([turn(ten, 0, 2), turn(ten, 1, 2), turn(ten + 120, 0, 2)], [12, 13, 12], 'two terminals take alternate flights');
assert.equal(gateFlight(toy, 'BBB', ten, 120), null);

// Select by position rather than re-finding a flight in a fixed-size sample.
// Several flights can share one minute, even across two gate rotations.
const busy = { airports: ['AAA','BBB','CCC'], dep: { AAA: [
  ...Array.from({length: 14}, (_, i) => [600, 1, 200+i, 1]).flat(),
  450, 2, 301, 2, 510, 1, 302, 2,
] } };
useTimetable(busy);
const friday = kst('2026-12-25T10:00:00');
const tied = decode(busy);
for (const sec of [friday - .001, friday]) {
  assert.deepEqual(nextDepartures(tied, 'AAA', sec, 3).map(f => f.no), [200, 201, 202]);
}
assert.deepEqual(nextDepartures(tied, 'AAA', friday + .001, 2).map(f => f.no), [301, 302],
  'the first instant after the shared minute skips all fourteen Friday departures');
const board = i => realFlight('AAA', i, friday + i*120, 120, 0, 1);
assert.equal(board(12).no, 212);
assert.deepEqual(board(12).after, [
  {time:'10:00', no:213, to:'BBB'}, {time:'07:30', no:301, to:'CCC'},
]);
assert.deepEqual(board(13).after.map(f => f.no), [301, 302], 'both rows come from Saturday');
useTimetable(null);

// The baked table in the existing flight service.
const table = JSON.parse(readFileSync(new URL('../public/data/airports/domestic-flights.json', import.meta.url), 'utf8'));
const field = code => airports.find(a => a.code === code);
const legacy = code => schedule(field(code), field(code).terminals[0], kst('2026-12-23T13:10:00') * 1000);
const before = Object.fromEntries(airports.map(a => [a.code, legacy(a.code)]));
assert.ok(Object.values(before).every(run => !run.real), 'the game timetable until the table is fetched');

globalThis.document = { baseURI: 'http://localhost/' };
const quiet = console.warn; console.warn = () => {};
await loadTimetable(() => Promise.reject(Error('offline')));
console.warn = quiet;
followTimetable(realFlight);
assert.deepEqual(legacy('HIN'), before.HIN, 'a failed download leaves the game timetable');

// A 200 response can belong to another version of the game. Never pin a
// bad index for the rest of this tab, even if only a later board row is bad.
const overseas = JSON.parse(readFileSync(new URL('../public/data/airports/international-flights.json', import.meta.url)));
const savedDispatch = globalThis.dispatchEvent;
const warnings = [], signals = [];
const corrupt = (data, edit) => {
  const copy = structuredClone(data);
  edit(copy);
  return copy;
};
try {
  globalThis.dispatchEvent = event => signals.push(event.type);
  console.warn = (label, error) => warnings.push([label, error]);
  const malformed = [
    null, { ...table, dep: {} }, overseas,
    corrupt(table, j => j.airports[j.dep.HIN[1]] = 'XXX'),
    corrupt(table, j => j.dep.RSU.pop()),
    // Wonju is a destination only. Duplicating another valid code here
    // would silently send Jeju's KO7368 to the wrong airport.
    corrupt(table, j => j.airports[j.airports.indexOf('WJU')] = 'HIN'),
  ];
  for (const [i, data] of malformed.entries()) {
    const pending = loadTimetable(async () => data);
    assert.equal(loadTimetable(), pending, 'share the first attempt across visits');
    await pending;
    assert.equal(warnings.length, i + 1);
    assert.deepEqual(legacy('HIN'), before.HIN);
  }
  const badRows = [
    // A zero flight number used to show a fallback number as a real departure.
    ['HIN', 14, 0], ['RSU', 2, 10000],
    ['HIN', 5, table.airports.indexOf('HIN')], ['KUV', 1, table.airports.length],
    ['CJJ', 4, table.dep.CJJ[0] - 1], ['KPO', 0, 1440], ['KWJ', 2, null], ['YNY', 3, 4],
  ];
  for (const [i, [code, at, value]] of badRows.entries()) {
    await loadTimetable(async () => corrupt(table, j => j.dep[code][at] = value));
    assert.ok(legacy('CJU').real, 'Jeju still has its own real flights');
    assert.deepEqual(legacy(code), before[code], 'no partial departure list at ' + code);
    assert.deepEqual(legacy(code), before[code]);
    assert.equal(warnings.length, malformed.length + i + 1);
  }
  // A second corrupt origin can be reached while the replacement response
  // is in flight. It must not cancel that request or create another one.
  const damaged = corrupt(table, j => {
    j.dep.HIN[1] = -1;
    j.dep.KUV[1] = -1;
  });
  await loadTimetable(async () => damaged);
  assert.deepEqual(legacy('HIN'), before.HIN);
  const response = Promise.withResolvers();
  const retrying = loadTimetable(() => response.promise);
  assert.deepEqual(legacy('KUV'), before.KUV);
  assert.equal(loadTimetable(), retrying);
  assert.ok(legacy('CJU').real);
  response.resolve(corrupt(table, j => j.dep.YNY[3] = 0));
  await retrying;
  assert.ok(legacy('HIN').real && legacy('KUV').real, 'the replacement clears fallback slots');
  assert.deepEqual(legacy('YNY'), before.YNY);

  const instant = kst('2026-12-23T13:10:00');
  for (const data of [null, table, corrupt(overseas, j => j.cities[Object.keys(j.cities)[0]] = [])]) {
    const count = warnings.length;
    await loadAbroad(async () => data);
    assert.equal(realFlight.hub('ICNT1', 0, instant, 60), null);
    assert.equal(warnings.length, count + 1);
  }
  for (const [key, terminal, index, value] of [
    ['ICN2', 'ICNT2', 1, -1], ['GMP2', 'GMPINTL', 3, 128],
    ['ICN2', 'ICNT2', 2, 0], ['GMP2', 'GMPINTL', 2, 10000],
  ]) {
    const count = warnings.length;
    await loadAbroad(async () => corrupt(overseas, j => j.dep[key][index] = value));
    assert.ok(realFlight.hub('ICNT1', 0, instant, 60)?.dest.abroad);
    assert.ok(!realFlight.hub(terminal, 0, instant, 60)?.dest.abroad);
    assert.equal(warnings.length, count + 1);
  }
  assert.deepEqual(signals, warnings.map(() => 'koop:skew'));
  const loaded = loadAbroad(async () => overseas);
  await loaded;
  assert.equal(loadAbroad(), loaded);
  const first = realFlight.hub('ICNT1', 0, instant, 60);
  assert.ok(first?.dest.abroad);
  // Exceed the hour cache and visit a different field between the two terminals.
  for (let i = 1; i <= 30; i++) {
    for (const key of ['ICNT1', 'ICNT2', 'GMPINTL']) {
      assert.ok(realFlight.hub(key, 0, instant + i * 3600, 60)?.dest.abroad);
    }
  }
  assert.deepEqual(realFlight.hub('ICNT1', 0, instant, 60), first);
  assert.ok(legacy('HIN').real, 'the international retry is independent');
  useTimetable(null);
} finally {
  console.warn = quiet;
  if (savedDispatch) globalThis.dispatchEvent = savedDispatch;
  else delete globalThis.dispatchEvent;
}
// Some webviews have AbortController but no AbortSignal.timeout. Delay the
// body after headers and run the deadline without waiting four real seconds.
const saved = {fetch, setTimeout, clearTimeout, AbortSignal};
let asked, deadline, reading, cleared = 0;
try {
  globalThis.AbortSignal = {};
  globalThis.setTimeout = (fn, ms) => { deadline = {fn, ms}; return deadline; };
  globalThis.clearTimeout = id => { assert.equal(id, deadline); cleared++; };
  globalThis.fetch = async (url, {signal}) => ({
    ok: true,
    json: () => new Promise((_, reject) => {
      reading = signal;
      signal.addEventListener('abort', () => reject(signal.reason), {once: true});
    })
  });
  const pending = loadTimetable();
  assert.equal(loadTimetable(), pending);
  await Promise.resolve();
  assert.equal(deadline.ms, 4000);
  assert.equal(cleared, 0);
  assert.equal(reading.aborted, false);
  console.warn = () => {};
  deadline.fn();
  assert.equal(reading.aborted, true);
  await pending;
  assert.equal(cleared, 1);
  assert.deepEqual(legacy('HIN'), before.HIN);
  for(const status of [404,429,502,503,504]) {
    const signals = [];
    const cancelled = [];
    globalThis.fetch = async (_, {signal}) => {
      const id=signals.push(signal);
      return {ok:false,status,body:{cancel:async()=>{cancelled.push(id);}}};
    };
    await loadTimetable();
    assert.deepEqual(cancelled,status===502 || status===504 ? [1,2] : [1]);
    assert.equal(signals.length,cancelled.length);
    assert.ok(signals.every(s => s === signals[0]));
    assert.deepEqual(legacy('HIN'), before.HIN);
  }
  const signals = [];
  globalThis.fetch = async (url, {signal}) => {
    asked = String(url);
    signals.push(signal);
    return {ok: true, json: async () => {
      if(signals.length === 1) throw new TypeError('connection reset while reading');
      return table;
    }};
  };
  const recovery = loadTimetable();
  assert.equal(loadTimetable(), recovery);
  await recovery;
  await loadTimetable();
  assert.equal(signals.length, 2);
  assert.equal(signals[0], signals[1]);
  assert.equal(cleared, 7);
} finally {
  Object.assign(globalThis, saved);
  console.warn = quiet;
}
assert.equal(asked, 'http://localhost/data/airports/domestic-flights.json', 'a failed download is asked again');

const hin = field('HIN'), gate = hin.terminals[0], wed = kst('2026-12-23T13:10:00') * 1000;
const run = schedule(hin, gate, wed);
assert.deepEqual([run.time, run.number, run.dest.code, run.real], ['16:20', 'KO2596', 'GMP', true], 'Sacheon boards its next real flight to Gimpo');
assert.deepEqual([1, 2].map(i => boardRow(hin, gate, run, i)).map(r => `${r.time} ${r.number} ${r.dest.code}`), ['17:55 KO6286 GMP', '19:45 KO2598 GMP']);
assert.equal(run.at, run.start + departure, 'the 120 s game cycle still decides when the gate leaves');
assert.deepEqual([run.slot, run.start, run.elapsed, run.open, run.left, run.next], ['slot', 'start', 'elapsed', 'open', 'left', 'next'].map(k => before.HIN[k]));
const night = schedule(hin, gate, kst('2026-12-25T23:30:00') * 1000);
assert.deepEqual([night.time, night.number], ['09:30', 'KO2592'], 'at night the gate boards the first flight of the morning');
for (const code of ['MWX', 'WJU']) assert.deepEqual(legacy(code), before[code], code + ' has no real departure and keeps the game timetable');
for (const a of airports) for (const t of a.terminals) for (let i = 0; i < 40; i++) {
  const r = schedule(a, t, wed + i * period * 1000);
  assert.ok(r.dest && r.dest !== a && /^KO\d+$/.test(r.number) && /^\d\d:\d\d/.test(r.time), a.code);
  for (const j of [1, 2]) assert.ok(boardRow(a, t, r, j).dest, a.code + ' board row');
}
const jeju = field('CJU'), rows = [0, 1, 2].map(i => i ? boardRow(jeju, jeju.terminals[0], schedule(jeju, jeju.terminals[0], wed), i) : schedule(jeju, jeju.terminals[0], wed));
assert.ok(rows[0].time <= rows[1].time && rows[1].time <= rows[2].time && rows[0].time.startsWith('13:'), 'Jeju lists the flights of this hour in order');

useTimetable(null);
assert.deepEqual(legacy('HIN'), before.HIN);
followTimetable(null);
console.log('[PASS] airport timetable: next departures over midnight and weekends, gate cycle, service hook and fallback');
