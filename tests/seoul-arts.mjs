// The separate venues retain the road clearances, public entrance and separate
// walking levels. The former building slot now belongs to a different site.
import assert from 'node:assert/strict';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { pointInPoly, sampleTri } from '../src/streamer.js';
import { landmarkBlock, loadLandmarks, tile } from './helpers/landmark-block.mjs';

const { buildings, coll, walls, world } = await landmarkBlock(6, 19);
const roof = (x, z) => coll.roofAt(x, z, Infinity);
const inCentre = p => pointInPoly(3154, 9677, p.pts);
assert.ok(!buildings.some(inCentre));
assert.ok(!walls.some(inCentre));
assert.equal(roof(3154, 9677), -Infinity);

const ids = ['seoul-arts-center', 'seoul-arts-opera', 'hangaram-design-museum', 'hangaram-art-museum'];
const t = decodeTerrainTile(tile('height_3_9'), true);
const ground = (x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
const { lm, models } = await loadLandmarks(coll, m => ids.includes(m.id), ground);
assert.equal(models.meta.length, ids.length);
try {
  const [west, opera, design, gallery] = ids.map(id => lm.get(id));
  assert.ok(Math.abs(Math.hypot(opera.x - west.x, opera.z - west.z) - 179) < .1);
  for (const [hall, name, x, z, height, farTop] of [
    [west, '예술의전당 음악당, 서울서예박물관', 2987.012, 9741.965, 32.12, 108.58],
    [opera, '예술의전당 오페라하우스', 3153.959, 9677.328, 44.41, 117.97]
  ]) {
    assert.equal(hall.name, name);
    assert.ok(Math.hypot(hall.x - x, hall.z - z) < .01);
    assert.ok(Math.abs(hall.y - world.landmarkDemY[hall.id]) < .01);
    assert.equal(hall.h, height);
    assert.ok(hall.approxDims && hall.approxFacade && hall.farMesh);
    const g = hall.farMesh.geometry;
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.max.y + hall.farMesh.position.y - farTop) < .02);
  }
  const base = coll.extra.find(o => o.pts.length === 104 && inCentre(o));
  assert.ok(base && Math.abs(base.top - 87.46) < .01);
  // The stacked lanterns in Music Square throw shadows and block walking.
  for (const [u, v] of [[76, 19], [96, 19], [116, 19], [133, 19], [112, -10]]) {
    const x = west.x + u * Math.cos(.34) + v * Math.sin(.34);
    const z = west.z + v * Math.cos(.34) - u * Math.sin(.34);
    assert.ok(coll.push({ x: x + .23, z }, .4, ground(x, z) + .35), 'lamp ' + u);
    assert.ok(!coll.push({ x: x + 1.2, z }, .4, ground(x, z) + .35), 'lamp clearance ' + u);
  }
  for (const [x, z, h] of [[3154, 9677, 117.97], [3106, 9679, 101.85], [3202, 9730, 89.15]]) {
    assert.ok(pointInPoly(x, z, base.pts) && Math.abs(roof(x, z) - h) < .02);
  }
  // Walk through the middle of the long granite stair next to the
  // pedestrian path. Tread heights follow the terrain across the flight.
  const [plaza] = west.plat.filter(p => p.d != null);
  const [left, right, far] = plaza.pts;
  const at = u => [0, 1].map(i => (left[i] + right[i]) * .5 + u * (far[i] - right[i]));
  let prev;
  for (let i = 0; i < 44; i++) {
    const [u, v] = at((i + .5) / 44);
    const x = west.x + u, z = west.z + v;
    const h = lm.platformAt(x, z);
    const [a, b] = at((i + 1) / 44);
    const step = ground(west.x + a, west.z + b) + .048;
    assert.ok(Math.abs(h - step) < .04, 'granite tread ' + i);
    assert.ok(!coll.push({ x, z }, .42, h + .35), 'open stair ' + i);
    if (prev != null) assert.ok(h > prev && h - prev < .17);
    prev = h;
  }
  for (const [hall, lengths] of [[west, [10, 5, 5, 7, 6, 5, 8, 8, 8, 9, 9, 7]], [opera, [3, 3, 3]]]) {
    const runs = hall.plat.filter(p => p.slope);
    assert.equal(runs.length, lengths.length);
    runs.forEach(({ pts: [a, b, c], slope }, i) => {
      const n = lengths[i];
      for (let j = 0; j < n; j++) {
        const [u, v] = [0, 1].map(k => (a[k]+b[k]) * .5 + (j+.5)/n * (c[k]-b[k]));
        const h = lm.platformAt(hall.x + u, hall.z + v);
        const expected = hall.y + slope[0] + (n-j-1) * slope[5];
        assert.ok(Math.abs(h - expected) < .001, hall.name + ' stair ' + [i, j, h, expected].join(', '));
      }
    });
  }
  // The street-level foyer has a continuous granite approach. The outer
  // edge meets the sidewalk in two low courses over the terrain triangles.
  const entry = (u, d) => [
    opera.x + u * Math.cos(.34) - (111.53+d) * Math.sin(.34),
    opera.z - u * Math.sin(.34) - (111.53+d) * Math.cos(.34)
  ];
  for (const u of [-7, -3, 0, 3, 7]) {
    let last;
    for (let i = 0; i <= 80; i++) {
      const d = 17 - i * .2;
      const [x, z] = entry(u, d);
      const y = ground(x, z), p = lm.platformAt(x, z);
      if (d < 11.9) assert.ok(Math.abs(p-y-.182) < .001, 'granite at ' + [u,d]);
      const h = Math.max(y, p, coll.roadAt(x, z));
      // The lower 9 cm granite course is a real step, and the updated height
      // tile adds the surrounding grade. Keep the approach below a standard
      // stair riser while allowing that measured grade at its two course lips.
      if (last != null) assert.ok(Math.abs(h-last) < .15, 'street approach ' + [u,d,h,last]);
      assert.ok(!coll.push({ x, z }, .4, h + .35), 'unobstructed doors ' + [u,d]);
      last = h;
    }
    const [thresholdX, thresholdZ] = entry(u, 1);
    assert.ok(Math.abs(last - (ground(thresholdX, thresholdZ) + .182)) < .12, 'threshold ' + [u,last]);
    const [x, z] = entry(u, .5);
    assert.ok(coll.push({ x, z }, .4, last + .35), 'closed glass door');
  }
  // The galleries keep independent landmark collision and approach surfaces.
  for (const [site, height] of [
    [design, 80.94], [gallery, 79.17]
  ]) {
    assert.ok(Math.abs(site.y + site.h - height) < .01);
    assert.ok(site.approxDims && site.approxFacade && site.farMesh);
    assert.ok(Number.isFinite(roof(site.x, site.z)) && roof(site.x, site.z) > ground(site.x, site.z));
    assert.ok(coll.push({ x: site.x, z: site.z }, .55, ground(site.x, site.z)+.35));

    // Keep the glass entrance flush with its lit paving and both paths
    // between the canopy piers open. The slab follows the terrain mesh.
    const [{ pts: [a, right, , c], d }] = site.plat.filter(p => p.d != null);
    assert.equal(d, .091);
    for (const dx of [-4.5, -1.5, 0, 1.5, 4.5]) {
      let last;
      for (let i = 40; i >= 0; i--) {
        const distance = .55 + i * .15;
        const [x, z] = a.map((v, j) => (j ? site.z : site.x) + v +
          (right[j] - v) * (.5 + dx / 15.44) + (c[j] - v) * (distance - .012) / 5.008);
        const y = ground(x, z), h = Math.max(y, lm.platformAt(x, z), coll.roadAt(x, z));
        if (distance < 5) assert.ok(Math.abs(h - y - d) < .001, 'door mat ' + [site.id, x, z]);
        if (last != null) assert.ok(Math.abs(h - last) < .14, 'threshold at ' + [x, z]);
        assert.ok(!coll.push({ x, z }, .4, h + .35), 'entrance passage at ' + [x, z]);
        last = h;
      }
    }
  }

} finally {
  lm.dispose();
}
assert.equal(coll.extra.length, 0);
console.log('Seoul Arts Center: separate halls, plaza, lamps and roof silhouettes');
