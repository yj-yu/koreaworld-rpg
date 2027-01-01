// Offline audit. The reference query scans the entire source district, with
// no bounding boxes, then repeats on the much smaller runtime pack.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { districtRows } from '../public/journey/regional-pass/access/packs.js';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { metres } from '../scripts/regional-relay/districts.mjs';
import { KINDS } from '../scripts/regional-access/sources.mjs';
import { assemble, output, root, maxBytes, publish, readStops } from '../scripts/regional-access/build.mjs';

const folder = join(root, output);
const { packs, byDistrict, lookup, reports, credits } = assemble();
publish(packs, folder, true);
assert.deepEqual(readdirSync(folder).filter(x => x.endsWith('.json')).sort(), REGIONS.flatMap(r => r.districts.map(d => d.id + '.json')).sort());
assert.deepEqual(credits.map(c => c.kind), ['parking', 'toilet', 'library', 'info']);
assert.equal(credits[0].count, 17598);
assert.deepEqual(credits[1].dates, ['2017-01-01', '2020-06-02']);
assert.match(credits[0].license, /KOGL Type 1/);
const stats = { stops: 0, served: 0, rows: 0, districts: 0, largestGzip: 0 };
const volumes = Object.fromEntries(KINDS.map(k => [k, 0]));

function nearest(stop, points, kind) {
  return points.filter(p => p.kind === kind && p.district === stop.district)
    .map(p => ({ p, distance: metres(stop, p) }))
    .filter(x => x.distance <= 2000)
    .sort((a, b) => a.distance - b.distance || a.p.lat - b.p.lat || a.p.lon - b.p.lon)
    .slice(0, 3).map(x => x.p);
}

for (const region of REGIONS) {
  const rows = [];
  for (const { id } of region.districts) {
    const file = readFileSync(join(folder, id + '.json'), 'utf8').replaceAll('\r\n', '\n');
    const compressed = gzipSync(file).length;
    assert.ok(compressed <= maxBytes && maxBytes <= 8192);
    stats.largestGzip = Math.max(stats.largestGzip, compressed);
    assert.ok(file.trimEnd().split('\n').length <= 400);
    const pack = JSON.parse(file);
    assert.deepEqual(Object.keys(pack), ['version', 'rows']);
    assert.equal(pack.version, 1);
    assert.ok(pack.rows.length && pack.rows.every(row => row[0] === id));
    assert.deepEqual(await districtRows(region, id), pack.rows);
    rows.push(...pack.rows);
  }
  const ids = new Set(region.districts.map(d => d.id));
  const coords = new Set();
  const points = [];
  for (const row of rows) {
    assert.equal(row.length, 5);
    const [district, kind, name, lat, lon] = row;
    assert.ok(ids.has(district));
    assert.ok(KINDS.includes(kind));
    assert.ok(typeof name === 'string' && name.trim() && name.length <= 72);
    assert.equal(lookup({ lat, lon })?.id, district, 'Wrong boundary: ' + name);
    const key = [kind, lat, lon].join('/');
    assert.ok(!coords.has(key), 'Duplicate point: ' + key);
    coords.add(key);
    points.push({ district, kind, name, lat, lon });
    volumes[kind]++;
  }
  const used = new Set();
  const stops = readStops(region, lookup);
  const served = new Set();
  for (const stop of stops) {
    const all = byDistrict.get(stop.district) || [];
    for (const kind of KINDS) {
      const expected = nearest(stop, all, kind);
      const loaded = nearest(stop, points, kind);
      assert.deepEqual(loaded, expected, region.id + ' ' + kind + ' shortlist changed');
      if (loaded.length) served.add(stop);
      for (const point of loaded) used.add(point);
    }
  }
  assert.equal(used.size, points.length, 'Unused rows in ' + region.id);
  const report = reports.find(r => r.region === region.id);
  assert.equal(served.size, report.served);
  assert.equal(new Set(points.map(p => p.district)).size, report.districts);
  assert.equal(report.districts, ids.size, 'Missing district in ' + region.id);
  stats.rows += points.length;
  stats.stops += stops.length;
  stats.served += served.size;
  stats.districts += report.districts;
}
assert.ok(stats.served >= stats.stops * 0.8, 'Review coverage changes before publishing');
assert.ok(Object.values(volumes).every(n => n > 0));
console.log('[PASS] Matched all access shortlists against source points', stats, volumes);
