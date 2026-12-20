// 주유소 직원 (public/npc/npc-places.js ex): 간판 이름이 셀프가 아닌 지방 주유소 앞마당(fuel-stations drawn())에만 작업복 직원이 주유기 섬 옆에 선다.
//   셀프 가르기는 interact/city-interact.js 주유 값과 같은 함수(lib/fuel-self.js), 밤(FUEL_H 밖)엔 없음 (추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { create, FUEL_R, FUEL_H } from '../public/npc/npc-places.js';
import { selfStation } from '../public/lib/fuel-self.js';
const J = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8')), S = J.fuelPrice.self;
assert.equal(selfStation(S, '푸른주유소'), false); assert.equal(selfStation(S, '한빛주유소'), true); assert.equal(selfStation(S, '푸른셀프주유소'), true, '이름에 셀프');
assert.ok(fs.readFileSync('public/interact/city-interact.js', 'utf8').includes("export { selfStation } from '../lib/fuel-self.js'"), '주유 값과 같은 규칙');
// 가짜 앞마당 셋: 직원(푸른), 셀프(한빛), 간판 없음
const st = [{ key: 'a:1', x: 1000, z: 1000, yaw: 0, sl: .8, sd: .86 }, { key: 'a:2', x: 1060, z: 1000, yaw: 1, sl: .8, sd: .86 }, { key: 'a:3', x: 1000, z: 1080, yaw: 0, sl: .8, sd: .86 }];
const sign = (x, z, n) => [x, z, 0, n];
globalThis.__game = { weekday: 3, fuelStationsOsm: { drawn: () => st }, streamer: { root: { children: [{ children: [{ userData: { signInfo: [sign(1008, 1004, '푸른주유소'), sign(1064, 1006, '한빛주유소'), sign(1003, 1083, '푸른약국')] } }] }] } } };
let T = Date.parse('2026-12-16T03:00Z');
const R = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX: lo => (lo - 126.98) * 88000, toZ: la => (37.57 - la) * 111000, ar: [0, 1, 2, 3, 4, 5, 6, 7, 8], ok: () => true, scene: new THREE.Scene(), THREE, now: () => new Date(T) });
const fs0 = (x, z, h) => R.ex(x, z, h, false, false).filter(o => o.i.startsWith('fs:'));
const noon = fs0(1020, 1020, 12);
console.log('[info] noon', noon.map(o => [o.i, o.x.toFixed(1), o.z.toFixed(1)]));
assert.ok(noon.length >= 1 && noon.every(o => o.i.startsWith('fs:a:1:')), '직원 주유소에만');
for (const o of noon) { assert.equal(o.a, 4, '작업복'); assert.ok(Math.hypot(o.x - 1000, o.z - 1000) < 4, '주유기 섬 옆'); assert.equal(o.ac, 'work_focus'); }
assert.equal(fs0(1020, 1020, FUEL_H[1] + 1).length, 0, '밤엔 없음');
assert.equal(fs0(1020 + FUEL_R + 100, 1020, 12).length, 0, '멀면 없음');
console.log('[PASS] fuel-attendants');
