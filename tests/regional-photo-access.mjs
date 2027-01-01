import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PHOTO_MASKS } from '../public/journey/photo-tour-data.js';
import { nearestScenic } from '../public/journey/scenic-core.js';
import { REACH_M } from '../public/journey/tour-core.js';
import { ROUTES } from '../public/journey/tour-data.js';
import { groundAt, lcAt } from '../scripts/lib/korea-landcover.mjs';
import { walkPhotoRows } from '../public/journey/walk-photo-data.js';
import { checkAccess } from '../scripts/tour-access/index.mjs';

// The shipped tour rows, not an intermediate list of candidates, define the
// sites. Project them with the game origin independently of the road reader.
const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
assert.equal(PHOTO_MASKS.length, ROUTES.length);
const sites = [];
for (const [routeIndex, row] of ROUTES.entries()) {
  const mask = PHOTO_MASKS[routeIndex];
  const count = (row.length - 1) / 4;
  assert.ok(Number.isInteger(count) && count <= 31, row[0]);
  assert.ok(Number.isInteger(mask) && mask >= 0 && mask < 2 ** count, row[0] + ' invalid photo mask');
  for (let i = 0; i < count; i++) {
    if (!(mask & (1 << i))) continue;
    const offset = 1 + i * 4;
    const lat = row[offset] / 1e6, lon = row[offset + 1] / 1e6;
    sites.push({
      label: row[0] + ' / ' + row[offset + 3],
      lat, lon,
      x: (lon - origin.lon) * origin.kx,
      z: (origin.lat - lat) * origin.kz,
    });
  }
}
assert.ok(sites.length > 0, 'No tour photos selected for road access checks');

// checkAccess screens ordinary at-grade road segments and samples the gap
// to the subject for water, wetlands and unknown land cover. This verifies
// in-game proximity only, not a real-world entrance or line of sight.
let farthest = 0;
for (const site of sites) {
  const access = checkAccess(site.lat, site.lon);
  assert.ok(access.ok, site.label + ' ' + JSON.stringify(access));
  const distance = Math.hypot(site.x - access.px, site.z - access.pz);
  assert.ok(distance < REACH_M, site.label + ' outside tour reach: ' + distance);
  assert.equal(nearestScenic(sites, access.px, access.pz), site, site.label + ' not selected from road');
  farthest = Math.max(farthest, distance);
}
console.log(`Regional photo access: ${sites.length} sites, farthest road approach ${farthest.toFixed(1)} m`);

// Trails include roadless hiking locations. All photo destinations must
// be on dry terrain. For the two coastal approaches also verify the
// source offset and the complete, dry gap to a mapped road.
const coast = new Map();
for (const code of ['jn', 'jeju']) {
  const pack = JSON.parse(readFileSync(new URL('../public/data/walk-local/' + code + '.json', import.meta.url)));
  for (const [ref, [id, , , , lat, lon]] of pack.rows) {
    if (ref % 3 === 1 && ['1363603390000', '2333900490100'].includes(id)) coast.set('h' + id, [lat, lon]);
  }
}
assert.equal(coast.size, 2);
for (const [, id, name, , lat, lon] of walkPhotoRows()) {
  const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
  assert.ok([lcAt(x, z), ...groundAt(x, z)].every(c => ![10, 13, 255].includes(c)), name);
  if (!coast.has(id)) continue;
  const [a, b] = coast.get(id);
  assert.ok(Math.hypot((lon - b) * origin.kx, (lat - a) * origin.kz) <= 20, name);
  assert.ok(checkAccess(lat, lon).ok, name);
  coast.delete(id);
}
assert.equal(coast.size, 0);
