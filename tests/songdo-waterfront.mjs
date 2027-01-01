import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { PNG } from 'pngjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { checkApproach, checkBlock } from './lib/landmark-block.mjs';

const read = path => JSON.parse(readFileSync('public/' + path + '.json'));
const catalog = read('data/landmarks-meta'), world = read('data/world-static');
const { origin } = read('chunks/manifest');
const toX = lon => (lon - origin.lon) * origin.kx, toZ = lat => (origin.lat - lat) * origin.kz;
const en = read('i18n/en');

// Anchors of separate KR buildings. The ballroom and two wings replace
// three outlines, while the shops behind Holiday Inn keep their roofs.
const hotels = [
  ['sheraton', 102, 20, [[-29346, 19567]]],
  ['holiday-inn', 87, 18, [[-30458, 19228]]],
  ['central-park-hotel', 93, 20, [[-30058, 19512], [-30093, 19480], [-30037, 19543]]],
  ['bridge-hotel', 81, 16, [[-29932, 20189]]],
];

for (const [key, h, rows, centres] of hotels) {
  const id = 'songdo-' + key;
  const matches = world.heroLandmarks.filter(e => e.id === id);
  assert.equal(matches.length, 1, id);
  const [hero] = matches;
  assert.equal(hero.h, h);
  assert.ok(en[hero.name] && en[hero.gu]);
  assert.ok(hero.preserveRelief && hero.groundsByOutline);
  assert.equal(world.landmarkDemY[id], 2.6);
  const [[x, z]] = centres;
  // Hero coordinates are stored to six decimal places in both directions.
  assert.ok(Math.hypot(toX(hero.lon) - x, toZ(hero.lat) - z) < .072, id);
  const ex = heroLandmarkExclusion(hero, toX, toZ);
  for (const [other, , , sites] of hotels) {
    for (const [u, v] of sites) assert.equal(inHeroLandmarkExclusion(ex, u, v), key === other, id);
  }
  for (const [u, v] of [[-30471, 19273], [-30497, 19259]]) assert.ok(!inHeroLandmarkExclusion(ex, u, v));
  const m = catalog.meta.find(e => e.id === id);
  assert.equal(Math.max(...m.coll.map(a => a.h)), h);
  const far = catalog.farShapes[id];
  assert.equal(catalog.skyline.walls[id].length, far.length);
  assert.equal(Math.max(...far.map(a => a[2] + a[5])), h, id);
  const file = readFileSync('public/' + m.glb), stats = inspectGlb(file);
  const { issues } = await validateBytes(file);
  assert.equal(issues.numWarnings + issues.numErrors, 0, id);
  assert.ok(Math.abs(stats.max[1] - h) < .05 && stats.min[1] < -5, id);
  assert.equal(stats.drawCalls, 3);
  const threeWings = key === 'central-park-hotel';
  assert.ok(stats.tris < (threeWings ? 10000 : 6000) && file.length < (threeWings ? 480000 : 330000), id);

  const json = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
  assert.equal(json.images.length, 2);
  const lit = json.materials.filter(mat => mat.emissiveTexture);
  assert.equal(lit.length, 2);
  assert.equal(lit[0].emissiveTexture.index, lit[1].emissiveTexture.index);
  const image = json.images[json.textures[lit[0].emissiveTexture.index].source];
  const view = json.bufferViews[image.bufferView];
  const start = 28 + file.readUInt32LE(12) + (view.byteOffset || 0);
  const { width, height, data } = PNG.sync.read(file.subarray(start, start + view.byteLength));
  assert.equal(width, 512);
  assert.equal(height, 256);
  const on = Array.from({ length: rows }, (_, f) => {
    const y = height - f * 7 - 3;
    let warm = 0;
    for (let i = 2; i < width; i += 8) if (data[4 * (width * y + i)] > 60) warm++;
    return warm;
  });
  if (key === 'sheraton') {
    assert.deepEqual(on.slice(-2), [0, 0], 'plant behind the screen');
    assert.deepEqual(on.slice(0, 3), [0, 0, 0], 'banquet windows below the bedrooms');
  }
  if (key === 'holiday-inn') {
    assert.equal(on.pop(), 64, 'top floor dining room');
    assert.ok(Math.max(...on.slice(0, 9)) < Math.max(...on.slice(9)), 'offices and bedrooms');
    const [r, g, b] = data.slice(480 * 4, 480 * 4 + 3);
    assert.ok(g > 220 && r < 80 && b < 110, 'roof strip');
  }
  const ratio = on.reduce((a, b) => a + b, 0) / (64 * on.length);
  assert.ok(ratio > .13 && ratio < .52, id);
}
console.log('[PASS] Songdo hotels, neighbours, lights, distant shapes and GLB budgets');

