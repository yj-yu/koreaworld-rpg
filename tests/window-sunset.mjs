// 저녁 집, 1층 가게 창 불은 그 날 해 지는 시각을 따라 켜짐: 겨울엔 일찍, 여름엔 늦게 (업무 층은 근무 시각이라 그대로, 추정)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { windowRatesForHour, SET_REF } from '../src/night-windows-lit.js';
import { sunTimes } from '../public/lib/sun-times.js';
const dec = sunTimes(37.5665, 126.978, Date.parse('2026-12-21T12:00:00+09:00')).set, jun = sunTimes(37.5665, 126.978, Date.parse('2026-06-21T12:00:00+09:00')).set;
assert.ok(dec < 17.5 && jun > 19.7, `서울 해 지는 시각 ${dec} ${jun}`);
// 해를 모르면 예전 곡선 그대로
assert.deepEqual(windowRatesForHour(18.5, false, NaN), windowRatesForHour(18.5, false));
assert.deepEqual(windowRatesForHour(18.5, false, SET_REF), windowRatesForHour(18.5, false));
// 17시 반: 겨울엔 집 불이 더 많이, 여름엔 거의 없음. 업무 층은 같음
const w = windowRatesForHour(17.5, false, dec), s = windowRatesForHour(17.5, false, jun), b = windowRatesForHour(17.5, false);
assert.ok(w[0] > b[0] && s[0] < b[0] && s[0] < .05, `주거 ${w[0]} ${b[0]} ${s[0]}`);
assert.ok(w[3] > s[3], '1층 가게 불');
assert.equal(w[2], b[2]); assert.equal(s[2], b[2]);
// 밤 23시와 새벽은 해와 상관없음
for (const h of [23, 2, 7]) assert.deepEqual(windowRatesForHour(h, false, jun), windowRatesForHour(h, false), String(h));
// 주말 규칙은 그대로 덧붙음
assert.ok(windowRatesForHour(19, true, jun)[2] < windowRatesForHour(19, false, jun)[2]);
const src = readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.match(src, /windowRatesForHour\(h, restDayNow\(\), su\?\.set, su\?\.rise[,)]/);
assert.match(src, /new URL\('lib\/sun-times\.js', document\.baseURI\)/, '번들 밖 동적 import');
// 아침: 해가 일찍 뜨는 여름 7시 반엔 집 불이 적고, 해가 늦은 겨울엔 그대로
{ const riseD = sunTimes(37.5665, 126.978, Date.parse('2026-12-21T12:00:00+09:00')).rise, riseJ = sunTimes(37.5665, 126.978, Date.parse('2026-06-21T12:00:00+09:00')).rise;
  const b7 = windowRatesForHour(7.5, false), w7 = windowRatesForHour(7.5, false, NaN, riseD), s7 = windowRatesForHour(7.5, false, NaN, riseJ);
  assert.deepEqual(w7, b7, '겨울 7시 반은 아직 어두움'); assert.ok(s7[0] < b7[0] * .5 && s7[2] === b7[2], `여름 아침 ${s7[0]} ${b7[0]}`); }
console.log('window-sunset OK');
