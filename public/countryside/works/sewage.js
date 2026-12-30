// A sewage works: air is blown through the brown water of the aeration tanks, the sludge settles in round tanks under a scraper bridge and rots in the digesters.
// ESTIMATED: all sizes and colours. The bridge of a round tank turns about once in half an hour or slower; here it stands.
import { hash, mix, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, PIPE, RAIL, STEEL, block, circle, ladder, panel, rail, railRound, sheet, walls } from './parts.js';

const { PI, cos, max, sin } = Math;
const RIM = 1.2;
const BROWN = [.36, .31, .23];
const FOAM = [.63, .57, .46];
const SETTLED = [.22, .3, .27];

/** A flat ring between two radii, seen from above */
function ring(S, r0, r1, y, n, col) {
  const [A, B] = [circle(r0, n), circle(r1, n)];
  for (let i = 0; i < n; i++) S.quad([A[i][0], y, A[i][1]], [B[i][0], y, B[i][1]], [B[i + 1][0], y, B[i + 1][1]], [A[i + 1][0], y, A[i + 1][1]], col);
}
/** The inside of a round wall */
function lining(S, r, y0, y1, n, col) {
  const A = circle(r, n);
  for (let i = 0; i < n; i++) S.quad([A[i + 1][0], y0, A[i + 1][1]], [A[i][0], y0, A[i][1]], [A[i][0], y1, A[i][1]], [A[i + 1][0], y1, A[i + 1][1]], col);
}

/** Round settling tank with its scraper bridge. on: it is a tank of the map, and only what is on top of it is drawn */
export function* clarifier({ far, near, seed, drop, solid }, { w, on }) {
  const r = w / 2 - .05;
  const n = r > 9 ? 24 : 18;
  const top = on ? .55 : RIM;
  const level = top - .3;
  const edge = r - .4;
  far.bar([0, on ? 0 : -drop, 0], [0, top, 0], r, r, n, CONCRETE);
  ring(far, edge, r, top, n, tint(CONCRETE, 1.1));
  lining(far, edge, level, top, n, tint(CONCRETE, .75));
  yield;
  ring(far, r * .82, edge, level, n, tint(SETTLED, 1.12)); // the clear water beyond the scum board
  ring(far, r * .16, r * .82, level, n, SETTLED);
  far.bar([0, level, 0], [0, top + .5, 0], r * .16, r * .16, 10, STEEL, 1);
  yield;
  const a = hash(seed, 5) * 2 * PI;
  const [s, c] = [sin(a), cos(a)];
  const at = (t, across) => [s * t + c * across, c * t - s * across];
  // the bridge runs from the pier in the middle to a wheel on the rim
  const y = top + .55;
  const [p, q, u, v] = [at(0, -.55), at(0, .55), at(r - .1, .55), at(r - .1, -.55)];
  far.quad([p[0], y, p[1]], [v[0], y, v[1]], [u[0], y, u[1]], [q[0], y, q[1]], STEEL);
  far.quad([q[0], y, q[1]], [u[0], y, u[1]], [v[0], y, v[1]], [p[0], y, p[1]], tint(STEEL, .5));
  for (const e of [-.55, .55]) {
    const [i, o] = [at(0, e), at(r - .1, e)];
    far.bar([i[0], y, i[1]], [o[0], y, o[1]], .12, .12, 4, PIPE);
    rail(near, [[i[0], y, i[1]], [o[0], y, o[1]]], 2);
  }
  const m = at(r - .5, 0);
  far.box(m[0], top, m[1], .9, .75, .7, [.86, .66, .16], { yaw: a });
  yield;
  const scum = circle(r * .82, n);
  for (let i = 0; i < n; i++) near.quad([scum[i][0], level, scum[i][1]], [scum[i + 1][0], level, scum[i + 1][1]], [scum[i + 1][0], level + .18, scum[i + 1][1]], [scum[i][0], level + .18, scum[i][1]], tint(STEEL, 1.1));
  if (on) return;
  for (let k = 0; k < 4; k++) near.box(at(r + .3, 0)[0], -drop + (drop + RIM) * k / 4, at(r + .3, 0)[1], .9, .06, .3, STEEL, { yaw: a, bottom: true });
  const k = r * .92;
  solid(0, 0, k * .92, RIM);
}

