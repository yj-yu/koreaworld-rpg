// Test the walking surface that receives the 1 m samples. The 10 m source
// by itself can stay green even when the bank completely hides the lawn.
import assert from 'node:assert/strict';
import { decodeChunk } from '../../src/chunk-decode.js';
import { surface } from '../../scripts/lib/han-meter.mjs';
import { pathPoints } from '../../scripts/lib/nodeul-plan.mjs';

export function checkNodeul(tile, rawRoads) {
  const c = Math.cos(.4593), s = Math.sin(.4593);
  const h = (u, v) => surface(tile, -1761.5710671167 + u * c - v * s, 5365.43105 + u * s + v * c);
  const grass = h(0, 0) + .045;
  assert(Math.abs(grass - 8.738) < .01);
  // Samples between the stage edge and the stepped seating, including the
  // northern and southern ends of the curved lawn.
  for (const [v, left] of [[-5,-82],[0,-94],[5,-104],[10,-109],[15,-111],[20,-111.5],
    [25,-111.5],[30,-111],[35,-110],[40,-108],[45,-104],[50,-96],[55,-86],[58,-77]]) {
    for (let u = left; u <= -73; u += .5) {
      const gap = grass - h(u, v);
      assert(gap > .007 && gap < .08, 'Lawn clearance ' + [u, v, gap]);
    }
  }
  // The sunken garden is approached from below the upper walk. Test the
  // whole floor, including the bend of the wooden bench and the stair foot.
  const paving = h(0, 0) + .16;
  for (let u=-35.5; u<=-10.8; u+=.25) for (let v=25.3; v<=44.5; v+=.25) {
    const gap = paving - h(u, v);
    assert(gap>.03 && gap<.29, 'Court clearance ' + [u, v, gap]);
  }
  // The loops around the west terrace, the lower path by the bridge, and
  // the east path next to the stair landings. Test both sides of every turn.
  const areas = [
    [-1985, -1889, 5250, 5421], [-1878, -1800, 5275, 5412],
    [-1798, -1751, 5288, 5345], [-1590, -1468, 5325, 5465]
  ];
  const hits = areas.map(() => 0);
  const roads = rawRoads.map(buf => decodeChunk(buf, true));
  for (const { x, z, tx, tz } of pathPoints(roads, .25)) {
    const i = areas.findIndex(([l, r, a, b]) => x > l && x < r && z > a && z < b);
    if (i < 0) continue;
    hits[i]++;
    const center = surface(tile, x, z);
    assert(center > 3.55);
    for (const [u, v] of [[tx, tz], [-tx, -tz], [-tz, tx], [tz, -tx]]) {
      const rise = Math.abs(surface(tile, x + u, z + v) - center);
      assert(rise < .10, 'Nodeul path grade ' + [x, z, rise]);
    }
  }
  assert(hits.every(n => n > 350), 'Missing Nodeul path samples ' + hits);
}
