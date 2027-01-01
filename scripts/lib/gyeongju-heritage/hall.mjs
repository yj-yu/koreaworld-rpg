// Small tiled timber halls: curved hip-and-gable roof, columns, beams, rafters.
import { surface, tube, ribbon, addBox, addPolyFrustum, GLOW } from '../leveled-kit.mjs';
import { block, rib } from './parts.mjs';

const TILE = 0x555b61, DARK = 0x43484d, LIME = 0xd2ccbf;

/** Roof over 2X by 2Z (eave to eave), ridge along x. Returns the eave height function. */
export function tiledRoof({ b, d }, { X, Z, gx, y0, y1, lift = .4, tg = .5, wall = [X - 1.2, Z - 1.2], top = y0 + .1, step = .36, under = 0x8a5a3c, rafter = 0x5d7a68, gable = 0xcfc7b6 }) {
  const half = t => t < tg ? gx : gx + (t - tg) / (1 - tg) * (X - gx);
  const y = (t, k) => y0 + (y1 - y0) * Math.pow(1 - t, 1.32) + lift * Math.pow(Math.max(0, t - .35) / .65, 2) * Math.pow(Math.abs(k), 3);
  const front = (s, u, t) => { const k = u * 2 - 1; return [k * half(t), y(t, k), s * t * Z]; };
  const side = (s, u, v) => { const t = tg + v * (1 - tg), k = u * 2 - 1; return [s * half(t), y(t, k), k * t * Z]; };
  for (const s of [-1, 1]) {
    surface(b, (u, v) => front(s, s > 0 ? 1 - u : u, v), 8, 4, TILE);
    surface(b, (u, v) => side(s, s > 0 ? u : 1 - u, v), 6, 2, TILE);
    // gable board with a lime face, set a little inside the edge
    const g = s * (gx - .25), yt = y(tg, 0);
    b.pushTri(0, [g, yt - .1, -tg * Z], [g, yt - .1, tg * Z], [g, y1 - .12, 0], gable, [s, 0, 0]);
    for (const k of [-1, 1]) {
      const line = [0, .5, 1].map(i => { const t = tg * i; return [s * gx, y(t, 1) + .1, k * t * Z]; });
      tube(b, line, .11, DARK, { sides: 4 });
      tube(b, [0, .5, 1].map(i => { const t = tg + (1 - tg) * i; return [s * half(t), y(t, 1) + .1, k * t * Z]; }), .12, DARK, { sides: 4 });
      ribbon(d, line.map(p => [p[0] + s * .02, p[1] - .22, p[2]]), .26, 0x6d4a35);
    }
  }
  addBox(b, -gx - .1, gx + .1, y1 - .05, y1 + .3, -.13, .13, DARK); addBox(d, -gx - .14, gx + .14, y1 + .3, y1 + .36, -.17, .17, TILE);
  for (const s of [-1, 1]) block(b, s * gx, y1 + .2, 0, .22, .42, .3, DARK);
  // eave edge, rafters and the boards behind them
  const n = 8, edgeAt = [[u => front(1, u, 1), [0, 0, 1]], [u => front(-1, u, 1), [0, 0, -1]], [u => side(1, u, 1), [1, 0, 0]], [u => side(-1, u, 1), [-1, 0, 0]]];
  for (const [P, o] of edgeAt) for (let i = 0; i < n; i++) {
    const p = P(i / n), q = P((i + 1) / n), low = a => [a[0], a[1] - .2, a[2]];
    b.pushQuad(0, low(p), low(q), q, p, 0x7c7468, o);
    const inn = a => [Math.max(-wall[0], Math.min(wall[0], a[0])), top, Math.max(-wall[1], Math.min(wall[1], a[2]))];
    b.pushQuad(0, low(p), low(q), inn(q), inn(p), under, [0, -1, 0]);
    const m = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / .42));
    for (let j = 0; j < m; j++) { const e = low(P((i + (j + .5) / m) / n)), f = inn(e); ribbon(d, [[e[0], e[1] - .05, e[2]], [f[0], f[1] - .05, f[2]]], .1, rafter, { across: o[0] ? [0, 0, 1] : [1, 0, 0] }); }
  }
  // tile rows
  for (let x = -X + .3; x < X - .2; x += step) for (const s of [-1, 1]) {
    const t0 = Math.abs(x) <= gx ? 0 : tg + (Math.abs(x) - gx) / (X - gx) * (1 - tg), pts = [0, 1, 2].map(i => { const t = t0 + (1 - t0) * i / 2, h = half(t); return [x, y(t, Math.min(1, Math.abs(x) / h)) + .02, s * t * Z]; });
    for (let i = 0; i < 2; i++) rib(d, pts[i], pts[i + 1], .07, .07, [1, 0], 0x62686e);
  }
  for (let z = -Z + .3; z < Z - .2; z += step) for (const s of [-1, 1]) {
    const t0 = Math.max(tg, Math.abs(z) / Z), P = t => [s * half(t), y(t, Math.min(1, Math.abs(z) / (t * Z))) + .02, z];
    if (t0 < .97) rib(d, P(t0), P(1), .07, .07, [0, 1], 0x62686e);
  }
}

