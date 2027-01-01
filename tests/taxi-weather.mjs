// 날씨와 택시(public/traffic-ext/regional.js taxiWx): 서울 택시 리포트(2021) 비 오는 날 이용 평일 -6.2%, 주말 -8.6%, 운행 택시 -2.1%, -4.1%;
// 폭염 이용 평일 +0.3%, 주말 +4.3%. 승차장 손님 간격(rankGap)과 다니는 택시 몫(src/traffic dnT)에 씀.
// Run: node tests/taxi-weather.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { taxiWx, TAXI_WX } from '../public/traffic-ext/regional.js';

const eq = (a, b) => assert.deepEqual(a, b);
eq(taxiWx(3, { mode: 'clear' }), { d: 1, s: 1 }); eq(taxiWx(3, null), { d: 1, s: 1 });
eq(taxiWx(3, { mode: 'rain' }), { d: 0.938, s: 0.979 }); eq(taxiWx(0, { mode: 'rain' }), { d: 0.914, s: 0.959 }); eq(taxiWx(6, { mode: 'rain' }), { d: 0.914, s: 0.959 });
const hot = { mode: 'clear', liveOn: true, liveData: { tempC: 34 } };
eq(taxiWx(3, hot, 15, 8), { d: 1.003, s: 1 }); eq(taxiWx(6, hot, 15, 8), { d: 1.043, s: 1 });
eq(taxiWx(6, hot, 15, 11), { d: 1, s: 1 }, '11월은 폭염 아님'); eq(taxiWx(6, { ...hot, liveOn: false }, 15, 8), { d: 1, s: 1 });
assert.ok(TAXI_WX.rain.d[1] < TAXI_WX.rain.d[0]);
globalThis.__game = { weekday: 2, weather: { mode: 'rain' } }; eq(taxiWx(), { d: 0.938, s: 0.979 });
const rx = fs.readFileSync(new URL('../public/traffic-ext/regional.js', import.meta.url), 'utf8'), tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(rx, /const rankGap = \(b, u, d = 1\) => \(\(40 \+ u \* 50\) \* \(1 - b\) \+ \(4 \+ u \* 6\) \* b\) \/ d;/);
assert.equal((rx.match(/rankGap\(B, rh\(H\.x \+ now, H\.z\), dW\)/g) || []).length, 2, 'both fare timers use the weather');
assert.match(tr, /\* \(RX\?\.taxiWx \? RX\.taxiWx\(wd\)\.s : 1\)( \* \(krN && RX\?\.taxiSido[^;]*\))?;/, 'taxi share');
console.log('[PASS] taxi weather: fewer fares and taxis in rain, a few more fares in a heatwave');
// 연말 심야 택시(12월 22~02시 승차장 손님 +10.1%, 서울시 2024 11월 -> 12월 심야 영업 건수)
{ const { decTaxi, DEC_TAXI } = await import('../public/traffic-ext/regional.js');
  const dec = Date.UTC(2026, 11, 18, 14), nov = Date.UTC(2026, 10, 18, 14);
  assert.equal(decTaxi(23, {}, dec), DEC_TAXI); assert.equal(decTaxi(1, {}, dec), DEC_TAXI); assert.equal(decTaxi(20, {}, dec), 1); assert.equal(decTaxi(23, {}, nov), 1);
  assert.equal(decTaxi(23, { weekday: 5 }, dec), 1, '요일 고정 점검은 __game.month 12일 때만'); assert.equal(decTaxi(23, { weekday: 5, month: 12 }, nov), DEC_TAXI);
  assert.match(rx, /dW = taxiWx\([^;]*\)\.d \* decTaxi\(/); console.log('[PASS] december night taxi'); }
