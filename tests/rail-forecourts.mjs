import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decode } from '../public/props-ext/small-stations/data.js';
import { edge } from '../public/props-ext/small-stations/mesh.js';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { eachRailPoint } from '../public/journey/rail-points.js';
import { createRailCore, atRailStation } from '../public/journey/rail-core.js';
import { affectedStation, forecourt } from '../scripts/regional-trains/forecourts.mjs';
import { packForecourts } from '../scripts/regional-trains/pack-forecourts.mjs';

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));
const { origin } = read('public/chunks/manifest.json');
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const models = decode(read('public/data/small-stations.json'));
const records = read('data/transit/rail-fronts.json');
const { stations, exits, fronts } = RAIL_DATA;
assert.ok(records.length > 0);
assert.equal(fronts.length, records.length * 4);
assert.equal(packForecourts(records, stations, exits), fronts);

const unshifted = createRailCore({ ...RAIL_DATA, fronts: '' }, toXZ, {});
const saved = {};
const shifted = createRailCore(RAIL_DATA, toXZ, saved);
const names = new Set(records.map(([name]) => name));
for (const old of unshifted.stations) {
  const current = shifted.stations[old.i];
  assert.equal(old.name, current.name);
  if (!names.has(old.name)) assert.deepEqual([current.x, current.z], [old.x, old.z]);
}
for (const [name, lat, lon, dx, dz] of records) {
  const matches = models.filter(s => s.name === name.replace(/역$/, ''));
  assert.equal(matches.length, 1, name);
  const { house, x, z } = matches[0];
  assert.ok(house && !house.over);
  const station = shifted.stations.find(s => s.name === name);
  const [a, b] = toXZ(lat, lon);
  assert.ok(Math.hypot(station.x - a - dx, station.z - b - dz) < 1e-6);
  const { ax, az, bx, bz, nx, nz } = edge(house.P, house.front);
  const u = station.x - (ax + bx) / 2, v = station.z - (az + bz) / 2;
  assert.ok(Math.abs(u * nz - v * nx) < .72, name + ' misses the front');
  assert.ok(u * nx + v * nz > 3.25 && u * nx + v * nz < 6.75, name);
  assert.ok(atRailStation(station, { x, z }), name + ' platform');
  assert.ok(atRailStation(station, { x: a, z: b }), name + ' previous map mark');
  assert.deepEqual(shifted.stamp(station.x, station.z, 42).stamped.map(s => s.name), [name]);
  assert.deepEqual(shifted.stamp(a, b, 43).stamped, []);
  assert.equal(saved.rail[name], 42);
}
assert.equal(createRailCore(RAIL_DATA, toXZ, saved).progress().got, records.length);

// Existing data without the optional field still resolves hub entrances.
const points = [];
eachRailPoint({ stations, exits }, (name, lat, lon) => points.push([name, ...toXZ(lat, lon)]));
assert.deepEqual(points, unshifted.stations.map(s => [s.name, s.x, s.z]));
const sample = [['A', 35, 127], ['B', 36, 128]];
const row = ['A', 35, 127, -10, 20];
assert.throws(() => packForecourts([row, row], sample, []));
assert.throws(() => packForecourts([row], sample, [0, 30, 20]));
assert.throws(() => packForecourts([['A', 35, 127, 128, 0]], sample, []));
assert.throws(() => packForecourts([['A', 36, 127, -3, 5]], sample, []));
assert.throws(() => packForecourts([['C', 35, 127, -3, 5]], sample, []));
// A dry synthetic apron outside the rail tiles isolates the rejection rules.
// The worker replay checks the same rules against every affected location.
const pin = { x: -990000, z: -990000, mx: -989980, mz: -990000, nx: 1, nz: 0 };
const collider = { roadAt: () => -Infinity, roofAt: () => -Infinity, push() {} };
const flat = { heightAt: () => 5, surface: () => 5, coverAt: () => 1, streamer: { collider } };
const inside = () => 1;
assert.deepEqual(forecourt(flat, pin, inside), [24, 0]);
assert.equal(forecourt(flat, pin, x => x < pin.mx ? 1 : 2), undefined);
assert.equal(forecourt({ ...flat, coverAt: () => 3 }, pin, inside), undefined);
assert.equal(forecourt({ ...flat, heightAt: x => x - pin.mx }, pin, inside), undefined);
for (const obstacle of [{ roadAt: () => 5 }, { roofAt: () => 9 }, { push(p) { p.x++; } }]) {
  const streamer = { collider: { ...collider, ...obstacle } };
  assert.equal(forecourt({ ...flat, streamer }, pin, inside), undefined);
}
assert.equal(affectedStation(sample[0], null), undefined);
assert.equal(affectedStation(sample[0], { house: { over: true } }), undefined);
console.log('[PASS] station front alignment, platform stamps and legacy coordinates', records.length);
