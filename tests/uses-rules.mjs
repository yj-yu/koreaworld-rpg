// The physics and rules behind what one can do at the grounds outside Seoul, and that they fit every baked basket, goal, track, green, slide and seat.
import assert from 'node:assert/strict';
import { rowsOf } from './lib/uses-game.mjs';
import { decodePitch } from '../public/grounds/pitches/format.js';
import { itemOf } from '../public/grounds/pitches/real.js';
import { decode as decodeGolf } from '../public/grounds/golf/format.js';
import { decodePlayground } from '../public/grounds/playgrounds/format.js';
import { decodeThing } from '../public/grounds/points/format.js';
import { G, ball, fly, speedTo } from '../public/uses/ball/flight.js';
import * as hoop from '../public/uses/ball/hoop-rules.js';
import { hoopsOf } from '../public/uses/ball/hoops.js';
import * as goal from '../public/uses/ball/goal-rules.js';
import * as lap from '../public/uses/run/lap-rules.js';
import * as green from '../public/uses/golf/green-rules.js';
import { CLUBS, carryOf } from '../public/uses/golf/flight.js';
import { meets } from '../public/uses/golf/range.js';
import { createSlide, createSwing } from '../public/uses/play/swing-rules.js';
import { slidesOf } from '../public/uses/play/slide.js';
import { seatOf } from '../public/uses/rest/bench.js';
import { bearing, pointOf, wordsOf } from '../public/uses/rest/read.js';
import { createCharge } from '../public/uses/charge.js';

