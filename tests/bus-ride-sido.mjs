// 지방 정류장에 서는 사람 (public/npc/regional-crowd.js BUS_RIDE, busRideK; createShelterWait가 정류장마다 시도 비를 WAIT_PEAK에 곱함):
//   2025 인구주택총조사 표본 표 27 시도 버스 통근 몫(시내 + 시외 + 통근통학차량 + 복합) / 전국 20.8, .5~1.3 (추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BUS_RIDE, busRideK, WALK_SHARE, waitTarget, WAIT_PEAK, WAIT_MAX } from '../public/npc/regional-crowd.js';
assert.deepEqual(Object.keys(BUS_RIDE).sort(), Object.keys(WALK_SHARE).sort(), '17개 시도');
assert.equal(busRideK('없는 곳'), 1); assert.equal(busRideK(null), 1);
assert.ok(busRideK('부산') > 1.2 && busRideK('전남') < .65 && busRideK('강원') >= .5 && busRideK('강원') < .55);
const sum = k => { let s = 0; for (let hk = 0; hk < 2000; hk += 7) s += waitTarget(8, hk, false, 1, WAIT_PEAK * k); return s; };
const jn = sum(busRideK('전남')), bs = sum(busRideK('부산'));
console.log('[info] 8시 정류장 사람 합 전남', jn, '부산', bs);
assert.ok(jn < bs * .7, '전남 정류장은 덜 붐빔');
for (let hk = 0; hk < 500; hk++) assert.ok(waitTarget(8, hk, false, 1, WAIT_PEAK * 1.3) <= WAIT_MAX);
const src = fs.readFileSync('public/npc/regional-crowd.js', 'utf8');
assert.match(src, /bk: opt\.seoul \? 1 : busRideK\(\(opt\.sido \|\| sidoXZ\)\(s\.x, s\.z\)\)/);
assert.match(src, /WAIT_PEAK \* \(q\.bk \?\? 1\)/);
console.log('[PASS] bus-ride-sido');
