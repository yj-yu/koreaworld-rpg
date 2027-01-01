// KTX 역 내리는 사람 배율(props-ext/ktx-stations.js ktxLoad): 금요일 저녁, 일요일 오후, 명절 연휴에 많음(추정)
// Run: node tests/ktx-load.mjs
import assert from 'node:assert/strict';
const { ktxLoad, KTX_PEAK, KTX_HOL, detectArrivals, ARR_N } = await import(new URL('../public/props-ext/ktx-stations.js', import.meta.url).href);
const at = s => Date.parse(s + '+09:00'), G = h => ({ clockH: () => h });
assert.equal(ktxLoad(at('2027-03-12T18:00'), G(18)), KTX_PEAK, 'Friday evening');
assert.equal(ktxLoad(at('2027-03-14T16:00'), G(16)), KTX_PEAK, 'Sunday afternoon');
assert.equal(ktxLoad(at('2027-03-10T18:00'), G(18)), 1, 'Wednesday');
assert.equal(ktxLoad(at('2027-03-12T09:00'), G(9)), 1, 'Friday morning');
assert.equal(ktxLoad(at('2027-02-07T12:00'), G(12)), KTX_HOL, 'Seollal');
assert.equal(ktxLoad(at('2027-03-12T18:00'), { clockH: () => 18, weekday: 3 }), 1, 'fixed weekday');
// 도착 하나의 사람 수에 곱함
const st = { name: 'S', x: 0, z: 0, arr: [] }, r = { L: 100, D: [0, 100], pts: [[0, 0], [100, 0]] };
detectArrivals([st], [{ kind: 'ktx', u: 10, dir: 1, r }], 0, new Map(), KTX_PEAK); assert.equal(st.arr[0][1], Math.round(ARR_N.ktx * KTX_PEAK));
console.log('ktx load OK');
// 버스 터미널도 명절 연휴 같은 배율
{ const fs = await import('node:fs'), src = fs.readFileSync(new URL('../public/npc/regional-crowd.js', import.meta.url), 'utf8'), { TERM_HOL } = await import(new URL('../public/npc/regional-crowd.js', import.meta.url).href);
  assert.equal(TERM_HOL, KTX_HOL); assert.match(src, /tp = !t \? 1 : lunarPhase\(\) \? TERM_HOL :/); console.log('terminal holiday OK'); }
