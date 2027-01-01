// Painted view pavilion on tall round posts, shared by Wolsongjeong and Mangyangjeong. Every size is a parameter.
// Local frame: x along the front, +z toward the front. Rail, brackets and colours follow the visitor photos named in the callers.
import { addBox, addPolyFrustum, slab, ribbon, GLOW } from '../leveled-kit.mjs';
import { paljak, column } from './giwa.mjs';

export const STONE = 0xb5afa3, STONE2 = 0x99938a;
const GREEN = 0x3d7364, GREEN2 = 0x2f5f56, BLUE = 0x47678f, CREAM = 0xd3c7a6, WOOD = 0x8a6b52, WOOD2 = 0x6b5140, INK = 0x24302e;

/** Turned rail: solid board below, a post with a green lotus cap every step, round top rail. */
function rail({ b, d }, pts, y, { red, red2, cap, step = .6, h = 1.08, slots = false }) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, nx = -uz, nz = ux;
    const p = (s, v, o) => [x0 + ux * s + nx * o, y + v, z0 + uz * s + nz * o];
    const face = (k, s0, s1, a, c, o, hex) => k.pushQuad(0, p(s0, a, o), p(s0, c, o), p(s1, c, o), p(s1, a, o), hex, [nx * Math.sign(o), 0, nz * Math.sign(o)]);
    for (const m of [-1, 1]) { face(b, 0, l, 0, .32, m * .04, red); face(b, 0, l, h - .1, h, m * .05, red); face(d, 0, l, .36, .44, m * .07, red2); }
    b.pushQuad(0, p(0, h, -.05), p(0, h, .05), p(l, h, .05), p(l, h, -.05), red, [0, 1, 0]); d.pushQuad(0, p(0, .44, -.07), p(0, .44, .07), p(l, .44, .07), p(l, .44, -.07), red2, [0, 1, 0]);
    const n = Math.max(2, Math.round(l / step));
    for (let j = 0; j <= n; j++) {
      const s = Math.min(l - .06, Math.max(.06, j * l / n)), q = v => p(s, v, 0);
      ribbon(b, [q(.36), q(h - .3)], .075, red, { across: [ux, 0, uz] }); ribbon(b, [q(h - .3), q(h - .1)], .17, cap, { across: [ux, 0, uz] });
      ribbon(d, [q(.36), q(h - .3)], .075, red2, { across: [nx, 0, nz] }); ribbon(d, [q(h - .3), q(h - .1)], .17, cap, { across: [nx, 0, nz] });
      if (j < n) { const a = s + .1, c = p.length && Math.min(l - .06, (j + 1) * l / n) - .1; for (const m of [-1, 1]) if (slots) face(d, a + .05, c - .05, .15, .24, m * .045, INK); else face(d, a, c, .07, .3, m * .045, red2); }
    }
  }
}

/** Two parallel bar faces along a run at one height. */
const bar = (k, axis, at, h0, h1, half, t, hex, under = true) => axis === 'x' ? addBox(k, -half, half, h0, h1, at - t, at + t, hex, 0, { bottom: under }) : addBox(k, at - t, at + t, h0, h1, -half, half, hex, 0, { bottom: under });

