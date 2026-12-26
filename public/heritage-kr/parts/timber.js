// Parts of Korean timber buildings, drawn with a sculpt() of public/nature/kit.js in its current frame, metres, +y up.
// Walls, doors and railings run from a to b ([x, z] each), a on the left and b on the right of somebody who looks at them from outside.
//   outline(w, d), polygon(sides, r, twist): the corners of a plan in that order, for around(corners, (a, b, i) => ...)
//   along and patch: a box or a flat piece on a line; footing, post, lintel, bracket, floor, railing, door, plaster, grille, plaque, stair
// Sizes are typical ones: posts .2 to .3 m thick, paper doors in dark lattice, a railing of knee height round a raised floor.
import { tint } from '../../nature/kit.js';
import { GRANITE, worn } from '../stone.js';
const { PI, atan2, cos, hypot, max, round, sin } = Math;

export const WOOD = [.4, .32, .25], OLD = [.47, .39, .31], RED = [.5, .21, .15], GREEN = [.2, .4, .35], PAPER = [.87, .83, .72], LIME = [.86, .83, .76];

export const outline = (w, d) => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
export const polygon = (sides, r, twist = -PI / sides) => Array.from({ length: sides }, (_, i) => { const a = i / sides * 2 * PI + twist; return [sin(a) * r, cos(a) * r]; });
export const around = (corners, draw) => corners.forEach((a, i) => draw(a, corners[(i + 1) % corners.length], i));
export const between = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** Box along a..b from y0 to y1, `thick` deep, moved `out` metres towards the outside. from, to: the share of the length it covers. */
export function along(S, a, b, y0, y1, thick, col, { out = 0, from = 0, to = 1, ...more } = {}) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, yaw = atan2(-dz, dx), [x, z] = between(a, b, (from + to) / 2);
  return S.box(x - dz / l * out, y0, z + dx / l * out, l * (to - from), y1 - y0, thick, col, { yaw, ...more });
}

/** Flat patch on the outer side of the line a..b, `out` metres before it: paper, bars and stones that need no thickness. */
export function patch(S, a, b, y0, y1, col, { out = 0, from = 0, to = 1 } = {}) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, p = between(a, b, from), q = between(a, b, to), x = -dz / l * out, z = dx / l * out;
  return S.quad([p[0] + x, y0, p[1] + z], [q[0] + x, y0, q[1] + z], [q[0] + x, y1, q[1] + z], [p[0] + x, y1, p[1] + z], col);
}

/** Post stone: from below the ground to `top`. */
export const footing = (S, x, z, ground, top, size = .42, seed = 1) =>
  S.box(x, ground - .4, z, size, top - ground + .4, size, worn(GRANITE, seed, round(x * 9 + z * 5), .2), { taper: .86 });

/** Post, eight sided or square. */
export function post(S, x, z, y0, y1, thick = .24, col = WOOD, square = false) {
  if (square) return S.box(x, y0, z, thick, y1 - y0, thick, col);
  return S.bar([x, y0, z], [x, y1, z], thick / 2, thick / 2 * .92, 6, col);
}

/** Beam between two posts, its top at y. */
export const lintel = (S, a, b, y, high = .24, col = WOOD) => along(S, a, b, y - high, y, .15, col, { bottom: true });

/** The carved wing (ikgong) on a post head: points outwards from the building along (nx, nz). */
export function bracket(S, x, z, nx, nz, y, col = GREEN) {
  const yaw = atan2(nx, nz);
  S.box(x + nx * .24, y - .2, z + nz * .24, .1, .14, .5, col, { yaw, bottom: true });
  S.box(x, y - .06, z, .36, .1, .36, tint(col, .85), { bottom: true });
}

/** Wooden floor over a plan given by its corners, its upper side at y. */
export function floor(S, corners, y, thick = .16, col = OLD) {
  S.slab(corners, y - thick, y, tint(col, .8), { top: col });
  for (let i = 1; i + 1 < corners.length; i++) S.tri(...[0, i, i + 1].map(j => [corners[j][0], y - thick, corners[j][1]]).reverse(), tint(col, .5));
  return S;
}

