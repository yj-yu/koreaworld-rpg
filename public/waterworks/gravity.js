// The body of a concrete gravity dam: upright towards the lake, 1 : 0.78 towards the valley, poured in blocks 15 m wide, and in its middle the overflow
//   section: an ogee sill between piers, gates over it, a bridge above, and a flip bucket at the foot that throws the water clear.
//   Heights, lengths and gates are documented. ESTIMATED: the slope (Daecheong dam: 1 : 0.75), piers 0.18 times as wide as a gate and at least 2 m, the upright
//   top, the ogee, gate sizes where none are published (9 m wide, 7 m high).
import { tint } from '../nature/kit.js';
import { OVER, cover, coverBay, valleyFace } from './face.js';
import { DARK, PALE, WET, face, pour } from './palette.js';
import { sideWall } from './sidewall.js';

const { max, min, ceil, round } = Math;
export const HALF = 4;
/** Slope of 1 : 0.78, flatter only where the ground of the map stands higher */
export const wallFace = (fit, axis) => valleyFace(fit, axis, { steep: .78, most: 1.8, half: HALF });
export const GUESS = { w: 9, h: 7 };
export const pierOf = w => max(2, w * .18);

/** Places of the gates along the crest: [{ s, w, h, kind }] and the stretch they take. at: share of the crest where their middle is */
export function gateRow(gates, L, at = .5, pier = pierOf) {
  const list = gates.flatMap(({ n, w = GUESS.w, h = GUESS.h, kind }) => Array.from({ length: n }, () => ({ w, h, kind })));
  const wide = pier(Math.max(...list.map(g => g.w)));
  const total = list.reduce((sum, g) => sum + g.w, 0) + (list.length + 1) * wide;
  const shrink = min(1, L * .96 / total); // the published sizes of a few old dams fill the whole crest
  const from = max(L * .02, min(L * .98 - total * shrink, L * at - total * shrink / 2));
  let s = from + wide * shrink;
  for (const g of list) {
    g.w *= shrink;
    g.s = s + g.w / 2;
    s += g.w + wide * shrink;
  }
  return { list, pier: wide * shrink, from, to: from + total * shrink };
}

/** One strip of the downstream face between two sections given as lists of [d, y] */
function strip(S, axis, a, b, A, B, colour) {
  for (let j = 0; j + 1 < A.length; j++) {
    const p = (s, [d, y]) => { const [x, z] = axis.local(s, d); return [x, y, z]; };
    const q = [p(a, A[j]), p(b, B[j]), p(b, B[j + 1]), p(a, A[j + 1])];
    const [x0, z0] = axis.local(a, 0);
    const [x1, z1] = axis.local(a, 1);
    face(S, q, [x1 - x0, .8, z1 - z0], colour(j));
  }
}
/** Section through the body at s: the crest, an upright piece, then the slope to its foot */
function section(fit, wall, s, upright, rows) {
  const end = wall.toe(s);
  const out = [[HALF, fit.crest], [HALF + .2, max(fit.crest - upright, fit.ground(s, HALF) + OVER)]];
  for (let j = 1; j <= rows; j++) {
    const d = HALF + max(.6, end - HALF) * j / rows;
    out.push([d, min(out.at(-1)[1], max(wall.at(s, d) - upright * .4 * (1 - j / rows), cover(fit, s, d)))]);
  }
  out.at(-1)[1] = fit.ground(s, out.at(-1)[0]) - 1;
  return out;
}

function* blocks(S, { fit, axis, low, body }, from, to) {
  const n = max(1, round((to - from) / 15));
  const upright = min(7, max(2, (fit.crest - fit.down) * .1));
  const rows = max(3, ceil((fit.crest - fit.down) / (low ? 14 : 7)));
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + (to - from) * i / n, from + (to - from) * (i + 1) / n];
    strip(S, axis, a, b, section(fit, body, a, upright, rows), section(fit, body, b, upright, rows), j => pour(i, j));
    wall(S, axis, fit, a, b, fit.crest, i);
    if (i % 4 === 3) yield;
  }
}
/** Where the map has the soft ridge of the survey on the lake side, wet concrete covers it down to the water */
function shore(S, axis, fit, a, b) {
  const N = 4;
  const reach = s => { let d = HALF; while (d < 60 && fit.ground(s, -d) > fit.up - .5) d += 5; return d; };
  const [ra, rb] = [reach(a), reach(b)];
  if (max(ra, rb) <= HALF) return;
  const p = (s, r, j) => { const d = -HALF - (r - HALF) * j / N; const [x, z] = axis.local(s, d); return [x, fit.ground(s, d) + (j === N ? -.5 : OVER), z]; };
  for (let j = 0; j < N; j++) face(S, [p(a, ra, j), p(b, rb, j), p(b, rb, j + 1), p(a, ra, j + 1)], [0, 1, 0], tint(WET, 1 + .06 * (j % 2)));
}
/** The upright face towards the lake: dark where the water often stands */
function wall(S, axis, fit, a, b, top, i) {
  const [p, q] = [axis.local(a, -HALF), axis.local(b, -HALF)];
  const n = axis.local(a, -HALF - 1).map((v, k) => v - p[k]);
  const mark = min(top - .5, fit.up + 1.2);
  shore(S, axis, fit, a, b);
  for (const [y0, y1, col] of [[fit.up - 3, mark, tint(WET, .95 + .1 * (i % 2))], [mark, top, pour(i, 9)]]) {
    face(S, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [n[0], 0, n[1]], col);
  }
}

