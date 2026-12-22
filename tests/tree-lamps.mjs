// Street trees pick up the light of the streetlights beside them (scripts/patches/tree-lamps.mjs, props/streetlights.js treeLampList).
// Run: node tests/tree-lamps.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ShaderLib } from 'three';
import { LAMPS, lampPatch, bodyPatch } from '../scripts/patches/tree-lamps.mjs';
import { treeLampList, TREE_LAMP_R, TREE_LAMP_K, LED_Y, ALLEY_LAMP, SHELTER_LAMP } from '../src/props/streetlights.js';
import { treeLamps } from '../src/streamer.js';

const streamer = readFileSync('src/streamer.js', 'utf8');
const lights = readFileSync('src/props/streetlights.js', 'utf8');
const traffic = JSON.parse(readFileSync('public/data/traffic-meta.json', 'utf8'));
const { lamp, lampBody } = JSON.parse(readFileSync('public/data/streamer-shaders.json', 'utf8')).misc;

// 1. The baked shader text is what the patch script writes, from the LED colour of the lamp model.
assert.deepEqual(lamp, lampPatch(traffic.led), 'run node scripts/patches/tree-lamps.mjs');
const [[[, vHead], [, vBody]], [[, fHead], [, fBody]]] = lamp;
assert.equal(LAMPS, 16);
assert.equal(treeLamps.value.length, LAMPS * 4);
assert.ok(vHead.includes(`uniform vec4 uLamp[${LAMPS}];`) && vHead.includes('varying float vLamp;') && fHead.includes('varying float vLamp;'));
assert.ok(fBody.includes(`vec3(${traffic.led.map(v => String(v).replace(/^0\./, '.').replace(/^1$/, '1.')).join(',')})`), 'the lamp colour is the LED colour');
// No texture sample, and by day (empty list) the loop is skipped.
assert.ok(!/texture\w*\(/.test(vBody + fBody));
assert.ok(vBody.startsWith('vLamp=0.;if(uLamp[0].w>0.){'));
for (const [src, key] of [[ShaderLib.standard.vertexShader, 'common'], [ShaderLib.standard.vertexShader, 'project_vertex'], [ShaderLib.standard.fragmentShader, 'common'], [ShaderLib.standard.fragmentShader, 'lights_fragment_end']])
  assert.equal(src.split(`#include <${key}>`).length, 2, key);

// 2. Crown cards and trunks take the patch; bare twig cards (drawn dark) get the bark estimate.
assert.match(streamer, /export const treeLamps = \{ value: new Float32Array\(64\) \};/);
assert.match(streamer, /const lampV = s => \{ s\.uniforms\.uLamp = treeLamps; s\.uniforms\.uTreeNear = treeNear; s\.vertexShader = pFrag\(s\.vertexShader, SH\?\.misc\?\.lamp\?\.\[0\]\); s\.fragmentShader = pFrag\(s\.fragmentShader, SH\?\.misc\?\.lamp\?\.\[1\]\); \};/);
assert.match(streamer, /swayV\(s, i === 1\); lampV\(s\); \}\)\);/);
assert.match(streamer, /hookM\(mats\.trunk, 'bark-grain', s => \{ [^\n]*SH\.misc\.barkV\); [^\n]*SH\.misc\.bark\); lampV\(s\); \}\); if \(szn\.k === 'bare'\) mats\.tree1\.defines\.LAMP_K = '2\.5';/);
assert.ok(fHead.includes('#ifndef LAMP_K\n#define LAMP_K 1.\n#endif') && fBody.startsWith('reflectedLight.indirectDiffuse+=min(diffuseColor.rgb*LAMP_K,vec3(.9))*') && fBody.endsWith('*vLamp;'));

// 3. The shader term, evaluated as written: a lamp that shines downward, inverse square softened at 3 m.
const term = /vLamp\+=l\.w\*max\(d\.y,0\.\)\/\(\(q\+([\d.]+)\)\*sqrt\(q\+([\d.]+)\)\);/.exec(vBody);
assert.ok(term, 'review the lamp term');
const soft = +term[1], eps = +term[2];
const light = (dx, dy, dz, w = 1) => { const q = dx * dx + dy * dy + dz * dz; return w * Math.max(dy, 0) / ((q + soft) * Math.sqrt(q + eps)); };
assert.equal(light(0, -1, 0), 0, 'nothing above the lamp head');
assert.equal(light(3, 0, 0), 0);
const foot = light(0, LED_Y, 0), trunk = light(4, LED_Y - 1.5, 0), twig = light(2, 2, 0), far = light(30, LED_Y, 0);
assert.ok(twig > trunk && trunk > far && foot > far, 'brighter near the lamp');
assert.ok(twig / foot > 3 && twig / foot < 12, 'twigs near the head, softened: ' + (twig / foot).toFixed(1));
assert.ok(far / foot < .05, 'gone 30 m to the side: ' + (far / foot).toFixed(3));
// A trunk in the pool: about the lit paving next to it. Paving albedo .1 in a pool of .34 to .67 scene-linear (measured
// at Jongno 37.57005,126.98235, 2026-12-20); a trunk of albedo .2 (estimate) must land below that and above the unlit road (.10).
const lit = .2 * TREE_LAMP_K * trunk;
assert.ok(lit > .03 && lit < .34, 'trunk radiance ' + lit.toFixed(3));
// The early-out radius covers every tree a listed lamp can reach.
const reach = /if\(dot\(lo,lo\)<([\d.]+)\)/.exec(vBody);
assert.ok(Math.sqrt(+reach[1]) >= 2 * TREE_LAMP_R + 30, 'radius ' + Math.sqrt(+reach[1]));

