// 택시 타는 시간의 도로 속도 (city-interact taxiKmh, J.taxiSpeed: 서울시 2024 차량 통행속도)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { roadKmh, inCore } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
const S = J.taxiSpeed;
assert.equal(S.wd, 22.0); assert.equal(S.rest, 24.1);
assert.deepEqual(S.peak, [[7, 9, 22.8], [18, 20, 19.9]]);
// 계산은 lib/shop-hours.js roadKmh(개찰구 taxiKmh와 휴대폰이 같이 씀)
assert.match(src, /const taxiKmh = \(h, core = false\) => roadKmh\(J\.taxiSpeed, h, Date\.now\(\), core\);/);
const T0 = Date.parse('2027-03-10T03:00Z'), at = wd => { globalThis.__game = { weekday: wd }; return h => roadKmh(S, h, T0); };
assert.equal(at(3)(19), 19.9, '평일 퇴근');
assert.equal(at(3)(8), 22.8, '평일 출근');
assert.equal(at(3)(14), 22.0, '평일 낮');
assert.equal(at(0)(19), 25.5, '일요일(24.1 x 1.06)');
assert.equal(at(6)(8), 22.7, '토요일(24.1 x 0.94)');
// 여름 휴가 절정(7/25~8/10)엔 시내 도로가 빠름(서울시 2018, 1.165배)
globalThis.__game = { weekday: 3 }; assert.equal(S.summer, 1.165); assert.equal(roadKmh(S, 14, Date.parse('2027-08-02T03:00Z')), Math.round(22 * 1.165 * S.month[7] * 10) / 10); assert.equal(roadKmh(S, 14, Date.parse('2027-08-19T03:00Z')), Math.round(22 * S.month[7] * 10) / 10);
// 걸리는 시간에 쓰임: 10 km 평일 퇴근 34분, 일요일 29분
assert.match(src, /const t = Math\.round\(4 \+ m \/ 1e3 \/ taxiKmh\(h, inCore\(J\.taxiSpeed, \.\.\.g\.toLL\(x, z\)\) \|\| inCore\(J\.taxiSpeed, \.\.\.g\.toLL\(p\.x, p\.z\)\)\) \* 60\);/);
const t = (k, m = 1e4) => Math.round(4 + m / 1e3 / k * 60);
assert.equal(t(19.9), 34); assert.equal(t(24.1), 29);
console.log('taxi-speed OK');
// 싱글플레이 휴대폰 택시만 같은 속도표로 걸린 분만큼 깃든 시민 시계를 앞당긴다
{
  const ph = (await import('node:fs')).readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.match(ph, /const S = CIJ\?\.taxiSpeed, h = gameHour\(\) \?\? 12, kmh = !S \? 22 : SH\?\.roadKmh \? SH\.roadKmh\(S, h, Date\.now\(\), !!SH\.inCore && /);
  assert.match(ph, /if \(hop && min && G\.online\?\.hour == null\) \(typeof G\.npc === 'function' \? G\.npc\(\) : G\.npc\)\?\.advClock\?\.\(min\)/);
  console.log('taxi-speed phone ok');
}
// 월요일 아침은 더 느림(0.94), 명절 연휴 앞 평일은 하루 내내 0.86 (서울시 2014)
{ globalThis.__game = {}; const mon = Date.parse('2027-03-08T00:00Z'), tue = Date.parse('2027-03-09T00:00Z');
  assert.equal(roadKmh(S, 8, mon), Math.round(22.8 * .94 * 10) / 10); assert.equal(roadKmh(S, 8, tue), 22.8); assert.equal(roadKmh(S, 14, mon), 22);
  const eve = Date.parse('2027-09-13T03:00Z'); /* 2027 추석 9/15, 연휴 9/14~16: 9/13 월요일은 연휴 앞 평일 */ assert.equal(roadKmh(S, 14, eve), Math.round(22 * .86 * S.month[8] * 10) / 10); console.log('mon/eve speed OK'); }
// 금요일(낮 0.98, 17~20시 0.95), 달마다(1월 빠르고 11월 느림), 서울시 2016
{ globalThis.__game = {}; const fri = Date.parse('2027-03-12T03:00Z'); assert.equal(roadKmh(S, 14, fri), Math.round(22 * .98 * 10) / 10); assert.equal(roadKmh(S, 19, fri), Math.round(19.9 * .95 * 10) / 10);
  assert.ok(roadKmh(S, 14, Date.parse('2027-01-13T03:00Z')) > roadKmh(S, 14, Date.parse('2027-11-10T03:00Z'))); assert.equal(S.month.length, 12); console.log('fri/month speed OK'); }
// 비 오는 동안: 맑은 날 x 0.852 + 1.75 km/h (모문기, 이승주 2017)
{ const wed = Date.parse('2027-03-10T03:00Z'); globalThis.__game = { weather: { mode: 'rain' } }; assert.equal(roadKmh(S, 14, wed), Math.round((22 * .852 + 1.75) * 10) / 10);
  globalThis.__game = { weather: { mode: 'clear' } }; assert.equal(roadKmh(S, 14, wed), 22); console.log('rain speed OK'); }
// 서울 도심(사대문 안)을 오가면 0.785배(서울시 2016 도심 19.0, 전체 24.2)
{ globalThis.__game = {}; const wed = Date.parse('2027-03-10T03:00Z'); assert.ok(inCore(S, 37.5704, 126.9921)); assert.ok(!inCore(S, 37.4979, 127.0276)); assert.equal(roadKmh(S, 14, wed, true), Math.round(22 * .785 * 10) / 10); console.log('core speed OK'); }
// 눈: 오는 동안 0.868, 3 cm 넘게 쌓인 눈 위에 오면 0.814, 그친 뒤 언 길이나 쌓인 눈은 0.868 (손영태 외 2013, 추정)
{ const wed = Date.parse('2027-03-10T03:00Z'), r = (weather) => { globalThis.__game = { weekday: 3, weather }; return roadKmh(S, 14, wed); };
  assert.deepEqual(S.snow, [0.868, 0.814]);
  assert.equal(r({ mode: 'snow' }), Math.round(22 * .868 * 10) / 10);
  assert.equal(r({ mode: 'snow', snowCover: 1 }), Math.round(22 * .814 * 10) / 10);
  assert.equal(r({ mode: 'clear', icy: true }), Math.round(22 * .868 * 10) / 10);
  assert.equal(r({ mode: 'clear', snowCover: 1 }), Math.round(22 * .868 * 10) / 10);
  assert.equal(r({ mode: 'clear', snowCover: .5 }), 22);
  assert.ok(r({ mode: 'snow', snowCover: 1 }) < r({ mode: 'rain' }), '쌓인 눈 위 눈길이 빗길보다 느림');
  console.log('snow speed OK'); }
