// 학원 교습 끝 시각(시도 조례): traffic-ext/regional.js ACAD_END와 city-interact.json acadEnd가 같은 표, 지방 학원 승합차 저녁 창과
//   가게(학원) 영업 끝이 그 시각. 서울 22시, 부산 23시, 충남 자정(세계일보 2025-11-02).
// Run: node tests/acad-hours.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ACAD_END } from '../public/traffic-ext/regional.js';
import { isOpenAt } from '../public/lib/shop-hours.js';
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
assert.deepEqual(J.acadEnd.h, ACAD_END, 'one table');
assert.equal(ACAD_END.서울, 22); assert.equal(ACAD_END.부산, 23); assert.equal(ACAD_END.충남, 24); assert.equal(Object.keys(ACAD_END).length, 17);
const with_ = e => ({ ...J, open: { ...J.open, acad: [J.open.acad[0], e] } });
globalThis.__game = { weekday: 3 };
const t = Date.UTC(2026, 11, 16, 13); // 수요일 22:00 KST 무렵
assert.equal(isOpenAt('acad', 22.5, J, t, 'a'), false, 'Seoul closes at 22');
assert.equal(isOpenAt('acad', 22.5, with_(ACAD_END.부산), t, 'a'), true, 'Busan open till 23');
assert.equal(isOpenAt('acad', 23.5, with_(ACAD_END.충남), t, 'a'), true, 'Chungnam till midnight');
const ci = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8'), ix = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(ci, /const isOpen = \(k, c\) => isOpenAt\(k, hourNow\(\), acadJ\(k\),/);
assert.match(ix, /hr >= 17 && hr < \(RX\?\.acadEnd\?\.\(px, pz, manifest\.origin\) \?\? 22\)/, 'hagwon vans stay till the local closing');
console.log('[PASS] hagwon hours by province: Seoul 22, Busan 23, Chungnam 24; shop and evening vans agree');
