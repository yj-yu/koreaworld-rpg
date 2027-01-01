// 수능일(kr-holidays SUNEUNG, isSuneung, suneungNow): 관공서와 기업 10시 출근이라 아침 교통 봉우리가 한 시간 늦어진다
// (public/traffic-ext/regional.js suneungH, rushDensity; 서울은 src/traffic/index.js가 같은 비로 곱함). 추정 곡선.
// Run: node tests/suneung-day.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isSuneung, suneungNow, SUNEUNG } from '../public/lib/kr-holidays.js';
import { rushDensity, suneungH, SUNEUNG_H } from '../public/traffic-ext/regional.js';

const at = (d, h = 3) => Date.parse(d + 'T00:00:00Z') + h * 36e5; // KST 정오 근처
assert.ok(isSuneung(at('2026-11-19')) && isSuneung(at('2027-11-18')) && isSuneung(at('2025-11-13')));
assert.ok(!isSuneung(at('2026-11-18')) && !isSuneung(at('2027-11-19')));
// KST 날짜: 2026-11-18 23:30 UTC = 11-19 08:30 KST
assert.ok(isSuneung(Date.parse('2026-11-18T23:30:00Z')));
for (const d of SUNEUNG) assert.equal(new Date(d + 'T12:00:00Z').getUTCDay(), 4, `${d} 목요일`);
globalThis.__game = { weekday: 4 }; assert.equal(suneungNow(at('2026-11-19')), false, '요일 고정 점검은 수능일 아님');
globalThis.__game = { weekday: 4, suneung: true }; assert.equal(suneungNow(at('2026-03-05')), true);
delete globalThis.__game;

// 곡선: 범위 밖은 그대로, 이어짐, 늘인 봉우리
assert.equal(suneungH(5), 5); assert.equal(suneungH(12), 12); assert.equal(suneungH(SUNEUNG_H[1]), SUNEUNG_H[2]);
for (const h of [SUNEUNG_H[0], SUNEUNG_H[3]]) assert.ok(Math.abs(suneungH(h - 1e-6) - suneungH(h + 1e-6)) < 1e-4, `continuous at ${h}`);
for (let h = 5; h < 11.5; h += 0.25) assert.ok(suneungH(h + 0.25) > suneungH(h), 'monotonic');
assert.ok(rushDensity(7, 3, true) < rushDensity(7, 3, false) * 0.85, '7시는 아직 덜 붐빔');
assert.ok(rushDensity(9.5, 3, true) > rushDensity(9.5, 3, false), '9시 반은 더 붐빔');
const peak = sn => { let b = 0, bh = 0; for (let h = 5; h < 11; h += 0.05) { const v = rushDensity(h, 3, sn); if (v > b) { b = v; bh = h; } } return bh; };
const dp = peak(true) - peak(false); assert.ok(dp > 0.7 && dp < 1.3, `peak later by ${dp.toFixed(2)} h`);
assert.equal(rushDensity(15, 3, true), rushDensity(15, 3, false)); assert.equal(rushDensity(8, 6, true), rushDensity(8, 6, false), '주말 곡선은 그대로');
assert.equal(rushDensity(8, 3), rushDensity(8, 3, suneungNow()), 'default reads the calendar');

const tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(tr, /RX\?\.suneungDay\?\.\(\)\) \{[^}]*RX\.rushDensity\(H, 3, true\) \/ Mmax\(0\.05, RX\.rushDensity\(H, 3, false\)\)/, 'Seoul uses the same ratio');
console.log('[PASS] suneung day: the morning commute peak an hour later');
