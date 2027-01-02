// Pad-mounted power boxes on pavements (public/props-ext/ground-boxes.js): density follows the district underground line share.
//  1. district lookup from the shared boundary file (Yeoksam is in Gangnam-gu, Mia in Gangbuk-gu, Incheon is outside Seoul)
//  2. a straight arterial gets about one box per 100 m per side at full share, fewer in low-share districts, half on local streets
//  3. outside Seoul the province share applies in a dong, half of it in an eup, none in a myeon or an unknown place
//  4. slots are deterministic and keep 15 m clear of the way ends
// Run: node tests/ground-boxes.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { districtIndex, rateOf, regionRate, slots } from '../public/props-ext/ground-boxes.js';

const guAt = districtIndex(JSON.parse(readFileSync(new URL('../public/data/seoul-district-boundaries.json', import.meta.url))));
assert.equal(guAt(37.5006, 127.0364), '강남구');
assert.equal(guAt(37.6133, 127.0300), '강북구');
assert.equal(guAt(37.4563, 126.7052), null);
assert.ok(rateOf('강남구') > rateOf('노원구') && rateOf('노원구') > rateOf('강북구') && rateOf(null) === 0);

// outside Seoul: the same dong points as the place label (public/app-ext/kr-dongs.js)
const { createDongs } = await import('../public/app-ext/kr-dongs.js');
const kr = createDongs(JSON.parse(readFileSync(new URL('../public/data/kr-dong-points.json', import.meta.url))));
const rr = (lat, lon) => regionRate(kr.at(lat, lon));
assert.equal(rr(36.3515, 127.3849), .572, 'Dunsan-dong, Daejeon');
assert.equal(rr(35.1577, 129.0592), .431, 'Bujeon-dong, Busan');
assert.equal(rr(35.2445, 129.2222), .431 / 2, 'Gijang-eup, Busan');
assert.equal(rr(37.75, 128.1), 0, 'Hwachon-myeon, Hongcheon');
assert.equal(rr(35, 130.5), 0, 'open sea');
assert.equal(rr(37.5006, 127.0364), 0, 'Seoul is decided by its district rings');
assert.equal(regionRate({ sido: '서울', dong: '역삼1동' }), 0);
assert.equal(regionRate({ sido: '?', dong: '중앙동' }), .205, 'national share for an unknown name');
assert.equal(regionRate(null), 0);

const way = c => ({ c, w: 20, pts: [[0, 0], [400, 0], [1000, 0], [10000, 0]] });
const count = (c, r) => { let n = 0; for (let s = 0; s < 40; s++) n += slots(way(c), r, s * 977).length; return n / 40 / 2 / 9.97; }; // per km per side
const gn = count(2, rateOf('강남구')), gb = count(2, rateOf('강북구')), lc = count(4, rateOf('강남구'));
assert.ok(gn > 6 && gn < 9.5, 'Gangnam arterial per km per side ' + gn.toFixed(2));
assert.ok(gb > 2.2 && gb < 3.9, 'Gangbuk arterial ' + gb.toFixed(2));
assert.ok(Math.abs(lc / gn - .5) < .12, 'local street half ' + (lc / gn).toFixed(2));
assert.deepEqual(slots(way(1), .7, 5), slots(way(1), .7, 5));
for (const [x] of slots(way(1), 1, 3)) assert.ok(x >= 15 - 7 && x <= 10000 - 15 + 7);
assert.equal(slots({ c: 1, w: 9, pts: [[0, 0], [30, 0]] }, 1, 1).length, 0, 'short way has no slot');
// the plinth is even on all four sides and reaches down past the largest fall that a box is placed on (.3 m, less the 2 cm it is sunk)
const THREE = await import('three'), { roadModel } = await import('../public/app-ext/road-models.js');
for (const lv of [0, 1, 2]) { const g = roadModel(THREE, 'cabinet', lv); g.computeBoundingBox(); const { min, max } = g.boundingBox; assert.ok(min.y <= -.28 && Math.abs(min.x + max.x) < 1e-6 && Math.abs(min.z + max.z) < 1e-6, 'plinth ' + lv); }
const dj = count(2, rr(36.3515, 127.3849)), gw = count(2, regionRate({ sido: '강원', dong: '교1동' }));
assert.ok(dj > 4.6 && dj < 6.9 && gw > .6 && gw < 1.5, 'Daejeon ' + dj.toFixed(2) + ', Gangwon ' + gw.toFixed(2));
console.log('PASS ground-boxes', { gangnam: +gn.toFixed(2), gangbuk: +gb.toFixed(2), local: +lc.toFixed(2) });
