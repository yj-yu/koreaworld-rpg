// 농사철 농부 (public/npc/npc-places.js ex 'fm:'): 세워 둔 트랙터(traffic-ext/farm-vehicles.js api.near, kind 0) 옆에 한 명.
//   몫은 농사 비율 api.fw(farmWork x farmHol, 밤 0) x FARMER_K, 모습은 농가인구 65세 이상 51.3 %(2025 농림어업총조사)만큼 어르신(ar 7, 8), 나머지 작업복(ar 4)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { create, FARMER_R, FARMER_K, FARM_OLD } from '../public/npc/npc-places.js';
assert.equal(FARM_OLD, .513);
const src = fs.readFileSync('public/traffic-ext/farm-vehicles.js', 'utf8');
assert.match(src, /api\.near = parked; api\.fw = tod !== 'night' \? fw : 0;/, '농기계 모듈이 세운 자리와 비율을 내보냄');
// 트랙터 200대(kind 0)와 트럭 50대(kind 1)를 한 곳에
const near = [];
for (let i = 0; i < 200; i++) near.push([0, 1000 + (i % 20) * 5, 1000 + floorDiv(i, 20) * 5, i * .3, 0, i, 0]);
for (let i = 0; i < 50; i++) near.push([0, 1003 + (i % 10) * 5, 1002 + floorDiv(i, 10) * 5, 0, 1, i, 0]);
function floorDiv(a, b) { return Math.floor(a / b); }
const fv = { near, fw: 1 };
globalThis.__game = { weekday: 3, farmVehicles: fv };
const R = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX: lo => (lo - 126.98) * 88000, toZ: la => (37.57 - la) * 111000, ar: [0, 1, 2, 3, 4, 5, 6, 7, 8], ok: () => true, scene: new THREE.Scene(), THREE, now: () => new Date(Date.parse('2026-05-13T02:00Z')) });
const fm = (x, z) => R.ex(x, z, 11, false, false).filter(o => o.i.startsWith('fm:'));
const all = fm(1050, 1025);
console.log('[info] fw 1:', all.length, 'of 200 tractors, old', all.filter(o => o.a >= 7).length);
assert.ok(all.length > 200 * FARMER_K * .7 && all.length < 200 * FARMER_K * 1.3, '트랙터의 약 FARMER_K 몫');
const old = all.filter(o => o.a === 7 || o.a === 8).length / all.length;
assert.ok(Math.abs(old - FARM_OLD) < .15, '어르신 몫 ' + old);
assert.ok(all.every(o => o.a === 4 || o.a === 7 || o.a === 8) && all.every(o => o.ac === 'work_focus'));
for (const o of all) { const t = near.find(c => o.i === 'fm:' + (c[1] | 0) + ',' + (c[2] | 0)); assert.ok(t && !t[4], '트랙터만'); const d = Math.hypot(o.x - t[1], o.z - t[2]); assert.ok(d > 2 && d < 3, '옆 ' + d); }
fv.fw = .3; const few = fm(1050, 1025);
assert.ok(few.length < all.length * .45 && few.every(o => all.some(a => a.i === o.i)), '비율이 줄면 같은 사람 가운데 일부만');
fv.fw = 0; assert.equal(fm(1050, 1025).length, 0, '밤, 비, 한겨울(fw 0)엔 없음');
fv.fw = 1; assert.equal(fm(1050 + FARMER_R + 200, 1025).length, 0, '멀면 없음');
delete globalThis.__game.farmVehicles; assert.equal(fm(1050, 1025).length, 0, '농기계 없는 도시');
console.log('[PASS] farm-workers');
