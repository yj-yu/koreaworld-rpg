// Masonry church walls: openings with real reveals, arch surrounds, louvres, buttresses, brick courses.
// A wall is a plane e from parts.mjs: s runs to the right seen from outside, y up, o out of the wall.
import { courses, face, opening, plane, wall } from '../../../lib/r7-new/parts.mjs';

export { face, plane };
const { PI, cos, sin, hypot, max, min } = Math;

// Quad or triangle turned so that it looks along `out`.
export function facing(b, pts, hex, out, bucket = 0) {
  const [p, q, r] = pts, u = q.map((v, i) => v - p[i]), w = r.map((v, i) => v - p[i]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const P = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [...pts].reverse() : pts;
  if (P.length === 3) b.pushTri(bucket, ...P, hex); else b.pushQuad(bucket, ...P, hex);
}

// Openings. arch: 'round', 'low' (segmental), 'gothic', 'flat', 'eye' (circle, y is its centre, w the diameter).
export function hole(arch, s, y, w, h, opt = {}) {
  if (arch === 'eye') return { arch, sill: 0, pts: Array.from({ length: 12 }, (_, i) => [s + w / 2 * cos((i + .5) / 6 * PI), y + w / 2 * sin((i + .5) / 6 * PI)]), ...opt };
  const rise = { round: w / 2, low: w * .16, gothic: 'gothic', flat: 0 }[arch];
  return { arch, pts: opening(s, y, w, h, rise, arch === 'round' ? 6 : arch === 'low' ? 3 : 4), ...opt };
}
// Only openings that name a frame colour get a frame and bars.
export const skin = (b, e, outline, holes, hex, opt) => wall({ b, d: b }, e, outline, holes, hex, { frame: null, ...opt });
export const box = (s0, s1, y0, y1) => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
export const brickLines = (b, e, s0, s1, y0, y1, holes, hex, step = .42) => courses({ d: b }, e, s0, s1, y0, y1, step, holes, hex, .035, .015);

// Moulding of width w round an opening, o out of the wall. An arch keeps its foot open.
export function surround(b, e, h, w, o, hex, { legs = true, edges = o > .07 } = {}) {
  const P = h.pts, n = P.length, closed = h.arch === 'eye', c = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  const out = P.map((p, i) => {
    const a = P[(i + n - 1) % n], d = P[(i + 1) % n], N = [[a, p], [p, d]].map(([u, v]) => { const l = hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; });
    if (!closed && i < 2) return [p[0] + (p[0] > c[0] ? w : -w), p[1]];
    const k = w / max(.4, 1 + N[0][0] * N[1][0] + N[0][1] * N[1][1]);
    return [p[0] + (N[0][0] + N[1][0]) * k, p[1] + (N[0][1] + N[1][1]) * k];
  });
  for (let i = closed ? 0 : legs ? 1 : 2; i < (closed || legs ? n : n - 1); i++) {
    const j = (i + 1) % n;
    b.pushQuad(0, e.P(...P[i], o), e.P(...out[i], o), e.P(...out[j], o), e.P(...P[j], o), hex, e.n);
    if (!edges) continue;
    const m = [(out[i][0] + out[j][0]) / 2 - c[0], (out[i][1] + out[j][1]) / 2 - c[1]];
    facing(b, [e.P(...out[i], 0), e.P(...out[j], 0), e.P(...out[j], o), e.P(...out[i], o)], hex, [e.dx * m[0], m[1], e.dz * m[0]]);
  }
  return out;
}

// Wedge stones round the head of an arch, every second one a little prouder.
export function voussoirs(b, e, h, w, o, tones) {
  const P = h.pts, n = P.length, s = (P[0][0] + P[1][0]) / 2, y = P[2][1] - (h.arch === 'low' ? (P[1][0] - P[0][0]) * 1.4 : 0), at = (p, k) => { const l = hypot(p[0] - s, p[1] - y) || 1; return [p[0] + (p[0] - s) / l * k, p[1] + (p[1] - y) / l * k]; };
  for (let i = 2; i < n - 1; i++) {
    const g = .06, a = P[i].map((v, t) => v + (P[i + 1][t] - v) * g), d = P[i + 1].map((v, t) => v + (P[i][t] - v) * g), k = w * (i % 2 ? 1 : .84);
    b.pushQuad(0, e.P(...a, o), e.P(...at(a, k), o), e.P(...at(d, k), o), e.P(...d, o), tones[i % tones.length], e.n);
  }
}

// Squared stones up both sides of an opening, long and short by turns, from its foot to the springing of the arch.
export function jambs(b, e, h, w, o, tones, step = .42) {
  const [l, y0] = h.pts[0], r = h.pts[1][0], y1 = h.pts[2][1], n = Math.round((y1 - y0) / step);
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
    const a = k < 0 ? l : r, c = a + k * w * (i % 2 ? 1 : .8), y = y0 + (y1 - y0) * i / n, g = .015;
    e.quad(b, min(a, c), max(a, c), y + g, y + (y1 - y0) / n - g, o, tones[(i * 2 + (k > 0)) % tones.length]);
  }
}

