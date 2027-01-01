// A training course as a list of pieces round its own middle. MEASURED: nothing. READ from 도로교통법 시행규칙 별표 23: the sizes (public/grounds/training/format.js),
// and that the parts may come in any order the ground allows (비고 2). ESTIMATED: the order taken here:
//   a loop of `a` by `b` metres along its middle line, driven counter clockwise; the straight of 40 m on its upper long side, the hill on its lower one; a road across
//   the middle from end to end with a junction with signals at both ends and the parking bays along it; on a large ground one more road down, with a crossroads.
import { BAY, CORE, HILL, ROAD, SPEED, START } from '../../../../public/grounds/training/format.js';

const { PI } = Math;
const WIDE = ROAD.half + ROAD.kerb;
const PIECE = 24;     // metres of the longest piece of road
const ARM = 4.6;      // metres of road that a crossing and its stop line take
const PITCH = 11.5;   // metres from parking lane to parking lane
const MOUTH = BAY.lane + .8;
const SHOULDER = 1.1; // metres beside the kerb at which signs and signals stand

export const LEAST = { a: SPEED + 2 * ROAD.turn, b: 41, plain: 26 }; // the smallest loop: with the road across and bays, and without
const DOWN = 108;     // metres of `a` from which there is a second road

/** Where the road down lies: right of the straight of 40 m */
const downAt = a => (a >= DOWN ? -a / 2 + ROAD.turn + SPEED + 5 + CORE + (a - DOWN) / 2 : null);

/** The rectangles a course covers, in its own metres: [u0, u1, v0, v1] */
export function covers(a, b) {
  const [p, q] = [a / 2, b / 2];
  const out = [[-p - WIDE, p + WIDE, -q - WIDE, -q + WIDE], [-p - WIDE, p + WIDE, q - WIDE, q + WIDE], [-p - WIDE, -p + WIDE, -q, q], [p - WIDE, p + WIDE, -q, q]];
  // the inside of bends and junctions is rounded, a little beyond the edges of their roads
  const rounded = (u, v, r) => out.push([u - r, u + r, v - r, v + r]);
  for (const i of [-1, 1]) for (const j of [-1, 1]) rounded(i * (p - 1), j * (q - 1), 1 + WIDE);
  if (b < LEAST.b) return out;
  out.push([-p, p, -WIDE, WIDE]);
  const down = downAt(a);
  const round = WIDE + 1.2;
  for (const i of [-1, 1]) out.push([i * p - (i > 0 ? round : WIDE), i * p + (i > 0 ? WIDE : round), -round, round]);
  if (down !== null) {
    out.push([down - WIDE, down + WIDE, -q, q], [down - round, down + round, -q - WIDE, -q + round], [down - round, down + round, q - round, q + WIDE]);
    rounded(down, 0, round);
  }
  for (const u of baysAt(a)) out.push([u - BAY.lane / 2 - BAY.deep, u + BAY.lane / 2 + BAY.deep, -WIDE - BAY.long - .5, -WIDE]);
  return out;
}

/** Where along the road across the lanes for parking go off */
export function baysAt(a) {
  const [from, to] = [-a / 2 + CORE + ARM + 6, (downAt(a) ?? a / 2) - CORE - ARM - 6];
  const n = Math.min(4, 1 + Math.floor((to - from) / PITCH));
  return Array.from({ length: n }, (_, i) => (from + to) / 2 + (i - (n - 1) / 2) * PITCH);
}

/** A stretch of road from one place to another, in pieces, with openings in the kerb of its -v side at the given metres from its start */
function stretch(u0, v0, u1, v1, open = []) {
  const long = Math.hypot(u1 - u0, v1 - v0);
  if (long < .3) return [];
  const [du, dv] = [(u1 - u0) / long, (v1 - v0) / long];
  const cuts = [0, ...open.flatMap(t => [t - MOUTH / 2, t + MOUTH / 2]), long];
  const out = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [s, e] = [cuts[i], cuts[i + 1]];
    if (e - s < .05) continue;
    const n = i % 2 ? 1 : Math.ceil((e - s) / PIECE - 1e-6);
    for (let k = 0; k < n; k++) {
      const t = s + (e - s) * (k + .5) / n;
      out.push({ kind: 'road', u: u0 + du * t, v: v0 + dv * t, turn: Math.atan2(-dv, du), long: (e - s) / n, kerbs: i % 2 ? 2 : 3 });
    }
  }
  return out;
}

