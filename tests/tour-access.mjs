import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTourCore, REACH_M } from '../public/journey/tour-core.js';
import { REGIONAL_ROUTED, REGIONAL_UNDERPASS, REGIONAL_VIADUCT, RFLAG_BRIDGE, RFLAG_ONEWAY } from '../src/chunk-decode.js';
import { assessApproach, checkAccess } from '../scripts/tour-access/index.mjs';
import { tourCatalog } from '../public/journey/tour-catalog.js';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { approaches, nearbyRoads } from '../scripts/tour-access/roads.mjs';
import { walkObstruction } from '../scripts/tour-access/walk.mjs';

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

// Existing tours predate the stricter road screen used for new stops.
// Replay short polylines in game metres, from a surveyed road into the
// arrival circle. No path search or runtime data is needed by the client.
const walks = [
  ['동두천 소요산', [9517.8, -42046.9], [9677, -41372]],
  ['여주 신륵사 다층석탑', [60169.3, 29748.9], [60241, 29791]],
  ['창녕 교동과 송현동 고분군', [134758.5, 224077.3], [134819, 224105]],
  ['창녕 화왕산', [136101.6, 224453], [136109, 224460], [137080, 224110]],
  ['창녕 화왕산성', [138321.9, 224771.6], [137481, 224295]],
  ['경주 불국사', [207472.1, 196853.4], [207648, 197022]],
  ['고령 주산성', [112986.8, 203659.5], [112973, 203485]],
  ['광주 국립아시아문화전당', [-5211, 268425], [-5177, 268439]],
  ['대전 엑스포과학공원', [35831.6, 132098.6], [35939, 132043]],
  ['무안 용월리 백로와 왜가리 번식지', [-43394.4, 283409.9], [-43367, 283434]],
  ['장성 황룡 전적', [-19542.1, 251861.4], [-19571, 251885]],
  ['화순오성산성', [2839.1, 278695], [2979, 278863]],
];
// A tempting shortcut from the east crosses the Gwangju ACC wall.
assert.equal(walkObstruction([[-4948.2, 268474], [-4982, 268475]])?.cause, 'wall');
const catalog = tourCatalog([], (lat, lon) => xz(lon, lat));
for (const [name, anchor, ...steps] of walks) {
  const route = catalog.find(t => t.hasStop(name));
  assert.ok(route, name);
  // Anchors are rounded to 10 cm. Start on the actual segment, even where
  // the road nearest to the stop is on the wrong side of a landmark wall.
  const [x, z] = anchor;
  const start = approaches(x, z, 1, nearbyRoads(x, z, 1)).next().value;
  assert.ok(start, name + ' missing at-grade approach');
  const path = [[start.px, start.pz], ...steps];
  const obstruction = walkObstruction(path);
  assert.equal(obstruction, null, name + ' ' + JSON.stringify(obstruction));
  const game = createTourCore(catalog, {});
  game.start(route.id);
  assert.equal(game.step(...path[0]), null, name);
  assert.equal(game.step(...path.at(-1))?.stop.name, name);
}
console.log('Tour access checks passed');
