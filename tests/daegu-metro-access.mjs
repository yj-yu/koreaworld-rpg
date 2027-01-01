// Exercise the published line order, all numbered accesses, station collection
// and both directions of the newly reachable service. No DOM or rendering.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { METRO_DATA as data } from '../public/journey/metro-data.js';
import { createMetroCollector } from '../public/journey/metro-core.js';
import { openMetroTimes } from '../public/journey/metro-times-core.js';
import { createRailNetwork, regionalStations, roomFor } from '../public/metro/metro-path.js';
import { createTimetable, regionalServices, trainAtPlatform } from '../public/metro/metro-service.js';
import { rideAt } from '../public/metro/metro-rail.js';

const read = f => JSON.parse(fs.readFileSync('public/' + f, 'utf8'));
const geo = read('props-ext/regional-metro.json'), source = read('data/metro-times/daegu.json');
const times = openMetroTimes(source);
const all = regionalStations(data, geo);
const services = regionalServices(data, all);
const network = createRailNetwork(all, services);
const table = createTimetable(all, services, () => 0);
const line = '대구2', lineData = source.lines['daegu-2'];
const daegu = all.filter(s => s.city === 'daegu');
const names = services.find(s => s.line === line).stops.map(id => all.find(s => s.id === id).name);
assert.deepEqual(names, lineData.st.slice(0, 28), 'service order through Imdang');

const collector = createMetroCollector(data, {});
const added = [['문양', 2], ['청라언덕', 6], ['수성알파시티', 5]];
for (const [i, [name, count]] of added.entries()) {
  const station = daegu.find(s => s.name === name);
  assert.equal(station._i, 1193 + i, 'append only, preserve previous room numbers');
  assert.equal(roomFor(station), 's' + (1193 + i).toString(36));
  assert.deepEqual(table.lines(station), [line]);
  assert.equal(station.entries.length, count);
  for (const [si, x, z, , number, estimated] of station.entries) {
    assert.equal(geo.s[si][0], name);
    assert(number && estimated === 0);
    assert.equal(collector.at(x, z)?.name, name);
  }
  assert.equal(collector.step(station.x, station.z)?.station.id, 'daegu/' + name);
  for (const day of ['wd', 'sat', 'rest']) assert(times.hours(name, day));
  const stops = table.platforms(station, line);
  assert.equal(stops.length, name === '문양' ? 1 : 2);
  for (const p of stops) {
    const runs = table.runs(p), run = runs[0], k = run.start;
    const departure = (run.headway * 3000 + run.times[k]) * 1000;
    const train = trainAtPlatform(runs, departure + 2200);
    assert(train.canBoard);
    const next = run.order[k + 1];
    assert.equal(Math.abs(names.indexOf(next.name) - names.indexOf(name)), 1);
    assert(times.minutes(name, next.name, [line]) > 0);
    const arrival = departure + (run.times[k + 1] - run.times[k] + 2) * 1000;
    const ride = rideAt(run, train.cycle, arrival);
    assert.equal(ride.index, k + 1);
    assert.equal(ride.doors, 1);
  }
}
let pairs = 0;
for (const from of daegu) for (const to of daegu) {
  if (from === to) continue;
  assert(network.route(from, to).length > 0, from.name + ' to ' + to.name);
  pairs++;
}
assert(pairs >= 3306);
console.log('Daegu metro ordered station pairs:', pairs);
