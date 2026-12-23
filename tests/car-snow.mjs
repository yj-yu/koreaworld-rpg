// 차 위 눈 (uVSnow = src/fleet/exterior.js carSnow, 식은 scripts/patches/car-coat.mjs snow): 값, 연결, 달리는 차와 세워 둔 차의 구별, 눈 없을 때 그대로
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coatPlayer, coatTraffic } from '../scripts/patches/car-coat.mjs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = read('src/traffic/index.js'), ext = read('src/fleet/exterior.js'), V = JSON.parse(read('public/data/traffic-meta.json')).veh;
// 1. 값: weather.lying(분 단위로 쌓이고 녹음)이 먼저, 없으면 내리는 눈과 쌓인 눈 중 큰 값. 0~1
const body = src.match(/const vSnowOf = \(W = globalThis\.__game\?\.weather\) => ([^\n]+?), uVSnow = carSnow;/)[1];
const vSnowOf = new Function('W', 'const { min: Mmin, max: Mmax } = Math; return ' + body);
assert.equal(vSnowOf({ snow: 0, snowCover: 0 }), 0); assert.equal(vSnowOf({ snow: 1 }), 1); assert.equal(vSnowOf({ snow: 0, snowCover: .4 }), .4); assert.equal(vSnowOf(undefined), 0);
assert.equal(vSnowOf({ snow: 1, snowCover: 1, lying: .15 }), .15, '막 내리기 시작한 눈'); assert.equal(vSnowOf({ snow: 1, lying: 0 }), 0); assert.equal(vSnowOf({ lying: 3 }), 1);
// 2. 교통 차량과 플레이어 차가 같은 값을 읽는다
assert.match(src, /s\.uniforms\.uVSnow = uVSnow;/); assert.match(src, /uNight\.value = todN\(\); uVSnow\.value = vSnowOf\(\);/);
assert.match(ext, /shader\.uniforms\.uVSnow = carSnow;/);
// 3. 선언은 CAR_CABIN 안(표)과 밖(저사양, index.js)에 한 번씩. 저사양은 위를 보는 면만 하얗게
assert.match(V[2], /uniform float uWet,uVSnow;/); assert.match(V[0], /#ifdef CAR_CABIN\nuniform float uCab\[6\],uVSnow;\n#endif/);
assert.equal(V[0].split('uVSnow').length, 2);
assert.match(src, /replace\('void main', '#ifndef CAR_CABIN\\nuniform float uVSnow;\\n#endif\\nvoid main'\)/); assert.match(src, /VSNOW_F = '#ifndef CAR_CABIN\\n/);
// 4. 눈 식은 uVSnow > 0일 때만 돌고, 세워 둔 차(aSig 24)와 달리는 차를 나눈다. 플레이어 차는 달리는 차
for (const s of [coatTraffic[1], coatPlayer[1]]) { assert.match(s, /if\(uVSnow\*ctWhole>0\.\)\{/); assert.match(s, /ctSn=0\.;/); assert.match(s, /\*\(1\.-ctSn\);/); assert.ok(!s.includes('CT_SNOW')); }
assert.match(coatTraffic[1], /ctPark=1\.-pkd/); assert.match(coatPlayer[1], /ctPark=0\./);
// 5. 세워 둔 차의 눈 두께: 자리만의 함수라 맞닿은 판이 벌어지지 않는다
assert.match(V[4], /if\(uVSnow>0\.&&uCab\[3\]==1\.&&mod\(vS,32\.\)>23\.5\)transformed\.y\+=/);
assert.ok(!/normal/i.test(V[4].slice(V[4].indexOf('/* car snow */'))));
console.log('car-snow OK');
