// 플레이어 차 통행료(traffic-ext/toll-plazas.js): 요금소 두 곳을 지나면 900 + 44.3원/km(곧은 거리 x 1.2), 100원 단위
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOLL, tollFee, tollFree, tollDisc, tollCrossed, tollCommute, createTollPlazas } from '../public/traffic-ext/toll-plazas.js';
assert.equal(tollFee(0), 900); assert.equal(tollFee(100000 / 1.2), 5300, '100 km 5,330 -> 5,300'); assert.equal(tollFee(400000 / 1.2), 18600, '400 km 18,620 -> 18,600');
// 요금소: 길이 +z 방향(angle 0: sin 0, cos 1), 가로 -10..10
const t = { x: 0, z: 0, lo: -10, hi: 10, sin: 0, cos: 1 };
assert.ok(tollCrossed(t, 0, -5, 0, 5)); assert.ok(tollCrossed(t, 3, 4, 3, -4)); assert.ok(!tollCrossed(t, 30, -5, 30, 5), '옆길');
assert.ok(!tollCrossed(t, 0, 5, 0, 15), '안 지남'); assert.ok(!tollCrossed(t, 0, -100, 0, 100), '순간이동');
// 실행: 요금소 둘, 50 km 떨어짐
const data = { tolls: [['가 요금소', 0, 0, 0, -10, 10, 1, [0]], ['나 요금소', 0, 50000, 0, -10, 10, 1, [0]]], cities: [['c', 0, 0, Array(24).fill(.5)]] };
const toasts = []; let won = 10000;
globalThis.__game = { st: { mode: 'drive' }, toast: m => toasts.push(m), ensureQuests: async () => ({ stats: () => ({ won }), addWon: d => { won += d; } }) };
const T = createTollPlazas({ THREE: null, scene: null, heightAt: () => 0, coll: null, lowSpec: true }, data);
let time = 0; const drive = (z0, z1) => { for (let z = z0; z0 < z1 ? z <= z1 : z >= z1; z += z0 < z1 ? 10 : -10) { T.update(true, 0, z, time += .6); } };
drive(-300, 300); assert.equal(T.tollStats.crossed, 1); assert.ok(T.entry); assert.match(toasts.at(-1), /가 요금소 요금소를 지났어요/);
drive(49700, 50300); await new Promise(r => setTimeout(r, 10));
assert.equal(T.tollStats.paid, 1); assert.equal(T.tollStats.won, tollFee(50000)); assert.equal(won, 10000 - tollFee(50000)); assert.equal(T.entry, null);
assert.match(toasts.at(-1), /나 요금소 요금소: 약 60 km, 통행료 3,600원/);
// 걸어서는 안 냄
globalThis.__game.st.mode = 'walk'; drive(300, -300); assert.equal(T.tollStats.crossed, 2, '걸음은 안 셈');
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); for (const k of Object.values(TOLL.msg)) assert.ok(en[k], k);
// 명절 연휴 면제
assert.ok(tollFree(Date.parse('2026-09-25T03:00Z')) && tollFree(Date.parse('2026-09-24T03:00Z')) && tollFree(Date.parse('2026-02-18T03:00Z')));
assert.ok(!tollFree(Date.parse('2026-09-27T03:00Z')) && !tollFree(Date.parse('2026-12-15T03:00Z')));
{ const R = Date.now; Date.now = () => Date.parse('2026-09-25T03:00Z'); globalThis.__game.st.mode = 'drive'; won = 5000;
  drive(-300, 300); drive(49700, 50300); await new Promise(r => setTimeout(r, 10)); Date.now = R;
  assert.equal(won, 5000); assert.equal(T.tollStats.free, 1); assert.match(toasts.at(-1), /명절 연휴라 통행료 면제/); }
