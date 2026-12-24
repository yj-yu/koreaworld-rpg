// Wear on street furniture (public/app-ext/prop-wear.js): what it may change in a material, and the shares held by its map.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import sharp from 'sharp';
import * as THREE from 'three';
import { nearFronts, soften, streetLit, wearProp } from '../public/app-ext/prop-wear.js';

const compile = material => {
  const base = material.isMeshStandardMaterial ? THREE.ShaderLib.standard : THREE.ShaderLib.lambert;
  const shader = { uniforms: {}, vertexShader: base.vertexShader, fragmentShader: base.fragmentShader };
  material.onBeforeCompile(shader, null);
  return shader;
};

// The patch of the owner still runs, and runs first.
let ran = 0;
const post = new THREE.MeshStandardMaterial({ vertexColors: true });
post.onBeforeCompile = s => { ran++; s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n// owner'); };
assert.equal(wearProp(post), post);
const worn = compile(post);
assert.equal(ran, 1);
assert.ok(worn.fragmentShader.indexOf('// owner') < worn.fragmentShader.indexOf('float seed = vWearP.w'));
assert.ok(worn.fragmentShader.indexOf('float seed = vWearP.w') < worn.fragmentShader.indexOf('#include <lights_physical_fragment>'));
// Without the map nothing changes on screen: the amount is zero until it has arrived.
assert.equal(worn.uniforms.uWear.value, 0);
assert.ok('tWear' in worn.uniforms);
// After dark a prop takes the same street light as the road under it, and none where there is no road yet.
assert.match(worn.fragmentShader, /totalEmissiveRadiance \+= uStreetFill/);
assert.equal(worn.uniforms.uStreetFill.value.r, 0);
{
  const kept = globalThis.__game, emissive = new THREE.Color(0x203040);
  globalThis.__game = { streamer: { mats: { road: { emissive } } } };
  assert.equal(worn.uniforms.uStreetFill.value, emissive);
  globalThis.__game = kept;
}
// Near a lamp or a lit shop front the side that faces it is brighter. Where the game draws no light map, the lamps come from the list
// that trees and cars use.
assert.match(worn.fragmentShader, /#include <lights_fragment_end>\nreflectedLight\.indirectDiffuse \+= [^;]*vStreetNear\.rgb;/);
assert.match(worn.vertexShader, /#include <project_vertex>\nvStreetNear = /);
assert.equal(worn.uniforms.uLamp.value.length, 64);
{
  const row = (x, z, share, own) => [x, z, 3.9, '', 0, 0, 1, 1, share, 1.3, own], out = new Float32Array(64);
  const strength = rows => { nearFronts(rows, 0, 0, 1, .5, out); return [3, 11].map(i => +out[i].toFixed(2)); };
  assert.deepEqual(strength([row(9, 0, 1), row(3, 0, 1, true)]), [1, .5], 'nearest first; a list with its own hours is not dimmed again');
  assert.deepEqual([...out.slice(0, 3)].map(v => +v.toFixed(1)), [3, 2.5, 0], 'the middle of the pane, 1.5 m above the pavement');
  const upstairs = row(1, 0, 1); upstairs[7] = 2;
  assert.deepEqual(strength([upstairs, row(80, 0, 1, true)]), [0, 0], 'only ground floors within reach');
  nearFronts(Array.from({ length: 12 }, (_, i) => row(2 + i, 0, 1, true)), 0, 0, 1, 1, out);
  assert.ok(out[3] === 1 && out[7 * 8 + 3] > 0 && out[7 * 8 + 3] < .3, 'the last place fades out before another front takes it');
  const kept = globalThis.__game, heads = { value: new Float32Array(64).fill(7) }, list = [row(3, 0, 1, true)];
  const uPool = { value: 1 }, lights = { glow: 1, pools: { material: { uniforms: { uPool } } }, areaFronts: new Map([['a', list]]) };
  globalThis.__game = { camera: { position: { x: 0, y: 2, z: 0 } }, streetlights: lights, streamer: { mats: {}, lampBody: s => { s.uniforms.uLamp = heads; } } };
  assert.equal(worn.uniforms.uLamp.value, heads.value);
  assert.ok(worn.uniforms.uFront.value[3] > .05, 'a lit front counts at night');
  uPool.value = 0;
  assert.equal(worn.uniforms.uFront.value[3], 0, 'the light map has the fronts already');
  uPool.value = 1; lights.glow = 0;
  assert.equal(worn.uniforms.uFront.value[3], 0, 'nothing by day');
  globalThis.__game = kept;
}
// Props with a look of their own take the light without the wear, and a worn one is not lit twice.
{
  const plain = new THREE.MeshLambertMaterial(), sh = compile(streetLit(streetLit(plain)));
  assert.equal(sh.fragmentShader.split('uniform vec3 uStreetFill').length, 2);
  assert.ok(sh.uniforms.uFront && !sh.uniforms.uWear);
  assert.doesNotMatch(compile(streetLit(post)).fragmentShader.replace(/[^]*lights_fragment_end/, ''), /uStreetFill/);
  assert.equal(streetLit(new THREE.MeshLambertMaterial()).customProgramCacheKey(), plain.customProgramCacheKey());
}
// Twice is once.
wearProp(post);
assert.equal(compile(post).fragmentShader.split('uniform sampler2D tWear').length, 2);

// Materials with different patches or options never share a program, the same ones do.
const make = (patch, options) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true }); if (patch) m.onBeforeCompile = patch; return wearProp(m, options).customProgramCacheKey(); };
const a = s => { s.a = 1; }, b = s => { s.b = 2; };
assert.equal(make(a), make(a));
assert.equal(new Set([make(), make(a), make(b), make(a, { amount: .5 }), make(a, { where: '0.' }), make(a, { foot: false })]).size, 6);

