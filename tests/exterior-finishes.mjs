// Validate the packed atlas, WebGL image orientation and separation of masonry and glass.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DataTexture } from 'three';
import sharp from 'sharp';
import { checkManifest } from '../scripts/validate-assets.mjs';

const file = name => fileURLToPath(new URL('../' + name, import.meta.url));
const manifest = file('contributions/assets/exterior-finishes-freegameui.json');
const doc = JSON.parse(readFileSync(manifest));
assert.deepEqual(checkManifest(manifest, doc).errors, []);
assert.equal(doc.license, 'CC0-1.0');
const { wall, shop, ui } = JSON.parse(readFileSync(file('public/data/streamer-shaders.json')));
assert.deepEqual(doc.files, ['textures/exterior_finishes.webp']);
assert.equal(ui.pbr.filter(k => k === 'exterior_finishes').length, 1);
const loader = readFileSync(file('src/pbr-textures.js'), 'utf8');
assert.ok(loader.includes("maps[index('exterior_finishes')]"));
assert.ok(loader.includes('layers.finish(tex, 0)'));
assert.match(wall[0][1], /surfaceRead\(tR01At,coord,[^;]*\.rg;/);
const atlas = readFileSync(file('public/' + doc.files[0]));
assert.ok(atlas.length <= 256 * 1024);
const { data, info } = await sharp(atlas).raw().toBuffer({resolveWithObject: true});
assert.deepEqual([info.width, info.height, info.channels], [1024, 1024, 3]);

// The loader flips the rows before the typed-array upload. Cell zero (red brick) is at the top left in the file.
assert.equal(new DataTexture().flipY,false);
assert.ok(loader.includes('ctx.setTransform(1, 0, 0, -1, 0, size)'));
assert.ok(wall[0][1].includes('vec2(mod(id,4.),3.-floor(id*.25))'));
for (let i = 0; i < 16; i++) {
  let sum = 0, min = 255, max = 0, rough = 0;
  for (let y = 8; y < 248; y++) for (let x = 8; x < 248; x++) {
    const p = 3 * ((y + 256 * (i >> 2)) * 1024 + x + 256 * (i % 4));
    const v = data[p];
    sum += v;
    rough += data[p + 1];
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  const count = 240 * 240;
  if (i < 10) {
    assert.ok(Math.abs(sum / count - 128) < 5 && max - min > 65, 'surface detail ' + i);
    assert.ok(rough / count > 100 && rough / count < 250, 'roughness ' + i);
  } else assert.ok(min < 4 && max > 135, 'distinct mark and unmarked areas ' + i);
}
assert.ok(wall[1][1].includes('wD>.5&&wWm<.99&&uExterior>.5'));
// Granite slabs: one straight grid of joints. Atlas cells 4 and 5 and the split stone scan have small joints of their own,
// so slabs must take a cell without courses. Compare how much whole rows of pixels differ from each other.
const courses = i => {
  const rows = [];
  for (let y = 8; y < 248; y++) {
    let sum = 0;
    for (let x = 8; x < 248; x++) sum += data[3 * ((y + 256 * (i >> 2)) * 1024 + x + 256 * (i % 4))];
    rows.push(sum / 240);
  }
  const mean = rows.reduce((a, b) => a + b) / rows.length;
  return Math.sqrt(rows.reduce((a, b) => a + (b - mean) ** 2, 0) / rows.length);
};
const slabCell = +wall[1][1].match(/exteriorCell\(id==4\.\?(\d)\.:id,/)[1];
assert.ok(courses(4) > 8 && courses(slabCell) < 3, 'the grain of the slabs has no courses');
assert.ok(wall[1][1].includes('vec2 tile=brick?vec2(0.,1.):id==5.?vec2(1.):render||stone?vec2(0.)'), 'plain scan on slabs');
assert.ok(wall[1][1].includes('vec2(id==4.?.31:seed,.06)'), 'joints run through from the wall to the parapet');
// The band above the top windows gets the finish of its wall, not one of its own.
const edge = wall[1][1].split('/* roof edge */')[1].split('/* /roof edge */')[0];
assert.ok(/wKind=eA;\s*wBk=eC;/.test(edge) && edge.includes('wQt=1.'));
assert.ok(wall[2][1].includes('stMix*(1.-wSp)'));
assert.ok(wall[5][1].includes('wWm>.5&&uNight>.32'));
assert.ok(shop[6][1].includes('shG*shOcc') && shop[6][1].includes('uNight>.24'));
console.log('[PASS] Ten exterior finishes, six decals, occupied windows, ' + atlas.length + ' bytes');
