import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { checkBlock, checkApproach } from './lib/landmark-block.mjs';
import { readSurfaces } from './lib/packed-surfaces.mjs';

const ids = ['dongtan-metapolis-ab', 'dongtan-metapolis-cd',
  'dongtan-station-department-store', 'dongtan-station-lotte-castle'];
const read = path => JSON.parse(readFileSync('public/' + path + '.json'));
const catalog = read('data/landmarks-meta'), world = read('data/world-static');
const en = read('i18n/en'), { origin } = read('chunks/manifest');
const X = lon => (lon - origin.lon) * origin.kx, Z = lat => (origin.lat - lat) * origin.kz;

// The OSM plans and the centres of the six KR tower shells agree.
// Keep the shopping levels separate and leave the court open to the south.
const sites = [
  [ids[2], 10540, 40600, [11.74, 36, 120, 105], [[10477, 40609], [10506, 40551]]],
  [ids[3], 10540, 40750, [12.6, 173, 176, 176, 173], [[10481, 40779], [10486, 40715], [10582, 40717], [10591, 40780]]],
];
for (const [id, x, z, heights] of sites) {
  const [hero, ...other] = world.heroLandmarks.filter(e => e.id === id);
  assert.ok(hero && !other.length && hero.preserveRelief && hero.groundsByOutline, id);
  assert.ok(en[hero.name] && en[hero.gu]);
  assert.ok(Math.hypot(x - X(hero.lon), z - Z(hero.lat)) < .012);
  const ex = heroLandmarkExclusion(hero, X, Z);
  for (const [key, , , , centres] of sites) {
    for (const [u, v] of centres) assert.equal(inHeroLandmarkExclusion(ex, u, v), id === key);
  }
  for (const [u, v] of [[10540, 40672], [10438, 40727], [10645, 40606], [10540, 40832]])
    assert.equal(inHeroLandmarkExclusion(ex, u, v), false);
  const asset = catalog.meta.find(e => e.id === id);
  assert.deepEqual(asset.coll.map(e => e.h), heights);
  const top = Math.max(...heights);
  assert.equal(hero.h, top);
  assert.equal(Math.max(...catalog.farShapes[id].map(v => v[2] + v[5])), top);
  assert.equal(catalog.farShapes[id].length, catalog.skyline.walls[id].length);
  const data = readFileSync('public/' + asset.glb), { issues } = await validateBytes(data);
  assert.equal(issues.numErrors + issues.numWarnings, 0, id);
  const mesh = inspectGlb(data);
  assert.ok(Math.abs(mesh.max[1] - top) < .05 && mesh.min[1] < -5);
  assert.ok(mesh.drawCalls === 3 && mesh.tris < 11000 && data.length < 460000, id);
}

let bytes = 0, texels = 0;
for (const id of ids) {
  const f = readFileSync('public/models/heroes/' + id + '.glb');
  bytes += f.length;
  const length = f.readUInt32LE(12), json = JSON.parse(f.toString('utf8', 20, 20 + length));
  assert.equal(json.images.length, 2);
  for (const image of json.images) {
    assert.equal(image.mimeType, 'image/png');
    const i = 28 + length + (json.bufferViews[image.bufferView].byteOffset || 0);
    texels += f.readUInt32BE(i + 16) * f.readUInt32BE(i + 20);
  }
}
// Both old Metapolis files together, including their two day and two night maps.
assert.ok(bytes <= 1622520 && texels <= 1048576, JSON.stringify({ bytes, texels }));

// Standing on the path below Time Terrace, we must see the undercroft
// above head height, then the top of the silver loop on the same model.
const ray = await readSurfaces(ids[0]);
for (const low of [true, false]) {
  const ceiling = ray(15, 1.7, 102, 0, 1, 0, low);
  assert.ok(ceiling > 7 && ceiling < 10, 'missing elevated span ' + ceiling);
  assert.ok(Math.abs(ray(10.95, 40, 128.83, 0, -1, 0, low) - 9.41) < .16, 'top of the plaza ring');
}

// At the kerb the upper and lower contact points fall on opposite
// sides of the bevel. Both distances must agree at either resolution.
for (const [index, x, z, height] of [[0, 35, 148.1, .199], [1, 72, -30.17, -1.0464]]) {
  const record = catalog.meta.find(a => a.id === ids[index]);
  assert.equal(record.plat.length, 1);
  const [plate] = record.plat;
  assert.equal(plate.d, .044);
  assert.ok(plate.pts.every(q => Math.hypot(...q) < record.r));
  const floor = index ? await readSurfaces(ids[index]) : ray;
  for (const low of [true, false]) {
    const gap = floor(x, height + .2, z, 0, -1, 0, low);
    assert.ok(Math.abs(gap - .2) < .03, 'kerb ' + [index, x, z, gap]);
  }
}

