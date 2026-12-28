// 버스 도착 안내 분(lib/shop-hours.js busKind, busEtaMin, city-interact.json busSpeed): 서울 노선 종류별 평균 운행속도 2023
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { busKind, busEtaMin } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8')), S = J.busSpeed;
assert.deepEqual([S.all, S.trunk, S.branch, S.metro], [18.0, 17.9, 17.1, 24.7]);
assert.equal(busKind('9401'), 'metro');
assert.equal(busKind('472'), 'trunk');
assert.equal(busKind('7016'), 'branch');
assert.equal(busKind('N26'), 'all');
assert.equal(busKind('472', true), 'all');
// 600 m: 간선 600 x 1.2 / (17.9/3.6) = 145 s -> 2분, 광역 105 s -> 2분, 1500 m 간선 6분 광역 4분
assert.equal(busEtaMin(S, 600, '472'), 2);
assert.equal(busEtaMin(S, 1500, '472'), 6);
assert.equal(busEtaMin(S, 1500, '9401'), 4);
assert.equal(busEtaMin(S, 10, '472'), 1);
assert.ok(busEtaMin(S, 900, '7016') >= busEtaMin(S, 900, '472'));
const ci = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.ok(ci.includes('m: busEtaMin(J.busSpeed, d, ag.showNo ?? ag.lineNo, !!sido, J.taxiSpeed)'), 'city-interact bus()');
assert.ok(!/d \/ 4\.5 \/ 60/.test(ci), 'fixed 4.5 m/s gone');
console.log('bus-eta OK');
// 비, 눈 오는 동안 도착 안내도 느리게(택시 도로 속도와 같은 날씨 값, 추정)
{ const R = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url))).taxiSpeed, m = w => { globalThis.__game = { weather: w }; return busEtaMin(S, 3000, '472', false, R); };
  const clear = m({ mode: 'clear' }), rain = m({ mode: 'rain' }), snow = m({ mode: 'snow', snowCover: 1 });
  assert.equal(clear, busEtaMin(S, 3000, '472')); assert.ok(rain > clear, `비 ${rain} > 맑음 ${clear}`); assert.ok(snow > rain, `쌓인 눈 ${snow} > 비 ${rain}`);
  assert.equal(snow, Math.max(1, Math.round(3000 * (S.detour ?? 1.2) / (S.trunk * .814 / 3.6) / 60)));
  globalThis.__game = { weather: { mode: 'snow' } }; assert.equal(busEtaMin(S, 3000, '472'), clear, 'R 없으면 날씨 안 봄');
  console.log('bus-eta weather ok', clear, rain, snow); }
