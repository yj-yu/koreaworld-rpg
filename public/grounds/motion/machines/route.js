// The way of a lesson over a training course, laid out by scripts/lib/grounds/training/course.mjs: once round it counter clockwise, over the hill and along the straight, and where
// there are a road across and bays a second time up to the middle, over it, backwards into a bay and out again. All in the frame of the course: its middle, u along its long side.
// Cars keep to the right. A way is told for the middle of the hind axle, which goes where the car looks.
import { BAY, CORE, HILL, ROAD, SPEED } from '../../training/format.js';

const { PI, abs, atan2, ceil, cos, hypot, max, min, round, sin, sqrt } = Math;
export const AXLE = 1.35;    // metres from the middle of the car to its hind axle
export const NOSE = 2.25;    // and to its front
export const LANE = 1.6;     // metres from the middle of the road to that of the lane
export const STEP = .5;      // metres from point to point
const TIGHT = 3;             // metres of the arc of the hind axle into the bay
const OFFSET = .4;           // metres that the car keeps to the side of the bay in its lane
const ARM = 4.6;             // metres of a road that a crossing and its stop line take, as in the bake
export const HALT = CORE + ARM - .3 + .5 + NOSE + AXLE; // from the middle of a junction to the hind axle of who waits at its line
export const PACE = { road: 5, straight: 6.6, hill: 4, lane: 2, back: 1, side: 2 }; // m/s, side: m/s2 across in a bend

/**
 * The course round its hill: { x, z, yaw, p, q, cores: [{ u, v }], bays: [u ...], hill: u } from the pieces near it, or null where it is not all there. p, q: half its middle line
 */
export function courseOf(hill, near) {
  const [s, c] = [sin(hill.yaw), cos(hill.yaw)];
  const local = o => ({ o, u: c * (o.x - hill.x) - s * (o.z - hill.z), v: s * (o.x - hill.x) + c * (o.z - hill.z) });
  const all = near.map(local);
  const box = (ROAD.turn + ROAD.half + ROAD.kerb) / 2 - ROAD.turn; // from the corner of the middle line to the middle of a bend's piece
  const bends = all.filter(t => t.o.kind === 'bend');
  const low = bends.filter(t => abs(t.v - box) < 1.5);
  const nearest = (list, side) => list.filter(t => t.u * side > 0).sort((a, b) => abs(a.u) - abs(b.u))[0];
  const [left, right] = [nearest(low, -1), nearest(low, 1)];
  if (!left || !right) return null;
  const over = bends.filter(t => abs(t.u - left.u) < 1.5 && t.v < -8).sort((a, b) => b.v - a.v)[0];
  if (!over || !bends.some(t => abs(t.u - right.u) < 1.5 && abs(t.v - over.v) < 1.5)) return null;
  const p = (right.u - left.u) / 2 - box;
  const q = (left.v - over.v) / 2 - box;
  const [mu, mv] = [(right.u + left.u) / 2, (left.v + over.v) / 2];
  const [x, z] = [hill.x + c * mu + s * mv, hill.z - s * mu + c * mv];
  const own = all.map(t => ({ o: t.o, u: t.u - mu, v: t.v - mv })).filter(t => abs(t.u) < p + 9 && abs(t.v) < q + 9);
  return {
    x, z, yaw: hill.yaw, p, q, hill: -mu, pieces: own.map(t => t.o),
    cores: own.filter(t => t.o.kind === 'core').map(({ u, v }) => ({ u, v })),
    bays: own.filter(t => t.o.kind === 'bay').map(t => t.u).sort((a, b) => a - b),
    cars: own.filter(t => t.o.kind === 'car' && onRoad({ p, q, cores: own.some(k => k.o.kind === 'core') }, t.u, t.v)).map(t => t.o),
  };
}

/** Whether a place lies on one of the roads that are driven on */
export function onRoad({ p, q, cores }, u, v) {
  const near = d => abs(d) < ROAD.half;
  return near(abs(v) - q) && abs(u) < p + ROAD.half || near(abs(u) - p) && abs(v) < q + ROAD.half || !!cores && near(v) && abs(u) < p;
}

/** Points of a line through corners [u, v, radius], every STEP metres: { u, v, yaw, turn (1 / m) }. The yaw is that of who goes along it, 0 along +v */
export function rounded(corners) {
  const out = [];
  let left = 0;
  const lay = (long, at) => {
    let d = left;
    for (; d < long; d += STEP) out.push(at(d));
    left = d - long;
  };
  const way = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return { l, du: (b[0] - a[0]) / l, dv: (b[1] - a[1]) / l }; };
  let from = corners[0];
  for (let i = 1; i < corners.length; i++) {
    const w = way(from, corners[i]);
    const next = corners[i + 1];
    const r = next ? corners[i][2] : 0;
    const n = next && way(corners[i], next);
    const cut = r; // all corners are square
    const long = max(0, w.l - cut);
    const yaw = atan2(w.du, w.dv);
    const start = from;
    lay(long, d => ({ u: start[0] + w.du * d, v: start[1] + w.dv * d, yaw, turn: 0 }));
    if (!next) break;
    const side = Math.sign(w.du * n.dv - w.dv * n.du); // 1: to the right, seen from above with u to the right and v down
    const [cu, cv] = [corners[i][0] - w.du * r + n.du * r, corners[i][1] - w.dv * r + n.dv * r];
    lay(r * PI / 2, d => {
      const a = d / r;
      return { u: cu + r * (w.du * sin(a) - n.du * cos(a)), v: cv + r * (w.dv * sin(a) - n.dv * cos(a)), yaw: yaw - side * a, turn: 1 / r };
    });
    from = [corners[i][0] + n.du * r, corners[i][1] + n.dv * r];
  }
  return out;
}

