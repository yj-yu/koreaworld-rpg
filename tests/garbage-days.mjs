// 쓰레기 수거 날 (public/traffic-ext/night-services.js collectDay, 추정): 일요일과 공휴일 새벽에는 수거하지 않음. 지방(night-services)과 서울(carjack/street-traffic.js)이 같은 규칙
// Run: node tests/garbage-days.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { collectDay } = await import('../public/traffic-ext/night-services.js');
const at = (y, m, d) => Date.UTC(y, m - 1, d, -6); // KST 03:00
assert.ok(collectDay(at(2027, 3, 3)) && collectDay(at(2027, 3, 6)), 'Wednesday, Saturday mornings');
assert.ok(!collectDay(at(2027, 3, 7)), 'no collection on a Sunday morning');
assert.ok(!collectDay(at(2027, 3, 1)) && !collectDay(at(2026, 12, 25)), 'no collection on public holidays (3/1, Christmas)');
assert.ok(collectDay(at(2026, 12, 24)), 'Christmas Eve');
globalThis.__game = { weekday: 2 }; assert.ok(collectDay(at(2027, 3, 7)), '__game.weekday wins'); globalThis.__game = { weekday: 0 }; assert.ok(!collectDay(at(2027, 3, 3))); delete globalThis.__game;
const ns = fs.readFileSync('public/traffic-ext/night-services.js', 'utf8'), st = fs.readFileSync('public/carjack/street-traffic.js', 'utf8');
assert.match(ns, /onG = inHours\(h, GARBAGE_H\) && collectDay\(\)/);
assert.match(st, /const night = G\(\)\.env\?\.tod === 'night' && collectDay\(\)/);
console.log('[PASS] garbage-days');
