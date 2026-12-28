import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTourCore, REACH_M } from '../public/journey/tour-core.js';
import { REGIONAL_ROUTED, REGIONAL_UNDERPASS, REGIONAL_VIADUCT, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-decode.js';
import { assessApproach, checkAccess } from '../scripts/tour-access/index.mjs';

const road = (x, c = 3, fl = 0) => ({ pts: [x, -200, x, 200], c, fl });
const screen = (roads, terrain = () => 0) => assessApproach(0, 0, roads, terrain);
for (const coord of [[NaN, 127], [37, Infinity], ['37', 127], [127, 37], [0, 0]]) {
  assert.equal(checkAccess(...coord).reason, 'coordinates');
}

// A long segment can intersect the visit circle with both ends outside.
// Arrival uses a strict radius, including on a shared chunk boundary.
assert.equal(screen([road(REACH_M)]).ok, false);
assert.equal(screen([road(-REACH_M + 0.1)]).ok, true);
assert.equal(screen([road(0)]).distanceM, 0);
assert.equal(screen([{ pts: [5, 5, 5, 5], c: 4, fl: 0 }]).ok, false);
assert.equal(screen([{ pts: [1, 125, 1, 140], c: 4, fl: 0 }]).ok, false);
assert.equal(screen([{ pts: [300, 3, 4, 3, 4, 20], c: 4, fl: 0 }]).distanceM, 5);

for (const flag of [RFLAG_BRIDGE, REGIONAL_VIADUCT, REGIONAL_UNDERPASS, REGIONAL_ROUTED]) {
  assert.equal(screen([road(5, 3, flag | RFLAG_ONEWAY)]).reason, 'no-road');
}
for (const c of [0, 1, 6]) assert.equal(screen([road(1, c)]).ok, false);
assert.equal(screen([road(72), road(7, 4, RFLAG_ONEWAY), road(30)]).distanceM, 7);

for (const code of [10, 13, 255]) {
  assert.equal(screen([road(30)], () => code).reason, 'terrain');
  assert.equal(screen([road(30)], x => x === 30 ? code : 0).ok, false);
  const river = x => x >= 15 && x <= 25 ? code : 0;
  assert.equal(screen([road(40)], river).reason, 'wet-or-unknown-gap');
  assert.equal(screen([road(40), road(-60)], river).distanceM, 60);
}

// Sample a mainland site and an island port, then feed actual road
// projections into the same arrival logic used by gameplay.
const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const sites = [[37.19514, 128.45493], [37.4832, 130.9094], [35.3212, 126.9882]];
const stops = sites.map(([lat, lon], i) => ({
  name: String(i),
  x: (lon - origin.lon) * origin.kx,
  z: (origin.lat - lat) * origin.kz,
}));
const tour = createTourCore([{ id: 'trial', stops }], {});
tour.start('trial');
for (const [i, site] of sites.entries()) {
  const access = checkAccess(...site);
  assert.ok(access.ok, JSON.stringify(access));
  assert.equal(tour.step(access.px, access.pz).i, i);
}
assert.equal(tour.active, null);
assert.equal(checkAccess(37.3635, 131.3851).ok, false);
console.log('Tour access checks passed');