/** Path of the water over a sill down to the bucket at the foot: [[d, y], ...] */
export function ogee(fit, body, s, sill, w) {
  const over = (d, y) => [d, min(sill, max(y, coverBay(fit, s, d, w)))];
  const P = [[-3.5, sill - 1.6], [-1, sill], over(2.5, sill - .5), over(6, sill - 2.6), over(13, sill - 2.6 - 7 / body.slope)];
  const end = max(20, body.toe(s) - 4);
  const N = 8;
  for (let i = 1; i <= N; i++) {
    const d = 13 + (end - 13) * i / N;
    P.push([d, min(P.at(-1)[1] - .05, max(sill - 2.6 - (d - 6) / body.slope, coverBay(fit, s, d, w)))]);
  }
  P.push([end + 7, P.at(-1)[1] + 1.2]);
  return P;
}

/** Builds the dam from `from` to its far end. Returns the outlets: [{ s, w, h, full, kind, sill, d, path }], full: the published height of the gate */
export function* gravity(S, ctx) {
  const { fit, axis, work, body, from = 0 } = ctx;
  if (!work.gates && work.spill !== 'over') { yield* blocks(S, ctx, from, axis.L); return []; }
  const free = !work.gates; // no gates were found: an open overflow of five bays
  const row = gateRow(work.gates || [{ n: 5, w: 10, h: 2.5, kind: null }], axis.L, work.mid);
  const { water } = fit;
  yield* blocks(S, ctx, from, row.from);
  yield* blocks(S, ctx, row.to, axis.L);
  const outlets = [];
  for (const g of row.list) {
    const ridge = max(coverBay(fit, g.s, -5, g.w), coverBay(fit, g.s, 5, g.w)); // the ground of the map may hide the lower part of a tall gate
    const sill = max(ridge, min(free ? water : water - g.h + .6, fit.crest - 3));
    const h = free ? g.h : max(2, min(g.h, water + .6 - sill));
    const path = ogee(fit, body, g.s, sill, g.w);
    const [a, b] = [g === row.list[0] ? row.from : g.s - g.w / 2 - row.pier / 2, g === row.list.at(-1) ? row.to : g.s + g.w / 2 + row.pier / 2];
    strip(S, axis, a, b, path, path, j => tint(DARK, 1.18 - .03 * j));
    wall(S, axis, fit, a, b, sill - 1.6, 2);
    outlets.push({ ...g, full: g.h, h, sill, d: 0, path });
    yield;
  }
  yield* piers(S, ctx, row, outlets[0].sill);
  const middle = { centre: (row.from + row.to) / 2, half: (row.to - row.from) / 2 - row.pier };
  for (const e of [-1, 1]) sideWall(S, axis, (e < 0 ? outlets[0] : outlets.at(-1)).path, { ...middle, e, high: 3.5, deep: 9, thick: 1.4, from: 3 });
  return outlets;
}
function* piers(S, { fit, axis }, row, sill) {
  for (let i = 0; i <= row.list.length; i++) {
    const g = row.list[min(i, row.list.length - 1)];
    const s = i < row.list.length ? g.s - g.w / 2 - row.pier / 2 : g.s + g.w / 2 + row.pier / 2;
    const [x, z] = axis.local(s);
    const y0 = sill - 6;
    S.at(x, 0, z, axis.yaw(s));
    S.box(0, y0, 1, row.pier, fit.crest - 1 - y0, HALF * 2 + 7, pour(i, 4), { top: PALE });
    S.box(0, y0, -HALF - 3.4, row.pier * .5, fit.crest - 3 - y0, 2.4, pour(i, 5));
    S.box(0, fit.crest, HALF - 1.8, row.pier * .8, 3, 3.4, PALE); // hoist
  }
  yield;
}
