// 지방 거리 걷는 사람 몫이 시도마다(public/npc/regional-crowd.js WALK_SHARE, 국가교통조사 2021 보행 분담률, 전국 31.41 = 1):
// 같은 시각 같은 자리라도 제주는 0.58배, 세종 1.34배, 경기 0.85배. 시도를 모르면(시험, 예전 호출) 1.
// Run: node tests/walk-share-sido.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRegionalCrowd, WALK_SHARE, walkK, dayPopK } from '../public/npc/regional-crowd.js';

const atlas = JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8'));
assert.ok([...new Set(atlas.regions.map(r => r[0]))].every(n => WALK_SHARE[n] > 0), 'every atlas province has a walking share');
assert.ok(Math.abs(walkK('제주') - 18.16 / 31.41) < 1e-9 && Math.abs(walkK('세종') - 42.22 / 31.41) < 1e-9 && walkK('없는 곳') === 1);
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const [x, z] = toXZ(35.1578, 129.0597);
let calls = 0;
const mk = sd => createRegionalCrowd({ markets: [], sido: () => (calls++, sd) }, toXZ);
const plain = createRegionalCrowd({ markets: [] }, toXZ).at(x, z, 14, 13, 3);
const R = {}; for (const sd of ['부산', '제주', '세종', '경기']) { const C = mk(sd); R[sd] = C.at(x, z, 14, 13, 3).f; C.at(x + 10, z, 14, 13, 3); }
assert.equal(calls, 4, 'one province lookup per 1 km cell');
for (const sd in R) assert.ok(Math.abs(R[sd] / plain.f - walkK(sd) * dayPopK(sd, 14, false)) < 1e-9, sd); /* 평일 낮은 주간인구지수도(tests/day-pop.mjs) */
assert.equal(plain.walk, 1, 'no province: 1');
console.log(`[PASS] walking share by province at 14:00 Wednesday: Busan ${(R['부산'] / plain.f).toFixed(2)}, Jeju ${(R['제주'] / plain.f).toFixed(2)}, Sejong ${(R['세종'] / plain.f).toFixed(2)}, Gyeonggi ${(R['경기'] / plain.f).toFixed(2)}`);
