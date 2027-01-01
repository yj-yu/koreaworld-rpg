// 서울 도로 흐름(public/carjack/street-traffic.js flow): 아침 출근 정체 파동은 평일만, 저녁은 날마다. 비, 눈 감속은 src/traffic wetK와
// 겹쳐 곱하지 않음 (눈길 추가 몫만)
// Run: node tests/seoul-flow-days.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync('public/carjack/street-traffic.js', 'utf8'), tr = fs.readFileSync('src/traffic/index.js', 'utf8');
assert.match(src, /const rushOf = tod => tod === 'morning' && dayType\(\) === 'wd' \|\| tod === 'sunset';/);
assert.match(src, /wf = wm === 'snow' && wetSpeed\(.*\) > HARD_SPEED\.k \? 0\.81 : 1;/);
assert.doesNotMatch(src, /wm === 'rain' \? 0\.85/, 'rain is slowed once, by wetK');
assert.match(tr, /sp \*= e\.bridge \? brK : e\.tun \? 1 : wetK/);
console.log('[PASS] seoul-flow-days');
// 눈길 추가 감속(0.81)은 wetK가 이미 50/100(눈 20 mm, 결빙, 짙은 안개)이면 겹치지 않음
{ const s2 = fs.readFileSync('public/carjack/street-traffic.js', 'utf8');
  assert.match(s2, /wf = wm === 'snow' && wetSpeed\(wm, W\?\.climRoad \|\| \(W\?\.liveOn \? W\.liveData : null\), !!W\?\.foggy\) > HARD_SPEED\.k \? 0\.81 : 1;/);
  console.log('[PASS] seoul-flow-days snow not doubled'); }
