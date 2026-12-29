// Full candidate audit. Flat support isolates model registration from the
// live building/road exclusions; the count is not a claim of visibility.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { decodeTile, TILE } from '../../public/grounds/format.js';
import { KINDS, decodeThing } from '../../public/grounds/points/format.js';
import { build } from '../../public/grounds/points/theme.js';
import { sculpt } from '../../public/nature/kit.js';
import { publishSite, unpublishSite } from '../../public/nature/index.js';
import { openings } from '../../public/interact/bins.js';
import { boundaryTowns } from '../../scripts/lib/country/town-boundaries.mjs';

const data = new URL('../../public/data/grounds/', import.meta.url);
const label = boundaryTowns();
const provinces = new Set(), districts = new Set(), towns = new Set(), rural = new Set();
const env = { H: () => 0, free: () => true, nature: {}, shown: new Set() };
globalThis.__game = { scene: { userData: { nature: env.nature } } };
let count = 0, slots = 0, outside = 0;
const models = [0, 0, 0, 0];
for (const file of readdirSync(data)) {
  const tiles = /^points_(-?\d+)_(-?\d+)\.bin$/.exec(file);
  if (!tiles) continue;
  for (const row of decodeTile(readFileSync(new URL(file, data)))) {
    if (KINDS[row[2]] !== 'bin') continue;
    const x = TILE * Number(tiles[1]) + row[0] / 10;
    const z = TILE * Number(tiles[2]) + row[1] / 10;
    const site = decodeThing(row, x, z);
    const area = label(x, z);
    if (area) {
      const [province, district] = area.split('|');
      assert.notEqual(province, '서울');
      provinces.add(province);
      districts.add(province + '|' + district);
      towns.add(area);
      if (/[읍면]$/.test(area)) {
        rural.add(area);
        outside++;
      }
    }
    count++;
    models[site.look & 3]++;
    const out = { near: sculpt(), far: sculpt(), coll: [] };
    for (const _ of build(site, env, out)) {}
    const key = 'points:' + site.k;
    const near = out.near.done(x, z);
    publishSite(env, key, out);
    for (const show of env.shown) show(new Map([[key, { near }]]), new Map([[key + '+', near]]));
    const found = openings(() => null, x, z, 1);
    assert.equal(found.length, site.look & 1 ? 2 : 1, site.k);
    for (const b of found) {
      const dx = b.x - x, dz = b.z - z;
      assert.ok(Math.abs(dx * b.fz - dz * b.fx) < site.wide / 2);
      assert.ok(Math.abs(dx * b.fx + dz * b.fz) <= site.deep / 2 + .01);
      assert.ok(b.y > 0 && b.y < out.coll[0].top + .005);
      slots++;
    }
    unpublishSite(env, key);
    assert.equal(env.shown.size, 0);
    assert.ok(found.every(b => b.hidden));
  }
}
assert.ok(count > 1000 && provinces.size === 16 && rural.size >= 60);
console.log({ count, models, slots, provinces: provinces.size, districts: districts.size, towns: towns.size, rural: rural.size, ruralBins: outside });