/** Post and beam frame. Bays are widths; returns the beam top. */
export function frame({ b, d }, xs, zs, { y0, h, r = .16, post = 0x8a4a38, beam = 0x4f7466, sill = null, inner = false, stone = 0xa8a294 }) {
  const X0 = xs[0], X1 = xs.at(-1), Z0 = zs[0], Z1 = zs.at(-1), y1 = y0 + h;
  xs.forEach((x, i) => zs.forEach((z, j) => {
    if (!inner && i > 0 && i < xs.length - 1 && j > 0 && j < zs.length - 1) return;
    addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .92, sides: 7, hex: post, capTop: false });
    addPolyFrustum(d, { cx: x, cz: z, y0: y0 - .02, y1: y0 + .16, r0: r * 1.8, r1: r * 1.5, sides: 7, hex: stone });
    // wing brackets at the head of each column
    if (j === 0 || j === zs.length - 1) { const s = j ? 1 : -1; for (const [k, l] of [[.02, .75], [.2, .95]]) addBox(d, x - .07, x + .07, y1 + k - .32, y1 + k - .14, s > 0 ? z : z - l, s > 0 ? z + l : z, k < .1 ? 0x6f9a86 : 0xb8644a); }
  }));
  for (const [y, t, c] of [[y1 - .38, .3, beam], [y1 - .06, .18, 0xa5563f]]) {
    for (const z of [Z0, Z1]) addBox(b, X0 - .2, X1 + .2, y, y + t, z - .09, z + .09, c, 0, { bottom: true });
    for (const x of [X0, X1]) addBox(b, x - .09, x + .09, y, y + t, Z0 - .2, Z1 + .2, c, 0, { bottom: true });
  }
  // painted band: end blocks in warm and pale tones
  for (const z of [Z0, Z1]) for (let i = 0; i + 1 < xs.length; i++) for (const [a, c] of [[.3, 0xd0955a], [.42, 0xd9d2bd], [.54, 0xb04f3f]]) for (const x of [xs[i] + a, xs[i + 1] - a - .1]) { const s = z === Z0 ? -1 : 1; d.pushQuad(0, [x, y1 - .37, z + s * .096], [x + .1, y1 - .37, z + s * .096], [x + .1, y1 - .09, z + s * .096], [x, y1 - .09, z + s * .096], c, [0, 0, s]); }
  return y1 + .12;
}

/** Lattice door leaf or wall panel on a plane: along x (axis 0) or z (axis 1). */
export function panel({ b, d }, axis, at, a0, a1, y0, y1, side, { door = true, lit = false, wood = 0x7a4e38, paper = 0xd6cdb8, wall = 0xcbbfa8 } = {}) {
  const P = (a, y, o) => axis ? [at + side * o, y, a] : [a, y, at + side * o], N = axis ? [side, 0, 0] : [0, 0, side];
  const q = (B, k, u, v, s, t, o, c) => B.pushQuad(k, P(u, s, o), P(v, s, o), P(v, t, o), P(u, t, o), c, N);
  if (!door) { q(b, 0, a0, a1, y0, y1, 0, wall); q(b, 0, a0, a1, y0 + (y1 - y0) * .33, y0 + (y1 - y0) * .33 + .13, .03, wood); return; }
  const n = Math.max(2, Math.round((a1 - a0) / .75)), w = (a1 - a0) / n;
  q(b, 0, a0, a1, y0, y1, 0, wood);
  for (let i = 0; i < n; i++) {
    const u = a0 + i * w + .07, v = a0 + (i + 1) * w - .07, m = y0 + .55;
    q(b, lit ? GLOW : 0, u, v, m, y1 - .1, .015, paper);
    for (let k = 1; k < 4; k++) q(d, 0, u + (v - u) * k / 4 - .012, u + (v - u) * k / 4 + .012, m, y1 - .1, .03, wood);
    for (let k = 1; k < 7; k++) q(d, 0, u, v, m + (y1 - .1 - m) * k / 7 - .012, m + (y1 - .1 - m) * k / 7 + .012, .034, wood);
    q(d, 0, u + .05, v - .05, y0 + .12, m - .1, .015, 0x8d5f45);
  }
}
