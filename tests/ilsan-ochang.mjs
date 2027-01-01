import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { validateBytes } from 'gltf-validator';
import { district } from '../scripts/lib/baekseok/sites.mjs';
import { readSurfaces } from './lib/packed-surfaces.mjs';
import { ground } from '../scripts/lib/baekseok/green.mjs';
import { checkBlock, checkApproach } from './lib/landmark-block.mjs';

const read = path => JSON.parse(readFileSync('public/data/' + path + '.json'));
const world = read('world-static'), en = JSON.parse(readFileSync('public/i18n/en.json'));
const trees = read('landmark-tree-clear').circles;
const ids = [
  'goyang-baekseok-rise-a',
  'goyang-baekseok-rise-b',
  'goyang-y-city-101',
  'goyang-y-city-102',
  'goyang-y-city-103',
  'goyang-y-city-106',
  'cheongju-ochang-rise-a',
  'cheongju-ochang-rise-b',
  'cheongju-ochang-rise-c',
  'cheongju-ochang-rise-d',
  'cheongju-ochang-rise-e',
  'cheongju-ochang-rise-f',
  'cheongju-ochang-rise-g',
];

const numbers = [105, 104, 101, 102, 103, 106, 107, 106, 101, 105, 102, 103, 104];
const heights = [230, 225, 214, 225, 230, 221];
for (const [i, id] of ids.entries()) {
  const site = world.heroLandmarks.find(h => h.id === id);
  const name = i < 6 ? '일산 요진와이시티' : '오창 한신더휴센트럴파크';
  const title = i < 6 ? 'Ilsan Yojin Y City' : 'Ochang Hanshin The Hue Central Park';
  assert.equal(site.name, name + ' ' + numbers[i] + '동');
  assert.equal(en[site.name], title + ' ' + numbers[i]);
  assert.equal(site.h, heights[i] ?? 157);
  assert.equal(trees.filter(p => p[3] === '지방 랜드마크 ' + site.name).length, 1);
  assert.equal(!!site.preserveRelief, i >= 2 && i <= 5, id + ' terrain correction');
}
assert.ok(!trees.some(p => /^(?:지방 랜드마크 )(?:고양 백석동|청주 오창호수공원) 고층동/.test(p[3])));

const catalog = read('landmarks-meta').meta;
const street = ['goyang-bellacitta', 'goyang-bellacitta-annex', 'goyang-baekseok-annex'];
for (const [i, id] of street.entries()) {
  const site = world.heroLandmarks.find(h => h.id === id);
  assert.ok(site?.groundsByOutline && site.preserveRelief, id + ' keep adjacent grades');
  assert.equal(site.h, [72, 15.6, 95][i]);
  assert.ok(en[site.name], id + ' localised name');
  const entry = catalog.find(m => m.id === id);
  const seats = i === 0 ? 8 : 0;
  assert.equal(entry.coll.length, [3, 1, 3][i] + seats);
  assert.deepEqual(entry.coll.slice(0, entry.coll.length - seats).map(c => c.h), [[13, 27, 70], [14.6], [11, 91, 65]][i],
    id + ' keep lower roofs and upper wings separate');
  const glb = readFileSync('public/' + entry.glb), stats = inspectGlb(glb);
  assert.ok(Math.abs(stats.max[1] - site.h) < .01 && stats.min[1] <= -5, id);
  assert.equal(stats.drawCalls, 3, id);
  assert.deepEqual(stats.textures.map(t => [t.w, t.h]), [[256, 128], [256, 128]],
    id + ' reuse the two small maps for paving and storefronts');
  const { issues } = await validateBytes(glb);
  assert.equal(issues.numErrors + issues.numWarnings, 0, id);
  assert.ok(!issues.messages.some(m => m.code === 'ACCESSOR_INDEX_TRIANGLE_DEGENERATE'),
    id + ' no collapsed corners after clipping to the terrain grid');
  assert.equal(trees.filter(p => p[3] === '지방 랜드마크 ' + site.name).length, 1);
}
// The eight tables are in four pairs, clear of both shop fronts. Every
// collision outline must match visible furniture at both mesh ranges.
const arcade = await readSurfaces(street[0]);
const furniture = catalog.find(e => e.id === street[0]).coll.slice(3);
for (const { pts, h, low } of furniture) {
  assert.ok(pts.length === 4 && Math.abs(h - low - 1.10) < .005);
  const [x, z] = [0, 1].map(k => pts.reduce((s, v) => s + v[k], 0) / 4);
  const [dx, dz] = [0, 1].map(k => (pts[1][k] - pts[0][k]) / 2.08);
  for (const standard of [true, false]) {
    const top = d => h + .1 - arcade(x + dx * d, h + .1, z + dz * d, 0, -1, 0, standard);
    assert.ok(Math.abs(top(0) - (h - .225)) < .012, 'table top');
    for (const side of [-1, 1])
      assert.ok(Math.abs(top(.735 * side) - (h - .528)) < .012, 'chair seat');
  }
}

