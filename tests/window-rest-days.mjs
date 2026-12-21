// 쉬는 날(토, 일, 공휴일) 업무 빌딩 창 불: 프리셋 점등률(streamer setTod)에도 windowRatesForHour의 주말 소등을 씀
// Run: node tests/window-rest-days.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WINDOW_LIGHT_RATES, restRates, windowRatesForHour } from '../src/night-windows.js';
for (const id of Object.keys(WINDOW_LIGHT_RATES)) {
  const r = WINDOW_LIGHT_RATES[id], q = restRates(r);
  assert.equal(q[0], r[0]); assert.equal(q[1], r[1]); assert.equal(q[3], r[3]);
  assert.ok(q[2] <= r[2] && q[2] <= 0.05 + r[2] * 0.22 + 1e-3, id);
}
assert.ok(restRates(WINDOW_LIGHT_RATES.sunset)[2] < 0.25, 'office floors mostly dark on a Sunday evening');
assert.equal(windowRatesForHour(19, true)[2], +Math.min(windowRatesForHour(19)[2], 0.05 + windowRatesForHour(19)[2] * 0.22).toFixed(3), 'same rule as the hourly curve');
const s = fs.readFileSync('src/streamer.js', 'utf8');
assert.match(s, /_px\.uWindowRates\.value = restDayNow\(\) \? restRates\(r\) : r;/);
assert.match(s, /new URL\('lib\/kr-holidays\.js', document\.baseURI\)/);
console.log('[PASS] window-rest-days');
// 게임 시계가 있으면 2초마다 시각 곡선으로 (업무 층은 21시 넘어 꺼짐)
{
  assert.match(s, /const h = globalThis\.__game\?\.clockH\?\.\(\); if \(h >= 0\) \{ const su = sunSetAt\([^;]*\); _px\.uWindowRates\.value = windowRatesForHour\(h, restDayNow\(\), su\?\.set, su\?\.rise[,)]/);
  assert.ok(windowRatesForHour(23.5)[2] < windowRatesForHour(20)[2] / 2 && windowRatesForHour(3)[0] < windowRatesForHour(21)[0] / 4, 'offices dark late, homes asleep at 3');
  console.log('[PASS] window rates follow the game clock');
}
