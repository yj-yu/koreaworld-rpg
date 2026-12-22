// The road material must reuse the built-in Three.js samples. Regional and
// Seoul coordinates must preserve both the grain and decal seed across anchors.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ShaderChunk } from 'three';
import sharp from 'sharp';
import { checkManifest } from '../scripts/validate-assets.mjs';
import { FILM } from '../src/webgpu/ports/mirror.js';

const file = name => fileURLToPath(new URL('../' + name, import.meta.url));
const manifest = file('contributions/assets/street-surfaces-freegameui.json');
const doc = JSON.parse(readFileSync(manifest));
assert.deepEqual(checkManifest(manifest, doc).errors, []);
assert.equal(doc.license, 'CC0-1.0');
const sh = JSON.parse(readFileSync(file('public/data/streamer-shaders.json')));
// The WebGPU build turns five lines of the wet road into a real mirror. Reword one here and it has to follow there.
for (const [line] of FILM) assert.ok(JSON.stringify(sh).includes(JSON.stringify(line).slice(1, -1)), 'src/webgpu/ports/mirror.js looks for ' + line);
const read = name => readFileSync(file(name), 'utf8');
const streamer = read('src/streamer.js');
const road = Object.fromEntries(sh.road);
const maps = sh.ui.pbrM.filter(([m]) => m === 'road').map(([, slot, i]) => [slot, sh.ui.pbr[i]]);
assert.deepEqual(maps, [['map', 'street_grain'], ['roughnessMap', 'street_pbr']]);
assert.deepEqual(sh.ui.pbr.filter(k => k.startsWith('street_')).map(k => 'textures/' + k + '.webp'), doc.files);
assert.ok(!sh.ui.pbr.includes('road_albedo') && !sh.ui.pbr.includes('road_rough'));
assert.match(ShaderChunk.map_fragment, /vec4 sampledDiffuseColor/);
assert.match(ShaderChunk.roughnessmap_fragment, /vec4 texelRoughness/);
assert.match(road.color_fragment, /#ifdef USE_MAP\s+vec3 stTex=sampledDiffuseColor.rgb/);
assert.match(road.roughnessmap_fragment, /#ifdef USE_ROUGHNESSMAP\s+stPbr=\(texelRoughness.rgb/);
assert.ok(streamer.includes("['worldpos_vertex', SH.misc.gl[5]]"));
assert.ok(streamer.includes('meta.kr') && !streamer.includes('uStreetCenter'));
assert.ok(road.color_fragment.includes('seed=mod(floor(cell),1024.)'));
// No rectangular repairs: they looked like pasted squares. Keep the paint and manhole exclusions
// and perturb the banked road normal using the same packed material sample.
assert.ok(!JSON.stringify(road).includes('stRepair') && !JSON.stringify(road).includes('relaid'));
assert.ok(road.color_fragment.includes('stRoad*=1.-anyP;') && road.color_fragment.includes('stRoad*=1.-mhM;'));
assert.match(road.roughnessmap_fragment, /polish=.*rdWt/);
assert.match(road.normal_fragment_maps, /bump-normal\*dot\(bump,normal\)/);
assert.ok(sh.terrain[1].includes('vTrL.xz*vec2(.5,-.5)') && sh.terrain[1].includes('uF*(1.-tAs)'));
assert.ok(sh.wall[1][1].includes('dot(vR01L.xz,stAxis)') && sh.wall[1][1].includes('wD>.5&&wWm<.99&&uExterior>.5'));
assert.ok(sh.wall[1][1].includes('stBase<3.6') && sh.wall[1][1].includes('mod(floor(q.x),2048.)'));
for (const x of [-39443.84, 183635.64, 451216.84, -2213.88]) {
  for (const scale of [.125, .25, .5, 1.25]) {
    const anchor = Math.round(x / 8192) * 8192;
    const phase = v => v * scale - Math.floor(v * scale);
    assert.ok(Math.abs(phase(x) - phase(x - anchor)) < 1e-8);
    assert.ok((anchor / 8) % 1024 === 0);
  }
}

let total = 0;
for (const [i, path] of doc.files.entries()) {
  const bytes = readFileSync(file('public/' + path));
  total += bytes.length;
  const image = sharp(bytes);
  const { width, height, format } = await image.metadata();
  assert.deepEqual([width, height, format], [i === 1 ? 256 : 512, i === 1 ? 256 : 512, 'webp']);
  const channels = (await image.stats()).channels;
  assert.equal(channels.length, 3);
  for (const c of channels) {
    assert.ok(c.stdev > 10, path + ' detail must survive compression');
    if (i < 2) assert.ok(Math.abs(c.mean - 128) < 7, path + ' neutral signal');
    else assert.ok(c.min < 8 && c.max > 160, path + ' decal has clear and marked areas');
  }
}
assert.ok(total <= 240 * 1024);
console.log('[PASS] Nationwide street surfaces, three linear textures, ' + total + ' bytes');