// Sloping boards in a belfry opening.
export function louvres(b, e, h, hex, { step = .24, depth = .14, dark = '#1d1b19' } = {}) {
  const P = h.pts, ss = P.map(p => p[0]), y0 = P[0][1], y1 = max(...P.map(p => p[1])), s0 = min(...ss), s1 = max(...ss), m = (s0 + s1) / 2;
  const half = y => { let w = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) w = max(w, p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) - m); }); return w; };
  face(b, e, P, [], -.24, dark);
  for (let y = y0 + .04; y < y1 - .1; y += step) {
    const w = min(half(y + .02), half(min(y1 - .02, y + step * .7)));
    if (w > .06) facing(b, [e.P(m - w, y, -.02), e.P(m + w, y, -.02), e.P(m + w, y + step * .7, -depth), e.P(m - w, y + step * .7, -depth)], hex, [e.n[0], .8, e.n[2]]);
  }
}

// Pier on a wall with weathered (sloping) set-offs: stages [[top, width, depth], ...] from the ground up.
export function buttress(b, e, s, y0, stages, hex, capHex = hex, slope = .35) {
  let y = y0;
  stages.forEach(([top, w, d], i) => {
    e.bar(b, s - w / 2, s + w / 2, y, top, 0, d, hex, { low: false });
    const [, w1, d1] = stages[i + 1] ?? [0, w, 0], t = top + slope * (d - d1 > .2 ? 1 : .6), A = [s - w / 2 - .04, s + w / 2 + .04], B = [s - w1 / 2, s + w1 / 2];
    b.pushQuad(0, e.P(A[0], top, d + .05), e.P(A[1], top, d + .05), e.P(B[1], t, d1), e.P(B[0], t, d1), capHex);
    for (const [k, sg] of [[0, -1], [1, 1]]) facing(b, [e.P(A[k], top, d + .05), e.P(B[k], t, d1), e.P(A[k], top, 0)], capHex, [e.dx * sg, .2, e.dz * sg]);
    y = top;
  });
}

// Downpipe with a hopper under the gutter.
export function downpipe(b, e, s, y0, y1, hex = '#4a3c36') {
  e.bar(b, s - .06, s + .06, y0, y1, .02, .15, hex, { low: false });
  e.bar(b, s - .15, s + .15, y1 - .3, y1, .02, .24, hex);
}

// Panelled double door in an opening (its own recess), fanlight above the transom.
export function doorLeaves(b, e, s, y0, w, h, o, hex, { rows = 4, cols = 4, pull = '#a79768', dark = '#241c17' } = {}) {
  e.quad(b, s - w / 2, s + w / 2, y0, y0 + h, o, dark);
  const cw = w / cols, ch = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) e.quad(b, s - w / 2 + i * cw + .05, s - w / 2 + (i + 1) * cw - .05, y0 + j * ch + .05, y0 + (j + 1) * ch - .05, o + .025, hex);
  for (const k of [-1, 1]) e.bar(b, s + k * .09 - .02, s + k * .09 + .02, y0 + h * .42, y0 + h * .55, o + .03, o + .08, pull, { ends: false });
}

// String course or cornice in steps, [[y0, y1, out], ...].
export const cornice = (b, e, s0, s1, steps, hex, ends = true) => { for (const [a, c, o] of steps) e.bar(b, s0 - (ends ? o : 0), s1 + (ends ? o : 0), a, c, 0, o, hex, { ends }); };
