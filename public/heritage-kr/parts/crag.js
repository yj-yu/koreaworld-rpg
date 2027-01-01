// Weathered natural rock: single stones (standing, lying, boulders) and crags that grow out of a slope with one face worked smooth.
// The corners are moved by a hash of the place, facets stay flat: granite splits along planes.
import { hash, mix, tint } from '../../nature/kit.js';
import { MOSS } from '../stone.js';
import { oval, skin } from './skin.js';
const { PI, abs, cos, max, min, sin } = Math;

/** Colours of the facets of one stone: each its own, moss near the ground. */
export const rockTone = (base, seed, rows, moss = .3) => (k, i) => {
  const low = moss * max(0, 1 - k / max(1, rows - 1) * 1.6), c = mix(base, MOSS, low * (.3 + .7 * hash(seed, i, 21)));
  return tint(c, .9 + .16 * hash(seed, k * 41 + i, 22));
};

/**
 * A rough stone over rings [y, half width, half depth, cx, cz]. rough: how far corners move, as a share of the half size. pow: over 2 is squarer.
 * tilt: rise of the top in x and z per metre, applied in full to the last ring.
 */
export function stone(P, stack, { n = 9, rough = .16, pow = 2.6, seed = 1, col, moss = .3, tilt = [0, 0], twist = 0, ends = 'top' }) {
  const rows = stack.length, loops = stack.map(([y, a, b, cx = 0, cz = 0], k) => oval(y, a, b, n, { pow, twist }).map(([x, , z], i) => {
    const s = 1 - rough * hash(seed, i, 23) - rough * .55 * hash(seed, k * 29 + i, 24), t = k / (rows - 1);
    return [cx + x * s, y + t * (tilt[0] * x + tilt[1] * z), cz + z * s];
  }));
  return skin(P, loops, rockTone(col, seed, rows, moss), { ends });
}

/** Lowest ground on a circle round u, v. */
export function lowRim(at, u, v, r) {
  let low = at.ground(u, v);
  for (let i = 0; i < 6; i++) low = min(low, at.ground(u + sin(i / 6 * 2 * PI) * r, v + cos(i / 6 * 2 * PI) * r));
  return low;
}

/** Boulder lying on the ground at u, v of the site: half sizes a, b, height h over the ground there. */
export function boulder(S, at, u, v, a, h, b, col, seed, { rough = .2, pow = 2.3, moss = .4, n = 8 } = {}) {
  const g = at.ground(u, v), foot = lowRim(at, u, v, max(a, b)) - .3, tilt = [.12 * (hash(seed, 1, 25) - .5), .2 * (hash(seed, 2, 25) - .5)];
  const stack = [[foot, a * .9, b * .9, u, v], [g + h * .3, a, b, u, v], [g + h * .78, a * .82, b * .82, u, v], [g + h, a * .45, b * .45, u, v]];
  return stone(S, stack, { n, rough, pow, seed, col, moss, tilt, twist: hash(seed, 3, 25) * PI });
}

// Plan of a crag: front edge from left to right, right side, back, left side; [share of the half width, 1 at the front and 0 at the back].
function planOf(front, side, rear) {
  const plan = [];
  for (let i = 0; i < front; i++) plan.push([-1 + 2 * i / (front - 1), 1]);
  for (let i = 1; i <= side; i++) plan.push([1, 1 - i / (side + 1)]);
  for (let i = 0; i < rear; i++) plan.push([1 - 2 * i / (rear - 1), 0]);
  for (let i = side; i >= 1; i--) plan.push([-1, 1 - i / (side + 1)]);
  return plan;
}

/**
 * Crag whose front is a worked plane. w: half width, h: height of the face over y 0, back: how far it goes into the slope, z: where the plane
 * meets y 0, lean: how far the plane falls back per metre (negative: it hangs over), panel: half width of the smooth part, peak: how uneven the
 * upper edge is, jut: how uneven the sides are. Returns the depth of the plane at a height.
 */
export function crag(S, at, { w, h, back, z, lean = .06, panel = w * .7, col, seed, rows = 5, jut = .35, peak = .16, dome = .3 }) {
  const plane = y => z - lean * y, plan = planOf(9, 3, 5), loops = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows, swell = 1 - .3 * t ** 2.4;
    loops.push(plan.map(([p, q], i) => {
      const noise = hash(seed, i, 31) * .6 + hash(seed, r * 31 + i, 32) * .4, edge = max(0, (abs(p) * w - panel) / (w - panel || 1));
      const side = abs(p) > .9 ? 1 - .16 * noise : 1, u = p * w * swell * side * (1 - .28 * (1 - q) ** 2 * abs(p));
      const v0 = z - (1 - q) * (back + z), ground = at.ground(u, v0);
      const crown = max(h * (1 - dome * p * p + peak * (noise - .5)) * (.72 + .28 * q), ground + .2), y = (ground - .5) * (1 - t) + crown * t;
      const face = plane(max(0, y)), v = q === 1 ? face - edge * (.15 + .5 * noise) : face - (1 - q) * (back + face) * (1 - .15 * t) + (noise - .5) * jut;
      return [u, y, v];
    }));
  }
  const tone = rockTone(col, seed, rows + 1, .35), top = loops[rows], m = plan.length;
  const mid = [0, 1, 2].map(j => top.reduce((s, p) => s + p[j], 0) / m + (j === 1 ? h * .05 : 0));
  skin(S, loops, tone, { ends: 'none' });
  for (let i = 0; i < m; i++) S.tri(mid, top[i], top[(i + 1) % m], tone(rows, i));
  return plane;
}
