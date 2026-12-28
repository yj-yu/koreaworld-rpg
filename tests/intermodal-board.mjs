import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { departures } from '../public/phone/intermodal/board.js';
import { decode } from '../public/phone/intermodal/service.js';

const read = file => readFileSync(new URL('../public/data/intermodal/' + file, import.meta.url));
const directory = JSON.parse(read('directory.json'));
const [coach, rail] = directory.modes.map(meta => decode(Uint8Array.from(read(meta.filename)).buffer, meta));
const station = (name, mode) => {
  const id = directory.stops.findIndex(([n], i) =>
    n === name && (mode === 'rail') === (i >= directory.modes[1].base));
  assert.notEqual(id, -1, name);
  return id;
};
const train = name => station(name, 'rail');
const bay = name => station(name, 'coach');
const query = { id: train('강릉'), destination: train('서울'), weekday: 0, minute: 360, limit: 1 };
const morning = departures(rail, query);
assert.equal(morning.items.length, 1);
assert.equal(morning.items[0].line, 'KTX 804');
assert.equal(morning.items[0].depart, 376);
assert.equal(morning.items[0].calls.at(-1).arrive, 511);
assert.equal(morning.items[0].headsign, train('서울'));
assert.equal(morning.items[0].estimated, false);
assert.equal(morning.lastToday, 1347);
assert.equal(morning.nextDay, 1760);
assert.equal(morning.lastEstimated, false);
assert.equal(morning.nextEstimated, false);
assert.deepEqual(departures(rail, { ...query, limit: 0 }), { ...morning, items: [] });

const after = departures(rail, { ...query, minute: 1348 });
assert.equal(after.items[0].depart, morning.nextDay);
assert.equal(after.lastToday, morning.lastToday);
const transfer = departures(coach, { id: bay('동대구'), destination: bay('청송'), weekday: 0, minute: 433 });
assert.equal(transfer.items[0].depart, 490);
assert.equal(transfer.items[0].calls.at(-1).arrive, 619);
assert.equal(transfer.items[0].estimated, true);
assert.equal(transfer.lastToday, 1150);
assert.equal(transfer.nextDay, 1810);

// Gimhae → Jangyu is a segment of a coach continuing to Seoul. Yesterday's
// published 25:00 leaves today at 01:00. Keep the distinction between a
// known run and an estimate for the road time or an intermediate departure.
const through = departures(coach, { id: bay('김해'), destination: bay('장유'), weekday: 0, minute: 60 });
const first = through.items[0];
assert.equal(first.depart, 60);
assert.equal(first.departureEstimated, false);
assert.equal(first.estimated, true);
assert.equal(first.headsign, bay('서울경부'));
assert.deepEqual(first.calls.map(c => c.id), ['장유', '선산휴게소', '서울경부'].map(bay));
const onward = departures(coach, { id: bay('장유'), destination: bay('서울경부'), weekday: 0,
  minute: first.calls[0].depart });
assert.ok(onward.items.some(t => t.depart === first.calls[0].depart && t.departureEstimated));

