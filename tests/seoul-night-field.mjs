// node tests/seoul-night-field.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const read = f => readFileSync(new URL('../' + f, import.meta.url));
const { data, info } = await sharp(read('public/textures/seoul-night.webp')).raw().toBuffer({ resolveWithObject: true });
assert.deepEqual([info.width, info.height, info.channels], [1024, 1024, 3]);
const channels = [0, 0, 0];
const sample = (x, z, c) => data[(z * info.width + x) * 3 + c];
for (let z = 0; z < info.height; z++) for (let x = 0; x < info.width; x++) {
  for (let c = 0; c < 3; c++) {
    const val = sample(x, z, c);
    if (!x || !z || x === 1023 || z === 1023) assert.equal(val, 0, 'no light leaks at wrap boundary');
    channels[c] += +(val > 30);
  }
}
for (const n of channels) assert.ok(n > 9000 && n < 120000);
// North and south of the river, independently of the shader's texture V flip.
for (const [x,z] of [[-104,-800], [4382,7610]]) {
  assert.ok(sample(Math.floor((x+20992)/40), Math.floor((z+19968)/40), 0) > 130);
}
const sh = JSON.parse(read('public/data/streamer-shaders.json'));
assert.match(sh.terrain[1], /20992\.,19968\.\)\)\/40960\./);
assert.match(sh.terrain[1], /texture2D\(tSeoulNight,vec2\(st.x,1\.-st.y\)\)/);
assert.match(sh.terrain[1], /S\(240\.,830\.,range\)\*\(1\.-wM\)/);
// Keep the shoreline glow after the water cut. The later storefront pass
// must skip water and steep rock and fade with snow cover.
const terrain = sh.terrain[1];
assert.ok(terrain.indexOf('wM=S(') >= 0 && terrain.indexOf('wM=S(') < terrain.indexOf('reflectedLight.indirectDiffuse+=lit*min(tL*6.,vec3(1.5))*k*(1.-gM);'));
assert.equal(sh.misc.gl[1].replace(/\/\*[^*]*\*\/|\s+/g, ''),
  'totalEmissiveRadiance*=1.-wM*.94;totalEmissiveRadiance+=wFo;' +
  'shopContact(vTrW,tU*(1.-wM)*(1.-gM)*smoothstep(.55,.91,tN.y)*(1.-trSn*.6),diffuseColor.rgb,totalEmissiveRadiance);');
assert.match(sh.hlod[2], /uWindowRates\.z/);
assert.match(sh.hlod[2], /smoothstep\(vec2\(1\.1\),vec2\(2\.7\),hFw\)/);
const streamer = read('src/streamer.js').toString();
assert.match(streamer, /nightFactor > \.3\) nightMap \?\?= loadPbr\('textures\/seoul-night.webp', false/);
console.log('Seoul night, lit pixels by roads, workplaces, homes', channels);