// Lambert props have no roughness to change. A mesh without colours per vertex is left alone unless asked for.
assert.doesNotMatch(compile(wearProp(new THREE.MeshLambertMaterial({ vertexColors: true }))).fragmentShader.replace(/#include.*/g, ''), /roughnessFactor|metalnessFactor/);
assert.equal(compile(wearProp(new THREE.MeshLambertMaterial())).uniforms.uWear, undefined);
assert.ok(compile(wearProp(new THREE.MeshLambertMaterial(), { plain: true, foot: false })).uniforms.uWear);

// Rain and snow (snow-cover.js): a worn prop gets wet its own way, once, and the snow lies over the stains.
const { coverMaterial } = await import('../public/app-ext/snow-cover.js');
for (const material of [new THREE.MeshStandardMaterial({ vertexColors: true }), new THREE.MeshLambertMaterial({ vertexColors: true })]) {
  const wet = compile(coverMaterial(wearProp(material), { uSnWet: { value: 1 } })).fragmentShader;
  assert.ok(wet.startsWith('#define PROP_SOAK'));
  assert.equal(wet.split('uniform float uSnCov').length, 2);
  assert.ok(wet.indexOf('float soak') < wet.indexOf('float snM') && wet.indexOf('float snM') < wet.search(/#include <lights_(physical|lambert)_fragment>/), 'dirt, then rain, then snow');
}
// A prop without wear keeps the plain cover, and dry weather compiles none of the rain.
const bare = compile(coverMaterial(new THREE.MeshStandardMaterial(), { uSnWet: { value: 1 } })).fragmentShader;
assert.ok(!bare.includes('#define PROP_SOAK') && bare.includes('float snM'));
assert.ok(!worn.fragmentShader.includes('#define PROP_SOAK'));

// Plastic keeps the direction of its normals, and is only marked once.
const box = new THREE.BoxGeometry(1, 1, 1), before = box.attributes.normal.array.slice();
soften(soften(box));
box.attributes.normal.array.forEach((v, i) => assert.equal(v, before[i] * .5));

// The map: R holds 1 - sqrt(share), so the shader can ask for a share of bare metal and get it.
const file = new URL('../public/textures/prop_wear.webp', import.meta.url);
assert.ok(statSync(file).size < 80e3);
const { data, info } = await sharp(readFileSync(file)).raw().toBuffer({ resolveWithObject: true });
assert.deepEqual([info.width, info.height, info.channels], [512, 512, 3]);
for (const share of [.02, .05, .15, .4]) {
  let n = 0;
  for (let i = 0; i < data.length; i += 3) if (1 - data[i] / 255 < Math.sqrt(share)) n++;
  assert.ok(Math.abs(n / (data.length / 3) - share) < .015 + share * .08, `share ${share} is ${n / (data.length / 3)}`);
}
let mean = 0;
for (let i = 2; i < data.length; i += 3) mean += data[i];
assert.ok(Math.abs(mean / (data.length / 3) - 128) < 4);

// Names picked out in rooftops.js still exist.
const source = readFileSync(new URL('../public/app-ext/rooftops.js', import.meta.url), 'utf8');
const files = JSON.parse(readFileSync(new URL('../public/data/rooftop-props-meta.json', import.meta.url))).files;
for (const name of ['CLEAN', 'SOFT']) for (const part of source.match(new RegExp(`const ${name} = /(.+)/;`))[1].split('|')) assert.ok(files.some(f => new RegExp(part).test(f)), `${name}: no prop matches ${part}`);
assert.ok(readdirSync(new URL('../public/models', import.meta.url)).includes('recycling-bins-hi.glb'));
console.log('prop wear: OK');
