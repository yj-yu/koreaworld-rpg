import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {airports} from '../public/airports/layout.js';
import {hubOf} from '../public/airports/hub-flights.js';
import {domesticTerminal, itinerary} from '../public/airports/service.js';
import {decode, destinations} from '../public/airports/timetable-core.js';

const table = decode(JSON.parse(readFileSync('public/data/airports/domestic-flights.json', 'utf8')));
const angle = x => Math.abs(Math.atan2(Math.sin(x), Math.cos(x))) * 180 / Math.PI;
let checked = 0, peak = 0, slowest = Infinity;

// Locate both transitions from the stage actually returned to the passenger.
// Taxi lengths vary between runways and between gates at a hub.
function transition(route, low, high, next) {
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    if (route.pose(mid).stage === next) high = mid;
    else low = mid;
  }
  return (low + high) / 2;
}

function checkJoin(route, t, id) {
  const dt = .0001;
  const a = route.pose(t - dt), b = route.pose(t), c = route.pose(t + dt);
  // Compare independent finite differences. A position-only check misses
  // the old stop and restart at the same coordinates.
  for (const axis of ['x', 'y', 'z']) {
    const before = (b[axis] - a[axis]) / dt, after = (c[axis] - b[axis]) / dt;
    assert.ok(Math.abs(before - after) < .1, [id, axis, before, after]);
  }
  assert.ok(angle(c.yaw - a.yaw) < .02, id);
}

for (const field of airports) for (const code of destinations(table, field.code)) {
  const target = airports.find(a => a.code === code), terminal = domesticTerminal(field);
  const gate = hubOf(field, terminal)?.gates[0] || terminal;
  const id = field.code + ' to ' + code;
  const route = itinerary(field, gate, target, {slot: 1, at: 120});
  const start = transition(route, route.taxi, route.taxi + 24, 'cruise');
  let right = start + 1;
  while (right < route.duration && route.pose(right).stage === 'cruise') right++;
  assert.equal(route.pose(right).stage, 'approach', id);
  const end = transition(route, right - 1, right, 'approach');
  // Jump between distant parts of the path. Camera direction should
  // follow the two flanking positions on both outbound and reverse taxi.
  const lastTaxi = transition(route, end, route.duration - 6.01, 'arrive');
  for (const f of [.75, .01, .99, .25, .5, 0]) {
    for (const [from, to] of [[6, route.taxi], [lastTaxi, route.duration - 6]]) {
      const sec = from + f * (to - from);
      const a = route.pose(Math.max(from, sec - .32));
      const b = route.pose(Math.min(to, sec + .32));
      const expected = Math.atan2(b.x - a.x, b.z - a.z);
      assert.ok(angle(route.pose(sec).yaw - expected) < .001, id + ' ground heading at ' + sec);
    }
  }
  checkJoin(route, start, id);
  checkJoin(route, end, id);
  let prev = route.pose(start);
  // Inspect consecutive camera headings and actual horizontal progress,
  // particularly on routes where the runway points away from the other field.
  for (let i = 1; i < (end - start) * 30; i++) {
    const p = route.pose(start + i / 30);
    const dx = p.x - prev.x, dz = p.z - prev.z;
    const speed = Math.hypot(dx, dz) * 30, turn = angle(p.yaw - prev.yaw);
    assert.ok(p.y <= 3100.001 && p.y >= Math.min(field.y, target.y) + 253, id);
    assert.ok(turn < 1.5, [id, turn]);
    assert.ok(speed > 70, [id, speed]);
    assert.ok(angle(p.yaw - Math.atan2(dx, dz)) < 1, id);
    peak = Math.max(peak, turn);
    slowest = Math.min(slowest, speed);
    prev = p;
  }
  checked++;
}
assert.ok(checked >= 30);
console.log('PASS', checked, 'domestic routes, maximum degrees per 30 Hz frame', peak.toFixed(3),
  'minimum horizontal game speed', slowest.toFixed(1));
