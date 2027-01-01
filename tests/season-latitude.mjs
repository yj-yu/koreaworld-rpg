// 땅과 활엽 가로수의 철 색이 플레이어 위도를 따라간다 (season.js treeSeason, streamer SG_U, sgSync)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { treeSeason } from '../src/season.js';
import { installTerrainDetail, SG_U, sgSync } from '../src/streamer.js';

const at = (m, d) => Date.UTC(2026, m - 1, d, 3);
// 10월 25일: 서울은 단풍이 드는 중, 제주는 아직 여름
assert.equal(sgSync(treeSeason(at(10, 25), 33.5)), 0);
assert.deepEqual(SG_U.uSgT.value.toArray(), [1, 1, 1]);
const a = sgSync(treeSeason(at(10, 25), 37.57));
assert.ok(a > .1 && a < .35, 'Seoul autumn tint is on its way: ' + a);
assert.deepEqual(SG_U.uSgT.value.toArray(), [1.35, 1, .55]);
// 겨울 땅: 마른 잔디와 낙엽 숲 바닥은 여름 초록보다 밝고 누렇다 (회색 기준 휘도 1.5배 이상, 빨강 > 초록 > 파랑)
{ const k = sgSync(treeSeason(at(1, 15), 37.57)), t = SG_U.uSgT.value.toArray(); assert.equal(k, .75); assert.ok(t[0] > t[1] && t[1] > t[2] && .2126 * t[0] + .7152 * t[1] + .0722 * t[2] > 1.5, 'winter ground is lighter and straw coloured'); sgSync(treeSeason(at(10, 25), 37.57)); }
// 12월 5일: 서울은 잎이 진 겨울 땅, 제주는 아직 단풍
assert.equal(sgSync(treeSeason(at(12, 5), 37.57)), .75);
assert.ok(sgSync(treeSeason(at(12, 5), 33.5)) < .75);

// 지형 셰이더 캐시 키는 철과 상관없이 하나 (철마다 다시 컴파일하지 않음), 유니폼은 공용 객체
const mat = new THREE.MeshStandardMaterial();
installTerrainDetail(mat);
const sh = { vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: ['common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps', 'emissivemap_fragment'].map(c => '#include <' + c + '>').join('\n'), uniforms: {} };
mat.onBeforeCompile(sh);
assert.match(mat.customProgramCacheKey(), /^seoul-natural-terrain-v3(\+|$)/);
assert.equal(sh.uniforms.uSgA, SG_U.uSgA);
assert.equal(sh.uniforms.uSgT, SG_U.uSgT);
assert.match(sh.fragmentShader, /uniform vec3 uSgT;uniform float uSgA;/);
assert.ok(sh.fragmentShader.indexOf('*uSgT,sgN*uSgA') < sh.fragmentShader.indexOf('#include <emissivemap_fragment>'));

// streamer 2초 갱신이 플레이어 위도의 철로 땅(sgSync)과 활엽 가로수 재질 색을 바꾼다
const src = readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.match(src, /ts = treeSeason\(Date\.now\(\), la, gy\);[^\n]*sgSync\(ts\); const tt = seasonTint\(ts\); mats\.tree1\.color\.setRGB/);
console.log('[PASS] season tint follows player latitude (terrain uniforms, roadside tree colour)');
// 높이: 같은 위도라도 산 위는 봄이 늦고 단풍, 낙엽이 이르다(100 m에 약 3.3일, Hopkins 추정)
{
  const { treeSeason: TS, cherryBloom: CB, ALT_DAYS } = await import('../src/season.js');
  const at = (m, d) => Date.UTC(2026, m - 1, d, 3);
  assert.equal(TS(at(10, 20), 35.3, 50).k, 'summer'); assert.equal(TS(at(10, 20), 35.3, 1500).k, 'autumn', '지리산 높은 곳은 10월 20일에 단풍');
  assert.equal(TS(at(11, 20), 37.5665, 1500).k, 'bare'); assert.equal(TS(at(11, 20), 37.5665, 50).k, 'autumn');
  assert.equal(TS(at(4, 10), 37.5665, 800).k, 'bare', '800 m는 4월 10일에도 잎이 없음');
  assert.ok(CB(at(4, 14), 37.5665, 50) > 0 && CB(at(4, 14), 37.5665, 600) === 0, '산 위 벚꽃은 늦게');
  assert.deepEqual(TS(at(10, 20), 35.3), TS(at(10, 20), 35.3, NaN)); assert.ok(Math.abs(ALT_DAYS - .033) < 1e-9);
  console.log('season altitude ok');
}