// 4. The list: nearest first, empty by day, fades before a slot is reused.
assert.equal(LED_Y, +(traffic.poleParts.find(p => p[8] === 2)[6] - traffic.poleParts.find(p => p[8] === 2)[2] * .5).toFixed(2));
assert.match(lights, /treeLampList\(placedLamps, p\.x, p\.z, mapped \? 0 : g \* TREE_LAMP_K, treeLamps\.value, isLowSpec\(\) \? 8 : 16, near\);/);
assert.match(lights, /placedLamps = \[\]; version\+\+; treeLamps\.value\.fill\(0\);/);
// A dense road (more than 16 lamps within reach, the list decides the cutoff) and a sparse one (the radius decides).
const row = (gap, sides) => { const r = []; for (let i = -30; i <= 30; i++) for (const side of sides) r.push({ x: i * gap + (side > 0 ? gap / 2 : 0), z: side * 9, hx: i * gap + (side > 0 ? gap / 2 : 0), hz: side * 6, y: 30 }); return r; };
const road = row(20, [-1, 1]), sparse = row(40, [1]);
const out = new Float32Array(64);
assert.equal(treeLampList(road, 0, 0, 0, out), 0);
assert.ok(out.every(v => v === 0), 'no lamp light by day');
const n = treeLampList(road, 5, 0, TREE_LAMP_K, out);
assert.equal(n, 16);
assert.equal(out[3], TREE_LAMP_K, 'the nearest lamp at full strength');
assert.equal(out[1], Math.fround(30 + LED_Y));
for (let i = 1; i < 16; i++) {
  const a = Math.hypot(out[i * 4 - 4] - 5, out[i * 4 - 2]), b = Math.hypot(out[i * 4] - 5, out[i * 4 + 2]);
  if (out[i * 4 + 3] > 0) assert.ok(b >= a, 'sorted by distance');
  assert.ok(out[i * 4 + 3] <= out[i * 4 - 1], 'weight falls with distance');
}
assert.equal(treeLampList(road, 5, 0, TREE_LAMP_K, out, 8), 8);
assert.ok(out.subarray(32).every(v => v === 0), 'low spec lists 8 lamps');
assert.ok(treeLampList(sparse, 5, 0, TREE_LAMP_K, out) < 8, 'a sparse road does not fill the list');
// Walk 400 m in 0.25 m steps: no lamp jumps in brightness, none leaves the list while it is still bright.
const key = (x, z) => x.toFixed(1) + ',' + z.toFixed(1);
let prev = new Map(), jump = 0, drop = 0;
for (const lamps of [road, sparse]) for (let x = -200; x <= 200; x += .25) {
  treeLampList(lamps, x, 1.5, 1, out);
  const now = new Map();
  for (let i = 0; i < 16; i++) if (out[i * 4 + 3] > 0) {
    assert.ok(Math.hypot(out[i * 4] - x, out[i * 4 + 2] - 1.5) < TREE_LAMP_R);
    now.set(key(out[i * 4], out[i * 4 + 2]), out[i * 4 + 3]);
  }
  if (x > -200) {
    for (const [k, w] of now) jump = Math.max(jump, Math.abs(w - (prev.get(k) ?? 0)));
    for (const [k, w] of prev) if (!now.has(k)) drop = Math.max(drop, w);
  }
  prev = now;
}
assert.ok(jump < .06, 'largest step in a lamp weight per 0.25 m: ' + jump.toFixed(3));
assert.ok(drop < .06, 'weight of a lamp when it leaves the list: ' + drop.toFixed(3));
// A T lamp lights from its pole, a dimmed lamp lights less.
treeLampList([{ x: 3, z: 4, hx: 9, hz: 9, y: 0, tee: true, dim: .5 }], 0, 0, 10, out);
assert.deepEqual([...out.subarray(0, 4)], [3, LED_Y, 4, 5].map(Math.fround));

