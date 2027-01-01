// 빈집 몫만큼 주거 창 불 줄이기 (src/night-windows-lit.js VACANT, occK; streamer가 2초마다 플레이어 자리 시도로 windowRatesForHour 5번째 인자):
//   2025 인구주택총조사 표 46 시도별 미거주 주택 비율. 서울 3.9 % 기준, 전남 15.2 %면 주거 창 .88배. 업무, 1층 가게는 그대로 (추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VACANT, occK, windowRatesForHour } from '../src/night-windows-lit.js';
import { WALK_SHARE } from '../public/npc/regional-crowd.js';
assert.deepEqual(Object.keys(VACANT).sort(), Object.keys(WALK_SHARE).sort(), '17개 시도');
assert.equal(occK('서울'), 1); assert.equal(occK(undefined), 1); assert.equal(occK('없는 곳'), 1);
assert.ok(Math.abs(occK('전남') - 84.8 / 96.1) < 1e-12 && occK('경기') > occK('강원'));
const se = windowRatesForHour(20, false), jn = windowRatesForHour(20, false, NaN, NaN, occK('전남'));
console.log('[info] 20시 서울', se, '전남', jn);
assert.ok(Math.abs(jn[0] - se[0] * occK('전남')) < .002 && Math.abs(jn[1] - se[1] * occK('전남')) < .002, '주거 창만');
assert.equal(jn[2], se[2]); assert.equal(jn[3], se[3]);
assert.deepEqual(windowRatesForHour(20, true, 18.5, 7), windowRatesForHour(20, true, 18.5, 7, 1), '기본값 1은 예전 그대로');
const src = fs.readFileSync('src/streamer.js', 'utf8');
assert.match(src, /windowRatesForHour\(h, restDayNow\(\), su\?\.set, su\?\.rise, occK\(globalThis\.__game\?\.streamer\?\.korea\?\.detectRegion\?\.\(/);
console.log('[PASS] window-vacancy');
