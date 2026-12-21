// Regional freight by day (public/traffic-ext/freight.js restDay): on Sundays and public holidays no construction trucks and no evening
// parcel rounds (box vans, 1 t trucks), meal delivery bikes still run; Saturdays work as weekdays.
// Run: node tests/freight-days.mjs
import assert from 'node:assert/strict';
import { createFreight, moveDay, parcelOff, restDay, MOVE_SIDO, MOVE_NAT, moveK } from '../public/traffic-ext/freight.js';

const F = createFreight({ assetUrl: p => new URL('../public/' + p, import.meta.url).href, origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, region: () => null });
const day = wd => { globalThis.__game = { weekday: wd }; return restDay(); };
assert.deepEqual([0, 1, 3, 5, 6].map(day), [true, false, false, false, false]);
globalThis.__game = { weekday: 0 };
assert.equal(F.vanW('kcar_box', 19.5), 1, 'no parcel rounds on Sunday');
assert.equal(F.on('site', 0, 0, 10), false, 'no construction trucks on Sunday');
globalThis.__game = { weekday: 3, weather: { mode: 'rain' } };
assert.equal(F.on('site', 0, 0, 10), false, 'no construction trucks in rain');
globalThis.__game.weather.mode = 'snow'; assert.equal(F.on('site', 0, 0, 10), false, 'or snow');
globalThis.__game = { weekday: 3 };
assert.equal(F.vanW('kcar_box', 19.5) >= 1, true);
assert.equal(F.vanW('taxi', 19.5), 1);
// Christmas (a Friday in 2026) is a rest day with the real calendar
delete globalThis.__game;
const realNow = Date.now; Date.now = () => Date.parse('2026-12-25T10:00:00+09:00'); globalThis.__game = { x: 1 };
assert.equal(restDay(), true); Date.now = () => Date.parse('2026-12-24T10:00:00+09:00'); globalThis.__game = { x: 2 };
// cached for 5 s unless __game.weekday changes: force a fresh read
globalThis.__game = { weekday: 4 }; restDay(); delete globalThis.__game.weekday; assert.equal(restDay(), false);
Date.now = realNow;
// 택배 쉬는 날 8월 14일(평일): 택배 차 저녁 몫 없음, 공사장은 그대로
{ const R1 = Date.now; globalThis.__game = {}; Date.now = () => Date.parse('2027-08-13T10:00:00+09:00'); assert.equal(parcelOff(), false);
  Date.now = () => Date.parse('2027-08-14T10:00:00+09:00'); globalThis.__game = { weekday: 6 }; restDay(); globalThis.__game = {}; assert.equal(parcelOff(Date.now()), true); assert.equal(restDay(), false, 'sites work on 8/14 (Saturday 2027)');
  globalThis.__game = { weekday: 3 }; assert.equal(parcelOff(Date.parse('2027-08-14T10:00:00+09:00')), false, 'fixed weekday'); Date.now = R1; globalThis.__game = {}; }
// 이삿날 몫: 손 없는 날(2026-12-17 목), 토요일(12-19), 달 끝(12-30 수)은 몫이 있고 보통 평일(12-16 수)은 0; 요일 고정 점검은 그 요일만
{ const at = s => Date.parse(s + 'T12:00:00+09:00'); globalThis.__game = {};
  assert.equal(moveDay(at('2026-12-16')), 0); assert.equal(moveDay(at('2026-12-17')), 1, 'son-eomneun day'); assert.equal(moveDay(at('2026-12-19')), .5, 'saturday');
  assert.equal(moveDay(at('2026-12-30')), .5, 'month end'); assert.equal(moveDay(at('2026-12-27')), 1, 'son-eomneun sunday capped at 1');
  globalThis.__game = { weekday: 3 }; assert.equal(moveDay(at('2026-12-17')), 0, 'fixed weekday ignores the lunar day');
  globalThis.__game = { weekday: 6 }; assert.equal(moveDay(at('2026-12-16')), .5);
  globalThis.__game = { weekday: 3 }; assert.equal(F.vanW('truck', 12), 1, 'no moving share on a plain fixed weekday'); assert.equal(F.moveAt(12), 0, 'no home data loaded: no moving share'); globalThis.__game = {}; }
// 시도 이사 빈도(등록센서스 표 19 이동률): 세종, 대전 > 전국 > 울산, 경남, 모르는 곳은 1
assert.equal(Object.keys(MOVE_SIDO).length, 17); assert.equal(moveK(''), 1); assert.equal(moveK(undefined), 1);
assert.ok(moveK('세종') > 1.15 && moveK('울산') < .85 && moveK('서울') > moveK('부산'), 'move rate by sido');
assert.ok(Math.abs(Object.values(MOVE_SIDO).reduce((a, b) => a + b, 0) / 17 - MOVE_NAT) < .6, 'national near the mean');
{ const src = (await import('node:fs')).readFileSync(new URL('../public/traffic-ext/freight.js', import.meta.url), 'utf8');
  assert.match(src, /moveDay\(\) \* moveK\(stats\.sido\)/); assert.match(src, /stats\.sido = R\?\.sido \|\| ''/); }
console.log('[PASS] freight by day: Sundays and holidays without building site trucks and parcel rounds');
