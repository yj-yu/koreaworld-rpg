// 실제 해 뜨고 지는 시각(public/lib/sun-times.js)과 그걸 쓰는 하늘, 시민 불빛
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sunTimes, sunPhase } from '../public/lib/sun-times.js';
const at = d => Date.parse(d + 'T03:00:00Z'), near = (v, hh, mm, tol = 2 / 60) => assert.ok(Math.abs(v - (hh + mm / 60)) <= tol, `${v.toFixed(3)} vs ${hh}:${mm}`);
// 1. 한국천문연구원 일출몰 표와 2분 안 (서울 37.5665, 126.978)
let s = sunTimes(37.5665, 126.978, at('2026-12-13')); near(s.rise, 7, 38); near(s.set, 17, 14);
s = sunTimes(37.5665, 126.978, at('2026-06-21')); near(s.rise, 5, 11); near(s.set, 19, 56);
s = sunTimes(35.1796, 129.0756, at('2026-12-13')); near(s.rise, 7, 24); near(s.set, 17, 12); // 부산
// 2. 겨울 17:30은 밤 가까운 노을, 18시는 밤. 여름 19시는 노을, 18시는 낮. 겨울 6시 45분은 아직 밤, 7시는 박명
assert.equal(sunPhase(17.3, 37.57, 126.98, at('2026-12-13')), 'sunset');
assert.equal(sunPhase(18, 37.57, 126.98, at('2026-12-13')), 'night');
assert.equal(sunPhase(6.75, 37.57, 126.98, at('2026-12-13')), 'night');
assert.equal(sunPhase(8, 37.57, 126.98, at('2026-12-13')), 'morning');
assert.equal(sunPhase(18, 37.57, 126.98, at('2026-06-21')), 'noon');
assert.equal(sunPhase(19, 37.57, 126.98, at('2026-06-21')), 'sunset');
assert.equal(sunPhase(5.5, 37.57, 126.98, at('2026-06-21')), 'morning');
assert.equal(sunPhase(12, 37.57, 126.98, at('2026-12-13')), 'noon');
// 3. 같은 날 서쪽(백령도 쪽 124.7)은 해가 늦게 진다
assert.ok(sunTimes(37.97, 124.7, at('2026-12-13')).set > sunTimes(37.97, 128.6, at('2026-12-13')).set + 0.2);
// 4. 연결: 생활 모드 하늘, 시민 불빛
const ui = readFileSync(new URL('../public/npc/npc-ui.js', import.meta.url), 'utf8'), npc = readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(ui, /todIdx = \(h, la, lo\) => SKY_I\[sunPhase\(h, la, lo\)\]/);
assert.match(ui, /ti = todIdx\(h, \.\.\.toLL\(px, pz\)\)/);
assert.match(npc, /sp = sunPhase\(h, oLat - pz \/ kz, oLon \+ px \/ kx\)/);
console.log('sun-times OK');
// 5. 자전거 타는 시간대(cyclists-city dayRide)도 해를 따른다: 겨울 서울은 18:14 넘어 줄고, 여름은 예전과 같음
{
  const CY = await import('../public/traffic-ext/cyclists-city.js');
  const W = sunTimes(37.5665, 126.978, at('2026-12-13')), S = sunTimes(37.5665, 126.978, at('2026-06-21'));
  assert.equal(CY.dayRide(19, S), 1); assert.equal(CY.dayRide(6.5, S), 0.5); assert.equal(CY.dayRide(21, S), 0);
  assert.ok(CY.dayRide(19, W) < 0.65 && CY.dayRide(19, W) > 0.55, 'winter 19:00 fading'); assert.equal(CY.dayRide(6.5, W), 0, 'winter 06:30 still dark');
  assert.equal(CY.dayRide(12, W), 1); assert.equal(CY.dayRide(20.5, W), 0);
  assert.match(readFileSync(new URL('../public/traffic-ext/cyclists-city.js', import.meta.url), 'utf8'), /dayRide\(hour, O && sunTimes\(/);
}
console.log('sun-times cyclists OK');
// 6. 날씨: 비 0.35 (고양 공공자전거 연구), 눈 0.2, 강풍 0.5 (추정), 맑음 1
{
  const CY = await import('../public/traffic-ext/cyclists-city.js');
  assert.equal(CY.rideWx('rain'), 0.35); assert.equal(CY.rideWx('snow'), 0.2); assert.equal(CY.rideWx('wind'), 0.5); assert.equal(CY.rideWx('clear'), 1); assert.equal(CY.rideWx('haze'), 1);
  globalThis.__game = { weather: { mode: 'rain' } }; assert.equal(CY.rideWx(), 0.35); delete globalThis.__game;
  assert.match(readFileSync(new URL('../public/traffic-ext/cyclists.js', import.meta.url), 'utf8'), /pedDensity\(hour\)\) \* rideWx\(\)/);
  assert.match(readFileSync(new URL('../public/traffic-ext/cyclists-city.js', import.meta.url), 'utf8'), /pedDensity\(hour\)\) \* rideWx\(\)/);
}
{
  const CY = await import('../public/traffic-ext/cyclists-city.js');
  assert.equal(CY.rideTemp(20), 1); assert.equal(CY.rideTemp(5), 1); assert.equal(CY.rideTemp(28), 1);
  assert.ok(Math.abs(CY.rideTemp(34) - 0.6) < 1e-9); assert.equal(CY.rideTemp(40), 0.6); assert.ok(Math.abs(CY.rideTemp(-10) - 0.4) < 1e-9); assert.equal(CY.rideTemp(undefined), 1);
  assert.match(readFileSync(new URL('../public/traffic-ext/cyclists.js', import.meta.url), 'utf8'), /rideWx\(\) \* rideTemp\(\) \* ridePm\(\)/);
  assert.equal(CY.ridePm({ liveOn: true, liveData: { pm25: 10 } }), 1);
  assert.ok(Math.abs(CY.ridePm({ liveOn: true, liveData: { pm25: 36 } }) - Math.exp(-0.168)) < 1e-9, '나쁨 36: 약 0.85');
  assert.equal(CY.ridePm({ liveOn: true, liveData: { pm25: 200 } }), 0.5);
  assert.equal(CY.ridePm({ liveOn: false, liveData: { pm25: 80 } }), 1, '고른 날씨면 실황 먼지 안 봄');
}
console.log('sun-times weather OK');
