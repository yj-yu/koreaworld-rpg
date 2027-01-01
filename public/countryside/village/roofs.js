// Roofs of the pavilions: hipped, hip and gable, gabled, and the pointed ones of round pavilions. The frame of S stands in the middle of the floor plan.
import { tint } from '../../nature/kit.js';
import { TURN, face } from './forms.js';

const { cos, sin, hypot } = Math;
const THICK = .14;

const mortar = [.78, .77, .73];

/** Rows of round tiles down one side: from the eave line a to b up to the line c to d */
function* tiles(S, [a, b], [c, d], col) {
  const n = Math.max(2, Math.round(hypot(b[0] - a[0], b[2] - a[2]) / .62));
  const at = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = at(a, b, t);
    const q = at(c, d, t);
    // a dark line of .1 m lying 4 cm over the slope
    const l = hypot(b[0] - a[0], b[2] - a[2]);
    const w = [(b[0] - a[0]) / l * .05, (b[2] - a[2]) / l * .05];
    const flat = [[p, -1], [p, 1], [q, 1], [q, -1]].map(([v, e]) => [v[0] + w[0] * e, v[1] + .04, v[2] + w[1] * e]);
    face(S, flat, col, [0, 1, 0]);
  }
  yield;
}

/**
 * hw, hd: half size at the eaves, y: height of the eaves, rise: height of the ridge above them. kind: hip, hipgable or gable. The ridge runs along x.
 * col: tiles, wood: rafters and gables. The near sculpture N gets the rows of tiles and the ridges of the hips.
 */
export function* longRoof(S, N, { hw, hd, y, rise, kind, col, wood }) {
  const top = y + rise;
  const ridge = kind === 'gable' ? hw : Math.max(.12, hw - hd * (kind === 'hip' ? 1 : .55));
  // hip and gable: the hips end at a small gable at this share of the way up
  const g = kind === 'hipgable' ? .45 : 1;
  const lift = kind === 'gable' ? 0 : .12; // corners of the eaves are drawn up
  const eave = (sx, sz) => [sx * hw, y + lift, sz * hd];
  const end = sx => [sx * ridge, top, 0];
  const knee = (sx, sz) => [sx * ridge, y + rise * g, sz * hd * (1 - g)];
  for (const sz of [1, -1]) {
    const up = [0, 1, sz * .8];
    if (kind === 'hipgable') {
      face(S, [eave(-1, sz), eave(1, sz), knee(1, sz), knee(-1, sz)], col, up);
      face(S, [knee(-1, sz), knee(1, sz), end(1), end(-1)], tint(col, 1.05), up);
      yield* tiles(N, [eave(-1, sz), eave(1, sz)], [knee(-1, sz), knee(1, sz)], tint(col, .8));
      yield* tiles(N, [knee(-1, sz), knee(1, sz)], [end(-1), end(1)], tint(col, .84));
    } else {
      face(S, [eave(-1, sz), eave(1, sz), end(1), end(-1)], col, up);
      yield* tiles(N, [eave(-1, sz), eave(1, sz)], [end(-1), end(1)], tint(col, .8));
    }
  }
  for (const sx of [1, -1]) {
    if (kind === 'gable') {
      face(S, [[sx * (hw - .04), y, hd], [sx * (hw - .04), y, -hd], [sx * (hw - .04), top, 0]], wood, [sx, 0, 0]);
      continue;
    }
    if (kind === 'hipgable') {
      face(S, [eave(sx, 1), eave(sx, -1), knee(sx, -1), knee(sx, 1)], tint(col, .92), [sx * .8, 1, 0]);
      face(S, [knee(sx, 1), knee(sx, -1), end(sx)], wood, [sx, 0, 0]);
      yield* tiles(N, [eave(sx, 1), eave(sx, -1)], [knee(sx, 1), knee(sx, -1)], tint(col, .78));
    } else face(S, [eave(sx, 1), eave(sx, -1), end(sx)], tint(col, .92), [sx * .8, 1, 0]);
    for (const sz of [1, -1]) N.bar(eave(sx, sz), kind === 'hip' ? end(sx) : knee(sx, sz), .08, .08, 4, tint(col, .72), 1);
  }
  S.box(0, top - .06, 0, ridge * 2 + .1, .22, .16, mortar, { top: tint(col, .7) });
  // edge of the eaves and the underside, a flat ceiling just inside
  const under = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => [sx * hw, y + lift - THICK, sz * hd]);
  face(S, under, tint(wood, .7), [0, -1, 0]);
  const rim = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => eave(sx, sz));
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % 4];
    face(S, [a, b, under[(i + 1) % 4], under[i]], tint(wood, .9), [a[0] + b[0], 0, a[2] + b[2]]);
  });
}

/** Pointed roof over a plan with n sides, a corner turned by half a side so that a side looks to +z */
export function pointedRoof(S, N, { n, r, y, rise, col, wood }) {
  const corner = (i, q, h) => {
    const a = (i + .5) / n * TURN + Math.PI / 2;
    return [cos(a) * q, h, sin(a) * q];
  };
  const tip = [0, y + rise, 0];
  for (let i = 0; i < n; i++) {
    const a = corner(i, r, y);
    const b = corner(i + 1, r, y);
    const out = [a[0] + b[0], r * 1.4, a[2] + b[2]];
    const c = corner(i, r * .5, y + rise * .42);
    const d = corner(i + 1, r * .5, y + rise * .42);
    // the slope is a little steeper towards the top
    face(S, [a, b, d, c], tint(col, i % 2 ? .95 : 1), out);
    face(S, [c, d, tip], tint(col, i % 2 ? 1 : 1.06), out);
    const low = p => [p[0], p[1] - THICK, p[2]];
    face(S, [a, b, low(b), low(a)], tint(wood, .9), [out[0], 0, out[2]]);
    face(S, [low(a), low(b), [0, y - THICK, 0]], tint(wood, .7), [0, -1, 0]);
    N.bar(a, c, .06, .05, 3, tint(col, .75));
    N.bar(c, tip, .05, .05, 3, tint(col, .75));
  }
  S.bar([0, y + rise - .08, 0], [0, y + rise + .3, 0], .13, .05, 5, tint(col, .7), 1);
}
