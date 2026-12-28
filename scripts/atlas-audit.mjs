// node scripts/atlas-audit.mjs --shards public/data/atlas-poi --json
// No network or game imports. Input coordinates use the game's metre grid.
import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {coverage, projectDistricts} from './atlas-audit/coverage.mjs';
import {readDirectory} from './atlas-audit/directory.mjs';

const {values} = parseArgs({options: {
  base: {type: 'string', default: 'public/data/regional-names.json'},
  shards: {type: 'string'},
  radius: {type: 'string', default: '10000'},
  'max-bytes': {type: 'string'},
  json: {type: 'boolean'},
  help: {type: 'boolean'}
}});
if (values.help) {
  console.log([
    'node scripts/atlas-audit.mjs [--base FILE] [--shards DIR] [--radius METRES] [--max-bytes N] [--json]',
    'Run from repo root. Omit --shards to inspect only the baseline.',
    'Compare the same reference locations before and after loading all shards.',
    'Counts describe potential directory coverage, not rendered labels or district membership.',
    'Non-bus includes city and station names. Destinations exclude city, rail, metro, bus, s and r.',
    'The default radius is 10000 game metres. File sizes are raw and gzip, not memory or request times.',
    'Invalid rows and shards over the optional raw byte limit fail. Nearby matches are advisory.'
  ].join('\n'));
  process.exit(0);
}

function positive(value, flag) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n <= 0) throw Error(flag + ' must be a positive integer');
  return n;
}
function counts(rows) {
  const kinds = Object.groupBy(rows, row => row[1]);
  return {labels: rows.length, kinds: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v.length]))};
}
function print(report) {
  const {before, after, baseSize, shards, issues, nearby} = report;
  console.log('Directory labels', before.labels, '->', after.labels);
  console.log('Base bytes', baseSize.bytes, 'gzip', baseSize.gzipBytes);
  console.log('Shards', shards.files, 'total bytes', shards.bytes, 'gzip', shards.gzipBytes,
    'p95 bytes', shards.p95Bytes, 'largest', shards.largest?.file || '-', shards.largest?.bytes || 0);
  console.log('Reference locations within', report.coverage.radiusMetres, 'game metres');
  for (const key of ['nonBus', 'destinations']) {
    const metrics = report.coverage[key];
    for (const group of ['nonSeoul', 'counties']) {
      const {before, after, locations} = metrics[group];
      console.log(key, group, before, '->', after, 'of', locations);
    }
    console.log('Largest remaining gaps', metrics.remaining.slice(0, 8)
      .map(p => p.province + ' ' + p.name + ' ' + (p.afterMetres ?? 'N/A')).join(', '));
  }
  console.log('Near matches to review', nearby.length, 'errors', issues.length);
  for (const item of issues.slice(0, 10)) console.error(item.where, item.reason);
}

try {
  const radius = positive(values.radius, '--radius');
  if (values.shards === '') throw Error('Missing shard directory');
  if (values['max-bytes'] !== undefined && !values.shards) throw Error('--max-bytes requires --shards');
  const limit = values['max-bytes'] === undefined ? Infinity : positive(values['max-bytes'], '--max-bytes');
  const read = file => JSON.parse(readFileSync(file));
  const points = projectDistricts(read('data/gov/korea-sigungu-2025.json'), read('public/chunks/manifest.json'));
  const {baseline, additions, ...details} = readDirectory(values.base, values.shards, limit);
  const report = {
    before: counts(baseline),
    after: counts([...baseline, ...additions]),
    coverage: coverage(points, baseline, additions, radius),
    ...details
  };
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else print(report);
  if (details.issues.length) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
