// The course of a driving school from its baked pieces, and where a car stands on it: its wheels against lines and kerbs, its front against the lines across the road. Pure.
//   scripts/lib/grounds/training/course.mjs lays the pieces: start and finish at the beginning of the lower side, driven towards +u; the hill on the last stretch of that
//   side; the 40 m on the upper side, driven towards -u; the road across the middle with signals at its ends and the bays. Sizes: public/grounds/training/format.js.
import { BAY, HILL, JUNCTION, ROAD, START } from '../../grounds/training/format.js';
import { bayOutline, cornersOf } from '../../grounds/training/course.js';
import { inside } from '../golf/green-rules.js';

const { abs, cos, hypot, max, sin, PI } = Math;
const TYRE = .1;      // half the width of a tyre
const TOUCH = ROAD.line / 2 + TYRE;
const MOUTH = 8;      // metres along the road from a bay within which a car that turns in may cross the lines of the road. ESTIMATED
const wrap = a => Math.atan2(sin(a), cos(a));

/** Place [u, v] of the frame of a piece or of the course */
export function local(at, x, z) {
  const [s, c] = [sin(at.yaw), cos(at.yaw)];
  const [dx, dz] = [x - at.x, z - at.z];
  return [c * dx - s * dz, s * dx + c * dz];
}
export function world(at, u, v) {
  const [s, c] = [sin(at.yaw), cos(at.yaw)];
  return [at.x + c * u + s * v, at.z - s * u + c * v];
}

/** Courses among the things of a school: { start, loop: metres round, pieces, hill, cores, arms, bays, fast: [u, u, v], signals } in the frame of the start line */
export function coursesOf(things) {
  const near = 0.6;
  return things.filter(t => t.kind === 'bar' && abs(t.size - START) < .05).flatMap(start => {
    const at = t => local(start, t.x, t.z);
    const straight = things.filter(t => t.kind === 'bar' && abs(t.size - START) >= .05 && abs(wrap(t.yaw - start.yaw - PI)) < .05).map(at);
    const from = straight.find(([u, v]) => abs(u + 1) < near && v < -20);
    const to = from && straight.find(([u, v]) => abs(u - 39) < near && abs(v - from[1]) < near);
    if (!to) return [];
    const b = -from[1];
    const box = (ROAD.turn + ROAD.half + ROAD.kerb) / 2;
    // the bends lie this far inside the corners of the loop
    const corner = ROAD.turn - box;
    const right = max(...things.filter(t => t.kind === 'bend').map(at).filter(([u, v]) => u > 10 && u < 160 && (abs(v + corner) < near || abs(v + b - corner) < near)).map(p => p[0]));
    if (!Number.isFinite(right)) return [];
    const a = right + 2 * ROAD.turn - box + 1;
    const left = -ROAD.turn - 1;
    const mine = things.filter(t => {
      const [u, v] = at(t);
      return u > left - 6 && u < left + a + 6 && v > -b - 6 && v < 6;
    });
    const of = kind => mine.filter(t => t.kind === kind);
    return [{
      start, a, b, loop: 2 * (a + b), middle: world(start, left + a / 2, -b / 2),
      pieces: mine.filter(t => ['road', 'bend', 'core', 'hill', 'bay'].includes(t.kind)),
      hill: of('hill')[0] || null, cores: of('core'), arms: of('arm'), bays: of('bay'),
      // a course beside this one may have its signals near by
      signals: of('signal').filter(s => mine.some(t => t.kind === 'arm' && hypot(t.x - s.x, t.z - s.z) < 8)), fast: { from: 39, to: -1, v: -b },
    }];
  });
}

const outlines = new WeakMap();
const outlineOf = t => {
  if (!outlines.has(t)) outlines.set(t, t.kind === 'bay' ? bayOutline(t.side) : cornersOf(t.arms).flat());
  return outlines.get(t);
};

/** Metres to the right of the middle line for who goes on along +u of a piece, or null where the place is not on it */
function across(t, u, v) {
  if (t.kind === 'road' || t.kind === 'hill') return abs(u) <= t.piece.w / 2 + .15 && abs(v) <= ROAD.half ? v : null;
  if (t.kind !== 'bend') return null;
  const m = t.piece.w / 2;
  const d = hypot(u + m, v - m);
  return u >= -m - .15 && v <= m + .15 && abs(d - ROAD.turn) <= ROAD.half ? ROAD.turn - d : null;
}
const holds = (t, u, v) => (t.kind === 'core' || t.kind === 'bay' ? inside(outlineOf(t), u, v) : across(t, u, v) !== null);

/** The way of the middle line at a place, as a yaw of the world for who goes along +u */
function along(t, u, v) {
  if (t.kind !== 'bend') return t.yaw + PI / 2;
  const m = t.piece.w / 2;
  return t.yaw + PI / 2 - Math.atan2(u + m, m - v);
}

/** Front, wheels and heading of a car { x, z, yaw, long, wide }: in the game it drives towards (-sin yaw, -cos yaw) */
export function bodyOf({ x, z, yaw, long, wide }) {
  const [fx, fz] = [-sin(yaw), -cos(yaw)];
  const at = (ahead, right) => [x + fx * ahead - fz * right, z + fz * ahead + fx * right];
  const w = wide / 2 - TYRE - .03;
  return { heading: Math.atan2(fx, fz), front: at(long / 2, 0), axle: at(long * .3, 0), wheels: [at(long * .3, -w), at(long * .3, w), at(-long * .3, -w), at(-long * .3, w)] };
}