// 5. Walkers and vehicles: the same list and falloff, weighed by the surface that faces the lamp.
assert.deepEqual(lampBody, bodyPatch(traffic.led), 'run node scripts/patches/tree-lamps.mjs');
const [[[, bHead], [, bBody]], [[, gHead], [, gBody]]] = lampBody;
// Vehicle paint has its own vLamp (fleet/exterior.js). A second declaration does not compile.
assert.ok(readFileSync('src/fleet/exterior.js', 'utf8').includes('vLamp') && !/\bvLamp\b/.test(bHead + bBody + gHead + gBody));
assert.equal(bHead, `uniform vec4 uLamp[${LAMPS}];varying float vStreetLamp;`);
assert.equal(gHead, 'varying float vStreetLamp;');
assert.equal(gBody, fBody.replace('*LAMP_K', '').replace('*vLamp;', '*vStreetLamp;'), 'the lamp colour and the white limit of the trees');
assert.ok(bBody.startsWith('vStreetLamp=0.;if(uLamp[0].w>0.){') && !/texture\w*\(/.test(bBody + gBody));
assert.equal(/if\(dot\(lo,lo\)<([\d.]+)\)/.exec(bBody)[1], reach[1]);
const face = /vStreetLamp\+=l\.w\*max\(d\.y,0\.\)\/\(\(q\+([\d.]+)\)\*r\)\*\(([\d.]+)\+([\d.]+)\*max\(dot\(ln,d\)\/r,0\.\)\);/.exec(bBody);
assert.ok(face && bBody.includes('float q=dot(d,d),r=sqrt(q+' + term[2] + ')'), 'review the body term');
assert.equal(+face[1], soft);
assert.ok(+face[2] > 0 && Math.abs(+face[2] + +face[3] - 1) < 1e-9, 'a surface turned to the lamp takes what a tree takes, one turned away keeps a part');
assert.ok(bBody.includes('vec3 ln=inverseTransformDirection(transformedNormal,viewMatrix);'), 'world normal after posing and instancing');
assert.equal(ShaderLib.standard.vertexShader.indexOf('#include <defaultnormal_vertex>') < ShaderLib.standard.vertexShader.indexOf('#include <project_vertex>'), true);
for (const lib of [ShaderLib.standard, ShaderLib.toon]) for (const [src, key] of [[lib.vertexShader, 'common'], [lib.vertexShader, 'project_vertex'], [lib.fragmentShader, 'common'], [lib.fragmentShader, 'lights_fragment_end']])
  assert.equal(src.split(`#include <${key}>`).length, 2, key);
assert.match(streamer, /const lampBody = \(s, street\) => \{ const v = SH\?\.misc\?\.lampBody; if \(!v\) return; s\.uniforms\.uLamp = treeLamps;/, 'an older shader table leaves bodies unlit instead of broken');
assert.match(readFileSync('public/avatar/avatar.js', 'utf8'), /globalThis\.__game\?\.streamer\?\.lampBody\?\.\(sh, true\);/, 'the player and the nearest citizens, street view only');
assert.match(readFileSync('src/traffic/index.js', 'utf8'), /streamer\?\.lampBody\?\.\(s\);/);
assert.match(readFileSync('public/npc/npc.js', 'utf8'), /streamer\.lampBody\?\.\(sh\); (?:if \(merged && uRows\) pullInstances\(sh, uRows\); )?\};/);
// Alley lights and shelter canopies hang lower and are weaker. They take slots like any lamp, nearest first.
const alley = { hx: 2, hz: 0, y: 3, h: ALLEY_LAMP[0], dim: ALLEY_LAMP[1] }, canopy = { hx: 1, hz: 0, y: 3, h: SHELTER_LAMP[0], dim: SHELTER_LAMP[1] };
assert.equal(treeLampList([{ x: 8, z: 0, hx: 8, hz: 0, y: 3 }], 0, 0, 10, out, 16, [[alley], [canopy]]), 3);
assert.deepEqual([...out.subarray(0, 12)], [1, 3 + SHELTER_LAMP[0], 0, 10 * SHELTER_LAMP[1], 2, 3 + ALLEY_LAMP[0], 0, 10 * ALLEY_LAMP[1], 8, 3 + LED_Y, 0, 10].map(Math.fround));
assert.equal(treeLampList([], 0, 0, 0, out, 16, [[alley], [canopy]]), 0);
assert.ok(SHELTER_LAMP[0] > 2 && SHELTER_LAMP[0] < 2.62 && ALLEY_LAMP[0] < LED_Y, 'under the shelter roof, below a street lamp');
// A torso under each light: within a factor of three of the same torso under a street lamp (estimate, see the pools).
const street = light(0, LED_Y - 1.2, 0), under = SHELTER_LAMP[1] * light(.5, SHELTER_LAMP[0] - 1.2, 0), lane = ALLEY_LAMP[1] * light(1, ALLEY_LAMP[0] - 1.2, 0);
assert.ok(under / street > 1 / 3 && under / street < 3 && lane / street > 1 / 3 && lane / street < 3, `canopy ${(under / street).toFixed(2)}, alley ${(lane / street).toFixed(2)}`);
assert.match(readFileSync('src/props/bus-stops.js', 'utf8'), /streetlights\?\.shelterLamps\?\.\(lowSpec \? \[\] : placed\.flatMap\(/);

console.log(`[PASS] tree lamps: ${LAMPS} lamps within ${TREE_LAMP_R} m, twig ${(twig / foot).toFixed(1)}x the foot, trunk ${lit.toFixed(2)}, largest step ${jump.toFixed(3)}, drop ${drop.toFixed(3)}`);