/** Aeration tanks: long channels of churning brown water with the air pipe along them */
export function* aeration({ far, near, seed, drop, block: solid }, { w, d, cells }) {
  const thick = .35;
  walls(far, 0, 0, w, d, thick, drop, RIM, tint(CONCRETE, .95));
  const wide = (w - thick) / cells;
  const rows = max(3, Math.round(d / 7));
  for (let k = 0; k < cells; k++) {
    const x = (k + .5 - cells / 2) * wide;
    for (let j = 0; j < rows; j++) sheet(far, x, .85, ((j + .5) / rows - .5) * d, wide, d / rows, mix(BROWN, FOAM, .15 + .4 * hash(seed, k, j)));
    if (k) far.box(x - wide / 2, -.1, 0, .9, RIM + .1, d - thick, tint(CONCRETE, .95), { top: tint(CONCRETE, 1.05) });
    yield;
    for (let j = 0; j < rows; j++) {
      const [a, b] = [hash(seed, k * 50 + j, 6) - .5, hash(seed, k * 50 + j, 7) - .5];
      near.rock(x + a * (wide - 2.4), .84, b * (d - 2), .5 + .5 * hash(seed, j, 8), .07, .45, tint(FOAM, 1.15), { seed: seed + j, sides: 6, rows: 1, sunk: .1, smooth: true });
    }
    near.bar([x - wide / 2 + .1, RIM + .3, -d / 2 + .4], [x - wide / 2 + .1, RIM + .3, d / 2 - .4], .13, .13, 6, PIPE, 2);
    for (let j = 0; j < rows; j++) near.bar([x - wide / 2 + .1, RIM + .3, ((j + .5) / rows - .5) * d], [x, .8, ((j + .5) / rows - .5) * d], .05, .05, 4, STEEL);
    yield;
  }
  far.box(0, RIM, 0, w, .1, 1.1, STEEL, { bottom: true });
  for (const z of [-.5, .5]) rail(near, [[-w / 2, RIM + .1, z], [w / 2, RIM + .1, z]]);
  railRound(near, 0, RIM, 0, w - thick, d - thick, 5);
  solid(0, 0, w, d, RIM);
}

/** Sludge digester: an insulated drum with a low dome, a pipe up its side and a gallery round the top */
export function* digester({ far, near, seed, drop, solid }, { w }) {
  const r = w / 2 - .3;
  const h = 9.5;
  const col = [[.72, .75, .74], [.56, .65, .68]][seed % 2];
  far.bar([0, -drop, 0], [0, h, 0], r, r, 16, col);
  far.bar([0, h, 0], [0, h + 1.1, 0], r, r * .55, 16, tint(col, .92));
  far.bar([0, h + 1.1, 0], [0, h + 1.5, 0], r * .55, .5, 16, tint(col, .97), 1);
  far.bar([0, h + 1.4, 0], [0, h + 2.4, 0], .35, .35, 7, STEEL, 1);
  yield;
  for (let y = 1.5; y < h; y += 2) near.bar([0, y, 0], [0, y + .07, 0], r + .03, r + .03, 16, tint(col, .82));
  near.bar([r + .2, -drop, 0], [r + .2, h + .3, 0], .13, .13, 6, [.82, .68, .2], 1);
  ladder(near, 0, r + .12, .2, h + .6);
  rail(near, circle(r - .1, 10).map(([x, z]) => [x, h, z]), 4);
  solid(0, 0, r * .85, h);
}

/** Where the sludge is pressed: a hall with a lorry door and the belt that drops the cake */
export function* sludge({ far, near, drop, block: solid }, { w, d }) {
  const h = 6;
  block(far, near, w, d, h, drop, [.7, .73, .7], { door: w / 2 - 2.6, wide: 3.4, sill: 3.4 });
  yield;
  panel(near, 0, d / 2 + .09, w / 2 - 2.6, 0, 3.2, 3.2, [.3, .4, .46]);
  far.bar([-w / 2 + 1.4, h, -d / 2 + 1.4], [-w / 2 + 1.4, h + 2.6, -d / 2 + 1.4], .45, .45, 9, STEEL, 1); // the scrubber takes the smell
  near.box(-w / 2 + 3, .2, d / 2 + .5, 1.2, 1.1, .7, DARK);
  near.box(-w / 2 + 3, 1.3, d / 2 + .5, 1.25, .06, .75, RAIL);
  solid(0, 0, w, d, h);
}
