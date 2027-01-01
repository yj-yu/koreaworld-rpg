import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { PNG } from 'pngjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { checkApproach, checkBlock, withApproach } from './lib/landmark-block.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const read = path => JSON.parse(readFileSync('public/' + path + '.json'));
const catalog = read('data/landmarks-meta'), world = read('data/world-static');
const { origin } = read('chunks/manifest');
const toX = lon => (lon - origin.lon) * origin.kx, toZ = lat => (origin.lat - lat) * origin.kz;
const en = read('i18n/en');

const ids = ['jeju-dream-tower', 'jeju-lotte-city', 'jeju-maison-glad'];
const patch = JSON.parse(readFileSync('scripts/patches/honam-overrides.json'))[ids[0]].meta;
const sites = [
  // Ground plan centre, top, bytes, room rows, pixels per floor, distant wall groups.
  [-43813.43, 452813.32, 169, 460800, 30, 4, [6, 6, 13, 13]],
  [-43370, 452210, 89, 265000, 17, 5, [2, 9, 0]],
  [-43198, 452852, 47, 475000, 9, 9, [2, 10, 10, 0]],
];

for (const [i, id] of ids.entries()) {
  const [x, z, h, bytes, rows, pitch, walls] = sites[i];
  const matches = world.heroLandmarks.filter(e => e.id === id);
  assert.equal(matches.length, 1, id);
  const [hero] = matches;
  assert.equal(hero.h, h);
  assert.ok(Math.hypot(toX(hero.lon) - x, toZ(hero.lat) - z) < .08, id);
  assert.ok(en[hero.name] && en[hero.gu], id);
  const ex = heroLandmarkExclusion(hero, toX, toZ);
  for (const [j, [u, v]] of sites.entries()) assert.equal(inHeroLandmarkExclusion(ex, u, v), i === j, id);
  const m = catalog.meta.find(e => e.id === id);
  if (i) {
    assert.ok(hero.preserveRelief && hero.groundsByOutline, id);
  } else {
    assert.deepEqual(m.coll, patch.coll);
    assert.equal(m.coll.filter(c => c.h === 169).length, 2);
    assert.equal(m.coll.filter(c => c.h < 2).length, 3, 'fountains');
  }
  assert.equal(Math.max(...m.coll.map(c => c.h)), h);
  const far = catalog.farShapes[id];
  assert.deepEqual(catalog.skyline.walls[id], walls, id);
  assert.equal(walls.length, far.length);
  assert.equal(Math.max(...far.map(a => a[2] + a[5])), h, id);

  const file = readFileSync('public/' + m.glb), stats = inspectGlb(file);
  const { issues } = await validateBytes(file);
  assert.equal(issues.numWarnings + issues.numErrors, 0, id);
  assert.ok(Math.abs(stats.max[1] - h) < .05 && stats.min[1] <= -4, id);
  assert.equal(stats.drawCalls, 3);
  assert.ok(file.length <= bytes, id + ' ' + file.length);
  const json = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
  assert.equal(json.images.length, 2);
  const lit = json.materials.filter(mat => mat.emissiveTexture);
  assert.equal(lit.length, 2);
  assert.equal(lit[0].emissiveTexture.index, lit[1].emissiveTexture.index);
  const image = json.images[json.textures[lit[0].emissiveTexture.index].source];
  const view = json.bufferViews[image.bufferView];
  const start = 28 + file.readUInt32LE(12) + (view.byteOffset || 0);
  const { width, height, data } = PNG.sync.read(file.subarray(start, start + view.byteLength));
  assert.equal(width, i ? 128 : 256);
  assert.equal(height, width);
  const on = Array.from({ length: rows }, (_, f) => {
    const y = height - f * pitch - (i ? pitch - 1 : 4);
    let warm = 0;
    for (let x = 1; x < width; x += width / 64) if (data[4 * (width * y + x)] > 65) warm++;
    return warm;
  });
  assert.ok(on.every(n => n > 0), id + ' dark floor ' + on);
  assert.ok(on.slice(0, -2).every(n => n < 62), id + ' overlit ' + on);
  if (i === 1) assert.ok(on.at(-1) > 48, 'restaurant');
  if (!i) {
    // The media wall is a fixed pattern in unused space above the rooms.
    let rose = 0, aqua = 0;
    for (let k = 4 * width * 24; k < 4 * width * 136; k += 4) {
      if (data[k] > data[k + 2] + 45) rose++;
      if (data[k + 1] > data[k] + 45) aqua++;
    }
    assert.ok(rose > 500 && aqua > 500, [rose, aqua].join(', '));
  }
}

