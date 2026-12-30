// For tests/countryside-players*.mjs: the pitches of the tiles, a game put on one of them, and what every game has to keep to.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TILE, decodeTile } from '../../public/grounds/format.js';
import { decode as decodeGolf } from '../../public/grounds/golf/format.js';
import { courtsOf } from '../../public/grounds/pitches/parts.js';
import { itemOf } from '../../public/grounds/pitches/real.js';
import { NETS, isHalf } from '../../public/grounds/pitches/marks/courts.js';
import { TALL } from '../../public/countryside/people/body.js';
import { MEETS } from '../../public/countryside/people/crews/players/script.js';
import { stageOf } from '../../public/countryside/people/crews/players/pitches.js';
import { perform } from '../../public/countryside/people/crews/players/stage.js';
import { thingsOn } from '../../public/countryside/people/crews/players/places.js';
import { FARAWAY, posed } from './country-people.mjs';

const { abs, cos, hypot, max, min, sin } = Math;
const DIR = new URL('../../public/data/grounds/', import.meta.url);

function* rows(group) {
  for (const f of readdirSync(DIR).filter(f => f.startsWith(group + '_')).sort()) {
    const [, gx, gz] = f.slice(0, -4).split('_').map(Number);
    for (const row of decodeTile(readFileSync(new URL(f, DIR)))) yield [row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10];
  }
}
export const allPitches = () => Array.from(rows('pitches'), r => itemOf(...r));
export const allGolf = () => Array.from(rows('golf'), r => decodeGolf(...r));

/** Up to `most` of a list, evenly spread, the smallest and the largest among them */
export function spread(list, most, size = i => i.pitch.long) {
  const sorted = [...list].sort((a, b) => size(a) - size(b));
  if (sorted.length <= most) return sorted;
  return Array.from({ length: most }, (_, i) => sorted[Math.round(i * (sorted.length - 1) / (most - 1))]);
}

/** Courts of a pitch as the crews know them, a few of many */
export function someCourts(p) {
  if (p.kind === 'basketball') return courtsOf(p).slice(0, 2).flatMap(c => (isHalf(c.kind, c.long, c.wide) ? [1] : [1, -1]).map(way => ({ u: c.u, v: c.v, hoop: { c, way } })));
  if (!p.cols) return [null];
  const all = courtsOf(p);
  return all.length > 2 ? [all[0], all.at(-1)] : all;
}

/** The people of a game on a pitch: { scene, spot, cast } */
export function play(item, court, who, seed, day, env) {
  const { scene, spot } = stageOf(item.pitch, item.parts, court, who, seed, day, env, 16);
  const cast = [];
  for (const _ of perform(scene, spot, env, seed, a => cast.push(a)));
  return { scene, spot, cast };
}

const MIDDLE = { p: [0, 0, 0], n: [0, 1, 0], part: 14.5 };
/** Where somebody stands, or the middle of a ball, at a time: { x, y, z, yaw } */
export function tracker(a) {
  const f = posed(a);
  return t => {
    const q = f(MIDDLE, t, ...FARAWAY);
    return { x: q.x, y: q.p[1], z: q.z, yaw: q.yaw, go: q.go };
  };
}
const local = (p, x, z) => [cos(p.yaw) * (x - p.x) - sin(p.yaw) * (z - p.z), sin(p.yaw) * (x - p.x) + cos(p.yaw) * (z - p.z)];

/**
 * One loop of a game, looked at from moment to moment. Answers what was seen: { fastest, nearest, flights }
 * edge: metres people may be beyond the pitch, pace: metres a second nobody passes
 */
