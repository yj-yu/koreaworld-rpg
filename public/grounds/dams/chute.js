// The open channel that brings the water of a spillway down beside an embankment, for it must never run over the earth: a floor and two walls of concrete, narrower below
//   the sill, and at its end a basin with blocks that take the force from the water. The ground of the game cannot be dug, so the floor lies on it.
// ESTIMATED: the end of the dam it stands at (unless figures.mjs knows), width, walls, blocks.
import { sheet } from '../../countryside/hill/frame.js';
import { tint } from '../../nature/kit.js';
import { WET, poured } from './colours.js';
import { fitOf } from './fit.js';
import { partFrame } from './line.js';
import { block } from '../stand.js';
import { chuteStart } from './plan.js';

const STEP = 8;
const THICK = .35;
const NARROW = .7; // width below the sill as a share of it

/** The floor of the whole chute: { at(d): height, half(d): half its width, dig: metres the hill stands in its way } */
export function floorOf(dam, fit) {
  if (fit.floor) return fit.floor;
  const { line, spill, wide, run } = dam;
  const from = chuteStart(dam);
  const n = Math.max(1, Math.ceil((run - from) / STEP));
  const across = (line.s[spill + wide] - line.s[spill]) / 2;
  const half = d => across * (1 - (1 - (across > 6 ? NARROW : .9)) * Math.min(1, (d - from) / 20));
  const middle = spill + wide / 2;
  const mouth = fit.water - 1.2;
  const heights = [];
  let y = -Infinity;
  for (let k = n; k >= 0; k--) { // from the valley upwards, never falling
    const d = from + (run - from) * k / n;
    const share = half(d) / across * wide / 2;
    y = Math.max(y, ...[-1, 0, 1].map(e => fit.ground(middle + e * share, d) + .15));
    heights[k] = y;
  }
  const dig = y - mouth;
  const at = d => {
    const t = Math.max(0, Math.min(n, (d - from) / (run - from) * n));
    const k = Math.min(n - 1, Math.floor(t));
    return heights[k] + (heights[k + 1] - heights[k]) * (t - k);
  };
  // behind an open sill the first metres fall as steeply as they can
  const drop = dam.mouth ? 0 : Math.max(0, mouth - heights[0]);
  return fit.floor = { across, half, dig, middle, at: d => at(d) + drop * Math.max(0, 1 - (d - from) / 12) };
}

const wallOf = across => 1.2 + Math.min(1.2, across * .05);

export function* chute(part, env, out) {
  const { dam, a, b, nth, of } = part;
  const fit = fitOf(dam, env);
  const f = partFrame(part, env);
  const { far, near } = out;
  const floor = floorOf(dam, fit);
  const n = Math.max(1, Math.round((b - a) / STEP));
  const high = wallOf(floor.across);
  const rows = Array.from({ length: n + 1 }, (_, k) => {
    const d = a + (b - a) * k / n;
    return { v: d - part.d, d, y: floor.at(d), w: floor.half(d) };
  });
  f.zero(far);
  f.zero(near);
  sheet(far.mark(1), rows.map(({ v, y, w }) => [-1, -.3, .3, 1].map(e => [e * w, y, v])), (row, col) => (col === 1 ? tint(WET, 1.05) : tint(poured(dam.look, nth * 4 + row, col), .88)));
  far.mark();
  yield;
  for (const e of [-1, 1]) {
    const tone = poured(dam.look, nth, 5 + e);
    for (let k = 0; k < n; k++) {
      const [p, q] = [rows[k], rows[k + 1]];
      const line = (r, side, y) => [e * (r.w + side * THICK), y, r.v];
      const foot = r => Math.min(r.y, f.ground(e * (r.w + THICK), r.v)) - .2;
      const faces = [
        [line(p, 0, p.y), line(q, 0, q.y), line(q, 0, q.y + high), line(p, 0, p.y + high), .94],
        [line(q, 1, foot(q)), line(p, 1, foot(p)), line(p, 1, p.y + high), line(q, 1, q.y + high), 1],
        [line(p, 0, p.y + high), line(q, 0, q.y + high), line(q, 1, q.y + high), line(p, 1, p.y + high), 1.12],
      ];
      for (const [A, B, C, D, shade] of faces) {
        if (e > 0) far.quad(A, D, C, B, tint(tone, shade));
        else far.quad(A, B, C, D, tint(tone, shade));
      }
      block(out, [f.world(e * p.w, p.v), f.world(e * q.w, q.v), f.world(e * (q.w + THICK), q.v), f.world(e * (p.w + THICK), p.v)], Math.min(p.y, q.y) + high);
    }
    // the ends of the walls
    for (const [r, front] of [[rows[0], -1], [rows[n], 1]]) {
      if (front < 0 ? nth : nth < of - 1) continue;
      const P = [[e * r.w, r.y - .3, r.v], [e * (r.w + THICK), r.y - .3, r.v], [e * (r.w + THICK), r.y + high, r.v], [e * r.w, r.y + high, r.v]];
      if (e * front < 0) P.reverse();
      far.quad(...P, tone);
    }
  }
  yield;
  if (dam.mouth && !nth) headwall(far, rows[0], high, poured(dam.look, 0, 9));
  if (nth === of - 1) basin(near, rows[n], tint(poured(dam.look, 1, 9), 1.05));
  const [x, z] = f.world(0, 0);
  if (rows.some(r => r.y - f.ground(0, r.v) > .3)) out.path(x, z, 0, part.yaw - Math.PI / 2, rows.map(r => [r.v, r.y]), Math.min(rows[0].w, rows[n].w));
}

/** Where the water comes out from under the body or the road */
function headwall(S, { v, y, w }, high, colour) {
  S.box(0, y - .3, v - .2, 2 * w + 2 * THICK, high + .6, .4, colour, { top: tint(colour, 1.1) });
  const n = Math.max(1, Math.round(w / 1.6));
  for (let k = 0; k < n; k++) {
    const u = (k + .5) / n * 2 * w - w;
    const half = w / n - .25;
    S.quad([u - half, y, v + .02], [u + half, y, v + .02], [u + half, y + high * .75, v + .02], [u - half, y + high * .75, v + .02], [.1, .11, .11]);
  }
}

/** Blocks on the floor before the end, and an upright sill */
function basin(S, { v, y, w }, colour) {
  S.box(0, y - .1, v - .3, 2 * w, .7, .5, colour);
  const n = Math.max(2, Math.round(w));
  for (let k = 0; k < n; k++) S.box(((k + .5) / n * 2 - 1) * (w - .3), y - .1, v - 3.2, w / n * .9, .8, .8, colour);
}
