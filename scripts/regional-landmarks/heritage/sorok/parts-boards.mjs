// Timber school walls: weathered boards with upright battens, and long bands of painted sashes with frosted lower panes.
import { fill } from '../churches-east/parts-walls.mjs';
import { boards } from '../modern-east/parts-walls.mjs';

const { max, round } = Math;
const strip = (f, a, b, y0, y1, d, c) => f.poly([[a, y0, d], [b, y0, d], [b, y1, d], [a, y1, d]], c);

/** Boards over x0..x1, y0..y1 with battens about `step` apart. */
export function boarded(f, x0, x1, y0, y1, { hex = '#3f3936', h = .24, step = .9, batten = '#4b4440' } = {}) {
  const c = (x0 + x1) / 2, w = (x1 - x0) / 2, n = max(1, round(2 * w / step)); boards(f.at(c, 0), y0, y1, w, { hex, h, amt: .2 });
  for (let i = 0; i <= n; i++) { const u = x0 + 2 * w * i / n; f.box(u - .025, u + .025, y0, y1, 0, .055, batten, { skip: 'nbt', amt: .15 }); }
}
/** Boarded gable between y0 and y1, half width w. holes are not cut, windows sit on it. */
export const boardedGable = (f, w, y0, y1, o = {}) => boards(f, y0, y1, y => w * (y1 - y) / (y1 - y0), { hex: '#3f3936', h: .24, amt: .2, ...o });

/**
 * Band of n sashes between x0 and x1, y0 to y1, on a wall face. Each sash has two lights across, a transom light on top and three rows
 * below it; frosted(i, col, row) picks panes with pale glass, gone(i, col, row) panes that are missing.
 */
export function sashBand(f, x0, x1, y0, y1, n, { hex = '#d5d9d2', glass = '#3b464a', pale = '#aebbbb', head = .3, frosted = () => false, gone = () => false } = {}) {
  const W = (x1 - x0) / n, c = f.v(hex, .03), ty = y1 - (y1 - y0) * head, rows = [[ty + .05, y1], ...[2, 1, 0].map(r => [y0 + (ty - .05 - y0) * r / 3, y0 + (ty - .05 - y0) * (r + 1) / 3])];
  fill(f, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], .012, glass, 1);
  for (let i = 0; i < n; i++) {
    const a = x0 + W * i, m = a + W / 2;
    for (const col of [0, 1]) rows.forEach(([p, q], r) => { const u = col ? m : a, no = gone(i, col, r); if (no || frosted(i, col, r)) strip(f, u, u + W / 2, p, q, .02, no ? '#171614' : f.v(pale, .08)); });
    strip(f, m - .035, m + .035, y0, y1, .035, c); for (const [p] of rows.slice(1, 3)) strip(f, a, a + W, p - .014, p + .014, .032, c);
    for (const u of [a + W / 4, a + W * .75]) strip(f, u - .012, u + .012, y0, y1, .031, c);
  }
  for (let i = 0; i <= n; i++) f.box(x0 + W * i - .055, x0 + W * i + .055, y0, y1, 0, .09, hex, { skip: 'nbt', amt: .06 });
  for (const [y, h, d] of [[y0 - .1, .1, .14], [ty - .05, .1, .08], [y1, .1, .1]]) f.box(x0 - .1, x1 + .1, y, y + h, 0, d, hex, { skip: 'n', amt: .04 });
}
