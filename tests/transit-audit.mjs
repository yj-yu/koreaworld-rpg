import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { auditTransit } from '../scripts/audit-transit.mjs';
import { capitalPlan, localPlan } from '../public/journey/capital-transit.js';
import { encTimes } from '../public/journey/seoul-transit-core.js';
import { capitalMatch } from '../public/journey/transit-router.js';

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

// Mutate the deployed rail projections in memory, keeping the small bus and
// tile fixtures. The same local timetable must still pass independently.
const read = name => JSON.parse(readFileSync(new URL('../public/data/' + name + '.json', import.meta.url)));
const city = read('subway-stations'), timetable = read('seoul-subway-real');
const plans = { city, seoul: localPlan(city), capital: capitalPlan(city), regional: read('regional-transit') };
function brokenPlans(edit) {
  const copy = structuredClone(plans);
  edit(copy);
  const result = auditTransit({ ...data, ...copy, rail: timetable }, tiles);
  assert.equal(result.ok, false);
  assert.ok(!result.errors.some(e => e.code.startsWith('rail.')), JSON.stringify(result.errors));
  return (code, prefix = '', detail) => assert.ok(result.errors.some(e =>
    e.code === code && e.path.startsWith(prefix) && (!detail || e.detail === detail)),
    code + ' ' + prefix + ' was not diagnosed: ' + JSON.stringify(result.errors));
}
const patterns = brokenPlans(({ city, capital }) => {
  city.stations[0].exits = [];
  capital.stations.find(s => s.id === 'seoul-stn').codes['GTX-A'] = 'X105';
  capital.services.at(-1).stops[0] = 'missing';
  capital.links['GTX-A'].push(['seoul-stn', 'ov-191']);
  capital.seconds['GTX-A'].push(0);
});
patterns('metro.exits', 'subway-stations');
patterns('metro.code');
patterns('metro.pattern');
patterns('metro.unservedLink', 'capital-network.links.GTX-A');
patterns('capital.gtxSplit');
patterns('capital.gtxPatterns');
patterns('capital.walkable');
const missingLinks = brokenPlans(({ capital, seoul }) => {
  for (const l of ['7', '인천1']) {
    const i = l === '7' ? capital.links[l].findIndex(e => e[0] === seoul.links[l][0][0]) : 0;
    assert.ok(i >= 0);
    capital.links[l].splice(i, 1);
    capital.seconds[l].splice(i, 1);
  }
  capital.oneWay = {};
  seoul.seconds[7][1]++;
  // Allow exactly two components on GTX-A. A gap in the north is still an error.
  capital.links['GTX-A'].splice(1, 1);
  capital.seconds['GTX-A'].splice(1, 1);
  capital.coverageEnds = { 'GTX-A': ['ov-191'] };
});
missingLinks('capital.missingLink', 'subway-stations.links.7');
missingLinks('capital.missingLink', 'regional-transit.links.인천1');
missingLinks('capital.seconds');
missingLinks('capital.direction');
missingLinks('metro.missingLink');
missingLinks('line.disconnected', 'GTX-A');
missingLinks('boundary.invalid', 'GTX-A');
missingLinks('capital.coverage');
missingLinks('capital.incheonCoverage');
const mismatch = brokenPlans(({ capital, regional }) => {
  const [first, second, third] = regional.stations.filter(s => s.region === 'incheon');
  // Two possible matches, outside the radius, and one missing transfer line.
  const other = capital.stations.find(s => s.id === capital.links['인천1'][4][0]);
  Object.assign(other, { lat: first.lat, lon: first.lon });
  second.lat += .004;
  third.lines.push('공항');
  for (const s of [first, second, third]) assert.equal(capitalMatch(capital.stations, s), null);
});
for (const s of plans.regional.stations.filter(s => s.region === 'incheon').slice(0, 3))
  mismatch('capital.incheonStation', 'regional-transit', s.id);

// Test the exit code and JSON contract as a consumer of the CLI.
const cmd = [fileURLToPath(new URL('../scripts/audit-transit.mjs', import.meta.url)), '--json'];
const missing = spawnSync(process.execPath, [...cmd, '--public=tests/no-such-release'], { encoding: 'utf8' });
assert.equal(missing.status, 1);
assert.equal(JSON.parse(missing.stdout).errors[0].code, 'audit.input');
const release = JSON.parse(execFileSync(process.execPath, cmd, { encoding: 'utf8' }));
assert.equal(release.ok, true);
assert.equal(release.errorCount, 0);
for (const [key, n] of Object.entries({ seoulStations: 310, seoulLinks: 393, seoulMissingSeconds: 135,
  capitalStations: 661, capitalLinks: 782, capitalMissingSeconds: 524, capitalLines: 25, capitalServices: 35,
  incheonStations: 88, incheonLinks: 93 })) assert.equal(release.stats[key], n, key);
for (const field of ['seoulLinks', 'regionalLinks', 'trainRuns', 'railProfiles', 'walkTransfers', 'busProfiles', 'busStops', 'busRoutes', 'tiles', 'shelterRows']) {
  assert.ok(release.stats[field] > 0, field);
}
console.log('[PASS] Transit audit', release.stats, release.warnings);
