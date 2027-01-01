// Tiled hipped and gabled roof: curved slopes laid in straight tile courses, lifted corners, white ridges.
import { edge } from '../leveled-kit.mjs';

/** Frame that puts local (x, y, z) at c = [cx, cy, cz], turned a quarter turn when `turn`. */
export const place = (c, turn = false) => turn ? ([x, y, z]) => [c[0] + z, c[1] + y, c[2] - x] : ([x, y, z]) => [c[0] + x, c[1] + y, c[2] + z];

/**
 * W, D half eave sizes (ridge along x), L half ridge, g half depth of the gable,
 * ye and yr eave and ridge heights, lift at the corners, w tile course width.
 */
export function paljak({ b, d }, at, { W, D, L, g, ye, yr, lift = .7, w = 1.1, seg = 3, sag = .42, tile, ridge = 0xdfe0dc, wallW, wallD, soffit = 0xb9b7b0, fascia = 0xd2d2cc, gable = 0xa9a59c, thick = .3, rw = .5, rafters = 1, tip = null, N = 6, lite = false, line = 0x1b4a72, back = 2, rafter = 0x8d8a82 }) {
  const prof = v => ye + (yr - ye) * (1 - v) * (1 - sag * v), up = Math.hypot;
  const hip = v => v <= g / D ? L : L + (W - L) * (v * D - g) / (D - g);
  const pt = (x, z) => {                             // a point on the roof, front and back slopes
    const v = Math.abs(z) / D, s = Math.max(0, (v * D - g) / (D - g)), u = Math.min(1, Math.abs(x) / hip(v));
    return [x, prof(v) + lift * u ** 5 * s ** 1.5, z];
  };
  const side = (z, x) => {                           // side slopes below the gable
    const s = Math.max(0, (Math.abs(x) - L) / (W - L)), v = (g + s * (D - g)) / D, u = Math.min(1, Math.abs(z) / (v * D));
    return [x, prof(v) + lift * u ** 5 * s ** 1.5, z];
  };
  const quad = (k, p, q, r, s, h) => k.pushQuad(0, at(p), at(q), at(r), at(s), h);
  const m = Math.max(lite ? 3 : 4, Math.round(D * 2 / w * (lite ? .8 : 1)) | 1);
  for (const f of [1, -1]) {
    // Course borders fall on the gable lines, so no wedge stays open there.
    const mid = Math.max(3, Math.round(2 * L / w) | 1), out = Math.max(1, Math.round((W - L) / w)), n = mid + 2 * out;
    const nx = i => i <= out ? -W + i * (W - L) / out : i <= out + mid ? -L + (i - out) * 2 * L / mid : L + (i - out - mid) * (W - L) / out;
    for (let i = 0; i < n; i++) {
      const x0 = nx(i), x1 = nx(i + 1), st = x => i >= out && i < out + mid ? 0 : (g + (Math.abs(x) - L) / (W - L) * (D - g));
      const h = tile[i % tile.length];
      const S = f > 0 ? seg : back;
      for (let j = 0; j < S; j++) {
        const z = (x, t) => { const a = st(x); return f * (a + (D - a) * t); }, t0 = j / S, t1 = (j + 1) / S;
        quad(b, pt(x0, z(x0, t0)), pt(x0, z(x0, t1)), pt(x1, z(x1, t1)), pt(x1, z(x1, t0)), h);
        if (j) continue;
        const up2 = p => [p[0], p[1] + .06, p[2]], a = pt(x0, z(x0, .04)), c = pt(x0, z(x0, .5)), e = pt(x0, z(x0, .98)), o = p => up2([p[0] + .1, p[1], p[2]]);
        if (i) { quad(d, up2(a), up2(c), o(c), o(a), line); quad(d, up2(c), up2(e), o(e), o(c), line); }
        // Wide courses get finer lines between them on the front slope.
        if (lite && f > 0) for (const k of [.33, .67]) { const x = x0 + (x1 - x0) * k, P = [.04, .5, .98].map(t => up2(pt(x, z(x, t)))), o2 = p => [p[0] + .06, p[1], p[2]]; quad(d, P[0], P[1], o2(P[1]), o2(P[0]), line); quad(d, P[1], P[2], o2(P[2]), o2(P[1]), line); }
      }
    }
    for (let i = 0; i < m; i++) {
      const z0 = -D + i * 2 * D / m, z1 = z0 + 2 * D / m, st = z => Math.abs(z) <= g ? L : L + (Math.abs(z) - g) / (D - g) * (W - L);
      for (let j = 0; j < 2; j++) {
        const x = (z, t) => { const a = st(z); return f * (a + (W - a) * t); }, t0 = j / 2, t1 = (j + 1) / 2;
        quad(b, side(z0, x(z0, t0)), side(z0, x(z0, t1)), side(z1, x(z1, t1)), side(z1, x(z1, t0)), tile[i % tile.length]);
      }
    }
    // Gable: board, dark triangle panel and the white barge line over it.
    const X = f * (L - .55), y0 = prof(g / D) - .1;
    b.pushTri(0, at([X, y0, -g]), at([X, y0, g]), at([X, yr - .25, 0]), gable);
    const k = .5, X2 = f * (L - .5);
    b.pushTri(0, at([X2, y0 + .45, -g * k]), at([X2, y0 + .45, g * k]), at([X2, y0 + .45 + (yr - y0) * .42, 0]), 0x57524b);
  }
  // Eave edge and soffit, following the lift. Rafter ends are drawn as short dark bars.
  const edges = [[t => pt(-W + 2 * W * t, D), t => [(-1 + 2 * t) * wallW, ye - .15, wallD]], [t => pt(W - 2 * W * t, -D), t => [(1 - 2 * t) * wallW, ye - .15, -wallD]],
    [t => side(D - 2 * D * t, W), t => [wallW, ye - .15, (1 - 2 * t) * wallD]], [t => side(-D + 2 * D * t, -W), t => [-wallW, ye - .15, (-1 + 2 * t) * wallD]]];
  const low = p => [p[0], p[1] - thick, p[2]];
  for (const [o, q] of edges) for (let i = 0; i < N; i++) {
    const t0 = .5 - .5 * Math.cos(Math.PI * i / N), t1 = .5 - .5 * Math.cos(Math.PI * (i + 1) / N);
    quad(b, low(o(t0)), low(o(t1)), o(t1), o(t0), fascia);
    quad(b, low(o(t1)), low(o(t0)), q(t0), q(t1), soffit);
  }
  if (rafters) for (const [o, q] of edges) {
    const r = Math.round(up(o(1)[0] - o(0)[0], o(1)[2] - o(0)[2]) / rafters);
    for (let i = 1; i < r; i++) {
      const lerp = (t, k) => { const a = low(o(t)), c = q(t); return a.map((v, j) => v + (c[j] - v) * k - (j === 1 ? .03 : 0)); }, e = .13 / (up(o(1)[0] - o(0)[0], o(1)[2] - o(0)[2]));
      quad(d, lerp(i / r - e, .02), lerp(i / r + e, .02), lerp(i / r + e, .75), lerp(i / r - e, .75), rafter);
    }
  }
  // Ridges: main ridge, gable verges and hips as low three sided bars.
  const bar = (P, r, h, hex) => { for (let i = 0; i + 1 < P.length; i++) {
    const p = P[i], q = P[i + 1], l = up(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * r / 2, nz = (q[0] - p[0]) / l * r / 2;
    const c = (v, s, y) => [v[0] + nx * s, v[1] + y, v[2] + nz * s];
    if (lite) { quad(b, c(p, 1.3, -.1), c(q, 1.3, -.1), c(q, 0, h), c(p, 0, h), hex); quad(b, c(p, -1.3, -.1), c(q, -1.3, -.1), c(q, 0, h), c(p, 0, h), hex); continue; }
    quad(b, c(p, 1, -.12), c(q, 1, -.12), c(q, 1, h), c(p, 1, h), hex); quad(b, c(p, -1, -.12), c(q, -1, -.12), c(q, -1, h), c(p, -1, h), hex);
    quad(b, c(p, 1, h), c(q, 1, h), c(q, -1, h), c(p, -1, h), hex);
    if (!i || i + 2 === P.length) { const v = i ? q : p; quad(b, c(v, 1, -.12), c(v, -1, -.12), c(v, -1, h), c(v, 1, h), hex); if (!i && P.length === 2) quad(b, c(q, 1, -.12), c(q, -1, -.12), c(q, -1, h), c(q, 1, h), hex); }
  } };
  const R = (lite ? [-1, 0, 1] : [-1, -.5, 0, .5, 1]).map(u => [u * L, yr + .12 * u * u, 0]);
  bar(R, rw * 1.2, rw * 1.3, ridge);
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    bar((lite ? [0, .5, 1] : [0, .34, .67, 1]).map(t => { const z = sz * g * t; return [sx * L, prof(Math.abs(z) / D), z]; }), rw, rw * .9, ridge);
    bar((lite ? [0, .5, 1] : [0, .33, .67, 1]).map(t => { const z = g + (D - g) * t; const p = pt(sx * (L + (W - L) * t), sz * z); return p; }), rw, rw * .8, ridge);
  }
  if (tip) for (const s of [1, -1]) {
    const x = s * (L - .1), y = yr + rw * 1.2, h = tip.h, a = rw * .75;
    const B = [[x - a, y, -a * .7], [x + a, y, -a * .7], [x + a, y, a * .7], [x - a, y, a * .7]], T = [x - s * a * .9, y + h, 0];
    for (let i = 0; i < 4; i++) b.pushTri(0, at(B[i]), at(B[(i + 1) % 4]), at(T), tip.hex);
  }
}
export { edge };
