// 시간대 프리셋의 해 방향이 오늘 날짜와 플레이어 위치의 실제 해를 따른다 (src/sun-pos.js, src/environment.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sunPosition, presetSun, moonFraction, nightMoon } from '../src/sun-pos.js';
import * as T from '../public/twin/twin-core.js';

const SEOUL = [37.5665, 126.978], JEJU = [33.5, 126.53], t = s => Date.parse(s + 'T03:00:00Z');
// 1. 디지털 트윈 패널(KASI 대조 시험 통과)과 같은 값
for (const d of ['2026-12-12T03:30:00Z', '2026-06-21T23:10:00Z', '2027-03-20T08:00:00Z']) {
  const a = sunPosition(new Date(d), ...SEOUL), b = T.sunPosition(new Date(d), ...SEOUL);
  assert.ok(Math.abs(a.alt - b.alt) < 1e-9 && Math.abs(a.az - b.az) < 1e-9, d);
}
// 2. 정오: 겨울 낮고 여름 높고, 남쪽(제주)이 더 높다. 방위는 거의 남쪽 -> theta 0 근처 (x 동, z 남)
const wn = presetSun('noon', ...SEOUL, t('2026-12-21')), sn = presetSun('noon', ...SEOUL, t('2026-06-21')), jn = presetSun('noon', ...JEJU, t('2026-12-21'));
assert.ok(Math.abs(wn.alt - 29) < 1.5 && Math.abs(sn.alt - 76) < 1.5, `noon ${wn.alt} ${sn.alt}`);
assert.ok(jn.alt > wn.alt + 3, 'Jeju sun higher than Seoul');
assert.ok(Math.min(wn.theta, 360 - wn.theta) < 15 && Math.abs(wn.phi - (90 - wn.alt)) < .01);
// 3. 아침은 동남(겨울)에서 동(여름)으로, 고도 8~35도 안. 노을은 고도 그대로 겨울 서남, 여름 서북
const wm = presetSun('morning', ...SEOUL, t('2026-12-21')), sm = presetSun('morning', ...SEOUL, t('2026-06-21'));
assert.ok(wm.az > 115 && wm.az < 135 && sm.az > 75 && sm.az < 95 && wm.alt >= 8 && sm.alt <= 35, `morning ${wm.az} ${sm.az}`);
const ws = presetSun('sunset', ...SEOUL, t('2026-12-21'), 8), ss = presetSun('sunset', ...SEOUL, t('2026-06-21'), 8);
assert.ok(ws.az > 225 && ws.az < 245 && ss.az > 285 && ss.az < 300 && ws.alt === 8, `sunset ${ws.az} ${ss.az}`);
assert.equal(presetSun('night', ...SEOUL), null); assert.equal(presetSun('noon', NaN, 127), null);
// 4. 배선: 환경이 위치를 받아 프리셋 해를 쓰고, 날이나 위도가 바뀌면 다시 잡는다
const env = fs.readFileSync('src/environment.js', 'utf8'), main = fs.readFileSync('src/main.js', 'utf8');
assert.match(env, /presetSun\(p0\.id, ll\[0\], ll\[1\]/); assert.match(env, /function sunCheck\(/); assert.match(env, /get sun\(\)/);
assert.match(main, /here: \(\) => toLL\(P\.x, P\.z\)/);
assert.ok(!fs.readFileSync('src/sun-pos.js', 'utf8').includes('twin/'), 'bundle must not load the twin panel');
// 5. 달: 2026-12-09 삭(그믐), 12-24 보름 (천문 달력). 밤 프리셋 달빛 밝기와 방향
assert.ok(moonFraction(new Date('2026-12-09T05:52:00Z')) < .02 && moonFraction(new Date('2026-12-24T01:28:00Z')) > .98, 'new and full moon');
const fm = nightMoon(...SEOUL, t('2026-12-24')), nm = nightMoon(...SEOUL, t('2026-12-09'));
assert.ok(fm.up && fm.k > .95 && fm.lightPhi >= 20 && fm.lightPhi <= 78, 'full moon up and bright');
assert.equal(nm.k, .4); assert.equal(nightMoon(NaN, 127), null);
assert.match(env, /nightMoon\(ll\[0\], ll\[1\], Date\.now\(\), globalThis\.__game\?\.clockH\?\.\(\)\)/); assert.match(env, /if \(p\.moonK\) sun\.intensity \*= p\.moonK;/); assert.match(env, /d2r\(p\.lightTheta \?\? p\.theta\)/);
console.log('[PASS] sun presets follow the real sun by date and latitude');