// The taller wing stands on seven deep piers. Both mesh levels must
// leave all six bays open up to the underside of the stone wall.
const { id: civicId, point } = district.find(site => site.number === 3);
const civic = await readSurfaces(civicId);
for (const standard of [false, true]) {
  for (let j = 0; j < 6; j++) {
    const v = -14 - (j + .5) * 9.5;
    const [x, z] = point([-99.1, v]);
    assert.ok(Math.abs(civic(x, 3, z, 0, 1, 0, standard) - 14.69) < .04,
      civicId + ' three levels of glass in bay ' + j);
  }
  for (let j = 0; j <= 6; j++) {
    const v = -14 - j * 9.5 + (j === 6 ? .3 : -.3);
    const [x, z] = point([-101, v]), [u, w] = point([-98, v]);
    for (const y of [2, 15]) {
      const depth = civic(x, y, z, u - x, 0, w - z, standard);
      assert.ok(Math.abs(depth - 1.36) < .06, civicId + ' continuous pier ' + j);
    }
  }
}

const all = ids.concat(street);

// The last four metres into each porch, along the outward normal.
// Decimetres from the processed ground. Only Y City 101 needs a separate
// grid for the vector map and elevation-only paths.
const cafe = district[0].point;
const paths = [
  [0, [-16330, -8400, 2, 3], [26.65, -22.17], [23.67, -19.38],
    [13.5675, [138, 138, 136, 136, 135, 135]]],
  [1, [-16260, -8350, 2, 2], [-17.17, 4.06], [-13.15, 3.32],
    [11.7498, [121, 117, 121, 117]]],
  [2, [-16350, -8590, 3, 2], [0.54, 25.81], [-2.96, 23.72],
    [15.1, [151, 151, 151, 151, 151, 151]],
    [15.1501, [152, 151, 151, 153, 152, 151]]],
  [3, [-16300, -8510, 3, 2], [2.21, 25.7], [-1.43, 23.86],
    [15.3551, [152, 154, 156, 152, 154, 156]]],
  [4, [-16270, -8420, 2, 2], [-2.26, 25.17], [-5.6, 22.83],
    [12.9621, [132, 124, 130, 121]]],
  [5, [-16330, -8480, 2, 2], [32.2, -12.06], [28.45, -10.46],
    [14.942, [151, 151, 149, 149]]],
  [6, [39230, 94590, 3, 2], [0.04, -20.65], [0.2, -16.57],
    [65.3855, [659, 654, 648, 660, 654, 647]]],
  [7, [39200, 94620, 2, 3], [-0.15, -19.96], [0.02, -15.88],
    [68.158, [686, 675, 689, 679, 690, 683]]],
  [8, [39290, 94670, 2, 2], [-2.61, 20.76], [-2.78, 16.68],
    [67.8987, [679, 675, 685, 682]]],
  [9, [39170, 94660, 2, 3], [-0.28, -20.23], [-0.12, -16.15],
    [70.1017, [700, 700, 702, 700, 706, 702]]],
  [10, [39260, 94660, 2, 3], [-0.14, -20.36], [0.03, -16.28],
    [68.3593, [677, 675, 681, 683, 690, 687]]],
  [11, [39220, 94700, 2, 2], [-0.73, -20.57], [-0.57, -16.49],
    [68.6129, [686, 682, 689, 686]]],
  [12, [39170, 94700, 2, 2], [-0.58, -20.62], [-0.42, -16.54],
    [71.1153, [711, 708, 712, 706]]],
  [13, [-16420, -8380, 3, 2], [-.58, -19.79], [2.39, -16.99],
    [13.4189, [132, 135, 135, 131, 133, 133]]],
  [14, [-16430, -8410, 3, 2], [16.32, 1.64], [13.35, -1.16],
    [13.8379, [139, 139, 139, 138, 138, 138]]],
  [15, [-16470, -8450, 2, 2], [-14.24, 33.84], [-11.35, 30.96],
    [13.5136, [133, 137, 133, 137]]],
  // Cut across the lawn and follow the brick lane under all three
  // light strings. The terrain and paving may never separate by 3 cm.
  [13, [-16460, -8430, 9, 10], [-28.29, -23.92], [15.27, -33.7], [13.4189, ground.flat()]],
  [13, [-16460, -8430, 9, 10], [13.73, -37.9], [-17.13, -5.15], [13.4189, ground.flat()]],
  // The door route and the outside aisles on both sides of the tables.
  [13, [-16460, -8430, 9, 10], cafe([10, 0]), cafe([36.8, 0]), [13.4189, ground.flat()]],
  [13, [-16460, -8430, 9, 10], cafe([26, -22]), cafe([26, 18]), [13.4189, ground.flat()]],
  [13, [-16460, -8430, 9, 10], cafe([36.6, -19]), cafe([36.6, 17]), [13.4189, ground.flat()]],
];
for (const [i, box, a, b, ...profiles] of paths) {
  const id = all[i];
  for (const [height] of profiles)
    assert.ok(Math.abs(world.landmarkDemY[id] - height) < .035, id + ' ground on arrival');
  await checkApproach(id, box, a, b, profiles);
}
// Use one catalogue so the stream also evicts the entrances, lawn and
// shopping street when crossing to the other city.
await checkBlock(all[0], all, { close: 70000, standard: 22000, bytes: 3300000, trees: 0 });
console.log('[PASS] Ilsan and Ochang apartment numbers, 16 approaches, five plaza crossings and light maps');