/** Railing on the floor edge: two rails and short posts. gap: [from, to] shares left open for the way in. */
export function railing(S, a, b, y, { high = .48, out = .04, gap = null, col = WOOD } = {}) {
  for (const [from, to] of gap ? [[0, gap[0]], [gap[1], 1]] : [[0, 1]]) {
    const l = hypot(b[0] - a[0], b[1] - a[1]) * (to - from), n = max(1, round(l / .85));
    if (l < .1) continue;
    along(S, a, b, y + high - .07, y + high, .08, col, { out, from, to, bottom: true });
    along(S, a, b, y, y + high * .55, .04, tint(col, .86), { out, from, to });
    for (let i = 0; i <= n; i++) {
      const [x, z] = between(a, b, from + (to - from) * i / n);
      S.box(x, y, z, .07, high, .07, tint(col, .92));
    }
  }
  return S;
}

/** Paper doors in a wooden lattice between two posts: `leaves` of them. Give near to draw the bars. */
export function door(far, near, a, b, y0, y1, { leaves = 2, col = WOOD, paper = PAPER } = {}) {
  along(far, a, b, y0, y1, .1, col);
  const l = hypot(b[0] - a[0], b[1] - a[1]), rim = .07 / l;
  for (let i = 0; i < leaves; i++) {
    const from = .04 + .92 * i / leaves + rim, to = .04 + .92 * (i + 1) / leaves - rim, low = y0 + (y1 - y0) * .2;
    patch(far, a, b, low, y1 - .1, paper, { out: .06, from, to });
    if (!near) continue;
    for (let k = 1; k < 4; k++) { const m = from + (to - from) * k / 4; patch(near, a, b, low, y1 - .1, col, { out: .07, from: m - .014 / l, to: m + .014 / l }); }
    for (const k of [.2, .5, .8]) { const y = low + (y1 - .1 - low) * k; patch(near, a, b, y, y + .03, col, { out: .072, from, to }); }
  }
}

/** Lime plaster between timbers, with a rail at a third of the height. */
export function plaster(S, a, b, y0, y1, { col = LIME, wood = WOOD } = {}) {
  along(S, a, b, y0, y1, .1, col);
  return along(S, a, b, y0 + (y1 - y0) * .34, y0 + (y1 - y0) * .34 + .1, .13, wood);
}

/** Upright bars (hongsal) with one or two rails, seen through from both sides. */
export function grille(S, a, b, y0, y1, { step = .16, col = RED, points = false } = {}) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, round(l / step));
  for (let i = 1; i < n; i++) { const [x, z] = between(a, b, i / n); S.box(x, y0, z, .045, y1 - y0 + (points ? .1 : 0), .045, col, { taper: points ? .5 : 1 }); }
  for (const k of [.12, .85]) along(S, a, b, y0 + (y1 - y0) * k, y0 + (y1 - y0) * k + .07, .06, col, { bottom: true });
  return S;
}

/** Name board under the eaves with Hangul letters. at: frame of place.js; the board hangs at (x, z) of it and looks to +z. */
export function plaque(S, out, at, x, y, z, text, { high = .36, col = [.13, .12, .11], ink = [.9, .88, .8] } = {}) {
  const w = high * (.5 + text.length * .72), [nx, nz] = at.normal(0, 1), [wx, wz] = at.at(x, z + .036);
  S.box(x, y, z, w, high, .06, col, { bottom: true });
  out.text(text, wx, wz, nx, nz, w * .42, at.y + y + high * .19, high * .62, ink);
}

/** Open wooden stair that climbs towards -z (dir 1) or +z (dir -1): its head at (x, z) and y1, its foot at ground(x, z) level. */
export function stair(S, x, z, y1, ground, { wide = 1, dir = 1, col = OLD } = {}) {
  let run = (y1 - ground(x, z + dir)) * .8;
  run = (y1 - ground(x, z + dir * run)) * .8;
  const low = ground(x, z + dir * run), n = max(2, round((y1 - low) / .27));
  for (let i = 1; i < n; i++) { const k = i / n; S.box(x, low + (y1 - low) * k - .05, z + dir * run * (1 - k), wide, .06, .26, col, { bottom: true }); }
  for (const e of [-1, 1]) {
    const q = x + e * wide / 2, foot = [q, low - .15, z + dir * (run + .1)], head = [q, y1 - .08, z];
    S.bar(foot, head, .08, .08, 4, tint(col, .8), 2);
  }
  return run;
}
