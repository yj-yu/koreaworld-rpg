// Cloud shadows on the ground (public/app-ext/cloud-shade.js): the same field as the sky, the shader text, the map
// and the loan of the street glow's light.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { sunCloud } from '../src/sky-clouds.js';
import { patchGlow } from '../public/app-ext/street-glow.js';
import { patchChunks } from '../public/app-ext/far-shadow.js';
import { patchCloud, createCloudShade, closeOf, skyCover, coverAt, reach, SIZE, ROWS, HALF, BASE, DIM } from '../public/app-ext/cloud-shade.js';

const sky = (over = {}) => ({ sunPosition: { value: { x: .5, y: .6, z: .62 } }, cloudCoverage: { value: .32 }, cloudDensity: { value: .6 }, cloudScale: { value: .0002 },
  cloudSpeed: { value: .0001 }, cloudElevation: { value: .5 }, time: { value: 40 }, uOvc: { value: 0 }, ...over });
const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l }; };

// ---- the field is the sky's: at the sun it is what dims the whole scene
let worst = 0;
for (let k = 0; k < 600; k++) {
  const a = k * .37, d = unit(Math.cos(a), .05 + (k % 19) / 20, Math.sin(a));
  const u = sky({ sunPosition: { value: d }, cloudCoverage: { value: .2 + (k % 5) * .08 }, cloudDensity: { value: .4 + (k % 3) * .2 }, time: { value: k * 3.1 } });
  u.uLowCloud = { value: k % 2 === 0 };
  worst = Math.max(worst, Math.abs(sunCloud(u) - skyCover(u, d.x, d.y, d.z)), Math.abs(sunCloud(u) - coverAt(u, 0, 0, 0, d.x, d.y, d.z)));
}
assert.ok(worst < 1e-9, 'the cover at the sun is the sky\'s own');
{
  const u = sky(), d = unit(.4, .7, .3);
  assert.equal(skyCover(sky({ cloudCoverage: { value: 0 } }), d.x, d.y, d.z), 0, 'no cloud, no cover');
  assert.equal(skyCover(u, 1, .01, 0), 0, 'nothing at the horizon');
  // a place whose ray meets the layer where the viewer's does has the viewer's cover
  const t = BASE / d.y, here = coverAt(u, 0, 0, 0, d.x, d.y, d.z), from = unit(700 + d.x * t, BASE, -300 + d.z * t);
  assert.ok(Math.abs(coverAt(u, 700, -300, 0, d.x, d.y, d.z) - skyCover(u, from.x, from.y, from.z, d.y)) < 1e-12, 'a place reads the sky where its ray meets the layer');
  assert.ok(Math.abs(coverAt(u, 0, 0, 0, d.x, d.y, d.z) - here) < 1e-12);
  // the cover varies over the ground and stays within 0 and 1
  let low = 1, high = 0; for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) { const c = coverAt(u, i * 110, j * 110, 0, d.x, d.y, d.z); assert.ok(c >= 0 && c <= 1); low = Math.min(low, c); high = Math.max(high, c); }
  assert.ok(low < .05 && high > .9, 'sun and shade both lie within the map');
  // from the air the layer is closer, and above it the viewer still looks up at it
  let moved = 0; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) moved += Math.abs(coverAt(u, i * 300, j * 300, 0, d.x, d.y, d.z) - coverAt(u, i * 300, j * 300, 800, d.x, d.y, d.z)) > .05;
  assert.ok(moved > 20, 'the patches lie elsewhere for a viewer in the air');
  assert.equal(coverAt(u, 900, 400, 5 * BASE, d.x, d.y, d.z), coverAt(u, 900, 400, .7 * BASE, d.x, d.y, d.z));
}
assert.deepEqual([reach(0), reach(149), reach(150), reach(599), reach(600), reach(4000)], [HALF, HALF, 2 * HALF, 2 * HALF, 4 * HALF, 4 * HALF]);
assert.equal(SIZE % ROWS, 0, 'whole rounds of rows');
assert.match(readFileSync(new URL('../src/environment.js', import.meta.url), 'utf8'), new RegExp(`sun\\.intensity = direct \\* \\(1 - ${String(DIM).replace(/^0/, '').replace('.', '\\.')} \\* shade\\)`), 'the share a cloud takes is the scene\'s');

