// The rides of the mapped coasters, computed again from the stored knots: a train gets round, nobody is pressed or lifted more than the limits, and the track keeps clear of
// the ground, of roofs and roads and of itself. The lines stay with the map
import assert from 'node:assert/strict';
import { TYPES } from '../public/grounds/rides/format.js';
import { builtTracks } from '../scripts/lib/grounds/rides/built.mjs';
import { unfold } from '../scripts/lib/grounds/rides/folds.mjs';
import { G, LIFT, LIMITS, after, banked, felt, loopOf, rides } from '../scripts/lib/grounds/rides/physics.mjs';
import { broken } from '../scripts/lib/grounds/rides/profile.mjs';
import { countTracks, readTracks } from '../scripts/lib/grounds/rides/tracks.mjs';
import { bends, wayOf } from '../scripts/lib/grounds/rides/way.mjs';
import { fromSegment, lengthOf } from '../scripts/lib/grounds/shapes.mjs';

const close = (a, b, e, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);

// ---- the physics by itself ----

assert(after(0, -10, 10) < 2 * G * 10 && after(0, -10, 10) > 2 * G * 10 * .9, 'a fall gives speed, less what is lost on the way');
assert(after(50, 5, 20) < 0, 'and 50 m2/s2 do not carry a train 5 m up');
const flat = felt(20 ** 2, 0, 0, 1 / 30);
close(flat.side, 400 / 30 / G, 1e-9);
close(banked(flat, flat.bank).side, 0, 1e-9, 'a full bank takes the side force');
const loop = loopOf(14);
close(Math.max(...loop.points.map(p => p[1])), loop.high, 1e-9);
const [least, most] = [rides(loop).least, rides(loop).most];
assert(most > least && least > 2 * G * loop.high, 'a train that can go over the top is not pressed too hard at the foot');

// ---- folds ----

const straight = Array.from({ length: 41 }, (_, i) => [i * 2, 0]);
assert.equal(unfold([...straight, [80, 60], [0, 60]], true).loops.length, 0);
const folded = unfold([[0, 0], [50, 0], [34, .5], [90, 1], [90, 60], [0, 60]], true);
assert(folded.loops.length === 1 && Math.abs(folded.loops[0].x - 42) < 2 && folded.loops[0].wide < 16, 'two sharp turns on one line are a loop');

// ---- every track of the map ----

assert.equal(countTracks()['not decided'], undefined, 'each mapped piece is built or left out for a reason');
const built = builtTracks();
const lines = new Map(readTracks().map(t => [t.id, t]));
const said = [];
for (const t of built) {
  const { points, closed } = lines.get(t.id);
  const ring = closed ? [...points, points[0]] : points;
  for (const p of t.points) {
    if (p.loop) continue;
    const off = Math.min(...ring.slice(1).map((q, i) => fromSegment(p.x, p.z, ring[i], q)));
    assert(off < 3.3, `${t.type}: ${off.toFixed(1)} m from the line of the map`);
  }
  if (t.ride) {
    const { ride, h, n, lift, brakes, loops, bank } = { ...t.ride, bank: t.ride.ride.bank };
    assert.deepEqual(broken(t.ride), [], t.id);
    for (let i = 0; i < n; i++) {
      assert(ride.v2[i] > 0, `speed at ${i} m is a real number`);
      assert(Math.abs(bank[i]) <= LIMITS.bank + 1e-9);
      if (i > lift && i <= brakes) assert(ride.up[i] <= LIMITS.up && ride.up[i] >= LIMITS.down && Math.abs(ride.side[i]) <= LIMITS.side);
    }
    // no more height than the lift gives, and never more energy than before
    let energy = Infinity;
    for (let i = lift + 1; i < n; i++) {
      const e = ride.v2[i] / 2 + G * h[i];
      assert(e <= energy + 1e-6, `energy comes from nowhere at ${i} m`);
      energy = e;
    }
    const steep = Math.max(...Array.from({ length: t.ride.liftTo - t.ride.liftFrom }, (_, i) => h[t.ride.liftFrom + i + 1] - h[t.ride.liftFrom + i]));
    assert(steep <= LIFT.slope * 1.15, `the lift is ${steep.toFixed(2)} steep`);
    assert(n > lengthOf(points) * .8, 'the whole length of the map');
    const fast = Math.sqrt(Math.max(...ride.v2)) * 3.6;
    said.push(`${n} m, ${(Math.max(...h) - t.ride.level).toFixed(0)} m high, ${fast.toFixed(0)} km/h, ${loops.length} loops`);
  } else {
    // slides and the coaster on the mountain only go down, apart from its lift; the others stay near the ground
    for (const p of t.points) {
      const over = p.y - t.relief.at(p.x, p.z);
      assert(over > .5 && over < 9, `${t.type} ${over.toFixed(1)} m over the ground`);
    }
    const way = wayOf(points, { closed });
    assert(Math.max(...bends(way, closed).map(Math.abs)) < 1, t.type);
    if (t.type === 'tube') for (let i = 12; i < t.points.length; i++) assert(t.points[i].y < t.points[i - 12].y + .4, 'a slide runs down');
  }
  // pieces follow one another without a gap, and no support stands under a point that has none
  const sites = t.sites;
  for (let i = 1; i < sites.length; i++) {
    const [a, b] = [sites[i - 1].points.at(-2), sites[i].points[1]];
    if (Math.abs(a.s - b.s) < .5) close(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), 0, 1e-9, 'a gap in the track');
  }
  assert(sites.reduce((s, q) => s + q.points.length - 3, 0) > 20 && sites.every(q => TYPES[q.type] === t.type));
  for (const s of sites) for (const p of s.posts) assert(p.at >= 1 && p.at < s.points.length - 1);
}
assert.equal(built.length, 7);
console.log(`[PASS] ${built.length} tracks of the map can be ridden:`, said.join('; '));
