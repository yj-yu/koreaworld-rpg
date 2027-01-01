import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { readSurfaces } from './lib/packed-surfaces.mjs';
import { checkApproach, checkBlock, withApproach } from './lib/landmark-block.mjs';

const ids = ['yeosu-ungcheon-rise-a', 'yeosu-ungcheon-rise-b', 'yeosu-ungcheon-101', 'yeosu-ungcheon-102'];
const read = path => JSON.parse(readFileSync('public/' + path + '.json'));
const catalog = read('data/landmarks-meta'), world = read('data/world-static');
const { origin } = read('chunks/manifest'), en = read('i18n/en');
const toX = lon => (lon - origin.lon) * origin.kx, toZ = lat => (origin.lat - lat) * origin.kz;

// Building numbers are independent of the duplicate labels in the tile.
const locations = [
  [103, 61559, 313001, 135.4, 14],
  [104, 61537, 313066, 133, 13],
  [101, 61475, 313049, 125.5, 14],
  [102, 61500, 312979, 125.7, 13],
];
for (const [i, [number, x, z, h, size]] of locations.entries()) {
  const id = ids[i], matches = world.heroLandmarks.filter(e => e.id === id);
  assert.equal(matches.length, 1, id);
  const [hero] = matches, entry = catalog.meta.find(m => m.id === id);
  assert.equal(hero.name, '웅천자이 더스위트 ' + number + '동');
  assert.equal(en[hero.name], 'Ungcheon Xi The Suite ' + number);
  assert.equal(hero.h, h);
  assert.equal(!!hero.preserveRelief, i >= 2);
  assert.ok(hero.groundsByOutline && entry.approxDims && entry.approxFacade);
  assert.ok(Math.hypot(toX(hero.lon) - x, toZ(hero.lat) - z) < .01, id);
  const ex = heroLandmarkExclusion(hero, toX, toZ);
  for (const [j, [, u, v]] of locations.entries()) assert.equal(inHeroLandmarkExclusion(ex, u, v), i === j);
  assert.equal(entry.coll[0].pts.length, size);
  assert.equal(entry.coll[0].h, h - 10);
  assert.ok(entry.coll.every(p => p.pts.every(q => Math.hypot(...q) < entry.r)));
  if (number === 101) assert.equal(entry.coll[1].h, 9.48, 'south arcade');
  if (number === 102) assert.equal(entry.coll[1].low, 10.26, 'space for the service bend');
  const far = catalog.farShapes[id];
  assert.deepEqual(catalog.skyline.walls[id], [2, 10, 0]);
  assert.equal(far.length, 3);
  assert.equal(far.at(-1)[2] + far.at(-1)[8], h);
  const glb = readFileSync('public/' + entry.glb);
  const stats = inspectGlb(glb), { issues } = await validateBytes(glb);
  assert.equal(issues.numErrors + issues.numWarnings, 0, id);
  assert.ok(Math.abs(stats.max[1] - h) < .036 && stats.min[1] <= -7, id);
  assert.ok(stats.drawCalls === 3 && stats.tris <= 5000 && glb.length <= 250000, id);
  assert.deepEqual(stats.textures.map(t => [t.w, t.h]), [[256, 256], [128, 256]]);
}

// The 36th floor lounge of 101 is recessed behind the two sea balconies.
// A level ray above the railing should reach the sliding doors. Just below
// the terrace it should hit a normal apartment facade much earlier.
const glass = await readSurfaces(ids[2]);
for (const [[x, z], [u, v]] of [
  [[-1.5, 24.44], [-10.47, 20.03]],
  [[-10.47, 20.03], [-17.42, 13.31]],
]) {
  const len = Math.hypot(u - x, v - z), dx = (z - v) / len, dz = (u - x) / len;
  const sx = x + .28 * (u - x) - 3 * dx, sz = z + .28 * (v - z) - 3 * dz;
  for (const far of [false, true]) {
    const doors = glass(sx, 113.92, sz, dx, 0, dz, far);
    const room = glass(sx, 110.72, sz, dx, 0, dz, far);
    assert.ok(Math.abs(doors - 5.49) < .02, 'sky lounge ' + doors);
    assert.ok(room > 1.87 && room < 3.1, 'apartment ' + room);
  }
}