// 감면: 경차 반값, 전기차 2026 30 %, 2027 20 %, 2028 없음, 긴급차 면제
const Y = y => Date.parse(y + '-06-10T03:00Z');
assert.equal(tollDisc('kcar_box'), .5); assert.equal(tollDisc('suv_ev', Y(2026)), .3); assert.equal(tollDisc('suv_ev', Y(2027)), .2); assert.equal(tollDisc('suv_ev', Y(2028)), 0);
assert.equal(tollDisc('ambulance'), 1); assert.equal(tollDisc('sedan_c'), 0); assert.equal(tollDisc(undefined), 0);
{ const R = Date.now; Date.now = () => Y(2026); globalThis.__game.st.car = { vid: 'kcar_box' }; won = 9000; const p0 = T.tollStats.won;
  drive(-300, 300); drive(49700, 50300); await new Promise(r => setTimeout(r, 10)); Date.now = R;
  assert.equal(T.tollStats.won - p0, 1800, '3,600의 반'); assert.equal(won, 9000 - 1800); globalThis.__game.st.car = null; }
// 출퇴근 할인: 평일 20 km 미만, 5~7, 20~22시 50 %, 7~9, 18~20시 20 %, 쉬는 날과 20 km 넘으면 없음
assert.equal(tollCommute(6, false, 15), .5); assert.equal(tollCommute(8.5, false, 15), .2); assert.equal(tollCommute(19, false, 15), .2); assert.equal(tollCommute(21.9, false, 15), .5);
assert.equal(tollCommute(12, false, 15), 0); assert.equal(tollCommute(6, true, 15), 0); assert.equal(tollCommute(6, false, 20), 0); assert.equal(tollCommute(4.9, false, 5), 0);
{ const T2 = createTollPlazas({ THREE: null, scene: null, heightAt: () => 0, coll: null, lowSpec: true }, { tolls: [['다 요금소', 0, 0, 0, -10, 10, 1, [0]], ['라 요금소', 0, 10000, 0, -10, 10, 1, [0]]], cities: data.cities });
  const drive2 = (z0, z1) => { for (let z = z0; z0 < z1 ? z <= z1 : z >= z1; z += z0 < z1 ? 10 : -10) T2.update(true, 0, z, time += .6); };
  const R = Date.now; Date.now = () => Date.parse('2026-12-15T03:00Z'); globalThis.__game.clockH = () => 6.5; globalThis.__game.weekday = 2; won = 9000; const p0 = T2.tollStats.won;
  drive2(-300, 300); drive2(9700, 10300); await new Promise(r => setTimeout(r, 10));
  assert.equal(T2.tollStats.won - p0, Math.round(tollFee(10000) * .5 / 100) * 100, '12 km, 6시 반 평일 반값'); assert.match(toasts.at(-1), /출퇴근 할인 50 %/);
  globalThis.__game.weekday = 0; const p1 = T2.tollStats.won; drive2(10300, 9700); drive2(300, -300); await new Promise(r => setTimeout(r, 10));
  assert.equal(T2.tollStats.won - p1, tollFee(10000), '일요일은 할인 없음'); assert.doesNotMatch(toasts.at(-1), /출퇴근/);
  globalThis.__game.weekday = 2; globalThis.__game.st.car = { vid: 'ambulance' }; drive2(-300, 300); drive2(9700, 10300); await new Promise(r => setTimeout(r, 10));
  assert.match(toasts.at(-1), /통행료 면제 차량/);
  // 이륜차: 고속도로 통행 금지(도로교통법 63조) 경고, 통행료 없음
  { const w0 = T2.tollStats.won; globalThis.__game.st.car = { vid: 'scooter_125' }; drive2(-300, 300); drive2(9700, 10300); await new Promise(r => setTimeout(r, 10));
    assert.equal(T2.tollStats.won, w0); assert.match(toasts.at(-1), /이륜차는 고속도로에 들어갈 수 없어요/); assert.ok(T2.tollStats.bike >= 2); }
  globalThis.__game.st.car = null; delete globalThis.__game.clockH; delete globalThis.__game.weekday; Date.now = R; }
console.log('toll-fee OK');
