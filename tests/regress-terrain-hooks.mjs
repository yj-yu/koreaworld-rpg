import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installGroundDetail, installTerrainDetail } from '../src/streamer.js';

const streamer = readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.match(streamer, /installTerrainDetail\(terrainMat\);\s*installGroundDetail\(terrainMat\);/);

const mat = {};
installTerrainDetail(mat);
installGroundDetail(mat);
const shader = {
  vertexShader: '#include <common>\n#include <project_vertex>',
  fragmentShader: [
    'common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps',
  ].map(chunk => '#include <' + chunk + '>').join('\n'),
};
mat.onBeforeCompile(shader);
assert.equal(mat.customProgramCacheKey(), 'seoul-natural-terrain-v1+sentinel14c-ground-detail-v1');
assert.match(shader.vertexShader, /vTrW = /);
assert.match(shader.vertexShader, /vGdW = /);
assert.match(shader.fragmentShader, /gdN\(vec2 p\)/);
assert.match(shader.fragmentShader, /diffuseColor\.rgb = mix\( trBase, trGran, trRock \)/);
assert.match(shader.fragmentShader, /normal = normalize\( mix\( normal/);
const natural = shader.fragmentShader.indexOf('clamp( trRoughVal');
const wet = shader.fragmentShader.indexOf('mix(roughnessFactor, 0.78');
assert.ok(natural >= 0 && wet > natural, 'wet patches must blend over R07 roughness');
assert.ok(wet < shader.fragmentShader.indexOf('#include <normal_fragment_begin>'));
console.log('[PASS] R07/SENTINEL-14c shader composition and cache key');