const square = ({ p, q }, u, v) => [u * (p + LANE), v * (q + LANE)];
const BIG = ROAD.turn + LANE;
/** Where a round begins: at the beginning of the lower side, just over the white line of the start */
export const startOf = ({ p, q }) => [-p + ROAD.turn + .1, q + LANE];

/** Forward from the lane of the bay, backwards into it, out the other way. u: middle of the parking lane, whose far end lies at -v */
function parking(u) {
  const lane = u + OFFSET;
  const mid = -ROAD.half - BAY.long / 2;
  const deep = u + BAY.lane / 2 + BAY.deep - .45 - (NOSE - AXLE + .02); // hind axle of the parked car
  const [turnV, bayV] = [mid - TIGHT, mid];
  const down = rounded([[lane, -LANE - 8], [lane, turnV]]).map(p => ({ ...p, lane: true }));
  const n = ceil(TIGHT * PI / 2 / STEP);
  const quarter = Array.from({ length: n + 1 }, (_, i) => i / n * PI / 2);
  // backwards: from heading -v at (lane, turnV) round to heading -u at (lane + TIGHT, bayV)
  const into = quarter.map(a => ({ u: lane + TIGHT * (1 - cos(a)), v: turnV + TIGHT * sin(a), yaw: PI + a, turn: 0, back: true }));
  const slide = (a, b, back) => {
    const m = max(1, round(abs(b - a) / STEP));
    return Array.from({ length: m + 1 }, (_, i) => ({ u: a + (b - a) * i / m, v: bayV, yaw: 3 * PI / 2, turn: 0, back, lane: !back }));
  };
  const rest = lane + TIGHT;
  // and out again: heading -u, round to +v
  const out = quarter.map(a => ({ u: rest - TIGHT * sin(a), v: bayV + TIGHT * (1 - cos(a)), yaw: 3 * PI / 2 + a, turn: 0, lane: true }));
  return { lane, down, legs: [into.slice(1), slide(rest, deep, true).slice(1), slide(deep, rest, false).slice(1), out.slice(1)], end: bayV + TIGHT };
}

/** The whole round: points { u, v, yaw, turn, back, lane, halt }. halt: seconds that one stands there, or { core, road } for the line before a junction */
export function routeOf(course, bay = 0) {
  const start = startOf(course);
  const corner = (u, v) => [...square(course, u, v), BIG];
  const crossed = course.cores.some(c => abs(abs(c.u) - course.p) < 1 && abs(c.v) < 1) && course.bays.length;
  const round1 = [start, corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1), start];
  let P = rounded(round1);
  if (crossed) {
    const { p } = course;
    const u = course.bays[bay % course.bays.length];
    const park = parking(u);
    const up = rounded([start, corner(1, 1), [p + LANE, -LANE, 6], [park.lane, -LANE, 4.5], [park.lane, -LANE - 8]]);
    const home = rounded([[park.lane, park.end], [park.lane, -LANE, 4], [-p - LANE, -LANE, 6], corner(-1, 1), start]);
    const halted = (list, seconds) => list.map((q, i) => (i === list.length - 1 ? { ...q, halt: seconds } : q));
    P = [...P, ...up, ...halted(park.down, 1.5), ...park.legs[0], ...halted(park.legs[1], 4), ...park.legs[2], ...park.legs[3], ...home];
  }
  P[P.length - 1] = { ...P.at(-1), halt: 0 };
  P[0] = { ...P[0], halt: 6 };
  // lines before the junctions, on the way to them
  let last = -99;
  P.forEach((q, i) => {
    if (q.back || q.lane || q.turn) return;
    const [du, dv] = [sin(q.yaw), cos(q.yaw)];
    for (const c of course.cores) {
      const [ahead, aside] = [(c.u - q.u) * du + (c.v - q.v) * dv, abs((c.u - q.u) * dv - (c.v - q.v) * du)];
      if (aside < 3 && ahead > HALT - STEP && ahead <= HALT && i - last > 6) {
        P[i] = { ...q, halt: { core: c, road: abs(du) > .7 ? 0 : 1 } };
        last = i;
      }
    }
  });
  // on the hill one stops half way up and drives on
  const foot = course.hill - HILL.long / 2 + HILL.high / HILL.up * .55 - AXLE;
  let done = false;
  P.forEach((q, i) => {
    if (done || q.turn || abs(q.v - course.q - LANE) > .5 || q.u < foot) return;
    done = true;
    P[i] = { ...q, halt: 3 };
  });
  return P;
}

/** m/s at each point of a route */
export function paceOf(course, P) {
  const from = -course.p + ROAD.turn;
  return P.map(q => {
    if (q.halt !== undefined && typeof q.halt === 'number') return 0;
    if (q.back) return PACE.back;
    if (q.lane) return PACE.lane;
    if (q.turn) return min(PACE.road, sqrt(PACE.side / q.turn));
    if (abs(q.v - course.q - LANE) < .5 && abs(q.u - course.hill) < HILL.long / 2 + 3) return PACE.hill;
    return q.v < 0 && abs(q.v + course.q + LANE) < .5 && q.u > from && q.u < from + SPEED ? PACE.straight : PACE.road;
  });
}
