// 젖은 길, 눈길, 빙판에서 앞차와 거리: 빗길 1.5배, 눈 20 mm나 얼음, 짙은 안개(wetSpeed 50/100) 3배 (안전거리 권고, 추정).
// 교통(src/traffic/index.js)의 따라가기 속도는 거리 x 1.15(지방 고속도로는 HW_GAP_K) x 운전자 성향(dG) x hdK
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wetSpeed } from '../public/traffic-ext/regional.js';
const src = readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
const m = src.match(/hdK = (wetK >= 1 \? 1 : wetK > \.5 \? 1 \/ 1\.5 : 1 \/ 3);/);
assert.ok(m, 'hdK 식');
const hd = new Function('wetK', 'return ' + m[1]);
assert.equal(hd(wetSpeed('clear')), 1);
assert.equal(hd(wetSpeed('rain')), 1 / 1.5);
assert.equal(hd(wetSpeed('snow')), 1 / 1.5);
assert.equal(hd(wetSpeed('snow', { visM: 2000, snowDepthM: 0.03 })), 1 / 3, '눈 20 mm 넘게');
assert.equal(hd(wetSpeed('clear', { dryH: 1, tempLive: -2 })), 1 / 3, '얼어붙은 길');
assert.match(src, /gk = o\.kind === 0 \? \(hw && RX\?\.HW_GAP_K \|\| 1\.15\) \* dG \* \(ag\.edge\?\.bridge \? hbK : ag\.edge\?\.tun \? 1 : hdK\) : 0\.9;[^\n]*\n[^\n]*gap \* gk/, '앞차 따라가기에만(고속도로는 HW_GAP_K)');
console.log('wet-headway OK');
// 다리 위(bridgeSpeed로 먼저 얼음)는 hbK: 같은 식을 brK로
assert.match(src, /hbK = brK >= 1 \? 1 : brK > \.5 \? 1 \/ 1\.5 : 1 \/ 3;/);
console.log('[PASS] wet-headway bridge');
