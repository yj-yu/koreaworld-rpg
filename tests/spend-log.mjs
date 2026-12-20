// 최근 결제 내역(lib/spend-log.js): 가게, 폰 앱, 통행료, 과태료가 적고 휴대폰 지갑 앱이 최근 8건을 보여 줌
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SPEND, logSpend, recentSpend } from '../public/lib/spend-log.js';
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
console.log('spend-log OK');
