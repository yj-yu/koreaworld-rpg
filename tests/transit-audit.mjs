import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditTransit } from '../scripts/audit-transit.mjs';
import { encTimes } from '../public/journey/seoul-transit-core.js';

// A one-way rail segment, a through-service from another city, and a bus that
// visits the same stop on the way back. Identical station names are legal.
const source = { src: 'fixture', ym: '202611', q: [10, 20, 30] };
const rail = { id: '1', name: 'Rail', color: '#123456' };
const hours = [[300, 1500, 9, 5], [310, 1400, 12, 12], [310, 1400, 12, 12]];
const regional = { region: 'city', est: 0 };
const profile = Array(24).fill(3);
const tag = 'bs_-1_1.json';
const data = {
  seoul: {
    stationsSource: 'fixture', lines: { 1: rail }, stations: [
      { id: 'a', name: 'A', lines: ['1'], lat: 37, lon: 127 },
      { id: 'b', name: 'B', lines: ['1'], lat: 37, lon: 127.01 },
    ],
    links: { 1: [['a', 'b']] }, oneWay: { 1: [['a', 'b']] }, seconds: { 1: [70] },
  },
  regional: {
    source: 'fixture', lines: {
      1: { ...rail, mode: 'metro', region: 'city', hours },
      bus: { id: 'bus', name: 'Bus', mode: 'bus', region: 'city', hours, color: '#001122', stops: ['d', 'e'], towards: 'e' },
    },
    stations: [
      { ...regional, id: 'c', name: 'C', lines: ['1'], lat: 37, lon: 127.02 },
      { ...regional, id: 'd', name: 'C', lines: ['bus'], lat: 37, lon: 127.021 },
      { ...regional, id: 'e', name: 'E', lines: ['bus'], lat: 37, lon: 127.04 },
    ],
    links: { 1: [['b', 'c']], bus: [['d', 'e']] }, seconds: { 1: [90], bus: [0] },
    oneWay: { bus: [['d', 'e']] }, walks: [['c', 'd']],
  },
  rail: {
    ...source, st: { '1|A': { id: 'a', on: profile, off: profile }, '1|B': { id: 'b' } },
    runs: [1, 2, 3].map(day => ['1', day, ['a', 'b'], [encTimes([3600, 3615]), encTimes([3900, 3920])]]),
  },
  bus: {
    ...source, routes: [['N', 3, 12, 1390, 1520, 'A', 'B', '0,1,0', 20]],
    stops: [[1, 2, 'A', '00001', '0', 0, 0, '', ''], [1, 3, 'B', '00002', '0', 10, 0, 'z'.repeat(24), '']],
  },
  national: { src: 'fixture', k: [-1, 1] },
};
const tiles = new Map([[tag, [[-25, 160020, 800, 600, 'A', '', '']]]]);
const valid = auditTransit(data, tiles);
assert.equal(valid.ok, true, JSON.stringify(valid.errors));
assert.equal(valid.stats.trainRuns, 6);
assert.equal(valid.stats.busProfiles, 1);
const reject = (code, change) => {
  const [fixture, local] = structuredClone([data, tiles]);
  change(fixture, local);
  const r = auditTransit(fixture, local);
  assert.equal(r.ok, false, code);
  assert.ok(r.errors.some(x => x.code === code && x.path), code + ' was not diagnosed: ' + JSON.stringify(r.errors));
};
reject('network.shape', d => delete d.regional);
reject('station.duplicate', d => d.regional.stations[0].id = 'a');
reject('station.coordinates', d => d.seoul.stations[0].lat = Infinity);
reject('station.lines', d => d.regional.stations[0].lines.push('x'));
reject('line.hours', d => d.regional.lines.bus.hours[0][1] = 99);
reject('line.flag', d => d.regional.lines.bus.partial = 'false');
reject('line.seconds', d => d.seoul.seconds[1] = []);
reject('line.disconnected', d => {
  d.regional.stations.push({ ...d.regional.stations[0], id: 'f', name: 'F' });
  d.regional.links[1] = [['f', 'c']];
});
reject('link.duplicate', d => d.regional.links[1].push(['c', 'b']));
reject('link.direction', d => d.seoul.oneWay[1][0].reverse());
reject('link.junction', d => d.seoul.turnback = { 1: [['a', 'b', 'x']] });
reject('link.membership', d => d.seoul.links[1][0][0] = 'unknown');
reject('boundary.invalid', d => d.seoul.coverageEnds = { 1: ['a'] });
reject('walk.connection', d => d.regional.walks = [['a', 'e']]);
reject('service.metadata', d => d.bus.q = [3, 1, 8]);
reject('rail.station', d => d.rail.st['1|B'].id = 'a');
reject('rail.profile', d => d.rail.st['1|A'].on = [0]);
reject('rail.direction', d => d.rail.runs[0][2].reverse());
reject('rail.missingService', d => d.rail.runs.pop());
reject('rail.encoding', d => d.rail.runs[0][3][0] = '010~0');
reject('rail.times', d => d.rail.runs[0][3][0] = encTimes([3000, 3010, 3020]));
reject('rail.order', d => d.rail.runs[0][3][1] = encTimes([3601, 3614]));
reject('rail.duplicate', d => d.rail.runs[0][3].push(d.rail.runs[0][3][1]));
reject('bus.direction', d => d.regional.lines.bus.towards = 'd');
reject('bus.sequence', d => d.bus.routes[0][7] = '0,,1');
reject('bus.sequence', d => d.bus.routes[0][7] = '0,1,1,0');
reject('bus.clock', d => d.bus.routes[0][4] = 100);
reject('bus.references', d => d.bus.stops[0][4] = '9');
reject('bus.profile', d => d.bus.stops[1][7] = 'zz?');
reject('tile.index', d => d.national.k.pop());
reject('tile.missing', (_, t) => t.clear());
reject('tile.unlisted', (_, t) => t.set('bs_0_0.json', []));
reject('tile.bounds', (_, t) => t.get(tag)[0][0] = 900000);
reject('tile.heading', (_, t) => t.get(tag)[0][2] = 0);
const extra = structuredClone(tiles);
extra.get(tag).push(tiles.get(tag)[0]);
const warned = auditTransit(data, extra);
assert.equal(warned.ok, true);
assert.equal(warned.warnings[0].count, 1);
const partial = structuredClone(data);
partial.bus.routes[0][3] = partial.bus.routes[0][4] = null;
partial.regional.lines.bus.partial = true;
partial.regional.lines.bus.estimatedSeconds = true;
partial.regional.stations[2].lon = 129;
const incomplete = auditTransit(partial, tiles);
assert.equal(incomplete.ok, true);
assert.equal(incomplete.stats.partialServices, 1);
assert.equal(incomplete.stats.estimatedTimeServices, 1);
assert.equal(incomplete.stats.regionalMissingSeconds, 1);
assert.equal(incomplete.stats.busUnknownHours, 1);
assert.deepEqual(incomplete.warnings.map(i => i.code), ['link.over30km', 'bus.hoursUnavailable']);

// Test the exit code and JSON contract as a consumer of the CLI.
const cmd = [fileURLToPath(new URL('../scripts/audit-transit.mjs', import.meta.url)), '--json'];
const missing = spawnSync(process.execPath, [...cmd, '--public=tests/no-such-release'], { encoding: 'utf8' });
assert.equal(missing.status, 1);
assert.equal(JSON.parse(missing.stdout).errors[0].code, 'audit.input');
const release = JSON.parse(execFileSync(process.execPath, cmd, { encoding: 'utf8' }));
assert.equal(release.ok, true);
assert.equal(release.errorCount, 0);
for (const field of ['seoulLinks', 'regionalLinks', 'trainRuns', 'railProfiles', 'walkTransfers', 'busProfiles', 'busStops', 'busRoutes', 'tiles', 'shelterRows']) {
  assert.ok(release.stats[field] > 0, field);
}
console.log('[PASS] Transit audit', release.stats, release.warnings);
