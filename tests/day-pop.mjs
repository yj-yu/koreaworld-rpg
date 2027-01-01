// 평일 낮 지방 거리 사람 (public/npc/regional-crowd.js DAY_POP, dayPopK): 2025 인구주택총조사 표본 표 29 시도별 주간인구지수.
//   경기, 인천, 세종은 낮에 덜, 충남, 경북은 더. 주말, 밤은 1, 가장자리 한 시간은 반쯤 (모형 추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRegionalCrowd, DAY_POP, WALK_SHARE, dayPopK } from '../public/npc/regional-crowd.js';
assert.deepEqual(Object.keys(DAY_POP).sort(), Object.keys(WALK_SHARE).sort(), '17개 시도');
assert.ok(Math.abs(dayPopK('경기', 14, false) - .932) < 1e-9 && Math.abs(dayPopK('경북', 12, false) - 1.034) < 1e-9);
assert.equal(dayPopK('경기', 14, true), 1, '주말'); assert.equal(dayPopK('경기', 22, false), 1, '밤'); assert.equal(dayPopK('없는 곳', 14, false), 1);
assert.ok(Math.abs(dayPopK('경기', 8.5, false) - (1 - .068 * .5)) < 1e-9, '8시 반은 반쯤');
assert.ok(Math.abs(dayPopK('경기', 18.5, false) - (1 - .068 * .5)) < 1e-9, '18시 반도 반쯤');
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const [x, z] = toXZ(37.2636, 127.0286);
const f = (sd, h, wd) => createRegionalCrowd({ markets: [], sido: () => sd }, toXZ).at(x, z, h, 13, wd).f;
const r = f('경기', 14, 3) / f('충남', 14, 3), w = f('경기', 14, 0) / f('충남', 14, 0);
console.log('[info] 같은 자리 경기/충남 평일 14시', r.toFixed(3), '일요일', w.toFixed(3));
assert.ok(Math.abs(r / w - .932 / 1.033) < 1e-9, '평일 낮만 주간인구 비가 더 곱해짐');
console.log('[PASS] day-pop');
