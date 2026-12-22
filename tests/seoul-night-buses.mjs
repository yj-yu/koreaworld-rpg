// 서울 밤 버스(public/traffic-ext/regional.js seoulBusShare, src/traffic/index.js sBus): 1~4시에는 심야버스 몫 약 2%만, 낮에는 모두.
// Run: node tests/seoul-night-buses.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { seoulBusShare } from '../public/traffic-ext/regional.js';
for (const h of [6, 9, 12, 18, 22.9]) assert.equal(seoulBusShare(h), 1, `${h}`);
for (const h of [1, 2, 3, 3.9]) assert.ok(Math.abs(seoulBusShare(h) - 0.02) < 1e-9, `${h}`);
assert.ok(seoulBusShare(0.5) > 0.02 && seoulBusShare(0.5) < 0.35);
assert.ok(seoulBusShare(23.75) < 0.6 && seoulBusShare(23.75) > 0.35); assert.ok(Math.abs(seoulBusShare(24) - seoulBusShare(0)) < 1e-9, 'continuous at midnight');
assert.ok(seoulBusShare(4.5) > 0.2 && seoulBusShare(4.5) < 0.7); assert.equal(seoulBusShare(NaN), 1); assert.equal(seoulBusShare(undefined), 1);
// 슬롯 몫: 서울 버스 100대 중 3시에 2대 안팎
let n = 0; for (let s = 0; s < 100; s++) if (((s * 0.6180339887 + 0.29) % 1) < seoulBusShare(3)) n++; assert.ok(n >= 1 && n <= 4, `${n} of 100 at 03:00`);
const tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(tr, /sH = globalThis\.__game\?\.hour \?\? globalThis\.__game\?\.clockH\?\.\(\)/);
assert.match(tr, /const sBus = !krN && RX\?\.seoulBusShare \? RX\.seoulBusShare\(sH\) : 1;/);
assert.match(tr, /serviceRoll: isBus \? \(i \* \.6180339887 \+ \.29\) % 1/);
// Allow grouping around the ternary, but keep the Seoul and rider guards in this assignment.
assert.match(tr, /^\s*ag\.off = \(?north \?[^;]*?: ag\.c0 \|\|\s*ag\.rsv && !ag\.pursuit \|\|\s*sBus < 1 && ag\.isBus && !krN && ag !== ridingAgent && ag\.serviceRoll >= sBus \|\|/m);
console.log(`[PASS] Seoul night buses: ${n} of 100 at 03:00, all by day`);
// 연말 막차 연장(12/15~31 월~토, 공휴일 빼고): 0~1시 버스 0.26은 남음, 1시부터는 심야버스만
{ const { busYearEnd, YE_SHARE } = await import('../public/traffic-ext/regional.js');
  const at = s => Date.parse(s + '+09:00');
  assert.equal(busYearEnd(at('2026-12-16T00:30'), {}), true, '화요일 밤(수 0시 30분)');
  assert.equal(busYearEnd(at('2026-12-21T00:30'), {}), false, '일요일 밤');
  assert.equal(busYearEnd(at('2026-12-26T00:30'), {}), false, '성탄절 밤');
  assert.equal(busYearEnd(at('2026-12-10T00:30'), {}), false); assert.equal(busYearEnd(at('2026-12-20T00:30'), {}), true, '토요일 밤'); assert.equal(busYearEnd(at('2026-12-31T23:00'), {}), true);
  assert.equal(busYearEnd(at('2026-12-16T00:30'), { weekday: 3 }), false); assert.equal(busYearEnd(0, { weekday: 3, yearEnd: true }), true);
  assert.equal(seoulBusShare(0.5, true), YE_SHARE); assert.ok(seoulBusShare(0.5, false) < YE_SHARE); assert.ok(Math.abs(seoulBusShare(1.5, true) - 0.02) < 1e-9); assert.equal(seoulBusShare(12, true), 1);
  console.log('seoul year-end late buses ok'); }
