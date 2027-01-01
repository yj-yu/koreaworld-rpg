// Top of a dam: the crest road or promenade with a wave wall on the lake side, a railing towards the valley and lamps, and the strip people walk on.
//   Where the map has a road along the crest the game draws it, and only the walls stand beside it.
// ESTIMATED: wave wall 1.1 m, railing 1.2 m, a lamp every 40 m.
import { DARK, LAMP, PALE, RAIL, ROAD, STEEL, pour } from './palette.js';

const { max, min, ceil, hypot, atan2 } = Math;
const STEP = 20;

export function* crestTop(S, { fit, axis, half, from = 0, to = axis.L, low }) {
  const n = ceil((to - from) / STEP);
  const road = fit.road !== null;
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * i / n;
    const b = from + (to - from) * (i + 1) / n;
    const [p, q] = [axis.local(a), axis.local(b)];
    const long = hypot(q[0] - p[0], q[1] - p[1]) + .1;
    S.at((p[0] + q[0]) / 2, fit.crest, (p[1] + q[1]) / 2, atan2(p[1] - q[1], q[0] - p[0]));
    S.box(0, -1.4, 0, long, road ? 1.2 : 1.4, half * 2, pour(i, 1), { top: road ? DARK : PALE });
    if (!road) S.mark(1).box(0, 0, 0, long, .03, half * 1.3, ROAD).mark();
    S.box(0, 0, -half + .2, long, 1.1, .35, pour(i, 2));
    S.box(0, 1.14, half - .2, long, .07, .09, RAIL, { bottom: true });
    if (low) continue;
    S.box(0, .62, half - .2, long, .05, .05, RAIL);
    for (let k = -2; k < 2; k++) S.box((k + .5) * long / 4, 0, half - .2, .08, 1.2, .08, RAIL);
    if (i % 2) lamp(S, half);
  }
  yield;
}
function lamp(S, half) {
  S.bar([0, 0, half - .5], [0, 6.4, half - .5], .1, .06, 5, STEEL).bar([0, 6.4, half - .5], [0, 6.6, half - 2.3], .05, .05, 4, STEEL);
  S.mark(0, 1).box(0, 6.5, half - 2.4, .22, .1, .6, LAMP, { bottom: true }).mark();
}

/** Parts for the registry of walkable things (public/traffic-ext/moving-solids.js) with their place. The ends slope down to the ground outside */
export function walkway(fit, axis, half, y = fit.crest, { ramp = 24 } = {}) {
  const out = [];
  const n = ceil(axis.L / STEP);
  const slab = (s0, s1, y0, y1) => {
    const [p, q] = [axis.world(s0), axis.world(s1)];
    const long = hypot(q[0] - p[0], q[1] - p[1]);
    const part = (x0, x1, low, up, more) => ({ low: min(y0, y1) - y0 + low, top: max(y0, y1) - y0 + up, pts: [[x0, -.03], [x1, -.03], [x1, long + .03], [x0, long + .03]], rise: [0, up, long, y1 - y0 + up], ...more });
    const wall = { in: true, see: true, guard: .5 };
    out.push({ x: p[0], y: y0, z: p[1], fx: (q[0] - p[0]) / long, fz: (q[1] - p[1]) / long, parts: [part(-half, half, -1, 0), part(-half, -half + .3, -.2, 1.1, wall), part(half - .3, half, -.2, 1.1, wall)] });
  };
  for (let i = 0; i < n; i++) slab(axis.L * i / n, axis.L * (i + 1) / n, y, y);
  for (const [s, e] of [[0, -ramp], [axis.L, axis.L + ramp]]) {
    const g = fit.ground(e, 0);
    if (g < y - .3) slab(...(e < s ? [e, s, max(g, y - ramp * .4), y] : [s, e, y, max(g, y - ramp * .4)]));
  }
  return out;
}
