// 봄 벚꽃 (src/season.js cherryBloom, tree-wind.js BLOOM_V/F, streamer 활엽 수관 tree1만)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cherryBloom, treeSeason, CHERRY_SHARE, BLOOM_DOY } from '../src/season.js';
import { SWAY_U, BLOOM_V, BLOOM_F } from '../src/tree-wind.js';

const at = (m, d) => Date.parse(`2027-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T12:00:00+09:00`);
// 1. 서울: 4월 8일 무렵 피기 시작해 만개, 2주면 다 짐. 한겨울, 한여름은 0
assert.equal(cherryBloom(at(4, 1)), 0); assert.ok(cherryBloom(at(4, 9)) > 0 && cherryBloom(at(4, 9)) < 1);
assert.equal(cherryBloom(at(4, 14)), 1); assert.ok(cherryBloom(at(4, 20)) < 1 && cherryBloom(at(4, 20)) > 0); assert.equal(cherryBloom(at(4, 23)), 0);
assert.equal(cherryBloom(at(12, 13)), 0); assert.equal(cherryBloom(at(7, 1)), 0);
// 2. 남쪽이 먼저: 제주(33.5) 3월 말, 부산(35.2) 4월 초, 서울보다 이르게
assert.equal(cherryBloom(at(3, 31), 33.5), 1); assert.equal(cherryBloom(at(3, 31)), 0);
assert.ok(cherryBloom(at(4, 4), 35.2) > 0);
// 3. 꽃 필 때 가로수는 잎 나는 철(봄)이라 수관이 보인다 (겨울 잔가지 철과 겹치지 않음)
for (const lat of [33.5, 35.2, 37.5665, 38.2]) for (let d = 0; d < 60; d++) { const t = at(3, 15) + d * 864e5; if (cherryBloom(t, lat) > 0) assert.equal(treeSeason(t, lat).k, 'spring', `lat ${lat} day ${d}`); }
// 4. 셰이더: 자리 해시가 몫 아래인 활엽 나무만, 소나무(tree0)는 없음
assert.ok(CHERRY_SHARE > .1 && CHERRY_SHARE < .3 && BLOOM_DOY === 98);
assert.ok('uBloom' in SWAY_U && 'uChShare' in SWAY_U);
assert.match(BLOOM_V, /instanceMatrix\[3\]\.x\*8/); assert.match(BLOOM_F, /uBloom\*\.88\*step\(vCh,uChShare\)/);
const st = fs.readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.match(st, /hookM\(m, UI\.hk2\[0\] \+ \(i \? '-sway-bl' : '-sway'\), s => \{[^}]*swayV\(s, i === 1\)/);
assert.match(st, /SWAY_U\.uBloom\.value = cherryBloom\(Date\.now\(\), la, gy, SEOUL_ORIGIN\.lon \+ \(pos\?\.x \|\| 0\) \/ SEOUL_ORIGIN\.kx\); SWAY_U\.uAut\.value = ts\.k === 'autumn' \? ts\.a : 0;/);
// 5. 가을: 같은 벚나무가 붉은 주황 (나머지는 금빛 그대로)
assert.ok('uAut' in SWAY_U); assert.match(BLOOM_F, /uAut\*\.8\*step\(vCh,uChShare\)/); assert.match(st, /uniform float uBloom,uChShare,uAut;/);
console.log('cherry-bloom OK');
