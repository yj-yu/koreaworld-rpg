// Parts of a long house whose wings bend back from the middle: seamed metal hips over a bent plan and windows under low stone arches.
import { GLOW, addStrut, jitter, panel, shade } from '../../../lib/honam-kit.mjs';

const { max, min, round } = Math;

/** Roof slope with standing seams. at(u, s): point u along the eave and share s of the way up; it covers lo(u)..hi(u) between knots. */
function seamed(b, at, knots, lo, hi, { hex, step = 1.1, rib = .06, flip = false }) {
  const quad = (tone, ...P) => b.pushQuad(0, ...(flip ? P.reverse() : P), tone), up = (p, h) => [p[0], p[1] + h, p[2]];
  for (let k = 1; k < knots.length; k++) {
    const [p, q] = [knots[k - 1], knots[k]], n = max(1, round((q - p) / step));
    for (let i = 0; i < n; i++) {
      const a = p + (q - p) * i / n, c = p + (q - p) * (i + 1) / n, w = rib * .8; quad(jitter(b, hex, .05), at(a, lo(a)), at(c, lo(c)), at(c, hi(c)), at(a, hi(a)));
      if (hi(a) - lo(a) < .06) continue; const l = at(a, lo(a)), h = at(a, hi(a));
      quad(shade(hex, 1.2), at(a - w, lo(a)), up(l, rib), up(h, rib), at(a - w, hi(a))); quad(shade(hex, .75), up(l, rib), at(a + w, lo(a)), at(a + w, hi(a)), up(h, rib));
    }
  }
}

/**
 * Hipped roof of one wing. f(u, y, d) is the frame of its front wall (0..L), W the depth of the wing, axis(d) the place along u where
 * the plane of symmetry cuts the line at depth d. flip: the frame is a mirror image. Eave height y, rise, overhang over.
 */
export function wingRoof(b, f, L, W, axis, y, rise, { over = .7, hex, fascia = 0x3f4346, soffit = 0xb98a5c, flip = false }) {
  const r = W / 2 + over, E = L + over, mid = -W / 2, opt = { hex, flip }, clamp = v => max(0, min(1, v)), top = axis(mid);
  const end = u => clamp((E - u) / r), quad = (tone, ...P) => b.pushQuad(0, ...(flip ? P.reverse() : P), tone);
  // Front: the ridge begins further along than the eave (a hip), behind it is the other way round (a valley).
  const a = axis(over), z = axis(-W - over); seamed(b, (u, s) => f(u, y + rise * s, over - r * s), [a, top, E - r, E], () => 0, u => min(end(u), clamp((u - a) / (top - a))), opt);
  seamed(b, (u, s) => f(-u, y + rise * s, -W - over + r * s), [-E, -(E - r), -z, -top], u => clamp((z + u) / (z - top)), u => end(-u), opt);
  seamed(b, (u, s) => f(E - r * s, y + rise * s, over - u), [0, r, 2 * r], () => 0, u => min(u / r, 2 - u / r), opt);
  const h = y - .24; quad(fascia, f(a, h, over), f(E, h, over), f(E, y, over), f(a, y, over)); quad(fascia, f(E, h, over), f(E, h, -W - over), f(E, y, -W - over), f(E, y, over)); quad(fascia, f(E, h, -W - over), f(z, h, -W - over), f(z, y, -W - over), f(E, y, -W - over));
  quad(soffit, f(a, h, 0), f(E, h, 0), f(E, h, over), f(a, h, over)); quad(soffit, f(L, h, -W), f(E, h, -W), f(E, h, 0), f(L, h, 0)); quad(soffit, f(E, h, -W), f(z, h, -W), f(z, h, -W - over), f(E, h, -W - over));
  const cap = shade(hex, .7), R = f(E - r, y + rise + .04, mid); addStrut(b, f(top, y + rise + .04, mid), R, .11, cap); for (const d of [over, -W - over]) addStrut(b, f(E, y + .04, d), R, .09, cap);
  addStrut(b, f(a, y + .04, over), f(top, y + rise + .04, mid), .09, cap);
}

/** White window under a low arch of wedge stones, drawn into a square hole u, y, w, h of the wall. rise: height of the arch. */
export function lowArched(b, f, { u, y, w, h }, { rise = .34, wall, stone = shade(wall, 1.08), frame = 0xe9e9e4, glass = 0x46545c, d = -.14, lit = .2, n = 4 } = {}) {
  const top = y + h, arc = t => top - rise * (2 * t - 1) ** 2, U = t => u - w / 2 + w * t; panel(b, f, u - w / 2, u + w / 2, y, top, d, frame);
  for (let i = 0; i < n; i++) {
    const [s, t] = [i / n, (i + 1) / n]; b.pushQuad(0, f(U(s), arc(s), 0), f(U(t), arc(t), 0), f(U(t), top + .01, 0), f(U(s), top + .01, 0), jitter(b, wall, .08));
    b.pushQuad(0, f(U(s), arc(s), d), f(U(t), arc(t), d), f(U(t), arc(t), 0), f(U(s), arc(s), 0), shade(wall, .6));
    const a = v => u + (U(v) - u) * 1.12, e = v => [a(v) + (v - .5) * .16, arc(v) + .34], q = tone => b.pushQuad(0, f(U(s) + .012, arc(s), .035), f(U(t) - .012, arc(t), .035), f(...e(t), .035), f(...e(s), .035), tone); q(jitter(b, stone, .08));
  }
  const split = top - rise - .28; for (const s of [-1, 1]) {
    const on = b.rng() < lit, [a, c] = s < 0 ? [u - w / 2 + .08, u - .035] : [u + .035, u + w / 2 - .08]; panel(b, f, a, c, y + .08, split - .04, d + .015, on ? 0xc9b98f : jitter(b, glass, .14), on ? GLOW : 1);
    const y0 = split + .04, y1 = top - rise * .8 - .06, y2 = top - .1; b.pushQuad(1, f(a, y0, d + .015), f(c, y0, d + .015), f(c, s < 0 ? y2 : y1, d + .015), f(a, s < 0 ? y1 : y2, d + .015), glass);
  }
  panel(b, f, u - w / 2 - .1, u + w / 2 + .1, y - .12, y, .06, frame); b.pushQuad(0, f(u - w / 2 - .1, y, .06), f(u + w / 2 + .1, y, .06), f(u + w / 2 + .1, y, d), f(u - w / 2 - .1, y, d), frame);
}