const example = (runs, changes = {}) => ({
  line: 'line', base: 17, days: 127, flags: 0, runs, calls: [0, 0, 0, 1, 8, 10, 0, 20, 22, 2, 40, 40], ...changes
});
const board = (rows, options) => departures(rows, { id: 17, weekday: 0, minute: 0, ...options });
const closed = { items: [], lastToday: null, nextDay: null, lastEstimated: false, nextEstimated: false };
const loop = example([400], { flags: 1 });
// The same coach has a published departure at its origin and an estimated
// departure on returning to it. The header is independent of the list size.
assert.deepEqual(board([loop], { limit: 0 }), {
  ...closed, lastToday: 422, nextDay: 1840, lastEstimated: true,
});
const estimated = example([400], { flags: 3 });
const published = example([400]);
for (const rows of [[estimated, published], [published, estimated]]) {
  assert.deepEqual(board(rows, { limit: 0 }), { ...closed, lastToday: 422, nextDay: 1840 });
}
const inferred = board([estimated], { minute: 430 });
assert.ok(inferred.lastEstimated && inferred.nextEstimated);
const jumunjin = departures(coach, { id: bay('주문진'), weekday: 0, minute: 1375 });
assert.equal(jumunjin.lastToday, 1375);
assert.equal(jumunjin.lastEstimated, true);
assert.deepEqual(board([loop]).items.map(t => [t.depart, t.departureEstimated]), [[400, false], [422, true]]);
assert.deepEqual(board([loop], { destination: 18 }).items.map(t => t.depart), [400]);
assert.equal(board([loop], { destination: 17 }).items.length, 1);
assert.deepEqual(board([loop], { id: 19 }), closed, 'no boarding at final call');
assert.deepEqual(board([loop], { destination: 1 }), closed, 'local IDs are not global IDs');
assert.equal(board([loop], { id: 18 }).items[0].depart, 410);
assert.deepEqual(board([loop], { id: 18 }).items[0].calls[0], { id: 17, arrive: 420, depart: 422 });
const sunday = example([1440, 1500], { days: 64, flags: 3 });
const monday = example([0, 60], { days: 1 });
const other = example([0], { days: 1, calls: [0, 0, 0, 3, 10, 10, 2, 40, 40] });
const tied = board([sunday, monday, monday, other]);
assert.deepEqual(tied.items.map(t => t.depart), [0, 0, 22, 60, 82]);
assert.ok(tied.items.every(t => !t.departureEstimated && !t.estimated));
assert.equal(tied.nextDay, null);
assert.deepEqual(board([other, monday, sunday]), tied, 'deterministic deduplication across service days');
const midnight = board([example([0])], { limit: 1 });
assert.equal(midnight.lastToday, 22);
assert.equal(midnight.nextDay, 1440);
assert.deepEqual(board([example([0])]).items.map(t => t.depart), [0, 22]);
assert.equal(board([example([0], { days: 1 })], { minute: 1439, weekday: 6 }).items[0].depart, 1440);
assert.deepEqual(board([example([800], { days: 2 })]), { ...closed, nextDay: 2240 });
assert.deepEqual(board([example([1440], { days: 32 })]), closed);
assert.equal(board([example([2870], { days: 32 })]).items[0].depart, 12, 'two calendar days after service date');
for (const bad of [{ id: -1 }, { weekday: 7 }, { minute: 1440 }, { minute: NaN }, { limit: -1 },
  { limit: 101 }, { limit: 1.1 }, { destination: '19' }]) assert.throws(() => board([loop], bad), RangeError);

// Brute-force a crowded boarding point on both sides of the week boundary.
// This independent check expands every run, no binary search or early cutoff.
const crowded = Array.from({ length: 18 }, (_, i) => example([i, 45, 300, 900, 1439, 1500], {
  days: (i * 37 % 127) + 1, line: 'service' + i
}));
let comparisons = 0;
for (const weekday of [0, 3, 6]) for (const minute of [0, 45, 200, 1395, 1439]) {
  for (const limit of [0, 1, 20, 100]) for (const destination of [null, 17, 18, 19]) {
    const times = [];
    for (const row of crowded) for (let day = -2; day <= 1; day++) {
      if (!(row.days & (1 << ((weekday + day + 7) % 7)))) continue;
      for (const run of row.runs) {
        times.push(day * 1440 + run);
        if (destination === null || destination === 19) times.push(day * 1440 + run + 22);
      }
    }
    times.sort((a, b) => a - b);
    const actual = board(crowded, { minute, weekday, limit, destination });
    assert.equal(actual.lastToday, times.findLast(t => t >= 0 && t < 1440) ?? null);
    assert.equal(actual.nextDay, times.find(t => t >= 1440 && t < 2880) ?? null);
    assert.deepEqual(actual.items.map(t => t.depart), times.filter(t => t >= minute && t < minute + 1440).slice(0, limit));
    comparisons++;
  }
}
console.log('[PASS] passenger departure boards, day boundaries and exhaustive comparisons', comparisons);


// Check every terminal and station against the complete snapshot, including
// real destination filters, last departures and the following service day.
for (const meta of directory.modes) {
  const raw = Uint8Array.from(read(meta.filename)).buffer;
  const all = decode(raw, meta);
  for (let i = 0; i < meta.size; i++) {
    const id = meta.base + i, weekday = i % 7, minute = i * 97 % 1440;
    const first = departures(all, { id, weekday, minute: 0, limit: 1 }).items[0];
    for (const destination of [null, first?.headsign ?? id]) {
      const request = { id, weekday, minute, destination };
      const selected = decode(raw, meta, request);
      assert.deepEqual(departures(selected, request), departures(all, request));
      for (const { calls, base } of selected) {
        let board = false, reachable = false;
        for (let j = 0; j < calls.length; j += 3) {
          if (board && (destination === null || base + calls[j] === destination)) reachable = true;
          if (base + calls[j] === id) board = true;
        }
        assert.ok(reachable, 'the decoder must not retain unrelated services');
      }
    }
  }
}