// ---- the shader text
{
  const chunk = { ...THREE.ShaderChunk }, alone = { ...THREE.ShaderChunk };
  assert.equal(patchCloud(alone), false, 'not without the glow and the far shade');
  assert.equal(alone.lights_fragment_begin, THREE.ShaderChunk.lights_fragment_begin, 'and then the text is left alone');
  assert.ok(patchGlow(chunk) && patchChunks(chunk));
  const before = chunk.lights_fragment_begin;
  assert.equal(patchCloud(chunk), true);
  const s = chunk.lights_fragment_begin;
  assert.equal(patchCloud(chunk), true); assert.equal(chunk.lights_fragment_begin, s, 'once only');
  assert.ok(s.startsWith('float cloudK = 1.;\n'));
  const gate = s.indexOf('if (any(greaterThan(spotLight.color, vec3(0.)))) {'), tap = s.indexOf('spotColor = texture2D'), direct = s.indexOf('RE_Direct', gate);
  const read = s.indexOf('else if (spotLight.decay < 0. && spotLight.decay > -1.5 && spotLight.distance > 0.) { vec4 cloudT = texture2D( spotLightMap[ CLOUD_MAP_INDEX ], vSpotLightCoord[ i ].xy ); cloudK = cloudT.g + cloudT.r * spotLight.distance; }');
  const sun = s.indexOf('directLight.color *= cloudK;'), dir = s.indexOf('getDirectionalLightInfo'), loopEnd = s.indexOf('#pragma unroll_loop_end', read);
  assert.ok(gate > 0 && tap > gate && direct > tap && read > direct && dir > read && sun > dir, 'the glow, then the shade of the clouds, then the sun');
  assert.ok(loopEnd > read && loopEnd < dir, 'inside the loop of the spot lights, where three writes the index of the light');
  // by day nothing of the glow is worked out: the read is the other branch of the glow's own gate, whatever the glow keeps inside it
  const close = closeOf(s, s.indexOf('{', gate));
  assert.ok(close > direct && close < read, 'the gate closes after its light is added and before the read');
  assert.match(s.slice(close + 1, read), /^\s*(#[^\n]*\n\s*)+$/, 'straight after the brace that closes the gate');
  assert.ok(!s.slice(gate, close).includes('unroll_loop_end') && !s.slice(gate, close).includes('cloudK'));
  assert.equal(closeOf('a { b { c } // }\n d } e', 2), 20, 'braces are counted, line comments are not'); assert.equal(closeOf('{ {', 0), -1);
  // where no shadow map is drawn the slot carries the shade of buildings by day, marked by a decay of -2: the read stays out
  assert.ok(before.includes('if (spotLight.decay < -1.5) {'), 'block shade still marks itself this way');
  assert.equal(s.split('cloudK').length, 4); assert.equal(s.split('RE_Direct').length, before.split('RE_Direct').length);
  // the index of the map as three works it out
  const three = /#if \( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS \)\s*#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX\s*#elif \( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS \)\s*#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS\s*#else\s*#define SPOT_LIGHT_MAP_INDEX \( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS \+ NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS \)\s*#endif\s*#if \( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS \)/;
  assert.match(THREE.ShaderChunk.lights_fragment_begin, three, 'three still orders the maps of spot lights this way');
  assert.match(s.replaceAll('CLOUD_MAP_INDEX', 'SPOT_LIGHT_MAP_INDEX').slice(direct), three);
  // only the sun of the pair is dimmed, and the text is otherwise the one it was
  assert.match(s, /sunShade\(all\(equal\(directionalLights\[1\]\.color, vec3\(0\.\)\)\)\) : 1\.;\ndirectLight\.color \*= cloudK;\n#else/);
  const from = s.indexOf('\n#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )\n#define CLOUD_MAP_INDEX'), to = s.indexOf('#undef CLOUD_MAP_INDEX\n') + '#undef CLOUD_MAP_INDEX\n'.length;
  assert.equal((s.slice(0, from) + s.slice(to)).slice('float cloudK = 1.;\n'.length).replace('\ndirectLight.color *= cloudK;', ''), before);
  // a changed text of the glow or of the far shade: nothing is touched
  for (const cut of ['if (any(greaterThan(spotLight.color, vec3(0.)))) {', 'sunShade(all(equal(directionalLights[1].color, vec3(0.)))) : 1.;']) {
    const other = { lights_fragment_begin: before.replace(cut, cut.replace('(', '( ')) };
    assert.equal(patchCloud(other), false, cut); assert.ok(!other.lights_fragment_begin.includes('cloudK'));
  }
  // a gate that never closes, or that closes only after the loop of the spot lights: nothing is touched either
  const open = { lights_fragment_begin: before.slice(0, close - 'float cloudK = 1.;\n'.length) + before.slice(close - 'float cloudK = 1.;\n'.length + 1) };
  assert.equal(patchCloud(open), false, 'a gate that closes elsewhere'); assert.ok(!open.lights_fragment_begin.includes('cloudK'));
}

// ---- the map and the loan of the glow's light
{
  const glowMap = { name: 'glow' }, light = { map: glowMap, distance: 0, decay: -1, visible: true, shadow: { matrix: new THREE.Matrix4().set(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16) } };
  const was = light.shadow.matrix.clone(), u = sky(), scene = { traverse(f) { f({}); f({ material: { uniforms: u } }); } }, game = { streetlights: { glow: 0 }, env: { sunShade: .5 } };
  let maps = true;
  const C = createCloudShade({ THREE, scene, carrier: { light, target: { texture: glowMap } }, shadows: () => maps }), d = unit(.4, .7, .3), px = C.map.image.data;
  assert.equal(C.map.image.width, SIZE); assert.ok(px.every((v, i) => v === (i % 4 === 1 || i % 4 === 3 ? 255 : 0)), 'starts as the viewer\'s own sun everywhere');
  assert.equal(C.update(100, -50, 0, d, 1000, game), true);
  assert.equal(light.map, C.map); assert.equal(C.stats.rows, SIZE, 'the whole map at the start');
  // the scene's sun carries the viewer's share, and the light's distance takes it out again
  assert.ok(Math.abs(light.distance - 1 / (1 - DIM * .5)) < 1e-12, 'one over the share of the viewer\'s place');
  // world to map: the viewer in the middle, east to the right, north up
  const at = (x, z) => new THREE.Vector4(x, 0, z, 1).applyMatrix4(light.shadow.matrix);
  assert.ok(Math.abs(at(100, -50).x - .5) < 1e-9 && Math.abs(at(100, -50).y - .5) < 1e-9);
  assert.ok(Math.abs(at(100 + HALF, -50).x - 1) < 1e-9 && Math.abs(at(100, -50 - HALF).y - 1) < 1e-9);
  // what the shader makes of a texel: the sun there over the sun at the viewer. Inside it is the place's own share, at the edge 1
  const K = (i, j) => px[(j * SIZE + i) * 4 + 1] / 255 + px[(j * SIZE + i) * 4] / 255 * light.distance, share = 1 - DIM * .5;
  let seen = 0, lo = 9, hi = 0;
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const w = (i + .5) / SIZE * 2 - 1, v = (j + .5) / SIZE * 2 - 1, edge = Math.max(Math.abs(w), Math.abs(v)), k = K(i, j) * share; lo = Math.min(lo, k); hi = Math.max(hi, k);
    if (edge < .78) { assert.ok(Math.abs(k - (1 - DIM * coverAt(u, w * HALF, -v * HALF, 0, d.x, d.y, d.z))) < .003, `texel ${i},${j}`); assert.equal(px[(j * SIZE + i) * 4 + 1], 0); seen++; }
    if (edge > .995) assert.ok(Math.abs(k - share) < .02, 'the edge is the viewer\'s');
  }
  assert.ok(seen > 1000 && lo >= (1 - DIM) - .01 && hi <= 1.01 && hi - lo > .7, 'patches of full sun and of deep shade: ' + lo + ' to ' + hi);
  // the viewer's share changes from frame to frame: only the distance follows, the map need not be worked out again
  game.env.sunShade = 1; const rowsBefore = C.stats.rows; C.update(100, -50, 0, d, 1008, game);
  assert.ok(Math.abs(light.distance - 1 / (1 - DIM)) < 1e-9); assert.equal(C.stats.rows, rowsBefore + ROWS); assert.ok(Math.abs(K(SIZE / 2, SIZE / 2) * (1 - DIM) - (1 - DIM * coverAt(u, HALF / SIZE, -HALF / SIZE, 0, d.x, d.y, d.z))) < .003);
  game.env.sunShade = 0; C.update(100, -50, 0, d, 1012, game); assert.equal(light.distance, 1, 'at a low sun the scene takes nothing for the viewer\'s cloud');
  // the next frames work out a few rows each, and the map follows the viewer
  const r0 = C.stats.rows; C.update(130, -50, 0, d, 1016, game); assert.equal(C.stats.rows, r0 + ROWS); assert.ok(Math.abs(at(130, -50).x - .5) < 1e-9);
  // higher up the map reaches further and is worked out anew at once
  C.update(130, -50, 160, d, 1024, game); assert.equal(C.stats.rows, r0 + 2 * ROWS, 'not yet, just past the step'); assert.ok(Math.abs(at(130 + HALF, -50).x - 1) < 1e-9);
  C.update(130, -50, 300, d, 1032, game); assert.equal(C.stats.rows, r0 + 2 * ROWS + SIZE); assert.ok(Math.abs(at(130 + 2 * HALF, -50).x - 1) < 1e-9);
  // the lamps come on: the glow has its light back as it left it
  game.streetlights.glow = .5; assert.equal(C.update(130, -50, 0, d, 1048, game), false);
  assert.equal(light.map, glowMap); assert.equal(light.distance, 0); assert.ok(light.shadow.matrix.equals(was)); assert.equal(C.stats.on, false);
  game.streetlights.glow = 0; assert.equal(C.update(130, -50, 0, d, 1064, game), true); assert.equal(light.map, C.map);
  // nothing to shade: a low sun, a grey sky, no cloud, no shadow maps, the shade of buildings in the slot
  for (const [why, set, undo] of [['low sun', () => 0, () => 0], ['grey sky', () => { u.uOvc.value = .97; }, () => { u.uOvc.value = 0; }], ['no cloud', () => { u.cloudCoverage.value = 0; }, () => { u.cloudCoverage.value = .32; }],
    ['light off', () => { light.visible = false; }, () => { light.visible = true; }], ['no shadow maps', () => { maps = false; }, () => { maps = true; }], ['block shade', () => { light.decay = -2; }, () => { light.decay = -1; }]]) {
    set(); assert.equal(C.update(130, -50, 0, why === 'low sun' ? unit(1, .04, 0) : d, 1080, game), false, why); assert.equal(light.map, glowMap, why); assert.equal(light.distance, 0, why); undo();
    assert.equal(C.update(130, -50, 0, d, 1096, game), true);
  }
  // it never takes the slot while the shade of buildings has it, so that shade keeps its own map, distance and lay
  { const held = { name: 'block' }, slot = { map: held, distance: .7, decay: -2, visible: true, shadow: { matrix: new THREE.Matrix4().set(9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 6) } }, lay = slot.shadow.matrix.clone();
    const other = createCloudShade({ THREE, scene, carrier: { light: slot, target: { texture: glowMap } }, shadows: () => false });
    for (let t = 0; t < 5; t++) assert.equal(other.update(0, 0, 0, d, t * 16, game), false);
    assert.equal(slot.map, held); assert.equal(slot.distance, .7); assert.ok(slot.shadow.matrix.equals(lay)); other.dispose(); assert.equal(slot.map, held); }
  // without the scene's number (an older environment) it eases its own, as the scene does
  { const own = createCloudShade({ THREE, scene, carrier: { light: { map: glowMap, distance: 0, decay: -1, visible: true, shadow: { matrix: new THREE.Matrix4() } } } });
    own.update(0, 0, 0, d, 0, { streetlights: { glow: 0 } }); assert.ok(Math.abs(own.stats.shade - skyCover(u, d.x, d.y, d.z)) < 1e-12); }
  // towards sunset the patches fade into the viewer's own light
  const dusk = { map: glowMap, distance: 0, decay: -1, visible: true, shadow: { matrix: new THREE.Matrix4() } }, fade = createCloudShade({ THREE, scene, carrier: { light: dusk } }), low = unit(.9, .13, .2);
  fade.update(0, 0, 0, low, 0, game); let far = 0; for (let i = 0; i < SIZE * SIZE; i++) far = Math.max(far, Math.abs(fade.map.image.data[i * 4 + 1] / 255 + fade.map.image.data[i * 4] / 255 * dusk.distance - 1));
  assert.ok(far > 0 && far < .11 * DIM, 'a low sun shows a tenth of it at most: ' + far);
  C.dispose(); assert.equal(light.map, glowMap); assert.equal(light.distance, 0);
}

// ---- wiring: made after the two patches it builds on, and updated before the glow takes its light back
const farJs = readFileSync(new URL('../public/app-ext/far-shadow.js', import.meta.url), 'utf8');
assert.match(farJs, /import \{ patchCloud, createCloudShade \} from '\.\/cloud-shade\.js';/);
assert.ok(farJs.indexOf('patchCloud(THREE.ShaderChunk)') > farJs.indexOf('if (!patchChunks(THREE.ShaderChunk))'), 'after the far shade is in the text');
assert.ok(farJs.indexOf('clouds?.update(x, z, altitude, dir, now)') > 0 && farJs.indexOf('clouds?.update(x, z, altitude, dir, now)') < farJs.indexOf('glow?.update?.(x, y, z, now'), 'before the glow');
assert.match(farJs, /createCloudShade\(\{ THREE, scene, carrier, shadows: \(\) => sun\.castShadow && renderer\.shadowMap\.enabled \}\)/, 'only where the sun draws shadow maps');
assert.match(farJs, /carrier = gpu \? \{ light: \{ .* \} \} : glow;/, 'on WebGPU the map does not travel in the light');
const glowJs = readFileSync(new URL('../public/app-ext/street-glow.js', import.meta.url), 'utf8');
assert.match(glowJs, /decay: -1, map: target\.texture/); assert.match(glowJs, /return \{\n    light, target,/);
// by day the glow hands the slot to the shade of buildings only where the sun draws no shadow map, and marks it with a decay of -2
assert.match(glowJs, /high = !sun\.castShadow && /); assert.match(glowJs, /light\.decay = -2; light\.map = shade\.target\.texture/); assert.match(glowJs, /if \(light\.decay < -1\) \{ light\.decay = -1; light\.distance = 0; light\.map = target\.texture;/);
assert.match(readFileSync(new URL('../src/environment.js', import.meta.url), 'utf8'), /get sunShade\(\) \{ return shade; \}/, 'the scene gives the shade of the viewer\'s place');
assert.match(glowJs, /light\.shadow\.matrix\.set\(k, 0, 0, \.5 - cx \* k, 0, 0, -k, \.5 \+ cz \* k, 0, 0, 0, \.5, 0, 0, 0, 1\)/, 'the same lay of the map as the glow\'s');
console.log('cloud-shade ok');
