// Run from any directory. Output goes only to stdout so the working tree
// stays clean. Redirect JSON or GeoJSON to a temporary file if desired.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { catalogue } from './audit-catalog.mjs';
import { audit, geojson } from './audit-report.mjs';

const {values} = parseArgs({
  options: {
    root: {type: 'string', default: fileURLToPath(new URL('../../', import.meta.url))},
    format: {type: 'string', default: 'text'},
    route: {type: 'string'},
    areas: {type: 'string'},
    link: {type: 'string', default: '5000'},
    help: {type: 'boolean'},
  },
});

if (values.help) {
  console.log(`node scripts/regional-pass/audit-journeys.mjs [options]
  --format text|json|geojson    Write a summary, audit data or map features to stdout
  --route ID                   Inspect one route in context of the complete catalogue
  --areas FILE                 JSON array of comparison areas, e.g. ["강원 평창군"]
  --link METERS                End-to-start proximity threshold (default 5000)
  --root PATH                  Trusted local game checkout with all journey assets
Exit code 1 reports invalid data, overlapping visits within a route or repeated paths.
Shared platforms and ambiguous place names are review items only.
No network calls. GeoJSON segments are straight checkpoint chords.`);
} else {
  if (!['text', 'json', 'geojson'].includes(values.format)) throw Error('Unknown output format');
  const expected = values.areas ? JSON.parse(readFileSync(values.areas, 'utf8')) : [];
  const report = audit(await catalogue(values.root), {thresholdM: Number(values.link), expected});
  const row = report.routes.find(r => r.id === values.route);
  if (values.route !== undefined && !row) throw Error('Unknown journey: ' + values.route);
  if (values.format === 'geojson') console.log(JSON.stringify(geojson(report, values.route)));
  else if (row) {
    const review = {};
    for (const point of row.points) {
      for (const key of point.review ?? []) {
        const [type, index] = key.split(':');
        review[key] = (type === 'overlaps' ? report.overlaps : report.names[type])[index];
      }
    }
    const problems = report.problems.filter(p => p.id === row.id || p.previous === row.id ||
      p.refs?.some(ref => ref.startsWith(row.id + '#')));
    console.log(JSON.stringify({method: report.method, route: row, review, problems}, null, 2));
  } else if (values.format === 'json') console.log(JSON.stringify(report));
  else summary(report);
  if (report.problems.length) process.exitCode = 1;
}

function summary(report) {
  const {total, districts, provinces, problems, method, components, overlaps, names} = report;
  console.log(total.routes + ' journeys, ' + total.visits + ' visits, ' + total.uniqueLocations +
    ' distinct locations, ' + (total.lengthM / 1000).toFixed(1) + ' km of checkpoint chords');
  console.log('Counts by category', total.counts);
  console.log('Assigned districts with journeys:', districts.filter(d => d.routes).length);
  console.table(provinces.map(({area, routes, visits, categories, withNext}) =>
    ({area, routes, visits, categories, withNext})));
  for (const flag of ['uncovered', 'single-route', 'single-category', 'no-onward-link', 'no-inbound-link']) {
    const group = districts.filter(d => d.flags.includes(flag));
    if (!group.length) continue;
    console.log(flag, group.length, group.slice(0, 10).map(d => d.area).join(', '));
  }
  console.log('Within ' + method.thresholdM + ' m:', total.withNext, 'journeys with onward links,',
    components.length, 'weak components,', components.filter(c => c.length === 1).length, 'isolates');
  console.log('Most distant next starts (meters)');
  const byDistance = report.routes.filter(r => r.connection.nearestNext)
    .sort((a, b) => b.connection.nearestNext.meters - a.connection.nearestNext.meters);
  for (const row of byDistance.slice(0, 5)) {
    const {id, meters} = row.connection.nearestNext;
    console.log(row.id, '->', id, meters);
  }
  console.log('Visit circle intersections:', overlaps.length,
    'including', overlaps.filter(o => o.samePosition).length, 'exact location pairs');
  console.log('Coordinate aliases:', names.aliases.length, 'Korean label groups:', names.korean.length,
    'English label groups:', names.english.length);
  console.log('Blocking findings:', problems.length);
  for (const problem of problems) console.log(problem);
}
