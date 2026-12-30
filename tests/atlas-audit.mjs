import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {coverage, projectDistricts} from '../scripts/atlas-audit/coverage.mjs';
import {readDirectory} from '../scripts/atlas-audit/directory.mjs';

const origin = {lat: 37, lon: 127, kx: 100, kz: 200};
const row = ['평창군', '강원특별자치도', '군', 0, 0, '', [38, 126]];
const points = projectDistricts({rows: [row]}, {origin});
assert.deepEqual(points[0], {name: row[0], province: row[1], county: true, x: -100, z: -200});
assert.throws(() => projectDistricts({rows: [row]}, {origin: {...origin, kz: 0}}), /origin/);
assert.throws(() => projectDistricts({rows: [row.slice(0, 6)]}, {origin}), /location/);
points.push({...points[0], name: '중구', province: '서울특별시', county: false});
const data = [['bus', 'bus', -100, -200], ['station', 'rail', -100, -200]];
const {destinations, nonBus} = coverage(points, data, [['park', 'p', -103, -204]], 5);
assert.deepEqual(nonBus.nonSeoul, {locations: 1, before: 1, after: 1});
assert.deepEqual(destinations.counties, {locations: 1, before: 0, after: 1});
assert.equal(destinations.byProvince['서울특별시'].after, 1);
assert.deepEqual(destinations.gained, [{province: row[1], name: row[0], beforeMetres: null, afterMetres: 5}]);
assert.equal(coverage(points, data, [['park', 'p', -103, -204.01]], 5).destinations.remaining.length, 1);

const root = mkdtempSync(join(tmpdir(), 'atlas-audit-'));
try {
  const base = join(root, 'directory.json');
  const shards = join(root, 'shards');
  mkdirSync(shards);
  const save = (path, json) => writeFileSync(path, JSON.stringify(json));
  save(base, {bounds: [-64000, -64000, 128000, 128000], names: [['공원', 'p', -32001, -1]]});
  assert.throws(() => readDirectory(base, shards), /No JSON/);
  const west = join(shards, '-1_-1.json'), east = join(shards, '0_0.json');
  const places = [['공 원', 'p', -32000, -1], ['해수욕장', 'p', -1, -1]];
  save(west, places);
  save(east, [['park', 'p', 0, 0]]);
  const run = (...args) => spawnSync(process.execPath, [
    'scripts/atlas-audit.mjs', '--base', base, '--shards', shards, '--json', ...args
  ], {encoding: 'utf8'});
  const limit = Buffer.byteLength(JSON.stringify(places));
  const result = run('--max-bytes', String(limit));
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.before.labels, 1);
  assert.equal(report.after.labels, 4);
  assert.equal(report.shards.p95Bytes, limit);
  assert.equal(report.shards.largest.file, '-1_-1.json');
  assert.equal(report.nearby.length, 1);
  assert.equal(report.nearby[0].metres, 1);
  assert.equal(run('--max-bytes', String(limit - 1)).status, 1);
  assert.equal(run('--radius', '0').status, 1);

  save(east, [
    ['park', 'p', 0, 0], ['p ark', 'p', 0, 0], ['bad', 'p', -1, 1],
    ['outside', 'p', 64000, 0], ['blank', '', 1, 1], ['x'.repeat(27), 'p', 0, 0],
    ['bad', 'p', null, 0], ['station', 'metro', 0, 0], null
  ]);
  const broken = run();
  assert.equal(broken.status, 1);
  const invalid = JSON.parse(broken.stdout);
  assert.equal(invalid.after.labels, 4);
  assert.deepEqual(invalid.issues.map(item => item.reason), [
    'duplicate of 0_0.json#1', 'expected shard -1_0.json', 'outside ground bounds',
    'invalid kind', 'invalid label', 'invalid coordinates', 'missing metro lines', 'invalid tuple'
  ]);
  writeFileSync(east, '[');
  assert.throws(() => readDirectory(base, shards), /0_0.json/);
} finally {
  rmSync(root, {recursive: true, force: true});
}
console.log('[PASS] Regional directory audit, district proximity, tile placement and byte limits');