/**
 * What the lines of the course say of a car:
 *   off: a wheel on a kerb or beyond, line: a wheel on a line of the road, start: metres of its front past the start line (null when not in that lane),
 *   hill: metres of its front axle past the foot of the hill (null), fast: on the 40 m, bay: { t, in, check, line } or null, stop: { core, arm, past } the stop line it comes
 *   to, core: the junction it stands in, free: on a plain stretch of road
 */
export function observe(course, car) {
  const body = bodyOf(car);
  const out = { off: false, line: false, start: null, hill: null, fast: false, bay: null, stop: null, core: null, free: false };
  const near = course.pieces.filter(t => hypot(t.x - car.x, t.z - car.z) < t.r + car.long);
  const inBay = course.bays.find(t => {
    const [u, v] = local(t, car.x, car.z);
    return abs(u) < BAY.long / 2 && abs(v) < t.piece.d / 2;
  });
  const byBay = course.bays.some(t => {
    const [u, v] = local(t, ...body.axle);
    return abs(v) < MOUTH && u > -BAY.long / 2 - 2 * ROAD.half && u < BAY.long / 2;
  });
  const byJunction = course.arms.some(t => {
    const [u, v] = local(t, ...body.axle);
    return abs(u) < t.piece.w / 2 + 1.5 && abs(v) < ROAD.half;
  });
  if (inBay) out.bay = { t: inBay, in: 0, check: false, line: false };
  let plain = 0;
  for (const [x, z] of body.wheels) {
    let on = null;
    for (const t of near) {
      const [u, v] = local(t, x, z);
      if (!holds(t, u, v)) continue;
      on = t;
      if (t.kind === 'core') out.core = t;
      const d = across(t, u, v);
      if (d === null) continue;
      plain++;
      const right = cos(along(t, u, v) - body.heading) >= 0 ? d : -d;
      if (!byBay && !byJunction && (right < TOUCH || right > ROAD.edge - TOUCH)) out.line = true;
      break;
    }
    if (inBay) {
      const [u, v] = local(inBay, x, z);
      const P = outlineOf(inBay);
      const deep = v * inBay.side - BAY.lane / 2;
      if (deep > .3 && abs(u) < BAY.bay / 2 + 1) {
        out.bay.in++;
        if (abs(deep - (BAY.deep - BAY.check)) < .075 + TYRE) out.bay.check = true;
      }
      if (u > -BAY.long / 2 + .4 && ![[TOUCH, 0], [-TOUCH, 0], [0, TOUCH], [0, -TOUCH]].every(([p, q]) => inside(P, u + p, v + q))) out.bay.line = true;
    } else if (!on) out.off = true;
  }
  {
    const [u, v] = local(course.start, ...body.front);
    if (v > -.3 && v < ROAD.half && u > -20 && u < 20 && cos(course.start.yaw + PI / 2 - body.heading) > .9) out.start = u;
    if (abs(v - course.fast.v) < ROAD.half && u < course.fast.from && u > course.fast.to && cos(course.start.yaw - PI / 2 - body.heading) > .5) out.fast = true;
  }
  if (course.hill) {
    const [u, v] = local(course.hill, ...body.axle);
    if (abs(v) < ROAD.half && abs(u) < HILL.long / 2 && cos(course.hill.yaw + PI / 2 - body.heading) > .5) out.hill = u + HILL.long / 2;
  }
  for (const t of course.arms) {
    // the junction lies on the side of -u, who comes drives towards it on the side of -v; the line lies 2 m past the crossing
    const [u, v] = local(t, ...body.front);
    if (v > 0 || v < -ROAD.half || abs(u) > 9 || cos(t.yaw - PI / 2 - body.heading) < .7) continue;
    const line = -t.piece.w / 2 + .15 + JUNCTION.walk + JUNCTION.before + JUNCTION.stop;
    out.stop = { arm: t, core: course.cores.reduce((a, b) => (hypot(a.x - t.x, a.z - t.z) < hypot(b.x - t.x, b.z - t.z) ? a : b)), past: line - u };
  }
  out.free = plain === 4 && !out.bay && !byBay && !byJunction && out.hill === null && !out.fast && !out.core && !(out.stop && out.stop.past > -12);
  return out;
}

export const ZONE = [1, HILL.high / HILL.up - 1]; // metres past the foot of the hill between which one stops
export const CREST = HILL.high / HILL.up + 1;

/** Seconds of a whole round of signals, and of its parts. ESTIMATED: the rule only asks for signals */
export const SIGNAL = { green: 11, amber: 3, clear: 1 };
const HALF = SIGNAL.green + SIGNAL.amber + SIGNAL.clear;
/** 'green', 'amber' or 'red' for who comes along an arm at a time in seconds. Arms that face each other go together */
export function lightOf(core, arm, t) {
  const [u, v] = local(core, arm.x, arm.z);
  const shift = abs(u) > abs(v) ? 0 : HALF;
  const p = ((t + shift + (abs(core.x) + abs(core.z)) % 7) % (2 * HALF) + 2 * HALF) % (2 * HALF);
  return p < SIGNAL.green ? 'green' : p < SIGNAL.green + SIGNAL.amber ? 'amber' : 'red';
}
