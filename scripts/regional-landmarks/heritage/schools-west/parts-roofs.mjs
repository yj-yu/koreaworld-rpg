// Sheet metal and tile roofs of the schools: standing seams run straight up every slope and stop at hips, ridges and valleys.
import { addBox, addStrut, jitter, shade } from '../../../lib/honam-kit.mjs';

const { abs, max, min, round } = Math;
const clamp = v => max(0, min(1, v));

/**
 * One slope. O: left end of the eave seen from outside, U: unit vector along it, V: vector from eave to top.
 * It covers u between the first and last knot and, at each u, the share lo(u)..hi(u) of V; both are straight between knots.
 */
function slope(b, O, U, V, knots, lo, hi, { hex, step = .9, rib = .06, amount = .05 }) {
  const at = (u, s, up = 0) => O.map((o, i) => o + U[i] * u + V[i] * s + (i === 1 ? up : 0));
  for (let k = 1; k < knots.length; k++) {
    const [p, q] = [knots[k - 1], knots[k]]; if (q - p < .02) continue;
    const n = max(1, round((q - p) / step));
    for (let i = 0; i < n; i++) {
      const a = p + (q - p) * i / n, c = p + (q - p) * (i + 1) / n;
      b.pushQuad(0, at(a, lo(a)), at(c, lo(c)), at(c, hi(c)), at(a, hi(a)), jitter(b, hex, amount));
      if (!rib || (!i && k === 1)) continue;
      const w = rib * .9, [l, h] = [lo(a), hi(a)]; if (h - l < .04) continue;
      b.pushQuad(0, at(a - w, l), at(a, l, rib), at(a, h, rib), at(a - w, h), shade(hex, 1.12));
      b.pushQuad(0, at(a, l, rib), at(a + w, l), at(a + w, h), at(a, h, rib), shade(hex, .84));
    }
  }
}

// Hipped roof over a wall rectangle, ridge along the longer side (or a point), on a boxed eave.
export function hip(b, x0, x1, z0, z1, eave, rise, { over = .6, fascia = .3, fasciaHex = 0xd8d4c8, ridgeR = .1, ...opt }) {
  const X = [x0 - over, x1 + over], Z = [z0 - over, z1 + over], w = X[1] - X[0], d = Z[1] - Z[0], r = min(w, d) / 2, y = eave + rise;
  addBox(b, X[0], X[1], eave - fascia, eave, Z[0], Z[1], fasciaHex, 0, { top: false, bottom: true });
  for (const [O, U, V, W] of [
    [[X[0], eave, Z[1]], [1, 0, 0], [0, rise, -r], w], [[X[1], eave, Z[0]], [-1, 0, 0], [0, rise, r], w],
    [[X[1], eave, Z[1]], [0, 0, -1], [-r, rise, 0], d], [[X[0], eave, Z[0]], [0, 0, 1], [r, rise, 0], d],
  ]) slope(b, O, U, V, [0, r, W - r, W], () => 0, u => min(1, u / r, (W - u) / r), opt);
  const P = [[X[0] + r, y, Z[0] + r], [X[1] - r, y, Z[1] - r]], cap = shade(opt.hex, .78);
  for (const [i, x] of X.entries()) for (const z of Z) addStrut(b, [x, eave, z], P[i][0] === P[1 - i][0] ? [P[i][0], y, z === Z[0] ? P[0][2] : P[1][2]] : P[i], ridgeR, cap);
  addStrut(b, P[0], P[1], ridgeR * 1.2, cap);
}

/**
 * Gable roof, ridge along x (or z) through c, walls at c - half and c + half. eave is the height above the wall line, the
 * slopes go on over the overhang. Returns y(s), the height s metres from the ridge.
 */
