// 낮(정오 프리셋) 동안 해가 게임 시각 따라 옮겨 감 (src/sun-pos.js daySun, src/environment.js sunDrift)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { daySun, presetSun, nightMoon } from '../src/sun-pos.js';
const t = Date.parse('2026-12-14T12:00:00+09:00');
const a = daySun(37.57, 126.98, t, 10), b = daySun(37.57, 126.98, t, 12.5), c = daySun(37.57, 126.98, t, 15);
assert.ok(a.az < 160 && a.az > 130, 'morning sun south-east ' + a.az); assert.ok(c.az > 205 && c.az < 235, 'afternoon sun south-west ' + c.az);
assert.ok(b.alt > a.alt && b.alt > c.alt, 'highest near noon');
const p = presetSun('noon', 37.57, 126.98, t); assert.ok(Math.abs(p.phi - b.phi) < .05 && Math.abs(p.theta - b.theta) < .05, 'same as the noon preset at 12:30');
assert.equal(daySun(37.57, 126.98, t, 17).alt, 15, 'kept at 15 degrees or higher for the noon preset light');
const j = daySun(37.57, 126.98, Date.parse('2027-06-21T12:00:00+09:00'), 12.5); assert.ok(j.alt > 70, 'summer noon high ' + j.alt);
assert.equal(daySun(NaN, 1, t, 12), null);
const src = fs.readFileSync('src/environment.js', 'utf8');
assert.match(src, /const driftRange = p => \(\{ noon: \[15, 90\], morning: \[8, 35\], sunset: \[2, 90 - \(p\?\.phi \?\? 82\)\] \}\)\[p\?\.id\]/); assert.match(src, /realSun\(p0, ll\[0\], ll\[1\], gh0\) \|\| presetSun\(/); assert.match(src, /daySun\(lat, lon, Date\.now\(\), h, own \? -90 : R\[0\], R\[1\]\)/); assert.match(src, /if \(Math\.abs\(dkOf\(\{ \.\.\.curP, phi: s\.phi \}\) - dkNow\) > \.1 \|\| \(lowSun\(curP\) && .*\) \{ applyTod\(todIndex\); return; \}/); assert.match(src, /if \(disposed \|\| !driftRange\(dp\) \|\| !sunAt\?\.real/); assert.match(src, /sunCheck\(\); \} sunDrift\(dt\);/); assert.match(src, /envSky\.material\.uniforms\.sunPosition\.value\.copy\(sky\.material\.uniforms\.sunPosition\.value\)/);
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
console.log('sun-drift OK');
