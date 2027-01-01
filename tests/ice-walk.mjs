// 날씨 걷는 속도(npc/pace.js wxWalk): 언 보도 0.8(Shintani 외 2003), 쌓인 눈길 0.93(Liang 외 2020), 비 1.1, 눈 0.9
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tempWalk, wxWalk, WALK_WX } from '../public/npc/pace.js';
assert.deepEqual(WALK_WX, { rain: 1.1, snow: .9, snowL: .93, ice: .8 });
assert.equal(wxWalk(false, 'clear', false, false), 1);
assert.equal(wxWalk(true, 'rain', false, false), 1.1);
assert.equal(wxWalk(false, 'snow', false, false), .9);
assert.equal(wxWalk(false, 'clear', true, false), .8, '그친 뒤 언 보도');
assert.equal(wxWalk(false, 'clear', false, true), .93, '쌓인 눈길');
assert.equal(wxWalk(false, 'snow', false, true), .9, '눈 오는 동안은 더 느린 쪽');
assert.equal(wxWalk(true, 'rain', true, false), .8, '언 비: 서두르지 못함');
assert.equal(wxWalk(false, 'snow', true, true), .8);
assert.ok(Math.abs(1.43 * WALK_WX.ice - 1.14) < .01, 'Shintani 1.43 -> 1.14 m/s');
// 거리 시민 속도(npc.js)가 이 값을 씀
const src = readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(src, /wxW = wxWalk\(isR, wxm, icy, snowL\), wxV = \(wxW === 1 \? tempWalk\(weather\?\.liveData\?\.tempC\) : wxW\) \* \(late \? \.94 : 1\);/);
assert.match(src, /import \{ companionTurn, pavementOffset, schedulePace, streetPace, tempWalk, wxWalk(, SNOW_UMB)? \} from '\.\/pace\.js';/);
// 추운 날 빨리 걷기(Gupta 외 2008): 영하 5도 1.13배, 5도 1.06배, 15도부터 1
assert.equal(tempWalk(-12), 1.13); assert.equal(tempWalk(-5), 1.13); assert.equal(tempWalk(5), 1.06); assert.equal(tempWalk(15), 1); assert.equal(tempWalk(32), 1);
assert.ok(Math.abs(tempWalk(0) - 1.095) < 1e-9); assert.equal(tempWalk(undefined), 1);
assert.ok(Math.abs(1.265 * 1.13 - 1.43) < .01, '15도 위 1.265 m/s -> 영하 5도 1.43 m/s');
console.log('ice-walk OK');
