// Old concrete: walls whose tone runs in streaks from the top and in a damp band at the foot, seams of the formwork, broken edges,
// stairs between cheeks, tube railings. Wall faces lie in the plane z 0 of their Kit frame, looking along +z.
import { hexToLinear } from '../../../lib/heritage-park-kit.mjs';
import { lerp, range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';

const { ceil, hypot, max, min, round } = Math;
const uniq = list => [...new Set(list.map(v => round(v * 1000) / 1000))].sort((a, b) => a - b);

/** Weathered face x0..x1 from y0 up to high (a height or a function of x). holes [x0, x1, y0, y1] stay open. Corner tones are shared by
 *  neighbours, so stains run without steps. cell: grid size, streak: how dark the runs from the top get, damp: height of the wet foot. */
export function weathered(k, x0, x1, y0, high, { hex = '#a39c8e', dark = '#3f3d39', cell = [.9, .8], streak = .7, damp = .7, holes = [], z = 0 } = {}) {
  const top = typeof high === 'function' ? high : () => high, peak = max(...range(9, i => top(lerp(x0, x1, i / 8))));
  const nx = max(1, round((x1 - x0) / cell[0])), ny = max(1, round((peak - y0) / cell[1]));
  const xs = uniq([...range(nx + 1, i => lerp(x0, x1, i / nx)), ...holes.flatMap(h => [h[0], h[1]])]).filter(x => x >= x0 - .002 && x <= x1 + .002);
  const ys = uniq([...range(ny + 1, j => lerp(y0, peak, j / ny)), ...holes.flatMap(h => [h[2], h[3]])]).filter(y => y >= y0 - .002 && y <= peak + .002);
  const light = hexToLinear(hex), deep = hexToLinear(dark), runs = xs.map(() => (k.rng() < .55 ? .4 + .6 * k.rng() : .2 * k.rng()));
  const tone = xs.map((x, i) => ys.map(y => {
    const down = (top(x) - y) / 3.2, t = min(.95, streak * runs[i] * max(0, 1 - down) + (y - y0 < damp ? .5 * (1 - (y - y0) / damp) : 0) + .16 * k.rng());
    return light.map((v, n) => lerp(v, deep[n], t));
  }));
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const [a, b, c, d] = [xs[i], xs[i + 1], ys[j], ys[j + 1]], mx = (a + b) / 2, my = (c + d) / 2;
    if (holes.some(h => mx > h[0] && mx < h[1] && my > h[2] && my < h[3])) continue;
    const ta = min(d, top(a)), tb = min(d, top(b)); if (max(ta, tb) <= c + .005) continue;
    k.poly([[a, min(c, ta), z], [b, min(c, tb), z], [b, tb, z], [a, ta, z]], [tone[i][j], tone[i + 1][j], tone[i + 1][j + 1], tone[i][j + 1]]);
  }
}

/** Seams of the formwork: level lines every h and upright ones at xs. */
export function seams(k, x0, x1, y0, y1, { h = .9, xs = [], hex = '#6d685e', w = .02, z = .006 } = {}) {
  for (let y = y0 + h; y < y1 - .1; y += h) k.poly([[x0, y, z], [x1, y, z], [x1, y + w, z], [x0, y + w, z]], k.v(hex, .1));
  for (const x of xs) k.poly([[x, y0, z], [x + w, y0, z], [x + w, y1, z], [x, y1, z]], k.v(hex, .1));
}

/** Straight stair between two solid cheeks, rising along +x from x0, y0 to x1, y1; the flight is w deep (z 0 to -w). */
export function cheekStair(k, x0, x1, y0, y1, w, { hex = '#8f897c', cheek = .28, up = .32, deep = 1 } = {}) {
  const n = ceil((y1 - y0) / .2), dx = (x1 - x0) / n, dy = (y1 - y0) / n;
  range(n, i => {
    const a = x0 + i * dx, y = y0 + (i + 1) * dy, c = k.v(hex, .08);
    k.poly([[a, y - dy, -w], [a, y - dy, 0], [a, y, 0], [a, y, -w]], c.map(v => v * .7)); k.poly([[a, y, 0], [a + dx, y, 0], [a + dx, y, -w], [a, y, -w]], c);
  });
  for (const z of [0, -w - cheek]) {
    const Z = z + cheek, P = [[x0 - .2, y0 - deep], [x1, y0 - deep], [x1, y1 + up], [x0 - .2, y0 + up]], c = k.v(hex, .05), lo = c.map(v => v * .75);
    k.poly(P.map(([x, y]) => [x, y, Z]), [lo, lo, c, c]); k.poly([...P].reverse().map(([x, y]) => [x, y, z]), [c, c, lo, lo]);
    k.poly([[P[3][0], P[3][1], Z], [P[2][0], P[2][1], Z], [P[2][0], P[2][1], z], [P[3][0], P[3][1], z]], c.map(v => v * 1.1)); k.poly([[P[0][0], P[0][1], z], [P[0][0], P[0][1], Z], [P[3][0], P[3][1], Z], [P[3][0], P[3][1], z]], lo);
  }
}

/** Tube railing along points [x, y, z] of the frame: posts, top and middle rails. */
export function railing(k, pts, { h = 1.05, step = 1.8, hex = '#c4c6c2', w = .055, rails = [1, .55] } = {}) {
  for (let s = 0; s + 1 < pts.length; s++) {
    const [a, b] = [pts[s], pts[s + 1]], n = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / step)), P = (t, y) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + y, lerp(a[2], b[2], t)];
    range(n + (s === pts.length - 2 ? 1 : 0), i => strut(k, P(i / n, 0), P(i / n, h), w, hex)); for (const r of rails) strut(k, P(0, h * r), P(1, h * r), w * .9, hex);
  }
}
