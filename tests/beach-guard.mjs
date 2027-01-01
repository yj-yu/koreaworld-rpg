// 해수욕장 안전요원 알림(swim.js beachGuard): 7~8월 9~18시만 안전요원, 그 밖 바다 입수는 한 번 알림, 실황 파고 3 m 넘으면 입수 통제 알림
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { beachGuard, BEACH_SEASON, classifyWaterBody } from '../public/swim/swim.js';
assert.deepEqual(BEACH_SEASON, { m: [7, 8], h: [9, 18] });
assert.ok(beachGuard(7, 10)); assert.ok(beachGuard(8, 17.9)); assert.ok(!beachGuard(8, 18)); assert.ok(!beachGuard(7, 8.5)); assert.ok(!beachGuard(6, 12)); assert.ok(!beachGuard(12, 12));
assert.notEqual(classifyWaterBody({ lat: 35.158, lon: 129.16 }), 'river'); assert.equal(classifyWaterBody({ lat: 37.52, lon: 127.0 }), 'river');
const src = fs.readFileSync('public/swim/swim.js', 'utf8'), en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
assert.match(src, /if \(!w\.han && !seaTold\)/); assert.match(src, /W\.liveData\.waveM > 3/); assert.match(src, /W\?\.climOn && W\.liveData\?\.windSpeedMs >= 14/);
for (const m of src.matchAll(/toast\?\.\('([^']+)'\)/g)) assert.ok(en[m[1]], m[1]);
console.log('beach guard OK');
