// Walls of rough field stone with white timber windows, and the small gabled dormers of mission schools.
import { bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';

const { abs, min, sin } = Math;

/**
 * Wall of irregular stones. The courses of rockWall are bent by a smooth noise that dies out at the edges of the wall and of the
 * openings, so no two stones keep a square corner. tints are mixed in stone by stone through warm and the tone range.
 */
export function fieldstone(b, f, u0, u1, y0, y1, openings, { hex, warm, bend = .1, row = .4, len = .62, ...o } = {}) {
  const U = [u0, u1, ...openings.flatMap(q => [q.u - q.w / 2, q.u + q.w / 2])], Y = [y0, y1, ...openings.flatMap(q => [q.y, q.y + q.h])];
  const free = (v, L) => min(1, min(...L.map(e => abs(v - e))) / .16 - .15);
  const g = (u, y, d = 0) => {
    const m = bend * Math.max(0, min(free(u, U), free(y, Y)));
    return f(u + m * sin(y * 7.3 + u * 2.1) * 1.3, y + m * sin(u * 5.1 + y * 1.7) + m * .5 * sin(u * 11.3), d);
  };
  rockWall(b, g, u0, u1, y0, y1, openings, { hex, warm, row, len, rough: .06, amount: .3, tint: .4, joint: .022, bed: shade(hex, .42), ...o });
}

/** White casing in the reveal of each opening: border, a heavy post in the middle of wide windows, and a sill. */
export function casings(b, f, openings, hex, { t = .1, d = -.12, sill = .1, split = 3 } = {}) {
  for (const o of openings) {
    const a = o.u - o.w / 2, c = o.u + o.w / 2, e = o.y + o.h;
    for (const [p, q, r, s] of [[a, a + t, o.y, e], [c - t, c, o.y, e], [a + t, c - t, e - t, e], [a + t, c - t, o.y, o.y + t], ...(o.w > split ? [[o.u - t * .7, o.u + t * .7, o.y, e]] : [])]) panel(b, f, p, q, r, s, d, hex);
    bar(b, f, a - .06, c + .06, o.y - sill, o.y, -.05, .07, hex);
  }
}

/**
 * Dormer with a gabled roof on a slope that rises k metres a metre away from the viewer. f: frame whose d points out of the slope,
 * u, y, d: middle of its foot. The window lies between white posts, a white board follows the gable.
 */
export function gabledDormer(b, f, u, y, d, w, h, k, { roof, trim = 0xe6e6e0, wall = 0x8d8577, glass = 0x46545c, rise = w * .3, over = .32 } = {}) {
  const P = (x, v, e) => f(u + x, y + v, d + e), H = w / 2, reach = v => -v / k, q = (c, ...p) => b.pushQuad(0, ...p, c), top = h + rise;
  panel(b, (x, v, e = 0) => P(x, v, e), -H, H, -.1, h, 0, wall); b.pushTri(0, P(-H, h, 0), P(H, h, 0), P(0, top, 0), shade(wall, .92));
  const g = (x, v, e = 0) => P(x, v, e); panel(b, g, -H + .28, H - .28, h * .3, h * .88, .02, glass, 2);
  for (const [a, c, lo, hi] of [[-H, -H + .2, -.1, h], [H - .2, H, -.1, h], [-H, H, h * .14, h * .3], [-H, H, h * .88, h], [-.03, .03, h * .3, h * .88]]) panel(b, g, a, c, lo, hi, .04, trim);
  for (const s of [-1, 1]) {
    const side = [P(s * H, -.1, 0), P(s * H, h, 0), P(s * H, h, reach(h))]; b.pushTri(0, ...(s > 0 ? [side[0], side[2], side[1]] : side), jitter(b, wall, .05));
    // Roof slope from the eave to the ridge, running back until it meets the main roof, its soffit and the board of the gable.
    const e = H + over, ye = h - rise * over / H, F = .42, A = P(s * e, ye, F), R = P(0, top, F), rb = P(0, top, reach(top)), ab = P(s * e, ye, reach(ye)), dn = p => [p[0], p[1] - .14, p[2]];
    q(jitter(b, roof, .05), ...(s > 0 ? [A, ab, rb, R] : [A, R, rb, ab])); q(shade(roof, .5), ...(s > 0 ? [dn(A), dn(R), dn(rb), dn(ab)] : [dn(A), dn(ab), dn(rb), dn(R)]));
    q(trim, ...(s > 0 ? [dn(A), A, R, dn(R)] : [dn(R), R, A, dn(A)])); q(trim, ...(s > 0 ? [dn(A), dn(ab), ab, A] : [dn(ab), dn(A), A, ab]));
  }
}
