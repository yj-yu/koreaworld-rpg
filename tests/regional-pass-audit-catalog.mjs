// node tests/regional-pass-audit-catalog.mjs [trusted checkout]
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { catalogue } from '../scripts/regional-pass/audit-catalog.mjs';
import { audit, geojson } from '../scripts/regional-pass/audit-report.mjs';
import { meters } from '../scripts/regional-pass/heritage-geo.mjs';

const root = process.argv[2] || fileURLToPath(new URL('../', import.meta.url));
const input = await catalogue(root);
const report = audit(input);
assert.deepEqual(report.problems, []);
assert.deepEqual(report.total.counts, {tourism: 73, trails: 56, bus: 58, ferry: 8, delivery: 136});
assert.equal(report.total.routes, 331);
assert.equal(report.total.visits, 1016);
assert.equal(report.total.uniqueLocations, 1011);
assert.equal(report.districts.length, 131);
assert.equal(report.total.lengthM, 3120495);
assert.equal(report.names.aliases.length, 0);
assert.equal(report.overlaps.length, 18);
assert.ok(report.overlaps.every(pair => !pair.sameRoute));
assert.equal(report.overlaps.filter(o => o.samePosition).length, 5);
assert.equal(report.districts.reduce((n, area) => n + area.routes, 0), input.routes.length);
assert.equal(report.provinces.reduce((n, area) => n + area.visits, 0), report.total.visits);
assert.equal(report.districts.filter(d => d.flags.includes('single-route')).length, 38);
assert.equal(report.districts.filter(d => d.flags.includes('single-category')).length, 43);
assert.equal(report.components.filter(group => group.length === 1).length, 161);
assert.deepEqual(report.components.flat().sort(), report.routes.map(row => row.id));

const features = geojson(report).features;
assert.equal(features.length, report.total.routes + report.total.visits);
assert.equal(new Set(features.map(feature => feature.id)).size, features.length);
const index = new Map(features.map(feature => [feature.id, feature]));
for (const route of report.routes) {
  const line = index.get(route.id);
  assert.equal(line.geometry.type, 'LineString');
  assert.deepEqual(line.geometry.coordinates, route.points.map(p => [p.lon, p.lat]));
  assert.equal(line.properties.source, route.source);
  for (const point of route.points) {
    const feature = index.get(point.ref);
    assert.equal(feature.geometry.type, 'Point');
    assert.deepEqual(feature.geometry.coordinates, [point.lon, point.lat]);
    assert.equal(feature.properties.name, point.ko);
    for (const ref of point.review ?? []) {
      const [type, i] = ref.split(':');
      const item = (type === 'overlaps' ? report.overlaps : report.names[type])[i];
      assert.ok(item.refs.includes(point.ref));
    }
  }
  const {next, previous, nearestNext} = route.connection;
  assert.ok(!next.includes(route.id) && !previous.includes(route.id));
  const others = report.routes.filter(row => row.id !== route.id);
  const end = route.points.at(-1);
  const distances = others.map(row => meters(end, row.points[0]));
  const minimum = Math.min(...distances);
  assert.equal(nearestNext.meters, Math.round(minimum));
  assert.equal(nearestNext.id, others[distances.indexOf(minimum)].id);
  for (const [i, destination] of others.entries()) {
    const linked = distances[i] <= report.method.thresholdM;
    assert.equal(next.includes(destination.id), linked);
    assert.equal(destination.connection.previous.includes(route.id), linked);
  }
}

// Output can be consumed as JSON without filtering logs. Selecting one route
// must retain connections to the rest of the catalogue.
const cli = fileURLToPath(new URL('../scripts/regional-pass/audit-journeys.mjs', import.meta.url));
const id = 'port-extra-gwangdo';
function run(format) {
  return JSON.parse(execFileSync(process.execPath, [cli, '--root', root, '--format', format, '--route', id],
    {encoding: 'utf8'}));
}
const selected = report.routes.find(row => row.id === id);
assert.deepEqual(run('json').route, selected);
assert.deepEqual(run('geojson'), geojson(report, id));
console.log('Checked complete journey network, exports and overlap references');
