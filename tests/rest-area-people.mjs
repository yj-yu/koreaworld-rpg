// 고속도로 휴게소 사람 (public/npc/npc-places.js ex, scene.userData.restLots): 낮엔 주차 칸 사이를 걸어 건물 앞 차양까지 오가는 사람과
//   차양 아래 서 있는 사람, 새벽엔 적고(traffic-ext/rest-stops.js restShare), 멀리 있으면 없음 (추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { create, REST_R, REST_WALK, REST_STAND } from '../public/npc/npc-places.js';
globalThis.__game = { weekday: 3 };
const sc = new THREE.Scene(), toX = lo => (lo - 126.98) * 88000, toZ = la => (37.57 - la) * 111000;
// 가짜 휴게소: 원점 (5000, 5000), u = +x(도로 방향), n = +z(휴게소 쪽). 주차장 u -60~60, 버스 줄 nA 20, 건물 앞 차양 가운데 fn 90, 폭 60
const lot = { id: 'r1', ox: 5000, oz: 5000, ux: 1, uz: 0, nx: 0, nz: 1, hw: 8, nA: 20, lu0: -60, lu1: 60, fu: 0, fn: 90, fw: 60, bus: [], car: [], ok: () => true };
sc.userData.restLots = new Map([['r1', lot]]);
let T = Date.parse('2026-12-16T03:00Z'); // 수요일 12시 KST
const R = await create({ getJ: async p => JSON.parse(fs.readFileSync('public/' + p, 'utf8')), toX, toZ, ar: [0, 1, 2, 3, 4, 5, 6, 7, 8], ok: () => true, scene: sc, THREE, now: () => new Date(T) });
const ra = (x, z, h, rain = false) => R.ex(x, z, h, rain, false).filter(o => o.i.startsWith('ra:'));
const noon = ra(5000, 5080, 12), w = noon.filter(o => o.pts), s = noon.filter(o => !o.pts);
console.log('[info] noon', { walk: w.length, stand: s.length });
assert.equal(w.length, REST_WALK, '한낮 걷는 사람'); assert.equal(s.length, REST_STAND, '한낮 서 있는 사람');
for (const o of w) {
  assert.equal(o.pts.length, 6, '세 점 경로');
  assert.ok(o.pts[1] < 5000 + 40 && o.pts[5] > 5000 + 85, '주차장 통로에서 건물 앞 차양까지');
  assert.ok(Math.abs((o.pts[0] - 5000 + 60) / 2.5 - Math.round((o.pts[0] - 5000 + 60) / 2.5)) < 1e-6, '칸 사이 흰 선 위');
  assert.ok(o.pts[4] >= 5000 - 28.5 && o.pts[4] <= 5000 + 28.5, '차양 폭 안');
}
for (const o of s) assert.ok(Math.abs(o.z - 5090) < 2.5 && Math.abs(o.x - 5000) <= 28.5, '차양 아래');
const night = ra(5000, 5080, 3);
assert.ok(night.length < noon.length / 3, `새벽은 적다 ${night.length}`);
assert.ok(ra(5000, 5080, 12, true).filter(o => o.pts).length < REST_WALK, '비 오면 걷는 사람 줄어듦');
assert.equal(ra(5000 + REST_R + 200, 5080, 12).length, 0, '멀면 없음');
lot.ok = (x, z) => z < 5085; // 건물 앞이 막힌 자리(건물, 물)면 그 사람은 세우지 않음
assert.equal(ra(5000, 5080, 12).filter(o => o.pts).length, 0, '막힌 경로는 뺌');
console.log('[PASS] rest-area-people');