export function gable(b, l0, l1, c, half, eave, ridge, { axis = 'x', over = .5, end = .35, thick = .16, edge = 0xd8d4c8, under = 0x8d867a, only = 0, ...opt }) {
  const k = (ridge - eave) / half, H = half + over, low = ridge - k * H, y = s => ridge - k * abs(s);
  const at = axis === 'x' ? (l, h, s) => [l, h, c + s] : (l, h, s) => [c + s, h, -l], [a, e] = axis === 'x' ? [l0 - end, l1 + end] : [-l1 - end, -l0 + end];
  for (const s of only ? [only] : [1, -1]) {
    const [p, q] = s > 0 ? [a, e] : [e, a], O = at(p, low, s * H), v0 = at(0, low, s * H), v1 = at(0, ridge, 0), d = at(s, 0, 0).map((v, i) => v - at(0, 0, 0)[i]);
    slope(b, O, d, v1.map((v, i) => v - v0[i]), [0, e - a], () => 0, () => 1, opt);
    const T = [at(p, low, s * H), at(q, low, s * H), at(q, ridge, 0), at(p, ridge, 0)], B = T.map(([x, h, z]) => [x, h - thick, z]);
    b.pushQuad(0, B[1], B[0], B[3], B[2], under);
    b.pushQuad(0, B[0], B[1], T[1], T[0], edge); b.pushQuad(0, B[1], B[2], T[2], T[1], edge); b.pushQuad(0, B[3], B[0], T[0], T[3], edge);
  }
  addStrut(b, at(a, ridge + .03, 0), at(e, ridge + .03, 0), .12, shade(opt.hex, .78));
  return y;
}

/**
 * Gabled roof of a projecting centre, running back into a main slope. main(z) is the height of the main roof above z.
 * face: +1 looks along +z, -1 along -z.
 */
export function crossGable(b, cx, half, eave, ridge, front, main, { over = .4, end = .35, face = 1, thick = .16, edge = 0xd8d4c8, under = 0x8d867a, ...opt }) {
  const k = (ridge - eave) / half, H = half + over, low = ridge - k * H, F = front + face * end, rise = ridge - low;
  const lo = u => clamp((main(F - face * u) - low) / rise), slopeOf = (main(F - face * 4) - main(F - face * 3));
  const depth = h => 3 + (h - main(F - face * 3)) / slopeOf, back = depth(ridge), foot = max(0, min(back, depth(low)));
  for (const s of [1, -1]) {
    // Seen from outside, one side runs from the front backwards, the other from the back forwards.
    const fwd = s * face > 0, O = [cx + s * H, low, fwd ? F : F - face * back], U = [0, 0, fwd ? -face : face], flip = u => (fwd ? u : back - u);
    slope(b, O, U, [-s * H, rise, 0], fwd ? [0, foot, back] : [0, back - foot, back], u => lo(flip(u)), () => 1, opt);
    const e = [cx + s * H, low, F], r = [cx, ridge, F], d = p => [p[0], p[1] - thick, p[2]], q = [d(e), d(r), r, e];
    b.pushQuad(0, ...(s * face > 0 ? q : [...q].reverse()), edge);
    const inz = p => [p[0], p[1] - thick, p[2] - face * end], w = [d(e), inz(e), inz(r), d(r)];
    b.pushQuad(0, ...(s * face > 0 ? w : [...w].reverse()), under);
  }
  addStrut(b, [cx, ridge + .03, F], [cx, ridge + .03, F - face * back], .11, shade(opt.hex, .78));
}

// Straight chimney with a cap slab and a dark flue.
export function chimney(b, x, z, w, d, y0, y1, hex, { cap = shade(hex, 1.2), flue = 0x2c2725 } = {}) {
  addBox(b, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, hex);
  addBox(b, x - w / 2 - .1, x + w / 2 + .1, y1, y1 + .16, z - d / 2 - .1, z + d / 2 + .1, cap, 0, { bottom: true });
  addBox(b, x - w / 4, x + w / 4, y1 + .16, y1 + .3, z - d / 4, z + d / 4, flue);
}
