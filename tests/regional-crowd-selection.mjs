// Compare local selection with exhaustive searches. No workers, network,
// wall-clock assertions or changes to the citizen/frame benchmarks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createRegionalCrowd, createMetroFlow, createTerminalFlow, createShelterWait,
  VISIT_SITES_MORE, VISIT_HOUR, VISIT_NIGHT_END, VISIT_WE, TEMPLE_FLOOR,
  METRO_MAX, METRO_NEAR, TERM_NEAR, WAIT_NEAR, WAIT_SH,
} from '../public/npc/regional-crowd.js';
import { TEMPLES } from '../public/journey/bell-core.js';

const origin = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin;
const project = (a, b) => [(b - origin.lon) * origin.kx, (origin.lat - a) * origin.kz];
const crowd = createRegionalCrowd({}, project);
const previous = globalThis.__game;
globalThis.__game = { weekday: 3, buddhaDay: false };
function floor(x, z, h, we) {
  let n = 0;
  for (const [, lat, lon, radius, open, close, day = 0, night = 0] of VISIT_SITES_MORE) {
    const [cx, cz] = project(lat, lon);
    if (Math.hypot(cx - x, cz - z) >= radius) continue;
    const t = (h + 23.5) % 24, k = Math.floor(t), f = t - k;
    const weight = VISIT_HOUR[k] * (1 - f) + VISIT_HOUR[(k + 1) % 24] * f;
    if (h >= open && h < close) n = Math.max(n, Math.round(day * weight / Math.max(...VISIT_HOUR) * (we ? VISIT_WE : 1)));
    else if (h >= close && h < VISIT_NIGHT_END) n = Math.max(n, night);
  }
  return n;
}
for (const [name, lat, lon, r, open, close] of VISIT_SITES_MORE) {
  const [x, z] = project(lat, lon);
  for (const shift of [0, r - 0.01, r, r + 0.01, -r + 0.01, 500, -500]) {
    for (const h of [open - 0.5, open, 13.25, close, 21.75, 22]) for (const we of [false, true]) {
      assert.equal(crowd.floorAt(x + shift, z, h, we), floor(x + shift, z, h, we), name);
      assert.equal(crowd.floorAt(x, z + shift, h, we), floor(x, z + shift, h, we), name);
    }
  }
}
const [, , la, lo] = TEMPLES[0], temple = project(la, lo);
for (const holiday of [false, true, false]) {
  globalThis.__game.buddhaDay = holiday;
  const base = floor(...temple, 11, false);
  assert.equal(crowd.floorAt(...temple, 11), holiday ? Math.max(base, TEMPLE_FLOOR) : base);
}
if (previous === undefined) delete globalThis.__game;
else globalThis.__game = previous;

const ctx = { px: 0, pz: 0, h: 14, wkEnd: true, unseen: () => false };
const selected = [], noRiders = [0, 0];
const flow = createMetroFlow({ rate(m) { selected.push(m); return noRiders; } });
const entrances = [150, -150, 151, 0, -20, 20, 15, 140, -140, 130, -5, 5, 120].map((x, i) => ({
  mx: x, mz: 0, x: i + 500, z: 100, yaw: 0, city: i % 2,
}));
let timed;
flow.times = m => { timed = m; return null; };
for (const px of [0, 3, 300, 301, -300, 900, 0]) {
  selected.length = 0;
  timed = undefined;
  const d = m => Math.hypot(m.mx - px, m.mz);
  const reference = entrances.filter(m => d(m) <= METRO_NEAR).sort((a, b) => d(a) - d(b)).slice(0, METRO_MAX);
  flow.frame(1 / 30, 1, entrances, [], { ...ctx, px });
  assert.deepEqual(selected, reference);
  assert.equal(timed, reference.find(m => m.city) || reference[0]);
  assert.equal(flow.stats.entrances, reference.length);
}
// First idle pedestrian at equal distance, never the player or a moving
// passenger. Removing the entrance still has to restore the borrowed walker.
const down = createMetroFlow({ rate: () => [0, 60] });
const people = [{ x: 0, z: 0, _own: true }, { x: -2, z: 0 }, { x: 2, z: 0 }];
down.frame(1, 1, [entrances[3]], people, ctx);
assert.equal(people[1]._rd, 5);
assert.ok(!people[0]._rd && !people[2]._rd);
down.frame(1, 2, [], [], ctx);
assert.equal(people[1]._rd, 0);
// A stretcher and an arriving team track the actual actor. Even out of sight
// they must not lose that patient to a stairwell or an old passenger position.
for (const far of [false, true]) {
  const gate = createMetroFlow({ rate: () => [0, 60] });
  const rider = { x: far ? 70 : 1, z: 1, y: 5, kdT: 9, fell: {} };
  const passengerCtx = { ...ctx, unseen: () => true };
  gate.env = { liveCrowd: new Set([rider]) };
  const frame = t => gate.frame(1, t, [entrances[3]], [rider], passengerCtx);
  const original = { ...rider };
  frame(1);
  assert.deepEqual(rider, original);
  rider.fell = null;
  frame(2);
  assert.ok(!rider._rd, 'still getting up');
  rider.kdT = 0;
  frame(3);
  assert.equal(rider._rd, 5);
  // A second accident happens after the person joined the queue.
  Object.assign(rider, { x: 2.4, z: 3.1, y: 2, fell: {}, kdT: 9 });
  frame(4);
  assert.equal(gate.walking, 0);
  assert.equal(gate.pool, 0);
  assert.equal(rider._rd, 0);
  assert.ok(!rider.ab && !rider._rb && !rider.st);
  assert.deepEqual([rider.x, rider.y, rider.z], [2.4, 2, 3.1]);
}
const terminal = createTerminalFlow();
const bay = x => ({ x, z: 0, fx: 1, fz: 0, rx: 0, rz: 1, left: -1, arr: -1 });
terminal.frame(0.01, 1, [bay(TERM_NEAR), bay(TERM_NEAR + 1)], [], ctx);
assert.equal(terminal.stats.bays, 1);
terminal.frame(0.01, 2, [], [], ctx);
assert.equal(terminal.stats.bays, 0);
const wait = createShelterWait(null);
const stops = [WAIT_NEAR, 10, -10, 20, 25, 26, 6, -30].map(x => ({ x, z: 0, tx: 1, tz: 0 }));
wait.frame(1, 1, 14, stops, [], [], ctx);
assert.deepEqual(wait.spots.map(s => s.x), [6, 10, -10, 20, 25].slice(0, WAIT_SH));
wait.frame(1, 2, 14, [stops[0]], [], [], ctx);
assert.equal(wait.stats.shelters, 0, 'shelter cutoff excludes the boundary');
console.log('[PASS] Regional visitor floors, holiday changes, stable entrance order, idle walkers, bay and shelter edges');
