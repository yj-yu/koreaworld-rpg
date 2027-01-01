import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { installTerrainHooks, setWeatherPbr } from '../src/streamer.js';
import { createWeatherSystem } from '../src/weather.js';

const mat = new THREE.MeshStandardMaterial();
installTerrainHooks(mat);
const clone = mat.clone();
assert.equal(clone.onBeforeCompile, mat.onBeforeCompile);
assert.equal(clone.customProgramCacheKey, mat.customProgramCacheKey);
const shader = {
  vertexShader: '#include <common>\n#include <project_vertex>',
  fragmentShader: [
    'common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps',
  ].map(chunk => '#include <' + chunk + '>').join('\n'),
};
mat.onBeforeCompile(shader);
assert.equal(mat.customProgramCacheKey(), 'seoul-natural-terrain-v3+sentinel14c-ground-detail-v1');
const vertex = shader.vertexShader.replace(/\s+/g, '');
const fragment = shader.fragmentShader.replace(/\s+/g, '');
assert.match(vertex, /vTrW=/);
assert.match(vertex, /vGdW=/);
assert.match(fragment, /gdN\(vec2p\)/);
assert.match(fragment, /diffuseColor\.rgb=/); // 지형 색 본문 존재 (압축된 변수명에 비의존)
assert.match(fragment, /normal=normalize\(mix\(normal/);
const natural = fragment.indexOf('#include<roughnessmap_fragment>');
const wet = fragment.search(/mix\(roughnessFactor,0?\.78/);
assert.ok(natural >= 0 && wet > natural, 'wet patches must blend over R07 roughness');
assert.ok(wet < fragment.indexOf('#include<normal_fragment_begin>'));

// uWet / uSnow shader uniform wiring, clamping & weather dispose restore
assert.ok(shader.uniforms && 'uWet' in shader.uniforms && 'uSnow' in shader.uniforms, 'uWet and uSnow uniforms must be attached');
assert.match(fragment, /uniformfloatuNight,uWet,uSnow;/);
assert.match(fragment, /trSn=uSnow/);
setWeatherPbr(0.75, 0.4);
assert.equal(shader.uniforms.uWet.value, 0.75);
assert.equal(shader.uniforms.uSnow.value, 0.4);
assert.equal(shader.uniforms.uRain.value, 0, 'residual wetness has no fresh drops');
setWeatherPbr(-5, 99);
assert.equal(shader.uniforms.uWet.value, 0);
assert.equal(shader.uniforms.uSnow.value, 1);
setWeatherPbr(NaN, undefined);
assert.equal(shader.uniforms.uWet.value, 0);
assert.equal(shader.uniforms.uSnow.value, 0);

const prevDoc = globalThis.document;
globalThis.document = {
  createElement: () => ({
    width: 64, height: 64,
    getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
  }),
};
try {
  const scene = new THREE.Scene();
  const roadMat = { metalness: 0.02 };
  const weather = createWeatherSystem({
    scene,
    streamer: { setWeatherPbr, mats: { road: roadMat } },
    autoFetch: false,
  });
  weather.setWeather('snow', true);
  weather.update(0.25, new THREE.Vector3(), 'noon');
  assert.ok(weather.snow > 0 && weather.snow < 1, 'snow accumulation must interpolate smoothly');
  // Falling snow whitens the sky at once, the ground follows as the flakes pile up.
  assert.equal(shader.uniforms.uSnow.value, weather.lying);
  assert.ok(weather.lying > 0 && weather.lying < weather.snow, 'snow must lie later than it falls');
  // The first flakes melt on the road, so it turns a little damp.
  assert.equal(shader.uniforms.uWet.value, weather.groundWet);
  assert.ok(weather.groundWet < .02, 'a quarter second of snow must not wet the road');

  weather.setWeather('rain', true, true);
  assert.equal(weather.wet, 1);
  assert.equal(weather.snow, 0);
  assert.equal(shader.uniforms.uWet.value, 1);
  assert.equal(shader.uniforms.uRain.value, 1);
  assert.equal(shader.uniforms.uSnow.value, 0);
  assert.equal(roadMat.metalness, 0.02, 'rain must leave asphalt metalness unchanged');

  weather.dispose();
  assert.equal(weather.wet, 0);
  assert.equal(shader.uniforms.uRain.value, 0);
  assert.equal(weather.snow, 0);
  assert.equal(shader.uniforms.uWet.value, 0, 'dispose must restore uWet to 0');
  assert.equal(shader.uniforms.uSnow.value, 0, 'dispose must restore uSnow to 0');
  assert.ok(Math.abs(roadMat.metalness - 0.02) < 1e-6, 'dispose must restore road metalness');
  assert.equal(scene.children.length, 0, 'dispose must remove weather root from scene');
} finally {
  if (prevDoc === undefined) delete globalThis.document;
  else globalThis.document = prevDoc;
}

const { COVER_COL, groundMottle } = await import('../src/chunk-format.js');
assert.ok(Math.max(...COVER_COL[0]) <= 0.30, 'default cover=0 base must be grounded concrete rather than chalky white');
let concreteCount = 0, grassCount = 0;
for (let x = -4000; x <= 4000; x += 120) {
  for (let z = -4000; z <= 4000; z += 120) {
    const gc = [...COVER_COL[0]];
    groundMottle(0, x, z, gc);
    assert.ok(Math.max(...gc) < 0.45, `groundMottle(0, ${x}, ${z}) must not blow out to white: ${gc}`);
    if (gc[1] > gc[0] + 0.05 && gc[1] > gc[2] + 0.07) grassCount++;
    else if (Math.abs(gc[0] - gc[1]) < 0.03) concreteCount++;
  }
}
const total = Math.floor(8000 / 120 + 1) ** 2;
// 2026-12-11 기획 결정: 보도,광장(cover 0)에 가짜 잔디 패치 금지. 녹지는 cover 데이터로만.
assert.ok(concreteCount > total * 0.9 && grassCount === 0, `urban ground must be paving only, got concrete=${concreteCount}/${total}, grass=${grassCount}/${total}`);
console.log(`[PASS] R07/SENTINEL-14c shader composition, paving-only urban ground (concrete ${Math.round(concreteCount / total * 100)}%, grass 0), and R15 weather PBR lifecycle`);
