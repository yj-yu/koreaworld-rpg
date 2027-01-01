import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardSites } from '../public/props-ext/timetable/board-sites.js';
import { stationAt } from '../public/props-ext/timetable/stops.js';

const { stations } = JSON.parse(readFileSync(new URL('../public/data/regional-trains.json', import.meta.url)));
function station(x, z) {
  const i = stationAt(stations, x, z, 600);
  const [name, sx, sz] = stations[i];
  return { i, name, x: sx, z: sz };
}
// Actual centres rounded to metres. A rectangular platform avoids tying
// this ownership check to a particular polygon tessellation.
function platform(x, z) {
  const l = 10 * (x - 60), r = 10 * (x + 60), a = 10 * (z - 4), b = 10 * (z + 4);
  return [x, z, 1, 0, 120, 2, [l, a, l, b, r, b, r, a]];
}
const asan = [platform(11124, 85919), platform(11126, 85934)];
const between = station(11162, 85776);
const local = station(11144, 85920);
assert.equal(between.name, '천안아산');
assert.equal(local.name, '아산');
assert.equal(boardSites(asan, 11162, 85776, between, stations).length, 0);
assert.equal(boardSites(asan, 11144, 85920, local, stations).length, 2);
// Reject the three wrong candidates before they consume MAX_BOARDS.
const both = [...asan, platform(11130, 85940), platform(11162, 85600)];
assert.deepEqual(boardSites(both, 11162, 85776, between, stations).map(s => s.platform), [3]);
