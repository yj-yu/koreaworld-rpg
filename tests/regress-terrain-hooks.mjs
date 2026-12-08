import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installGroundDetail, installTerrainDetail } from '../src/streamer.js';

const streamer = readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.match(streamer, /installTerrainDetail\(terrainMat\);\s*installGroundDetail\(terrainMat\);/);

const mat = {};
installTerrainDetail(mat);
const terrainKey = mat.customProgramCacheKey();
assert.match(terrainKey, /^seoul-natural-terrain-v\d+$/);
installGroundDetail(mat);
const shader = {
  vertexShader: '#include <common>\n#include <project_vertex>',
  fragmentShader: [
    'common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps',
  ].map(chunk => '#include <' + chunk + '>').join('\n'),
};
mat.onBeforeCompile(shader);
assert.match(mat.customProgramCacheKey().slice(terrainKey.length), /^\+sentinel14c-ground-detail-v\d+$/);
assert.ok(mat.customProgramCacheKey().startsWith(terrainKey + '+'));
const vertex = shader.vertexShader.replace(/\s+/g, '');
const fragment = shader.fragmentShader.replace(/\s+/g, '');
assert.match(vertex, /vTrW=/);
assert.match(vertex, /vGdW=/);
assert.match(fragment, /gdN\(vec2p\)/);
assert.match(fragment, /diffuseColor\.rgb=/); // R07 지형 색 본문 존재 (압축된 변수명에 비의존)
assert.match(fragment, /normal=normalize\(mix\(normal/);
const natural = fragment.indexOf('#include<roughnessmap_fragment>');
const wet = fragment.search(/mix\(roughnessFactor,0?\.78/);
assert.ok(natural >= 0 && wet > natural, 'wet patches must blend over R07 roughness');
assert.ok(wet < fragment.indexOf('#include<normal_fragment_begin>'));
console.log('[PASS] R07/SENTINEL-14c shader composition and cache key');
