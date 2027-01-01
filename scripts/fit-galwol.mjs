// Restore the one-way underpass (OSM 531773875, 531773877, 531773876).
// West exit checked against NGII A2 A223AC636199 and A223AC636200.
// The centre is estimated where the track deck hides the pavement.
// Namyeong Station centre lines B2238C648326, B2238C648328,
// plus the Cheongpa-ro junction of A223AC636023 and A223AC636027.
// NGII, V-World WFS 2.0, KOGL Type 1, data-hdmap.
// Rebuild the dash phases with scripts/build-road-paint.mjs --write.
import assert from 'node:assert/strict';
import { editSeoulRoads } from './lib/edit-seoul-roads.mjs';
import { clearLandmarkTrees } from './lib/landmark-tree-clear.mjs';
import { sections } from '../public/props-ext/galwol.js';

const seoul = editSeoulRoads();

const at = (p, x, z) => Math.abs(p[0] - x) < .05 && Math.abs(p[1] - z) < .05;
function replace(rows, before, after) {
  const targets = rows.filter(a => at(a.pts, ...before) || at(a.pts, ...after));
  assert.equal(targets.length, 1);
  const [t] = targets, p = Array.from(t.pts, v => Math.round(v * 10) / 10);
  if (p.length === after.length && p.every((q, i) => q === after[i])) return;
  assert.deepEqual(p, before);
  t.pts = Float32Array.from(after);
}

function fit(tz, change) {
  const tile = seoul.tile(-2, tz);
  const points = () => [...tile.roads, ...tile.buildings].reduce((n, way) => n + way.pts.length, 0);
  const count = points();
  change(tile);
  assert.equal(points(), count, 'preserve manifest size');
}

fit(4, tile => {
  const ways = tile.roads.filter(r => r.c === 4 && r.flags === 2 && Math.abs(r.w - 5.8) < .01);
  replace(ways, [-521.9,2457.3, -576.2,2471.3], [-521.9,2457.3, -580.7,2470.4]);
  replace(ways, [-580.7,2472.4, -613.8,2477.8], [-580.7,2470.4, -624.7,2474.6, -631.7,2475.9, -636.6,2477.7]);

  // A small projection into the western ballast leaves only 1.3 m to
  // the track axis. Recess just that corner behind the wall (estimated).
  const shop = [-617.5,2451.6, -615.5,2466.2, -613.4,2466.2, -613.4,2468.7, -618.4,2469.1, -620.2,2451.7];
  replace(tile.buildings, shop, [-617.5,2451.6, -615.2,2468.8, -618.4,2469.1, -620.2,2451.7]);
});

fit(5, tile => {
  const street = tile.roads.filter(r => r.c === 2 && r.flags === 0);
  // Join the adjacent tile, local driveway, railway span and junction.
  replace(street, [-500,2723, -547,2732.5, -554.5,2734.3, -561.6,2736.4, -580.1,2742.8, -582.4,2743.5],
    [-500,2723, -545.5,2732.6, -561.6,2735.2, -571,2738.3, -580.1,2740.8, -582.4,2741.3]);
  replace(street, [-582.4,2743.5, -626.4,2756.7, -633.9,2757.6],
    [-582.4,2741.3, -619.7,2749.2, -634.1,2759.4]);
});

// These are local roads, absent from mapRoads. Preserve every
// building index and refresh the ARCH signatures of the two tiles.
const write = process.argv.includes('--write');
seoul.save(write);

// The street-tree survey is a species grid. A tree beside the opening
// can make its entire 50 m cell, including the tunnel, eligible for planting.
// Cover just the three roofs in the existing tree placement index.
const cells = [];
for (const [i, [a, l, r, skew, gap]] of sections.entries()) {
  if (!gap) continue;
  const [b, l1, r1] = sections[i + 1];
  const left = Math.min(l, l1), right = Math.max(r, r1);
  const nx = Math.ceil((right - left) / 13), nz = Math.ceil((b - a) / 13);
  const dx = (right - left) / nx, dz = (b - a) / nz;
  const radius = Math.ceil(Math.hypot(dx, dz + skew * dx) / 2 + 1.5);
  for (let j = 0; j < nx; j++) for (let k = 0; k < nz; k++) {
    const x = left + dx * (j + .5), z = a + dz * (k + .5) - (x + 600) * skew;
    cells.push([x, z, radius, [gap, j, k].join('-')]);
  }
}
if (write) clearLandmarkTrees({ name: '갈월동 철도 하부', x: 0, z: 0, ry: 0 }, cells);