// Road-aware and base terrain, in decimetres. Sample the centre of each
// doorway and the approaches on either side. Walk both sides of the link.
const paths = [
  [0,[61540,313010,3,2],[-14.96,13.67],[-8.6,12.7],[[2.8578,[26,26,37,26,29,41]]]],
  [0,[61540,313010,3,2],[-15.33,11.3],[-8.96,10.32],[[2.8578,[26,26,37,26,29,41]]]],
  [0,[61540,313010,3,2],[-14.6,16.04],[-8.24,15.07],[[2.8578,[26,26,37,26,29,41]]]],
  [1,[61530,313040,2,3],[-2.1,-20.9],[-0.45,-14.68],[[2.6,[26,26,26,26,26,28]],[2.6955,[29,26,29,26,29,28]]]],
  [1,[61530,313040,2,3],[0.22,-21.52],[1.87,-15.3],[[2.6,[26,26,26,26,26,28]],[2.6955,[29,26,29,26,29,28]]]],
  [1,[61530,313040,2,3],[-4.42,-20.28],[-2.77,-14.06],[[2.6,[26,26,26,26,26,28]],[2.6955,[29,26,29,26,29,28]]]],
  [2,[61480,313030,2,3],[12.6,-14.63],[8.99,-9.3],[[2.6,[26,26,26,26,26,26]],[3.9,[39,39,39,39,39,39]]]],
  [2,[61480,313030,2,3],[14.58,-13.28],[10.98,-7.95],[[2.6,[26,26,26,26,26,26]],[3.9,[39,39,39,39,39,39]]]],
  [2,[61480,313030,2,3],[10.61,-15.97],[7,-10.64],[[2.6,[26,26,26,26,26,26]],[3.9,[39,39,39,39,39,39]]]],
  [3,[61510,312980,2,3],[14.5,14.75],[15.28,8.35],[[2.6,[26,26,26,26,26,26]],[3.3026,[34,31,35,32,35,32]]]],
  [3,[61510,312980,2,3],[12.12,14.45],[12.9,8.06],[[2.6,[26,26,26,26,26,26]],[3.3026,[34,31,35,32,35,32]]]],
  [3,[61510,312980,2,3],[16.88,15.04],[17.67,8.64],[[2.6,[26,26,26,26,26,26]],[3.3026,[34,31,35,32,35,32]]]],
  [2,[61480,313040,4,4],[26,15.82],[26,10.83],[[2.6,[26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]],[3.9,[39,39,39,36,39,39,39,36,39,39,39,36,36,39,39,36]]]],
  [2,[61480,313040,4,4],[32,18],[32,12.41],[[2.6,[26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]],[3.9,[39,39,39,36,39,39,39,36,39,39,39,36,36,39,39,36]]]],
  [2,[61480,313040,5,5],[37,22],[37,13.42],[[2.6,[26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]],[3.9,[39,39,39,36,32,39,39,39,36,32,39,39,39,36,32,36,39,39,36,32,36,39,39,36,32]]]],
  [2,[61480,313040,4,2],[31,-6],[31,0.14],[[2.6,[26,26,26,26,26,26,26,26]],[3.9,[39,39,39,36,39,39,39,36]]]],
  [2,[61480,313040,5,5],[21,19],[43,24],[[2.6,[26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]],[3.9,[39,39,39,36,32,39,39,39,36,32,39,39,39,36,32,36,39,39,36,32,36,39,39,36,32]]]],
  [3,[61490,312980,4,4],[-7.6,20.8],[3,23.43],[[2.6,[26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]],[3.3026,[39,35,34,31,39,39,35,32,39,39,35,32,39,39,36,32]]]],
  [3,[61500,312980,4,4],[3,23.43],[21.5,27.95],[[2.6,[26,26,26,26,26,26,26,26,26,26,26,26,26,26,26,26]],[3.3026,[35,34,31,28,39,35,32,29,39,35,32,29,39,36,32,29]]]],
];
for (const [index, window, from, to, profiles] of paths) {
  await checkApproach(ids[index], window, from, to, profiles);
}

// The KR service lane is 5.2 m wide. The original west tower corner
// extended to z = 19.9 m. Check the road width at the bend and look
// up under the original tip, through both index ranges.
const [, region, , , profiles] = paths.at(-2);
await withApproach(ids[3], region, lane => {
  const { coll, e, ray, heightAt, world: absolute } = lane;
  for (const [base, samples] of profiles) {
    lane.load(samples, base);
    const bend = [[-2.6, 21], [-2.3, 19.69], [0, 20.31], [2.7, 21], [8, 22.38]];
    for (let i = 1; i < bend.length; i++) for (let j = 0; j <= 10; j++) {
      const [a, b] = bend[i - 1], [c, d] = bend[i];
      const [x, z] = absolute(a + (c - a) * j / 10, b + (d - b) * j / 10);
      assert.ok(!coll.push({ x, z }, 2.6, heightAt(x, z) + .5), 'service road');
    }
    for (const standard of [false, true]) {
      const under = ray(-1.89, 1, 19, 0, 1, 0, standard);
      assert.ok(Math.abs(under + 1 - 10.26) < .02, 'missing soffit over the lane ' + under);
    }
    assert.ok(Math.abs(e.y - base) < .001);
  }
});
await checkBlock(ids[0], ids, { close: 18500, standard: 5600, bytes: 870000, trees: 0 });
console.log('[PASS] Ungcheon entrances, gallery and lane across 35 ground profiles');