// A 12.37 m walk towards each facade, beginning 14 m from its wall.
// Both streaming profiles give 2.6 m across the sampled parts of the park.
const paths = [
  ['songdo-sheraton', [-29390, 19530, 5, 5], [-4.26, 38.89], [-4.26, 26.52]],
  ['songdo-holiday-inn', [-30460, 19190, 4, 5], [15.32, -22.02], [15.32, -9.65]],
  ['songdo-central-park-hotel', [-30090, 19510, 5, 5], [-1.52, 30.82], [-1, 18.46]],
  ['songdo-bridge-hotel', [-29970, 20150, 5, 5], [4.96, -33.97], [4.96, -21.6]],
  ['songdo-artwin-north', [-30540, 19230, 5, 5], [48.97, -16.81], [37.16, -13.13]],
  ['songdo-artwin-south', [-30570, 19360, 5, 6], [-11.02, 49.27], [-9.06, 37.06]],
  ['songdo-first-world-north', [-29140, 19330, 5, 5], [-22.02, -31.44], [-12.72, -23.28]],
  ['songdo-first-world-west', [-29300, 19420, 5, 5], [-33.6, -30.88], [-24.5, -22.5]],
  ['songdo-first-world-south', [-29090, 19550, 5, 5], [23.2, 14.86], [13.92, 6.68]],
  ['songdo-first-world-east', [-28920, 19470, 5, 4], [25.14, 20.15], [15.74, 12.11]],
  ['songdo-central-1-west', [-30130, 18730, 5, 5], [-23.55, -20.19], [-14.18, -12.11]],
  ['songdo-central-1-middle', [-30050, 18880, 5, 5], [-17.62, 22.9], [-9.92, 13.22]],
  ['songdo-central-1-east', [-29960, 18880, 5, 5], [-24.05, -20.69], [-14.68, -12.61]],
  ['songdo-central-2-west', [-29880, 19030, 5, 5], [-20.08, 22.88], [-11.88, 13.62]],
  ['songdo-central-2-middle', [-29780, 19050, 5, 5], [-19.86, 22.59], [-11.77, 13.23]],
  ['songdo-central-2-east', [-29700, 19160, 5, 5], [-17.92, 21.12], [-9.86, 11.74]],
];
// Both images count, even where the upper panels are dark. All 16
// buildings must together fit below the old 12 pairs of 512 px sheets.
let texels = 0;
for (const [id, box, from, to] of paths) {
  const glb = readFileSync('public/models/heroes/' + id + '.glb');
  const length = glb.readUInt32LE(12), json = JSON.parse(glb.toString('utf8', 20, 20 + length));
  for (const image of json.images) {
    assert.equal(image.mimeType, 'image/png');
    const offset = 28 + length + (json.bufferViews[image.bufferView].byteOffset || 0);
    texels += glb.readUInt32BE(offset + 16) * glb.readUInt32BE(offset + 20);
  }
  await checkApproach(id, box, from, to, [[2.6, Array(box[2] * box[3]).fill(26)]]);
}
assert.ok(texels <= 5505024, 'day and night texels ' + texels);
console.log('[PASS] Songdo frontages on foot at 20 and 60 fps');
await checkBlock('songdo-central-park-hotel', paths.map(([id]) => id), {
  close: 66000, standard: 29000, bytes: 3100000, trees: 0,
});