await checkBlock(ids[0], ids, { close: 27500, standard: 11500, bytes: 1290000, trees: 0 });

// The main pool is 30.8 m across. Its coping must stay face up after
// position packing, including the sections between the shortest edges.
let coping = 0;
for (const { vertices, indices, standardCount } of await readParts(ids[0])) {
  const rim = vertices.map(({ x, y, z }) => {
    const radius = Math.hypot(x + 40.5, z + 29.1);
    return Math.abs(y - 62.72) < .005 && radius > 13.81 && radius < 15.41;
  });
  for (let i = 0; i < standardCount; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    if (!rim[a] || !rim[b] || !rim[c]) continue;
    const p = vertices[a], q = vertices[b], r = vertices[c];
    const up = (q.z - p.z) * (r.x - p.x) - (r.z - p.z) * (q.x - p.x);
    assert.ok(up > 0, 'Dream Tower coping meets the water without a folded triangle');
    coping += up / 2;
  }
}
assert.ok(Math.abs(coping - Math.PI * 15.4 ** 2 * (1 - .898 ** 2)) < 1.5, 'Dream Tower coping area');

// Small patches of the base and road-aware height grids in decimetres.
// The two profiles share a row when their heights agree.
const paths = [
  [0,[-43840,452730,4,10],[-19,-79],[-19,-59.16],[[57.134,[586,588,592,591,573,573,579,581,565,566,572,577,566,566,570,574,569,570,570,571,570,570,570,570,571,570,570,570,573,570,570,570,578,574,571,570,586,578,574,574]]]],
  [0,[-43840,452740,4,9],[-23.5,-71],[-23.5,-59.37],[[57.134,[573,573,579,581,565,566,572,577,566,566,570,574,569,570,570,571,570,570,570,570,571,570,570,570,573,570,570,570,578,574,571,570,586,578,574,574]]]],
  [0,[-43830,452740,3,9],[-14.6,-70],[-14.6,-59.15],[[57.134,[573,579,581,566,572,577,566,570,574,570,570,571,570,570,570,570,570,570,570,570,570,574,571,570,578,574,574]]]],
  [0,[-43860,452740,6,9],[-40.65,-67.38],[-40.65,-59.95],[[57.134,[598,581,573,573,579,581,591,574,565,566,572,577,586,572,566,566,570,574,583,572,569,570,570,571,582,572,570,570,570,570,588,575,571,570,570,570,597,581,573,570,570,570,605,588,578,574,571,570,612,596,586,578,574,574]]]],
  [0,[-43870,452730,7,10],[-49,-73.75],[-12,-74.18],[[57.134,[621,605,591,586,588,592,591,615,598,581,573,573,579,581,611,591,574,565,566,572,577,605,586,572,566,566,570,574,600,583,572,569,570,570,571,601,582,572,570,570,570,570,607,588,575,571,570,570,570,617,597,581,573,570,570,570,625,605,588,578,574,571,570,631,612,596,586,578,574,574]]]],
  [0,[-43830,452740,3,9],[-5.5,-66.52],[-6.6,-59.28],[[57.134,[573,579,581,566,572,577,566,570,574,570,570,571,570,570,570,570,570,570,570,570,570,574,571,570,578,574,574]]]],
  [0,[-43890,452750,9,8],[-70.3,-51.3],[-59.3,-55.5],[[57.134,[642,628,611,591,574,565,566,572,577,641,624,605,586,572,566,566,570,574,640,621,600,583,572,569,570,570,571,645,624,601,582,572,570,570,570,570,647,631,607,588,575,571,570,570,570,652,638,617,597,581,573,570,570,570,664,645,625,605,588,578,574,571,570,672,651,631,612,596,586,578,574,574]]]],
  [0,[-43820,452810,6,6],[29.3,45.1],[41.6,36.2],[[57.134,[571,570,570,571,577,583,574,574,574,575,580,585,580,584,586,586,588,591,591,593,596,598,598,600,608,606,608,611,611,612,635,631,627,625,624,626]]]],
  [0,[-43820,452810,5,8],[27.4,57],[29.3,45.1],[[57.134,[571,570,570,571,577,574,574,574,575,580,580,584,586,586,588,591,593,596,598,598,608,606,608,611,611,635,631,627,625,624,665,658,650,645,643,691,686,677,671,670]]]],
  [0,[-43820,452810,5,8],[16.6,63],[27.4,57],[[57.134,[571,570,570,571,577,574,574,574,575,580,580,584,586,586,588,591,593,596,598,598,608,606,608,611,611,635,631,627,625,624,665,658,650,645,643,691,686,677,671,670]]]],
  [0,[-43820,452810,4,8],[5.2,63],[16.6,63],[[57.134,[571,570,570,571,574,574,574,575,580,584,586,586,591,593,596,598,608,606,608,611,635,631,627,625,665,658,650,645,691,686,677,671]]]],
  [1,[-43380,452200,4,6],[-8.1,35],[-8.1,24.38],[[73.2001,[732,730,728,727,733,732,731,730,734,733,733,733,735,735,735,735,736,736,736,736,737,737,737,737]]]],
  [1,[-43380,452200,3,6],[-11.7,34.6],[-11.7,24.45],[[73.2001,[732,730,728,733,732,731,734,733,733,735,735,735,736,736,736,737,737,737]]]],
  [1,[-43400,452200,5,5],[-39,9.05],[-33.5,9.05],[[73.2001,[734,734,732,730,728,734,735,733,732,731,735,735,734,733,733,735,735,735,735,735,736,736,736,736,736]]]],
  [1,[-43390,452200,4,7],[-35,27],[-30.9,23.67],[[73.2001,[734,732,730,728,735,733,732,731,735,734,733,733,735,735,735,735,736,736,736,736,737,737,737,737,738,738,738,738]]]],
  [2,[-43200,452780,2,9],[4.8,-68],[4.8,-50.98],[[98.6216,[948,950,955,956,967,965,977,975,986,985,992,992,991,992,987,989,981,983]],[98.6216,[948,950,955,956,967,965,977,975,986,985,992,992,991,992,987,989,981,984]]]],
  [2,[-43200,452780,2,9],[0.94,-70],[0.94,-51.03],[[98.6216,[948,950,955,956,967,965,977,975,986,985,992,992,991,992,987,989,981,983]],[98.6216,[948,950,955,956,967,965,977,975,986,985,992,992,991,992,987,989,981,984]]]],
  [2,[-43200,452780,3,9],[8.68,-64],[8.68,-51.12],[[98.6216,[948,950,952,955,956,956,967,965,963,977,975,972,986,985,981,992,992,988,991,992,989,987,989,986,981,983,982]],[98.6216,[948,950,952,955,956,956,967,965,963,977,975,972,986,985,981,992,992,988,991,992,989,987,989,986,981,984,983]]]],
  [2,[-43200,452840,8,3],[64,-7.34],[58.34,-7.34],[[98.6216,[991,992,989,981,973,966,963,961,987,989,986,979,972,966,964,962,981,983,982,976,971,967,964,964]],[98.6216,[991,992,989,981,973,966,963,961,987,989,986,979,972,966,964,962,981,984,983,977,972,967,965,964]]]],
  [2,[-43250,452850,7,5],[-46.4,32.9],[-42.47,32.9],[[98.6216,[927,939,953,967,979,987,989,923,939,947,960,972,981,983,920,931,945,955,967,974,978,918,927,941,952,963,969,974,925,935,945,950,959,967,973]],[98.6216,[927,939,953,967,979,987,989,923,939,947,960,972,981,984,920,931,945,955,967,975,979,918,927,941,952,963,970,976,925,935,945,950,959,968,975]]]],
  [2,[-43200,452850,2,4],[2.7,24],[2.7,9.76],[[98.6216,[987,989,981,983,974,978,969,974]],[98.6216,[987,989,981,984,975,979,970,976]]]],
  [2,[-43200,452850,5,4],[28,23],[28,10.26],[[98.6216,[987,989,986,979,972,981,983,982,976,971,974,978,978,975,973,969,974,976,975,975]],[98.6216,[987,989,986,979,972,981,984,983,977,972,975,979,980,977,974,970,976,978,976,976]]]],
];
for (const [i, box, from, to, profiles] of paths) await checkApproach(ids[i], box, from, to, profiles);
console.log('[PASS] Jeju City entrances and streets at 20 and 60 fps', paths.length);

