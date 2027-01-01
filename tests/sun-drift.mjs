// 낮(정오 프리셋) 동안 해가 게임 시각 따라 옮겨 감 (src/sun-pos.js daySun, src/environment.js sunDrift)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { daySun, presetSun, nightMoon, sunPosition } from '../src/sun-pos.js';
const t = Date.parse('2026-12-14T12:00:00+09:00');
const a = daySun(37.57, 126.98, t, 10), b = daySun(37.57, 126.98, t, 12.5), c = daySun(37.57, 126.98, t, 15);
assert.ok(a.az < 160 && a.az > 130, 'morning sun south-east ' + a.az); assert.ok(c.az > 205 && c.az < 235, 'afternoon sun south-west ' + c.az);
assert.ok(b.alt > a.alt && b.alt > c.alt, 'highest near noon');
const p = presetSun('noon', 37.57, 126.98, t); assert.ok(Math.abs(p.phi - b.phi) < .05 && Math.abs(p.theta - b.theta) < .05, 'same as the noon preset at 12:30');
assert.equal(daySun(37.57, 126.98, t, 17).alt, 15, 'kept at 15 degrees or higher for the noon preset light');
const j = daySun(37.57, 126.98, Date.parse('2027-06-21T12:00:00+09:00'), 12.5); assert.ok(j.alt > 70, 'summer noon high ' + j.alt);
assert.equal(daySun(NaN, 1, t, 12), null);
const src = fs.readFileSync('src/environment.js', 'utf8');
assert.match(src, /const driftRange = p => \(\{ noon: \[10, 90\], morning: \[8, 35\], sunset: \[2, 90 - \(p\?\.phi \?\? 82\)\] \}\)\[p\?\.id\]/); assert.match(src, /realSun\(p0, ll\[0\], ll\[1\], gh0\) \|\| presetSun\(/); assert.match(src, /daySun\(lat, lon, Date\.now\(\), h, own \? -90 : R\[0\], own \? 35 : R\[1\]\)/); assert.match(src, /const anew = \(Math\.abs\(dkOf\(\{ \.\.\.curP, phi: s\.phi \}\) - dkNow\) > \.1 \|\| \(lowSun\(curP\) && .*\);/); assert.match(src, /if \(anew\) \{ applyTod\(todIndex\); return; \}/); /* the sky light is not rebuilt in a frame that drew a reflection face, and the sun is not marked as moved then */ assert.match(src, /if \(anew && faced\) \{ driftT = 3; return; \}\n\s*sunAt\.alt = s\.alt;/); assert.match(src, /if \(disposed \|\| !driftRange\(dp\) \|\| !sunAt\?\.real/); assert.match(src, /sunCheck\(\); \} const faced = globalThis\.__koopFaced; globalThis\.__koopFaced = false; sunDrift\(dt, faced\);/); assert.match(src, /Object\.assign\(esu, su, \{ showSunDisc: esu\.showSunDisc/);
// 아침 프리셋: 8~35도로 묶고 시각 따라 방위가 옮겨 감, 8.3시는 presetSun 아침과 같음
{ const m = presetSun('morning', 37.57, 126.98, t), d = daySun(37.57, 126.98, t, 8.3, 8, 35); assert.ok(Math.abs(m.theta - d.theta) < .05 && Math.abs(m.phi - d.phi) < .05);
  assert.ok(daySun(37.57, 126.98, t, 9.5, 8, 35).az > d.az); assert.equal(daySun(37.57, 126.98, Date.parse('2027-06-21T12:00:00+09:00'), 11, 8, 35).alt, 35); }
// 밤: 달도 게임 시각 따라(nightMoon h). h 없으면 20.2시 그대로; 새벽 시각은 그 밤에 이어진 다음 날 새벽
{ const ev = Date.parse('2026-12-24T21:00:00+09:00'), a0 = nightMoon(37.57, 126.98, ev), a1 = nightMoon(37.57, 126.98, ev, 20.2); assert.deepEqual(a0, a1);
  const late = nightMoon(37.57, 126.98, ev, 23.5); assert.ok(late.az !== a0.az);
  const dawn = nightMoon(37.57, 126.98, ev, 3), next = nightMoon(37.57, 126.98, Date.parse('2026-12-25T03:00:00+09:00'), 3); assert.equal(dawn.az, next.az);
  assert.match(src, /if \(m\.up !== sunAt\.moon\.up\) \{ applyTod\(todIndex\); return; \}/); assert.match(src, /nightMoon\(ll\[0\], ll\[1\], Date\.now\(\), globalThis\.__game\?\.clockH\?\.\(\)\)/); }
// 노을: 프리셋 고도 8도에서 해가 지는 때 2도까지 내려가고 방위는 서남서로 옮겨 감
{ const a = daySun(37.57, 126.98, t, 16.2, 2, 8), b = daySun(37.57, 126.98, t, 17.4, 2, 8); assert.equal(a.alt, 8); assert.equal(b.alt, 2); assert.ok(b.az > a.az); }
// The sky follows the sun below the horizon, the street light never comes from below.
assert.match(src, /sunDir\.setFromSphericalCoords\(1, d2r\(Math\.min\(88, s\.phi\)\)/);
// 낮에서 노을로 넘어가는 때(해 지기 1.2시간 전, public/lib/sun-times.js sunPhase)에도 해 높이가 실제 그대로 이어짐:
//   전에는 낮 프리셋이 15도에서 멈췄다가 노을 프리셋이 8도로 뛰었다(서울 12월 23일 15:38~16:27, 실제는 15도에서 8도로 고르게 내려감).
{ const { sunTimes, sunPhase } = await import('../public/lib/sun-times.js'), [lo, hi] = /noon: \[(\d+), (\d+)\]/.exec(src).slice(1).map(Number);
  for (const [la, ln] of [[37.57, 126.98], [33.5, 126.53], [38.2, 128.59]]) for (let m = 0; m < 12; m++) {
    const d = Date.UTC(2026, m, 21, 3), sw = sunTimes(la, ln, d).set - 1.2, real = h => sunPosition(new Date(Date.UTC(2026, m, 21) - 9 * 36e5 + h * 36e5), la, ln).alt;
    assert.equal(sunPhase(sw - .01, la, ln, d), 'noon'); assert.equal(sunPhase(sw + .01, la, ln, d), 'sunset');
    const day = daySun(la, ln, d, sw - .01, lo, hi), eve = daySun(la, ln, d, sw + .01, -90, 35);
    assert.ok(Math.abs(day.alt - real(sw - .01)) < 1e-9 && Math.abs(eve.alt - real(sw + .01)) < 1e-9 && Math.abs(day.alt - eve.alt) < .3, `sun height carries on into the evening ${la} ${m + 1}: ${day.alt} ${eve.alt}`);
    assert.ok(real(sw) > lo && real(sw) < 15, 'between 10 and 15 degrees at the switch ' + real(sw));
  } }
// 동지 무렵 서울 15시: 해 높이 약 20도, 남서(방위 약 216도). 그림자 길이는 높이의 약 2.8배 (NOAA 식으로 따로 계산한 값과 0.3도 안)
{ const s = sunPosition(new Date('2026-12-23T15:01:00+09:00'), 37.5004, 127.026); assert.ok(Math.abs(s.alt - 19.55) < .3 && Math.abs(s.az - 216.46) < .3, `winter 15:01 ${s.alt} ${s.az}`);
  const n = sunPosition(new Date('2026-12-23T12:30:00+09:00'), 37.5004, 127.026); assert.ok(Math.abs(n.alt - 29.07) < .3, 'winter noon ' + n.alt); }
console.log('sun-drift OK');
