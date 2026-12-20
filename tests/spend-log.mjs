// 최근 결제 내역(lib/spend-log.js): 가게, 폰 앱, 통행료, 과태료가 적고 휴대폰 지갑 앱이 최근 8건을 보여 줌
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SPEND, logSpend, recentSpend, monthSpend } from '../public/lib/spend-log.js';
const mem = new Map(), L = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
assert.deepEqual(recentSpend(5, L), []);
assert.equal(logSpend('⛽', 'OO주유소', 76400.4, 1000, L), true); assert.equal(logSpend('x', 'y', 0, 1, L), false, '0원은 안 적음');
assert.deepEqual(recentSpend(5, L), [[1000, '⛽', 'OO주유소', 76400]]);
for (let i = 0; i < 30; i++) logSpend('🛣️', '요금소' + i, 100 + i, 2000 + i, L);
const r = recentSpend(SPEND.max, L); assert.equal(r.length, SPEND.max); assert.equal(r[0][2], '요금소29', '새것이 앞'); assert.equal(recentSpend(3, L).length, 3);
mem.set(SPEND.key, '{bad'); assert.deepEqual(recentSpend(5, L), [], '깨진 저장은 빈 목록');
// 적는 곳
const src = f => fs.readFileSync(f, 'utf8');
assert.match(src('public/interact/city-interact.js'), /if \(q\.addWon\) \{ const c = inside\?\.c \|\| cur; logSpend\(/);
assert.match(src('public/traffic-ext/toll-plazas.js'), /if\(ok\)logSpend\('🛣️',nm,w\);/);
assert.match(src('public/traffic-ext/school-cam.js'), /if \(ok\) \{ logSpend\(ic, spend, p\);/); assert.match(src('public/traffic-ext/school-cam.js'), /pay\(w, msg, ctx, '📸', SCAM_MSG\.spend\)/);
const ph = src('public/phone/phone.js'); assert.match(ph, /SL\?\.logSpend\('📱', what, w\); return true;/); assert.match(ph, /SL\?\.recentSpend\(8\)/);
const en = JSON.parse(src('public/i18n/en.json')), PJ = JSON.parse(src('public/data/phone.json')), CJ = JSON.parse(src('public/data/city-interact.json'));
assert.ok(en[PJ.t?.spendT ?? PJ.spendT] && en[CJ.t.spendTransit] && en['어린이보호구역 과태료']);
// 이번 달 아이콘별 합계(지갑 앱 '{m}월에 쓴 돈'): 달이 바뀌면 새로
{ const mm = new Map(), M = { getItem: k => mm.get(k) ?? null, setItem: (k, v) => mm.set(k, String(v)) }, d1 = Date.UTC(2026, 11, 20, 3), d2 = Date.UTC(2027, 0, 1, 3);
  logSpend('⛽', 'A', 50000, d1, M); logSpend('⛽', 'B', 30000, d1 + 1, M); logSpend('🛣️', 'C', 3600, d1 + 2, M);
  assert.deepEqual(monthSpend(d1, M), { m: '2026-12', by: { '⛽': 80000, '🛣️': 3600 }, n: 3 });
  assert.deepEqual(monthSpend(d2, M), { m: '2027-01', by: {}, n: 0, prev: { m: '2026-12', won: 83600, n: 3 } }, '새 달은 빈 합계, 지난달 합계만 남김'); logSpend('🔌', 'D', 15280, d2, M); assert.deepEqual(monthSpend(d2, M).by, { '🔌': 15280 }); assert.equal(monthSpend(d2, M).prev.won, 83600);
  assert.equal(monthSpend(Date.UTC(2027, 2, 2), M).prev, undefined, '두 달 넘게 지나면 지난달 없음'); assert.match(ph, /f\('spendPrev'/); assert.ok(en[PJ.t.spendPrev]);
  assert.equal(monthSpend(Date.UTC(2026, 11, 31, 16), M).m, '2027-01', '한국 날짜 기준'); mm.set(SPEND.monthKey, '{x'); assert.equal(monthSpend(d2, M).n, 0);
  assert.match(ph, /SL\?\.monthSpend\?\.\(\)/); assert.ok(en[PJ.t?.spendM ?? PJ.spendM]); }
console.log('spend-log OK');
