// Check the corner buildings without a browser or a near worker.
// Each camera in scripts/snu-station/views.json names its profile and wall.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREAS, buildingsOf } from '../scripts/snu-station/build.mjs';
import { eastFronts } from '../scripts/snu-station/east-fronts.mjs';
import { northFronts } from '../scripts/snu-station/north-fronts.mjs';
import { cornerFronts } from '../scripts/snu-station/corner-fronts.mjs';

const json = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));
const views = json('scripts/snu-station/views.json');
const table = json('public/data/worker-tables.json')[20];
const registry = json('public/data/building-colors.json').buildings;
const seen = new Set();
let triangles = 0;

// A corner can be seen on two streets but has a single surveyed building.
const entries = AREAS.flatMap(area => json('data/snu-station/' + area + '.json').buildings
  .map(b => ({ ...b, area })));
for (const profiles of [eastFronts, northFronts, cornerFronts]) {
  for (const [key, faces] of Object.entries(profiles)) {
    const profile = Number(key);
    assert.ok(Number.isInteger(profile) && profile > 0 && profile < 4096 && !seen.has(profile), key + ' profile id');
    seen.add(profile);
    assert.deepEqual(table[key], faces, key + ' worker table');
    const matches = registry.filter(r => r.frontage === profile);
    assert.equal(matches.length, 1, key + ' shared building id');
    const source = entries.filter(e => e.frontage === profile);
    assert.equal(source.length, 1, key + ' source count');
    const [entry] = source;
    assert.equal(matches[0].area, 'snu-station/' + entry.area);
    assert.equal(matches[0].n, entry.n);
    const [chunk, i] = entry.id.split('/');
    const p = buildingsOf(chunk)[+i].pts;
    let area2 = 0;
    for (let a = 0; a < p.length; a += 2) {
      const b = (a + 2) % p.length;
      area2 += p[a] * p[b + 1] - p[b] * p[a + 1];
    }
    let found = false;
    for (const [edge, parts] of Object.entries(faces)) {
      for (const piece of parts) triangles += piece[5] ? 12 : 2;
      const name = 'front-' + key + '-' + edge;
      if (!views[name]) continue;
      const [x, z, heading, , , fov] = views[name];
      const a = Number(edge) * 2, b = (a + 2) % p.length;
      const dx = (p[a] + p[b]) / 2 - x, dz = (p[a + 1] + p[b + 1]) / 2 - z;
      const turn = Math.atan2(dx, -dz) * 180 / Math.PI - heading;
      // The observer must be outside the wall and face its midpoint.
      assert.ok(area2 * ((p[b] - p[a]) * dz - (p[b + 1] - p[a + 1]) * dx) > 0, name + ' behind wall');
      assert.ok(Math.abs((turn + 540) % 360 - 180) < fov / 2, name + ' off camera');
      found = true;
    }
    assert.ok(found, key + ' needs a view of a decorated edge');
  }
}
// Each closed trim box has six quads. Flat pieces have one. The worker
// sends four vertices per quad with 12 floats each, and six 32-bit indices.
const bytes = triangles / 2 * (4 * 12 * 4 + 6 * 4);
assert.ok(triangles <= 20000 && bytes <= 2000000, 'station area detail budget');
console.log('Station corners', seen.size, 'buildings', triangles, 'triangles', bytes, 'planned bytes');
