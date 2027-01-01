// Compare the player and scenery trains on the shipped Busan track, with the other coasters as controls.
import assert from 'node:assert/strict';
import { giantDigger } from '../public/grounds/rides/coaster/giant-digger.js';
import { rideOf } from '../public/grounds/motion/machines/coaster.js';
import { trainOf } from '../public/uses/ride/coaster.js';
import { runOf } from '../public/uses/ride/coaster-rules.js';
import { chain, joined } from '../public/uses/ride/line.js';
import { moduleOf, moved, readRides } from './lib/grounds-rides.mjs';
import { checkSite, outward } from './lib/countryside.mjs';

const sites = readRides().map(row => row.site);
const trains = chain(sites.filter(site => site.kind === 'track' && site.type < 2));
const busan = trains.filter(pieces => pieces.some(giantDigger));
assert.equal(busan.length, 1);
const [track] = busan;
assert.ok(track.every(giantDigger));
const parked = sites.find(s => s.kind === 'cars' && giantDigger(s));
const station = sites.find(s => s.kind === 'station' && giantDigger(s));
assert.ok(parked && station);
for (const pieces of trains) {
  const { run, M, at, type } = trainOf(pieces);
  const { drive } = joined(pieces);
  const normal = runOf(at.map(p => p[1]), M.S, drive, { driven: type === 1 });
  if (pieces !== track) {
    assert.deepEqual(run.V, normal.V);
    continue;
  }
  const end = drive.lastIndexOf(1);
  const peak = run.V.indexOf(run.top);
  assert.ok(peak > drive.indexOf(1) && peak < end);
  assert.equal(Math.round(run.top * 3.6), 105);
  assert.deepEqual(run.V.slice(end), normal.V.slice(end));
  assert.ok(run.time < normal.time && run.time > 60);
  for (let i = 1; i <= end; i++) {
    const t = (run.T[i - 1] + run.T[i]) / 2;
    const speed = (run.at(t + .001) - run.at(t - .001)) / .002;
    assert.ok(Math.abs(speed - run.speed(run.at(t))) < .001);
  }
  const plan = rideOf(pieces, parked, 5, parked);
  let step = plan.next();
  while (!step.done) step = plan.next();
  const { v, cycle } = step.value;
  assert.equal(Math.round(Math.max(...v) * 3.6), 105);
  assert.ok(v.indexOf(Math.max(...v)) < 160);
  assert.ok(Math.abs(cycle - 45 - run.time) < 20);
}

// The shorter parked train offsets the two extra gates per side and the launch hardware.
const env = { H: () => 48 };
const totals = [0, 0];
for (const site of [station, parked, ...track.filter(s => s.drive === 1)]) {
  const compare = moved(site, 100, 100);
  for (const [i, item] of [compare, site].entries()) {
    const result = checkSite(moduleOf(item.kind), item, env, { high: 60 });
    for (const shape of result.shapes) assert.ok(outward(shape) > .98);
    totals[i] += result.tris[0] + result.tris[1];
    if (item.kind === 'cars') assert.equal(result.steps, i ? 5 : 6);
  }
}
assert.ok(totals[1] <= totals[0]);
console.log('Busan Giant Digger, 105 km/h, 5 cars, combined triangles before and after', totals);