// KR service loop and exit, with elevations in decimetres. The base
// and the street map give identical triangles on this patch.
const turns = [
  [[5.2,63],[16.6,63],[27.4,57],[29.3,45.1],[41.6,36.2],[51.1,37.6],[53.5,48.6],[51.6,62],[46.4,68.4],[36.9,68.4],[31.2,63.5],[27.4,57]],
  [[51.1,37.6],[55.8,31.7],[59.6,30.2],[65.1,29.5]],
];
const serviceGround = [
  571, 570, 570, 571, 577, 583, 592, 612, 636, 662,
  574, 574, 574, 575, 580, 585, 594, 610, 632, 658,
  580, 584, 586, 586, 588, 591, 599, 612, 631, 658,
  591, 593, 596, 598, 598, 600, 606, 617, 634, 658,
  608, 606, 608, 611, 611, 612, 616, 626, 642, 662,
  635, 631, 627, 625, 624, 626, 632, 643, 658, 673,
  665, 658, 650, 645, 643, 647, 654, 664, 674, 687,
  691, 686, 677, 671, 670, 672, 678, 685, 692, 701,
  715, 711, 706, 706, 702, 701, 703, 706, 709, 714,
  738, 735, 732, 727, 724, 725, 724, 724, 725, 729,
];
let probes = 0, clearance = Infinity;
await withApproach(ids[0], [-43820, 452810, 10, 10], road => {
  const { world: absolute, heightAt, coll, ray, e } = road;
  road.load(serviceGround, 57.134);
  for (const key of ['sedan_c', 'pickup_ev', 'truck_1t']) {
    // The centre and two offset circles in public/app-ext/fleet.js.
    const [, , length, width, height] = world.fleetSpecs.find(v => v[0] === key);
    const radius = width / 2 + .04, reach = length / 2 - radius;
    for (const line of turns) for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z;
      const len = Math.hypot(dx, dz), steps = Math.ceil(len / 1.4);
      for (let j = 0; j <= steps; j++) {
        const a = x + dx * j / steps, c = z + dz * j / steps;
        const y = heightAt(...absolute(a, c));
        for (const f of [0, -reach, reach]) {
          const u = a + f * dx / len, v = c + f * dz / len;
          const [px, pz] = absolute(u, v);
          assert.ok(!coll.push({ x: px, z: pz }, radius, y + .6), key + ' at ' + [u, v]);
          // Check the underside of the overhang as well as the collider.
          if (key === 'truck_1t') {
            for (const side of [0, -width / 2, width / 2]) {
              const space = ray(u + side * dz / len, y - e.y + .27, v - side * dx / len, 0, 1, 0);
              clearance = Math.min(clearance, space + .27 - height);
            }
          }
          probes++;
        }
      }
    }
  }
  assert.ok(Number.isFinite(clearance) && clearance > .4, 'Truck clearance ' + clearance);
});
console.log('[PASS] Nohyeong service loop', { probes, clearance });
