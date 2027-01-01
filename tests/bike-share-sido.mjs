// 길 자전거 몫이 전국 시도마다(public/traffic-ext/cyclists-city.js BIKE_SHARE, 국가교통조사 2021 자전거 통행 분담률, 세종 = 1):
// 세 도시 원 밖에서도 그 시도 몫만큼 길 자전거가 나온다. 부산 0.51, 제주 0.09, 세종 1. 시도를 모르면(시험, 서울) 예전처럼 원만.
// Run: node tests/bike-share-sido.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as CY from '../public/traffic-ext/cyclists-city.js';

const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const atlas = JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8'));
const names = [...new Set(atlas.regions.map(r => r[0]))];
assert.ok(names.every(n => CY.BIKE_SHARE[n] > 0), 'every atlas province has a share: ' + names.filter(n => !(CY.BIKE_SHARE[n] > 0)));
assert.equal(CY.sidoLevel('세종'), 1);
assert.ok(Math.abs(CY.sidoLevel('부산') - 1.30 / 2.57) < 1e-9 && CY.sidoLevel('제주') < 0.1, 'Busan and Jeju');
const [bx, bz] = toXZ(35.1578, 129.0597);
assert.equal(CY.cityLevel(bx, bz, O).w, 0, 'no province: circles only');
const c = CY.cityLevel(bx, bz, O, '부산'); assert.ok(c.name === '부산' && c.w > 0.5 && c.w < 0.52, JSON.stringify(c));
const [sx, sz] = toXZ(36.48, 127.289); assert.equal(CY.cityLevel(sx, sz, O, '세종').w, 1, 'Sejong 1');
// 부산 도심 낮: 길 자전거 몫이 생긴다 (그래프 없이 want만)
globalThis.__game = { hour: 10, weather: { mode: 'clear' } };
let asked = 0;
const C = CY.createCityCyclists(null, { THREE, scene: new THREE.Scene(), heightAt: () => 0, unseen: () => true, lowSpec: false, graph: null, origin: O, sido: () => (asked++, '부산') });
for (let i = 0; i < 30; i++) C.update(1 / 30, bx, bz, 10, 100 + i / 30);
assert.ok(C.stats.want > 0 && C.stats.city === '부산', 'Busan street riders wanted ' + JSON.stringify(C.stats));
assert.equal(asked, 1, 'province looked up once per 1 km cell');
const J = CY.createCityCyclists(null, { THREE, scene: new THREE.Scene(), heightAt: () => 0, unseen: () => true, graph: null, origin: O, sido: () => '제주' });
J.update(1 / 30, bx, bz, 10, 100);
assert.ok(J.stats.want < C.stats.want, 'Jeju fewer than Busan');
console.log(`[PASS] province bike shares: Busan ${c.w.toFixed(2)} (want ${C.stats.want}), Jeju want ${J.stats.want}, Sejong 1`);