export function pavilion(L, { xs, zs, base = .12, F, T, ex, ez, y0, y1, gx, vg = .42, lift = .7, r = .2, rl = .27, out = .95, red = 0xa94e35, red2 = 0x8a4330, cap = GREEN, post, slots = false, tiers = 2, mid = 0, stairs = [], gate = null, plaque = 2, strokes = 3, lower = 'wood', bh = 1.1, ends = 0xb9643f }) {
  const { b, d } = L, hx = xs.at(-1), hz = zs.at(-1), nx = xs.length - 1, nz = zs.length - 1, X = hx + out, Z = hz + out;
  const tone = post || (() => red);
  // Posts below the floor on flush stones, then columns up to the lintel.
  xs.forEach((x, i) => zs.forEach((z, k) => {
    addBox(b, x - .42, x + .42, base - .1, base + .05, z - .42, z + .42, STONE);
    if (lower === 'stone') addPolyFrustum(b, { cx: x, cz: z, y0: base + .05, y1: F - .5, r0: rl * 1.1, r1: rl, sides: 8, hex: 0xb7b0a3, capTop: false });
    else { column(b, x, z, base + .05, F - .5, rl, red, 9); addPolyFrustum(d, { cx: x, cz: z, y0: base + .05, y1: base + .3, r0: rl + .008, r1: rl + .008, sides: 9, hex: red2, capTop: false }); }
    if (i === 0 || k === 0 || i === nx || k === nz) column(b, x, z, F, T, r, tone(i, k), 9);
  }));
  // Floor frame and boards, with openings over the stairs.
  for (const z of zs) bar(b, 'x', z, F - .55, F - .2, hx + out - .12, .15, red2);
  for (const x of xs) bar(b, 'z', x, F - .48, F - .2, hz + out - .12, .13, red2);
  const ring = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], holes = stairs.map(s => [[s.x - .62, s.z1], [s.x + .62, s.z1], [s.x + .62, s.z0 - .9], [s.x - .62, s.z0 - .9]]);
  slab(b, ring, F, WOOD, { holes }); slab(b, ring, F - .2, 0x5e3a2e, { holes, down: true });
  for (const s of [-1, 1]) { b.pushQuad(0, [-X, F - .26, s * Z], [X, F - .26, s * Z], [X, F + .02, s * Z], [-X, F + .02, s * Z], red, [0, 0, s]); b.pushQuad(0, [s * X, F - .26, -Z], [s * X, F - .26, Z], [s * X, F + .02, Z], [s * X, F + .02, -Z], red, [s, 0, 0]); }
  if (!stairs.length) for (let z = -Z + .4; z < Z - .1; z += .4) d.pushQuad(0, [-X + .1, F + .008, z], [-X + .1, F + .008, z + .025], [X - .1, F + .008, z + .025], [X - .1, F + .008, z], WOOD2, [0, 1, 0]);
  const q = .08, R = { red, red2, cap, slots };
  if (gate) rail(L, [[gate, Z - q], [X - q, Z - q], [X - q, -Z + q], [-X + q, -Z + q], [-X + q, Z - q], [-gate, Z - q]], F, R);
  else rail(L, [[-X + q, Z - q], [X - q, Z - q], [X - q, -Z + q], [-X + q, -Z + q], [-X + q, Z - q]], F, R);
  // Rail ends that cross at the corners.
  for (const s of [-1, 1]) for (const t of [-1, 1]) { addBox(d, s * X - .22, s * X + .22, F + .99, F + 1.09, t * (Z - q) - .05, t * (Z - q) + .05, red); addBox(d, s * (X - q) - .05, s * (X - q) + .05, F + .97, F + 1.07, t * Z - .22, t * Z + .22, red); }
  // Steep timber stairs: from z0 on the ground up to z1 at the floor.
  for (const { x, z0, z1, w = .56 } of stairs) {
    const H = F - base, n = Math.round(H / .21), rn = (z1 - z0) / n, f = Math.sign(-rn);
    for (let k = 1; k < n; k++) { const y = base + H * k / n, a = z0 + rn * (k - 1), c = z0 + rn * k; addBox(b, x - w, x + w, y - .05, y, Math.min(a, c), Math.max(a, c), WOOD, 0, { bottom: true }); d.pushQuad(0, [x - w, y - .2, a], [x + w, y - .2, a], [x + w, y, a], [x - w, y, a], WOOD2, [0, 0, f]); }
    for (const s of [-1, 1]) { const u = x + s * (w + .03); for (const m of [-.04, .04]) b.pushQuad(0, [u + m, base, z0 + f * .1], [u + m, base + .32, z0 + f * .1], [u + m, F, z1], [u + m, F - .32, z1], red, [Math.sign(m), 0, 0]); b.pushQuad(0, [u - .04, base + .32, z0 + f * .1], [u + .04, base + .32, z0 + f * .1], [u + .04, F, z1], [u - .04, F, z1], red, [0, 1, 0]); addBox(b, u - .07, u + .07, base, base + 1.1, z0 + f * .1 - .07, z0 + f * .1 + .07, red); ribbon(b, [[u, base + 1, z0 + f * .1], [u, F + .95, z1]], .09, red); ribbon(d, [[u, base + 1, z0 + f * .1], [u, F + .95, z1]], .09, red, { across: [1, 0, 0] }); }
  }
  // Painted lintel, dark band with ornaments, upper purlin. Brackets step out over every column.
  const t1 = T + .34, t2 = T + bh, t3 = t2 + .3;
  for (const s of [-1, 1]) for (const [axis, at, half] of [['x', s * hz, hx], ['z', s * hx, hz]]) {
    bar(b, axis, at, T - .06, t1, half + .3, .11, GREEN); bar(b, axis, at, t1, t1 + .09, half + .36, .17, red2); bar(b, axis, at, t2 - .1, t3, half + .5, .14, GREEN2);
  }
  const fr = (s, axis) => axis === 'x' ? (u, y, o) => [u, y, s * (hz + o)] : (u, y, o) => [s * (hx + o), y, u];
  for (const s of [-1, 1]) for (const [axis, cs] of [['x', xs], ['z', zs]]) {
    const P = fr(s, axis), N = axis === 'x' ? [0, 0, s] : [s, 0, 0], M = N.map(v => -v);
    const plate = (k, u, a, c, w0, w1, o, hex, back = false) => k.pushQuad(0, P(u - w0, a, o), P(u + w0, a, o), P(u + w1, c, o), P(u - w1, c, o), hex, back ? M : N);
    cs.forEach((u, i) => {
      // Column head band and painted lintel ends.
      plate(d, u, T - .42, T - .1, .1, .1, r + .012, BLUE); plate(d, u, T - .3, T - .24, .11, .11, r + .02, CREAM);
      for (const v of [-1, 1]) if (cs[i + v] !== undefined) for (const [o, w, hex] of [[.36, .05, CREAM], [.48, .06, red], [.62, .06, BLUE], [.74, .03, CREAM]]) { plate(d, u + v * o, T - .02, t1 - .03, w, w, .118, hex); }
      cluster(u, 1);
      if (!i) return;
      const a = cs[i - 1], m = (a + u) / 2, w = u - a;
      for (let k = 1; k <= mid; k++) cluster(a + w * k / (mid + 1), .85);
      if (!mid) for (const back of [false, true]) { const o = back ? -.03 : .03; plate(b, m, t1 + .1, t2 - .1, .2, .34, o, GREEN, back); plate(d, m, t1 + .16, t2 - .16, .1, .16, back ? -.045 : .045, 0xb4583c, back); for (const v of [-1, 1]) plate(d, m + v * w * .27, t1 + .1, t2 - .1, .07, .16, o, BLUE, back); }
      else plate(b, m, t1 + .09, t2 - .1, w / 2 - .1, w / 2 - .1, -.02, 0x7b4a37);
    });
    function cluster(u, g) {
      for (let k = 0; k < tiers; k++) {
        const y = t1 + .09 + (t2 - t1 - .12) * k / tiers, h = (t2 - t1 - .12) / tiers, l = (.42 + .34 * k) * g, t = .085, hex = k % 2 ? BLUE : GREEN;
        // Arm outward with an upturned pale tip, and a cross arm along the wall.
        const A = P(u - t, y, -l * .7), B = P(u + t, y + h * .72, l); addBox(b, Math.min(A[0], B[0]), Math.max(A[0], B[0]), y, y + h * .72, Math.min(A[2], B[2]), Math.max(A[2], B[2]), hex, 0, { bottom: true });
        b.pushTri(0, P(u, y, l), P(u, y + h * .85, l + .24), P(u, y + h * .72, l), red, axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
        plate(d, u, y + .02, y + h * .7, t, t, l + .008, CREAM);
        const w = (.34 + .2 * k) * g, o = l * .55; plate(b, u, y + h * .3, y + h * .95, w * .6, w, o, k % 2 ? GREEN : red, false); plate(b, u, y + h * .3, y + h * .95, w * .6, w, o - .06, GREEN2, true);
        for (const v of [-1, 0, 1]) plate(d, u + v * w * .75, y + h * .8, y + h * 1.02, .07, .09, o + .02, CREAM);
      }
    }
  }
  // Cross beams and boarded ceiling seen from the floor and from below the eave.
  for (const x of xs.slice(1, -1)) { addBox(b, x - .17, x + .17, t1 + .06, t1 + .5, -hz, hz, GREEN, 0, { bottom: true }); for (const s of [-1, 1]) for (const u of [.5, .75]) d.pushQuad(0, [x + s * .178, t1 + .1, -hz + u], [x + s * .178, t1 + .46, -hz + u], [x + s * .178, t1 + .46, -hz + u + .1], [x + s * .178, t1 + .1, -hz + u + .1], 0xb4583c, [s, 0, 0]); }
  b.pushQuad(0, [-hx, t3 - .04, -hz], [-hx, t3 - .04, hz], [hx, t3 - .04, hz], [hx, t3 - .04, -hz], 0x6d4636, [0, -1, 0]);
  paljak(L, { ex, ez, gx, vg, y0, y1, lift, bx: hx + .12, bz: hz + .12, yb: t3 + .1, step: .46, nu: 12, ridgeW: .34, ridgeH: .4, tile: 0x5b5f64, rib: 0x787c80, soffit: 0x5a5a49, rafter: GREEN, tip: ends, gable: 0x8c5b45, verge: red2, capTile: 0x9b978c });
  // Name board under the front eave: dark ground, pale strokes, painted frame.
  { const p = plaque / 2, z = hz + .62, y = T - .02, h = plaque * .36, v = (x, k, o = 0) => [x, y + k * h, z + k * h * .3 + o], face = (a, c, m, n, o, hex, k = b) => k.pushQuad(0, v(a, m, o), v(c, m, o), v(c, n, o), v(a, n, o), hex, [0, -.3, 1]);
    face(-p - .1, p + .1, -.14, 1.14, 0, 0x8a3f2e); face(-p, p, 0, 1, .02, 0x20302c); b.pushQuad(0, v(-p - .1, -.14, -.05), v(p + .1, -.14, -.05), v(p + .1, 1.14, -.05), v(-p - .1, 1.14, -.05), WOOD2, [0, .3, -1]);
    // Three brush characters, only suggested.
    const G = [[[-.03, .04, .84, .96], [-.24, .24, .74, .81], [-.13, .13, .62, .67], [-.13, -.08, .5, .67], [.08, .13, .5, .67], [-.24, .24, .4, .46], [-.18, .18, .27, .33], [-.03, .05, .06, .3], [-.1, .02, .04, .1]],
      [[-.26, -.02, .66, .73], [-.17, -.11, .06, .94], [-.26, -.18, .36, .5], [-.09, -.02, .42, .54], [.05, .11, .6, .9], [.19, .25, .56, .8], [.06, .13, .22, .5], [.03, .25, .14, .21], [.17, .23, .2, .34]],
      [[-.24, -.04, .74, .8], [-.17, -.11, .5, .94], [-.26, -.02, .5, .56], [-.17, -.11, .14, .5], [-.24, .27, .05, .13], [.02, .25, .68, .74], [.08, .14, .24, .68], [.16, .23, .3, .94], [.2, .28, .2, .3]]];
    for (let i = 0; i < strokes; i++) { const o = (i - (strokes - 1) / 2) * plaque * .3; for (const [a, c, m, n] of G[i % 3]) face(o + a * plaque * .5, o + c * plaque * .5, m, n, .035, 0xe0dccd); } }
  for (const x of xs.slice(1).map((v, i) => (v + xs[i]) / 2)) addBox(b, x - .1, x + .1, t3 - .2, t3 - .06, -.1, .1, 0xc9bc98, GLOW, { bottom: true });
}