// Survey samples on the 10 m game grid, decimetres, X first.
// Both streaming modes give the same samples on all thirteen routes.
// The paving is 44 mm above grade. The last four paths cross the
// plaza, its kerb and both axes of the dry fountain.
// The first route crosses below the bridge. The eighth crosses the
// whole courtyard, from the south pavement to the shopping arcade.
const routes = [
  [0, [8010, 40190, 4, 4], [4, 102], [28, 102], 60.0401, [
    597, 599, 601, 602, 597, 599, 601, 602, 597, 599, 601, 602,
    597, 599, 601, 602,
  ], .044, .044],
  [0, [8020, 40190, 4, 5], [31.98, 109.27], [35.12, 93.18], 60.0401, [
    599, 601, 602, 602, 599, 601, 602, 602, 599, 601, 602, 602,
    599, 601, 602, 602, 599, 601, 602, 602,
  ], .044, 0],
  [1, [7960, 40250, 7, 5], [-10.5, -78.22], [-12.31, -60.64], 58.7903, [
    588, 589, 590, 593, 595, 597, 599, 588, 589, 590, 593, 595, 597, 599,
    585, 586, 587, 589, 591, 593, 595, 582, 583, 584, 586, 587, 589, 590,
    579, 578, 578, 579, 580, 581, 583,
  ]],
  [1, [8000, 40250, 3, 5], [22, -75], [22, -56], 58.7903, [
    595, 597, 599, 595, 597, 599, 591, 593, 595,
    587, 589, 590, 580, 581, 583,
  ]],
  [2, [10620, 40570, 3, 6], [96, -27], [82.6, -27], 71.3, [
    724, 725, 726, 713, 713, 713, 712, 713, 713,
    712, 712, 712, 713, 713, 714, 715, 715, 716,
  ]],
  [2, [10600, 40520, 4, 11], [62, -74], [62, -61.5], 71.3, [
    700, 702, 702, 701, 716, 719, 719, 718, 730, 733, 733, 733,
    732, 735, 736, 736, 728, 732, 734, 735, 721, 723, 724, 725,
    713, 713, 713, 713, 712, 712, 712, 713, 711, 711, 712, 712,
    711, 712, 713, 713, 712, 714, 715, 715,
  ]],
  [3, [10530, 40690, 12, 6], [98, -16], [84.5, -16], 70.3199, [
    708, 704, 702, 704, 700, 700, 700, 700, 700, 715, 720, 717, 705, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700, 711,
    705, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700, 704, 705, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700,
    705, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700, 705, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700,
  ]],
  [3, [10530, 40690, 3, 15], [0, 71], [0, -46.7], 70.3199, [
    708, 704, 702, 705, 700, 700, 705, 700, 700,
    705, 700, 700, 705, 700, 700, 705, 700, 700,
    704, 705, 700, 704, 705, 700, 703, 704, 700,
    702, 704, 705, 697, 698, 700, 690, 692, 694,
    682, 684, 686, 672, 676, 679, 661, 667, 671,
  ]],
  [3, [10530, 40670, 7, 4], [42, -78], [42, -66], 70.3199, [
    712, 714, 714, 713, 713, 713, 715, 710, 712, 711, 710, 712, 714, 716,
    708, 704, 702, 704, 700, 700, 700, 705, 700, 700, 700, 700, 700, 700,
  ]],
  [0, [7990, 40190, 8, 6], [-13, 120], [48, 120], 60.0401, [
    593, 595, 597, 599, 601, 602, 602, 602, 593, 595, 597, 599, 601, 602, 602, 602,
    593, 595, 597, 599, 601, 602, 602, 602, 593, 595, 597, 599, 601, 602, 602, 602,
    593, 595, 597, 599, 601, 602, 602, 602, 593, 595, 597, 599, 601, 602, 602, 602,
  ], .044, .044],
  [0, [8020, 40190, 4, 9], [35, 150], [35, 140], 60.0401, [
    599, 601, 602, 602, 599, 601, 602, 602, 599, 601, 602, 602,
    599, 601, 602, 602, 599, 601, 602, 602, 599, 601, 602, 602,
    599, 601, 602, 602, 599, 601, 602, 602, 595, 596, 597, 597,
  ], 0, .044],
  [1, [8010, 40280, 7, 3], [62.5, -39], [83, -39], 58.7903, [
    589, 590, 591, 593, 593, 593, 593, 581, 583, 584, 586, 587, 587, 587,
    569, 573, 578, 580, 581, 582, 582,
  ]],
  [1, [8010, 40280, 6, 4], [72, -49], [72, -28], 58.7903, [
    589, 590, 591, 593, 593, 593, 581, 583, 584, 586, 587, 587, 569, 573, 578, 580, 581, 582,
    553, 557, 567, 571, 573, 575,
  ]],
];
for (const [i, grid, from, to, y, values, start, end] of routes) {
  // The distant silhouette must meet the same pavement before tile arrival.
  assert.ok(Math.abs(world.landmarkDemY[ids[i]] - y) <= .005, ids[i]);
  await checkApproach(ids[i], grid, from, to, [[y, values, start, end]]);
}
await checkBlock(ids[0], ids, { close: 34000, standard: 16000, bytes: 1600000, trees: 0 });
console.log('[PASS] Dongtan station and plaza, 104 legs, bridge, courtyard, maps and memory');