const close = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} instead of ${b}`);

// ---- a ball in the air keeps to the parabola, whatever the length of a frame
for (const frame of [1 / 144, 1 / 60, 1 / 20]) {
  const b = ball(.1, [0, 0, 0], [6, 9, 0]);
  for (let t = 0; t < 1.5 - 1e-9; t += frame) fly(b, frame, () => {});
  close(b.p[0], 6 * b.t, 1e-6, 'along');
  close(b.p[1], 9 * b.t - G * b.t * b.t / 2, 1e-3, 'up');
}
close(speedTo(10, 0, Math.PI / 4), Math.sqrt(G * 10), 1e-9, 'speed for 10 m');

// ---- baskets
const pitches = rowsOf('pitches').map(({ row, x, z }) => decodePitch(row, x, z));
const hoops = pitches.filter(p => p.kind === 'basketball').flatMap(pitch => hoopsOf({ pitch }));
assert.ok(hoops.length > 3000);
for (const h of hoops) {
  close(Math.hypot(h.ring[0] - h.board[0], h.ring[1] - h.board[1]), .375 * Math.max(.6, h.k), 1e-6, 'ring before the board');
  assert.ok(Math.hypot(h.foot[0] - h.ring[0], h.foot[1] - h.ring[1]) > 1.4, 'the post stands behind');
}
const court = hoops.find(h => h.k === 1);
const throwFrom = (h, along, across, power, off = 0) => {
  const [x, z] = [0, 1].map(i => h.ring[i] + h.out[i] * along + h.side[i] * across);
  const b = hoop.shoot(h, x, 0, z, Math.atan2(h.ring[0] - x, h.ring[1] - z) + off, power);
  for (let i = 0; i < 300 && b.bounces < 2; i++) hoop.step(b, h, hoop.RING.high, 0, 1 / 60);
  return b;
};
for (const h of [court, hoops.reduce((a, b) => (b.k < a.k ? b : a))]) {
  const free = 5.8 * h.k - h.basket + .2;
  const at = (a, c) => hoop.lineAt(h, ...[0, 1].map(i => h.ring[i] + h.out[i] * a + h.side[i] * c));
  assert.equal(at(free, 0), 'free');
  assert.equal(at(free - 1, 0), 'two');
  assert.equal(at(6.75 * h.k + .1, 0), 'three');
  assert.equal(at(6.3 * h.k, 1.9 * h.k), 'two');
  assert.equal(at(0, h.wide / 2 - .5 * h.k), 'three', 'the corner');
  for (const d of [2, free, 6.75 * h.k + .2, 9]) {
    const need = hoop.needed(d);
    assert.ok(need > .02 && need < .95, `within the meter from ${d} m: ${need}`);
    assert.ok(throwFrom(h, d, 0, need).in, 'the line of the meter leads into the ring from ' + d);
    assert.ok(!throwFrom(h, d, 0, need - .12).in && !throwFrom(h, d, 0, Math.min(1, need + .2)).in, 'a bad throw misses');
    assert.ok(!throwFrom(h, d, 0, need, .5).in, 'and one to the side');
  }
}
// off the board: a throw that is a little too long may still go in
{
  let glass = 0;
  const h = court;
  const from = [0, 1].map(i => h.ring[i] + h.out[i] * 3);
  const depth = p => (p[0] - h.board[0]) * h.out[0] + (p[2] - h.board[1]) * h.out[1];
  const beside = p => (p[0] - h.board[0]) * h.side[0] + (p[2] - h.board[1]) * h.side[1];
  for (let p = 0; p < 1; p += .004) {
    const b = hoop.shoot(h, from[0], 0, from[1], Math.atan2(h.ring[0] - from[0], h.ring[1] - from[1]), p);
    for (let i = 0, was = depth(b.p); i < 400 && b.bounces < 2; i++) {
      hoop.step(b, h, hoop.RING.high, 0, 1 / 240);
      const now = depth(b.p);
      if (Math.abs(beside(b.p)) < .85 && b.p[1] > 2.95 && b.p[1] < 3.9) assert.ok(was * now > 0, 'nothing goes through the board');
      was = now;
    }
    glass += b.in && b.glass > 0;
  }
  assert.ok(glass > 5, 'bank shots exist');
}

// ---- goals
{
  const items = rowsOf('pitches').filter(({ row }) => ['soccer', 'yard', 'futsal'].includes(decodePitch(row, 0, 0).kind)).map(({ row, x, z }) => itemOf(row, x, z));
  for (const item of items) {
    const sites = item.parts.filter(s => s.part === 'goal').map(goal.goalAt);
    assert.equal(sites.length, 2);
    for (const g of sites) close(Math.hypot(g.mark[0] - g.line[0], g.mark[1] - g.line[1]), g.far, 1e-6, 'the mark');
    assert.ok(sites[0].far * 2 < item.pitch.lineLong);
  }
  const g = goal.goalAt(items.find(i => i.pitch.lineLong > 100).parts.find(s => s.part === 'goal'));
  const to = Math.atan2(g.out[0], g.out[1]);
  const kick = (power, off, k = null) => {
    const b = goal.kick(g, 0, to + off, power);
    let what = '';
    for (let i = 0; i < 500 && !what; i++) {
      if (k) goal.slide(k, b, g, 1 / 60);
      what = goal.step(b, g, 0, k, 1 / 60);
    }
    for (let i = 0; i < 60; i++) goal.step(b, g, 0, k, 1 / 60);
    return { what, b };
  };
  assert.equal(g.far, 11);
  for (const [power, off, what] of [[.4, 0, 'goal'], [.5, .25, 'goal'], [.5, .5, 'wide'], [1, 0, 'high'], [0, 0, 'goal']]) assert.equal(kick(power, off).what, what, `power ${power}, ${off} rad`);
  const { b } = kick(.6, .1);
  const d = (b.p[0] - g.line[0]) * g.out[0] + (b.p[2] - g.line[1]) * g.out[1];
  assert.ok(d > 0 && d < g.deep, 'the net holds the ball: ' + d);
  assert.equal(kick(.4, 0, goal.keeper()).what, 'saved');
  assert.equal(kick(.55, .28, goal.keeper()).what, 'goal', 'a hard one into the corner beats the board');
  assert.equal(kick(.5, Math.atan2(g.wide / 2 + .06, 11 + .06)).what, 'post');
}

// ---- tracks: the lap of the data, the same for each lane, and the start of an outer lane farther on
const tracks = pitches.filter(p => p.kind === 'track');
assert.ok(tracks.length > 400);
for (const t of tracks) {
  const long = lap.longOf(t, 1);
  if (t.lap) close(long, t.lap, 1.5, 'the first lane of a track of ' + t.lap); // 0: a track of no usual length
  for (const n of [1, t.lanes]) {
    const from = lap.staggerOf(t, n);
    const run = lap.createLap(t, n);
    let what = '';
    let d = 0;
    for (; !what && d < long + 5; d += .25) {
      const { at, way } = lap.placeAt(t, n, from + d);
      if (d === 0) close(Math.hypot(...way), 1, 1e-9, 'way');
      assert.equal(lap.laneAt(t, ...at), n);
      what = run.step(.05, ...at);
    }
    assert.equal(what, 'finish', `lane ${n} of a lap of ${t.lap}`);
    close(d, long, 2, 'metres run');
  }
}
{
  const t = tracks.find(q => q.lap === 400);
  close(lap.staggerOf(t, 2), 7.04, .1, 'World Athletics puts the second lane 7.04 m ahead');
  const back = lap.createLap(t, 1);
  for (let d = 0; d < 500; d += .5) assert.equal(back.step(.1, ...lap.placeAt(t, 1, 900 - d).at), '', 'the wrong way round never ends');
  const cut = lap.createLap(t, 1);
  let what = '';
  for (let k = 0; !what && k < 60; k++) what = cut.step(.1, 40 - k, 0);
  assert.equal(what, 'left', 'over the field it does not count');
  assert.equal(lap.clock(61.5), '1:01.50');
  assert.equal(lap.clock(9.876), '9.88');
}

// ---- greens
{
  const run = (yaw, power, high, hole = [1e3, 1e3]) => {
    const b = green.putt(0, 0, yaw, power);
    while (b.state === 'rolls') green.step(b, hole, high, 1 / 60);
    return b;
  };
  const level = () => 0;
  close(green.rolls(1.83), 9 * .3048, .01, 'the stimpmeter');
  close(run(0, .5, level).z, green.rolls(3.25), .05, 'on level ground');
  assert.ok(run(0, .5, (x, z) => .02 * z).z < run(0, .5, level).z && run(0, .5, (x, z) => -.02 * z).z > run(0, .5, level).z + 1);
  assert.ok(run(0, .5, x => .02 * x).x < -.3, 'it falls off to the lower side');
  assert.equal(run(0, .3, level, [0, 2.9]).state, 'in');
  assert.equal(run(0, .9, level, [0, 2.9]).state, 'still', 'too fast for the hole');
  assert.equal(run(0, .3, level, [.07, 2.9]).state, 'still', 'beside it');
  const steep = run(0, .4, (x, z) => .3 * x + .2 * z);
  assert.ok(steep.state === 'still' && steep.t < 40, 'however rough the terrain, the ball comes to rest');
  const all = rowsOf('golf').map(({ row, x, z }) => decodeGolf(row, x, z));
  let out = 0;
  for (const g of all.filter(s => s.kind === 'green')) out += !green.inside(g.P, ...g.pin);
  assert.equal(out, 0, 'every pin stands on its green');
  // nets of a range: the ball meets the one it flies at
  const net = { x: 0, z: 50, end: [20, 0] };
  close(meets(net, 0, 0, 0, 100), .5, 1e-9, 'net');
  assert.equal(meets(net, 0, 0, 0, 40), null);
  assert.equal(meets(net, 30, 0, 30, 100), null);
}
// average shots of the PGA Tour, see flight.js
{
  const shot = (speed, up, spin) => carryOf({ speed: [speed, speed], up, spin, runs: 0 }, 1);
  close(shot(74.7, 10.9, 2686).carry, 251, 12, 'driver');
  close(shot(53.6, 16.3, 7097).carry, 157, 8, 'iron 7');
  close(shot(45.6, 24.2, 9304).carry, 124, 12, 'pitching wedge');
  const far = CLUBS.map(c => carryOf(c, 1).carry);
  assert.ok(far[0] > far[1] && far[1] > far[2]);
  for (const c of CLUBS) assert.ok(carryOf(c, .5).carry < carryOf(c, 1).carry);
}

// ---- playgrounds
{
  const s = createSwing();
  let turns = 0;
  let was = 0;
  for (let t = 0; t < 60; t += 1 / 60) {
    if (Math.sign(s.v) !== Math.sign(was) && was) {
      turns++;
      s.push();
    }
    was = s.v;
    s.step(1 / 60);
  }
  close(60 / turns * 2, 2.9, .3, 'seconds of a swing on chains of 1.82 m');
  assert.ok(s.best > .8 && s.best < 1.25, 'high, but the chains stay tight: ' + s.best);
  const idle = createSwing();
  for (let i = 0; i < 600; i++) { idle.push(); idle.step(1 / 60); }
  assert.ok(idle.best < s.best, 'pushing all the time is no use');
  let n = 0;
  for (const { row, x, z } of rowsOf('playgrounds')) {
    for (const { path, foot, piece } of slidesOf(decodePlayground(row, x, z))) {
      n++;
      const slide = createSlide(path);
      let top = 0;
      let t = 0;
      for (; !slide.step(1 / 60) && t < 20; t += 1 / 60) top = Math.max(top, slide.v);
      assert.ok(t > .6 && t < 8 && top > 1 && top < 6, `a slide takes ${t} s, ${top} m/s`);
      assert.ok(Math.hypot(foot[0] - piece.x, foot[1] - piece.z) < 6);
    }
  }
  assert.ok(n > 1000, n + ' slides');
}

// ---- seats and signs
for (const { row, x, z } of rowsOf('points')) {
  const s = decodeThing(row, x, z);
  if (['bench', 'stool', 'block', 'round'].includes(s.kind)) {
    for (const [a, b] of [[0, 2], [1.5, -1], [-3, .2]]) {
      const q = seatOf(s, x + a, z + b);
      assert.ok(Math.hypot(q.x - x, q.z - z) <= s.r, 'on the bench');
      assert.ok(Math.hypot(q.out[0] - x, q.out[1] - z) < s.r + 1.2);
      close((q.out[0] - q.x) * Math.sin(q.yaw) + (q.out[1] - q.z) * Math.cos(q.yaw), Math.hypot(q.out[0] - q.x, q.out[1] - q.z), .02, 'one gets up the way one looks');
    }
  }
  if (s.name) for (const w of wordsOf(s.name)) assert.ok(w.length && !/[/;\n]/.test(w));
}
assert.deepEqual([0, 90, 180, 270].map(d => pointOf(bearing(d))), ['동', '남', '서', '북']);
assert.equal(bearing(-45), 45);

// ---- the meter
{
  const c = createCharge(1);
  assert.equal(c.step(.5, true), null, 'a key held from before does nothing');
  assert.equal(c.power, 0);
  c.step(.1, false);
  c.step(.1, true);
  for (let i = 0; i < 6; i++) c.step(.1, true);
  close(c.power, .6, 1e-9, 'fills');
  for (let i = 0; i < 6; i++) c.step(.1, true);
  close(c.power, .8, 1e-9, 'and empties again');
  close(c.step(.1, false), .8, 1e-9, 'fires');
  assert.equal(c.step(.1, false), null, 'once');
  c.step(.01, true);
  assert.equal(c.step(.01, false), null, 'a slip is no throw');
}
console.log(`uses-rules ok: ${hoops.length} baskets, ${tracks.length} tracks`);
