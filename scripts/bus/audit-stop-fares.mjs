// node scripts/bus/audit-stop-fares.mjs
// Compare normal daytime adult boarding prices at named municipal stop
// coordinates. No transfers, coach fares, route-specific or age discounts.
// The reference is the game's fare table applied to the SGIS polygon, not
// evidence of actual transactions or a claim about current operator fares.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { flatBusAt, sggOf } from '../../public/lib/age-fare.js';
import { REGIONS, transitAt } from '../../public/lib/kr-life-economy.js';
import { REGIONS as operators } from '../../public/app-ext/regional/access/local-cells.js';
import { SEOUL_ORIGIN as O } from '../../src/districts.js';

const json = name => JSON.parse(readFileSync(new URL('../../public/' + name + '.json', import.meta.url)));
const at = boundaryTowns(), atlas = json('data/korea-atlas').regions;
const units = json('data/gov/korea-gov').units, J = json('data/city-interact');
const day = Date.UTC(2026, 11, 28, 3); // noon KST, fixed to compare dated subsidies
const eco = Object.fromEntries(Object.values(REGIONS)
  .filter(r => !r.transit?.distSub && r.id !== 'national').map(r => [r.label, r.transit]));

function price(sido, district) {
  return flatBusAt(J.fare.age.freeBus, district, day) ??
    J.transitRegion[sido]?.bus ?? transitAt(eco[sido], day)?.bus ?? J.fare.bus;
}

// Original korea-stream.detectRegion selected the nearest atlas centre
// in world metres. Province stayed the same after government units loaded.
function nearest(x, z) {
  let best = Infinity, result;
  for (const row of atlas) {
    const d = Math.hypot((row[3] - O.lon) * O.kx - x, (O.lat - row[2]) * O.kz - z);
    if (d < best) { best = d; result = row; }
  }
  return result;
}

function summary() {
  const towns = new Set(), districts = new Set();
  let coordinates = 0, cold = 0, warm = 0, tagged = 0;
  return {
    record(area, expected, before, loaded, after) {
      coordinates++;
      if (before !== expected) cold++;
      if (loaded !== expected) {
        warm++;
        towns.add(area);
        districts.add(area.slice(0, area.lastIndexOf('|')));
      }
      if (after !== expected) tagged++;
    },
    result: () => ({ coordinates, cold, warm, tagged, warmTowns: towns.size, warmDistricts: districts.size })
  };
}

const all = summary(), rural = summary(), seen = new Set();
let excluded = 0, outside = 0;
for (const region of operators) {
  const dir = 'bus/' + region + '/';
  for (const key of json(dir + 'index')) {
    const tile = json(dir + 't_' + key);
    for (const [u, v, , , name, index] of tile.s) {
      if (!name) continue;
      const x = u / 10, z = v / 10, id = u + ',' + v;
      if (seen.has(id)) continue;
      seen.add(id);
      // Same central square excluded from both sides for a stable rural sample.
      if (Math.abs(x) < 26000 && Math.abs(z) < 26000) { excluded++; continue; }
      const area = at(x, z);
      if (!area) { outside++; continue; }
      const [province, district, town] = area.split('|');
      const tag = tile.a?.[index];
      assert.equal(tag, province + '|' + district, region + ' ' + key + ' ' + name);
      assert.match(tag, /^[가-힣]{2}\|[가-힣]+[시군구](?: [가-힣]+구)?$/u);
      assert.ok(eco[province] || J.transitRegion[province]?.bus != null);
      const [sido, gu] = nearest(x, z);
      const expected = price(province, district), after = price(...tag.split('|'));
      const cold = price(sido, gu);
      const warm = price(sido, sggOf(units, O.lat - z / O.kz, O.lon + x / O.kx));
      all.record(area, expected, cold, warm, after);
      if (/[읍면]$/.test(town)) rural.record(area, expected, cold, warm, after);
    }
  }
}
console.log({ date: new Date(day).toISOString().slice(0, 10), unique: seen.size,
  excluded, outside, all: all.result(), rural: rural.result() });