/** Junction with its crossings, signals and signs. arms as in format.js */
function junction(u, v, arms) {
  const out = [{ kind: 'core', u, v, turn: 0, arms }];
  for (let k = 0; k < 4; k++) {
    if (!(arms >> k & 1)) continue;
    const turn = -k * PI / 2; // so that its +u leads away from the junction
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k];
    const at = (along, right) => ({ u: u + c * along - s * right, v: v + s * along + c * right });
    out.push({ kind: 'arm', ...at(CORE + ARM / 2, 0), turn });
    // those who come see their signal on their right hand, 4 m behind it the sign of the junction
    out.push({ kind: 'signal', ...at(CORE + ARM - .2, -WIDE - SHOULDER), turn: turn + PI / 2 });
    out.push({ kind: 'sign', ...at(CORE + ARM + 4, -WIDE - SHOULDER + .3), turn: turn + PI / 2, look: arms === 15 ? 3 : 4 });
  }
  return out;
}

const sign = (u, v, turn, look) => ({ kind: 'sign', u, v, turn, look });

/** All pieces: { kind, u, v, turn, ... } */
export function course(a, b) {
  const [p, q, r] = [a / 2, b / 2, ROAD.turn];
  const across = b >= LEAST.b;
  const down = across ? downAt(a) : null;
  const box = (r + WIDE) / 2;
  const out = [];
  // bends: a quarter turn from the left of its box down, turned for each corner. The upper right one is as it is
  [[1, -1], [1, 1], [-1, 1], [-1, -1]].forEach(([i, j], k) => {
    out.push({ kind: 'bend', u: i * (p - r + box), v: j * (q - r + box), turn: -k * PI / 2 });
  });
  const leave = down === null ? [] : [down];
  // the long sides, broken by the junctions of the road down
  for (const j of [-1, 1]) {
    const ends = [-p + r, ...leave.flatMap(u => [u - CORE, u + CORE]), p - r];
    for (let i = 0; i < ends.length; i += 2) {
      const [s, e] = [ends[i], ends[i + 1]];
      // the hill lies on the last stretch of the lower side: its cars drive to the right there
      if (j > 0 && i === ends.length - 2) {
        const mid = down === null ? 0 : (s + ARM + e) / 2;
        out.push(...stretch(s, q, mid - HILL.long / 2, q), { kind: 'hill', u: mid, v: q, turn: 0 }, ...stretch(mid + HILL.long / 2, q, e, q));
        out.push(sign(mid - HILL.long / 2 - 3, q + WIDE + SHOULDER, -PI / 2, 5), sign(mid, q + WIDE + SHOULDER, -PI / 2, 6));
      } else out.push(...stretch(s, j * q, e, j * q));
    }
    for (const u of leave) out.push(...junction(u, j * q, j < 0 ? 7 : 13));
  }
  // counter clockwise seen from above means to the left on the upper side: the straight of 40 m
  const [from, to] = [-p + r, -p + r + SPEED];
  for (const u of [from, to]) out.push({ kind: 'bar', u, v: -q, turn: PI, size: .3 });
  out.push(sign(Math.min(to + 6, p - r), -q - WIDE - SHOULDER, PI / 2, 1), sign(from + 10, -q - WIDE - SHOULDER, PI / 2, 0));
  if (across) {
    for (const i of [-1, 1]) {
      out.push(...stretch(i * p, -q + r, i * p, -CORE), ...stretch(i * p, CORE, i * p, q - r), ...junction(i * p, 0, i < 0 ? 11 : 14));
    }
    const bays = baysAt(a);
    const parts = down === null ? [[-p + CORE, p - CORE]] : [[-p + CORE, down - CORE], [down + CORE, p - CORE]];
    for (const [s, e] of parts) out.push(...stretch(s, 0, e, 0, bays.filter(u => u > s && u < e).map(u => u - s)));
    for (const u of bays) {
      out.push({ kind: 'bay', u, v: -ROAD.half - BAY.long / 2, turn: PI / 2, side: 1 });
      out.push(sign(u + BAY.lane / 2 + 1.2, -WIDE - .8, 0, 2));
    }
    if (down !== null) out.push(...junction(down, 0, 15), ...stretch(down, -q + CORE, down, -CORE), ...stretch(down, CORE, down, q - CORE));
  } else for (const i of [-1, 1]) out.push(...stretch(i * p, -q + r, i * p, q - r));
  // start and finish at the beginning of the lower side
  out.push({ kind: 'bar', u: -p + r + 1, v: q, turn: 0, size: START });
  out.push(sign(-p + r + 3, q + WIDE + SHOULDER, -PI / 2, 0), sign(-p - WIDE - SHOULDER, q - r - 1, PI, 7));
  return out;
}

/** Metres of road of a course */
export const lengthOf = list => list.reduce((s, t) => s + (t.kind === 'road' ? t.long : t.kind === 'hill' ? HILL.long : t.kind === 'bend' ? ROAD.turn * PI / 2 : t.kind === 'core' ? 2 * CORE : 0), 0);