export function watch(item, { scene, spot, cast }, env, { pace = 6.2, step = .4, name = '' } = {}) {
  const p = item.pitch;
  const solids = thingsOn(p, item.parts);
  const people = cast.filter(a => !a.small);
  const ways = people.map(tracker);
  const loop = scene.beat * 12;
  let [fastest, close] = [0, 0];
  let count = 0;
  let before = null;
  for (let t = 0; t < loop; t += step) {
    const now = ways.map(w => w(t));
    now.forEach((q, i) => {
      const who = `${name}: ${people[i].role} at ${t.toFixed(1)} s`;
      assert(Number.isFinite(q.x + q.y + q.z + q.yaw), who);
      const [u, v] = local(p, q.x, q.z);
      if (p.kind !== 'baseball') assert(abs(u) < p.long / 2 + .02 && abs(v) < p.wide / 2 + .02, `${who} is off the ground: ${u.toFixed(1)}, ${v.toFixed(1)} on ${p.long} x ${p.wide}`);
      for (const [a, b, r] of solids) assert(hypot(a - u, b - v) > r - .02, `${who} stands in something at ${a.toFixed(1)}, ${b.toFixed(1)}`);
      const high = q.y - env.H(q.x, q.z);
      assert(high > -.12 && high < .3, `${who} is ${high.toFixed(2)} m over the ground`);
      if (before) fastest = max(fastest, hypot(q.x - before[i].x, q.z - before[i].z) / step);
      for (let j = 0; j < i; j++) { count++; if (hypot(q.x - now[j].x, q.z - now[j].z) < .4) close++; }
    });
    before = now;
  }
  assert(fastest < pace, `${name}: ${fastest.toFixed(1)} m/s`);
  assert(close <= count * .002 + 1, `${name}: ${close} times two in one place`);
  return { fastest };
}

/** At every beat somebody's act meets the ball where it is, and the ball touches the ground of the court but does not go into it */
export function checkBalls({ scene, spot, cast }, env, name) {
  const balls = cast.filter(a => a.small);
  const people = cast.filter(a => !a.small);
  let met = 0;
  scene.balls.forEach((b, j) => {
    const at = tracker(balls[j]);
    for (let k = 0; k < 12; k++) {
      const t = k * scene.beat + (b.delay || 0) + 1e-3;
      const q = at(t);
      if (b.path[k] >= 8 * 64) continue;
      const [x, z] = spot.at(b.at[k][0], b.at[k][1]);
      assert(hypot(q.x - x, q.z - z) < .1, `${name}: the ball is elsewhere on beat ${k}`);
      if (b.at.every(p => p === b.at[0])) continue; // lies there all the time
      scene.people.forEach((p, i) => {
        if (!(p.act[k] in MEETS) || p.act[k] === 'crouch' || (p.delay || 0) !== (b.delay || 0)) return;
        const body = tracker(people[i])(t);
        const [left, high, ahead] = MEETS[p.act[k]];
        const ball = [body.x + cos(body.yaw) * left + sin(body.yaw) * ahead, body.z - sin(body.yaw) * left + cos(body.yaw) * ahead];
        if (hypot(body.x - q.x, body.z - q.z) > 1.6) return; // another has it
        assert(hypot(ball[0] - q.x, ball[1] - q.z) < .15 && abs(q.y - body.y - high) < .25, `${name}: ${p.role} misses the ball on beat ${k} (${p.act[k]}) by ${hypot(ball[0] - q.x, ball[1] - q.z).toFixed(2)} m, ${(q.y - body.y - high).toFixed(2)} m high`);
        met++;
      });
    }
    for (let t = 0; t < 12 * scene.beat; t += scene.beat / 9) {
      const q = at(t);
      const high = q.y - env.H(q.x, q.z);
      assert(high < -5 || high > -.08, `${name}: the ball is ${high.toFixed(2)} m in the ground`);
      assert(high < 40, `${name}: the ball is ${high.toFixed(1)} m up`);
    }
  });
  return met;
}

/** The ball crosses the middle over the net. Answers how often */
export function checkNet({ scene, spot, cast }, court, kind, name) {
  const at = tracker(cast.find(a => a.small));
  const top = NETS[kind][0];
  let over = 0;
  let last = null;
  for (let t = 0; t < 12 * scene.beat; t += .01) {
    const q = at(t);
    const [a, b] = spot.back(q.x, q.z);
    const high = q.y - spot.y(a, b);
    if (last !== null && last * a < 0 && high > -1 && abs(a) < 1 && abs(b) < court.wide / 2 + NETS[kind][3]) {
      assert(high > top + .02, `${name}: through the net at ${high.toFixed(2)} m, ${(t / scene.beat).toFixed(1)} beats`);
      over++;
    }
    last = a;
  }
  return over;
}
export const tallOf = a => a.size * TALL;
export const box = (list, f) => [min(...list.map(f)), max(...list.map(f))];
