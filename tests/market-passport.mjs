import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMarketCore, TOAST_R } from '../public/journey/market-core.js';
import { MARKET_DATA } from '../public/journey/market-data.js';
import { projectMarkets, marketCalendar, STALLS } from '../public/journey/market-directory-core.js';
import { REACH, canPlay, passportKeys, calendarQuiz, stampLevel } from '../public/journey/market-passport.js';
import { applyInPlace, encode, decode, merge, validate } from '../public/journey/save-code.js';

const data = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url)));
const { origin: o } = data('chunks/manifest.json');
const toXZ = (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
const { markets } = createMarketCore(MARKET_DATA, toXZ);
const raw = data('data/market-directory.json');
const rows = projectMarkets(raw, toXZ, 0, 0);
const keys = passportKeys(rows, markets);
const reversed = passportKeys(rows.slice().reverse(), markets);
assert.deepEqual(keys, reversed);
assert.equal(keys.size, new Set(keys.values()).size);
assert.ok(keys.size >= 170);
const districts = new Set(), uncovered = new Set();
const existing = new Set(raw.rows.filter(r => r[6] & STALLS).map(r => r[1]));
for (const [row, id] of keys) {
  const district = raw.rows[rows.indexOf(row)][1];
  districts.add(district);
  if (!existing.has(district)) uncovered.add(district);
  assert.ok(!(row.flags & STALLS));
  assert.ok(id.includes(district));
  for (const m of markets) assert.ok(Math.hypot(row.x - m.x, row.z - m.z) > TOAST_R + REACH);
  for (const other of keys.keys()) {
    if (row !== other && row.digit === other.digit) {
      assert.ok(Math.hypot(row.x - other.x, row.z - other.z) > 2 * REACH);
    }
  }
}
assert.ok(districts.size >= 70 && uncovered.size >= 40);

// Independent civil calendar oracle. Include leap and non-leap February,
// day 31, 10/20/30, year-end and the exact KST midnight on both sides.
const day = 864e5, kst = 9 * 36e5;
for (let date = Date.UTC(2027, 0, 1); date < Date.UTC(2029, 0, 1); date += day) {
  const now = date - kst;
  const calendar = marketCalendar(now);
  assert.equal(marketCalendar(now - 1).midnight, now);
  assert.equal(calendar.midnight, now + day);
  for (let digit = 1; digit <= 5; digit++) {
    const matches = t => new Date(t).getUTCDate() % 5 === digit % 5;
    let next = date + day;
    while (!matches(next)) next += day;
    const quiz = calendarQuiz({ digit, name: '시장' }, calendar);
    assert.equal(quiz.today, new Date(date).toISOString().slice(5, 10));
    assert.equal(quiz.level, matches(date) ? 2 : 1);
    assert.equal(quiz.answer, new Date(next).toISOString().slice(5, 10));
    assert.equal(new Set(quiz.choices).size, 3);
    assert.ok(quiz.choices.includes(quiz.answer));
    assert.ok(!quiz.choices.includes(quiz.today));
  }
}

const [row, id] = keys.entries().next().value;
const st = { mode: 'walk', pos: { x: row.x + REACH, z: row.z } };
assert.equal(canPlay(row, { st }), true);
assert.equal(canPlay(row, { st, traffic: { riding: true } }), false);
assert.equal(canPlay(row, { st, traffic: () => ({ riding: {} }) }), false);
assert.equal(canPlay(row, { st, traffic() { throw Error('loading'); } }), false);
for (const mode of ['drive', 'fly', 'run', 'walk']) {
  st.mode = mode;
  assert.equal(canPlay(row, { st }), mode === 'walk' || mode === 'run');
}
st.pos.x += 0.001;
assert.equal(canPlay(row, { st }), false);
st.pos.x = NaN;
assert.equal(canPlay(row, { st }), false);

const complete = { marketPassport: Object.fromEntries(Array.from(keys.values(), k => [k, 2])) };
const starter = { marketPassport: { [id]: 1 } };
for (const compress of [true, false]) {
  const restored = await decode(await encode(complete, { compress }));
  assert.deepEqual(restored.data, complete);
  assert.deepEqual(restored.dropped, []);
}
for (const bad of [0, -1, 3, '1', true, null]) {
  assert.throws(() => validate({ marketPassport: { [id]: bad } }));
}
assert.deepEqual(merge(starter, complete), complete);
assert.deepEqual(merge(complete, starter), complete);
assert.deepEqual(merge(complete, complete), complete);
const legacy = { mktv: { market: '2027-03-01' } };
applyInPlace(starter, legacy);
assert.equal(stampLevel(starter, id), 1);
applyInPlace(starter, { ...legacy, ...complete });
assert.equal(stampLevel(starter, id), 2);
assert.deepEqual(starter.mktv, legacy.mktv);
console.log('[PASS] market calendar, KST, backups and overlap', keys.size, districts.size, uncovered.size);
