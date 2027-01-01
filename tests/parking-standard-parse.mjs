// National parking standard data, reading the upstream rows (scripts/parking-standard/parse.mjs): hours and tariff fields are kept
// as the source has them, empty stays empty, and rows that cannot be placed come back as a reason.
import assert from 'node:assert/strict';
import { hoursOf, rateOf, parseLot } from '../scripts/parking-standard/parse.mjs';
import { SHA, BASE, PROVINCES } from '../scripts/parking-standard/upstream.mjs';

assert.match(SHA, /^[0-9a-f]{40}$/); assert.ok(BASE.includes(SHA) && BASE.startsWith('https://raw.githubusercontent.com/iseohyun/transit/'), 'the download is pinned to a commit');
assert.equal(PROVINCES.length, 17);

const all = ['00:00', '23:59'];
assert.equal(hoursOf({ wd: all, sat: all, hol: all }), 0);
assert.equal(hoursOf({ wd: ['00:01', '23:59'], sat: ['0:00', '0:00'], hol: all }), 0);
assert.deepEqual(hoursOf({ wd: ['08:00', '20:00'] }), [480, 1200, -1, -1, -1, -1]);
assert.deepEqual(hoursOf({ wd: all, sat: all }), [0, 1439, 0, 1439, -1, -1], 'open all day but not on holidays is not "always open"');
assert.deepEqual(hoursOf({ wd: ['09:00', '01:00'], sat: ['09:00', '01:00'], hol: ['18:00', '09:00'] }), [540, 60, 540, 60, 1080, 540]);
assert.equal(hoursOf({}), null); assert.equal(hoursOf(null), null); assert.equal(hoursOf({ wd: ['25:00', '09:00'] }), null); assert.equal(hoursOf({ wd: ['9시', '18시'] }), null);

assert.equal(rateOf(undefined), 0); assert.equal(rateOf({ dayHours: 600 }), 0, 'the day ticket hours field is not kept (its unit varies upstream)');
assert.deepEqual(rateOf({ baseMin: 30, baseWon: 500, addMin: 10, addWon: 200, monthWon: 100000 }), [30, 500, 10, 200, -1, 100000]);
assert.deepEqual(rateOf({ baseMin: 10, monthWon: 50000 }), [10, -1, -1, -1, -1, 50000]);
assert.deepEqual(rateOf({ baseMin: 30, baseWon: '500', addWon: 2e7 }), [30, -1, -1, -1, -1, -1]);

const row = { id: '381-1-000012', name: ' 본성2주차장 ', div: 'public', type: 'onstreet', fee: 'paid', lat: 35.19214, lng: 128.08325, spots: 19, hours: { wd: ['08:00', '22:00'], sat: ['08:00', '22:00'], hol: ['08:00', '22:00'] }, rate: { baseMin: 30, baseWon: 500, addMin: 10, addWon: 200, monthWon: 100000 }, phone: '000', org: '시청' };
const L = parseLot(row);
assert.deepEqual([L.name, L.spots, L.type, L.fee, L.hours, L.rate], ['본성2주차장', 19, 'onstreet', 'paid', [480, 1320, 480, 1320, 480, 1320], [30, 500, 10, 200, -1, 100000]]);
assert.ok(Math.abs(L.x - 97524.4) < 0.1 && Math.abs(L.z - 263435.2) < 0.1, 'Jinju is about 98 km east and 263 km south of Seoul city hall');
assert.ok(!('phone' in L) && !('org' in L) && !('addr' in L), 'contact fields are not carried');
assert.equal(parseLot({ ...row, fee: 'free' }).rate, 0, 'a free lot has no tariff');
assert.equal(parseLot({ ...row, name: '시장\u00b7터미널 공영주차장' }).name, '시장, 터미널 공영주차장', 'banned punctuation in a name becomes a comma');
assert.equal(parseLot({ ...row, lat: null }), 'no coordinates');
assert.equal(parseLot({ ...row, lat: 37.95, lng: 124.7 }), 'outside the map');
assert.equal(parseLot({ ...row, lat: 34.0, lng: 130.5 }), 'outside the map');
assert.equal(parseLot({ ...row, spots: 0 }), 'no bay count'); assert.equal(parseLot({ ...row, spots: 12.5 }), 'no bay count');
assert.equal(parseLot({ ...row, name: '  ' }), 'no name'); assert.equal(parseLot({ ...row, type: 'tower' }), 'unknown category'); assert.equal(parseLot({ ...row, hours: {} }), 'broken hours');
console.log('[PASS] parking standard parse: pinned upstream, hours, tariff fields, dropped rows by reason');
