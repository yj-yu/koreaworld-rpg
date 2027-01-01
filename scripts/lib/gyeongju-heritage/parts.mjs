// Shared parts for the Gyeongju heritage sites (from scripts/lib/gyeongju): placed sub-builders, granite blocks,
// turf mounds, guard stones, railing stones and carved figures.
import { createLeveled, addBlob, addBox, addTaperedBox, surface, tube, mulberry32, hexToLinear } from '../leveled-kit.mjs';

export const STONE = [0xa8a294, 0x9b9587, 0xb0a99b, 0xa1998b, 0x949082];
export const TURF = [0x66774a, 0x737f54, 0x5f7046];

/** Same builder seen from a moved and turned frame (ry as in three.js). */
export function place(b, { x = 0, y = 0, z = 0, ry = 0, s = 1, sx = 1, sy = 1, sz = 1 } = {}) {
  const c = Math.cos(ry), n = Math.sin(ry);
  const p = a => { const u = a[0] * s * sx, w = a[2] * s * sz; return [x + u * c + w * n, y + a[1] * s * sy, z - u * n + w * c]; };
  const v = a => { const u = a[0] / sx, w = a[2] / sz; return [u * c + w * n, a[1] / sy, -u * n + w * c]; };
  const flat = (a, k) => Array.isArray(a[0]) ? a.map(k) : Array.from({ length: a.length / 3 }, (_, i) => k([a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]));
  return {
    ...b,
    pushTri: (k, a, q, d, h, m = null) => b.pushTri(k, p(a), p(q), p(d), h, m && v(m)),
    pushQuad: (k, a, q, d, e, h, m = null) => b.pushQuad(k, p(a), p(q), p(d), p(e), h, m && v(m)),
    pushIndexedMesh: (k, pos, nor, col, idx) => b.pushIndexedMesh(k, flat(pos, p), flat(nor, v), col, idx),
  };
}
/** createLeveled whose faces always wind to match a given normal. */
export function kit(opts) {
  const L = createLeveled(opts);
  for (const b of [L.b, L.d]) {
    const { pushTri, pushQuad } = b;
    const back = (a, p, q, n) => { const u = p.map((v, i) => v - a[i]), w = q.map((v, i) => v - a[i]); return (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2]; };
    b.pushTri = (k, a, p, q, h, n = null) => n && back(a, p, q, n) < 0 ? pushTri(k, a, q, p, h, n) : pushTri(k, a, p, q, h, n);
    b.pushQuad = (k, a, p, q, r, h, n = null) => n && (back(a, p, q, n) || back(a, q, r, n)) < 0 ? pushQuad(k, a, r, q, p, h, n) : pushQuad(k, a, p, q, r, h, n);
  }
  return L;
}
export const both = (L, o) => ({ b: place(L.b, o), d: place(L.d, o) });

export function shades(seed) {
  const r = mulberry32(seed);
  const pick = a => a[Math.floor(r() * a.length)];
  const vary = (hex, amt = .06) => { const k = 1 + (r() * 2 - 1) * amt * 2; return hexToLinear(hex).map(v => Math.min(1, v * k)); };
  return { r, pick, vary, stone: () => vary(pick(STONE), .05) };
}

/** Box by centre, base and size. */
export const block = (b, x, y, z, w, h, d, hex, o = {}) => addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, hex, 0, o);
export const ball = (b, x, y, z, rx, ry, rz, hex, sub = 1) => addBlob(b, { x, y, z, rx, ry, rz, hex, shadeHex: hex, sunHex: hex, jit: 0, sub, flattenBottom: 1, skyBias: .1 });

/** Stone or turf ring slab between two radii: top, outer and inner faces. */
export function ring(b, r0, r1, y0, y1, sides, hex, { inner = true, from = 0 } = {}) {
  const f = typeof hex === 'function' ? hex : () => hex;
  for (let i = 0; i < sides; i++) {
    const a = from + i / sides * Math.PI * 2, e = from + (i + 1) / sides * Math.PI * 2, h = f(i);
    const P = (r, t, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
    b.pushQuad(0, P(r0, a, y1), P(r0, e, y1), P(r1, e, y1), P(r1, a, y1), h, [0, 1, 0]);
    const m = (a + e) / 2, n = [Math.cos(m), 0, Math.sin(m)];
    b.pushQuad(0, P(r1, a, y0), P(r1, a, y1), P(r1, e, y1), P(r1, e, y0), h, n);
    if (inner) b.pushQuad(0, P(r0, e, y0), P(r0, e, y1), P(r0, a, y1), P(r0, a, y0), h, n.map(v => -v));
  }
}

/** Turf dome: radius r, from y0 up to y0 + h. Colour drifts softly. */
export function turfMound(b, r, y0, h, { nu = 40, nv = 9, pow = 2.3, squash = 1, seed = 3 } = {}) {
  const q = mulberry32(seed), ph = [q() * 6, q() * 6, q() * 6];
  surface(b, (u, v) => {
    const a = -u * Math.PI * 2, k = 1 - v, rr = r * k;
    const y = y0 + h * Math.pow(Math.max(0, 1 - Math.pow(k, pow)), 1 / 1.35);
    return [Math.cos(a) * rr, y, Math.sin(a) * rr * squash];
  }, nu, nv, (u, v) => {
    const t = .5 + .25 * Math.sin(u * 19 + ph[0] + v * 5) + .25 * Math.sin(u * 44 + ph[1] - v * 11);
    const A = hexToLinear(TURF[0]), B = hexToLinear(TURF[1]), c = .92 + .12 * v;
    return A.map((x, i) => (x + (B[i] - x) * t) * c);
  });
}

/** Animal headed guard in a robe, carved in relief. Faces +z, 0.8 m high. */
const HEADS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'pig'];
export function zodiac(L, i, hex) {
  const { d } = L, b = d, kind = HEADS[i % 12], t = .1;
  addTaperedBox(b, -.2, .2, -.02, t * .8, -.12, .12, -.02, t, .04, .44, hex);
  addTaperedBox(b, -.12, .12, -.02, t, -.17, .17, -.02, t * .9, .44, .6, hex);
  ball(b, 0, .69, t * .5, .085, .095, .09, hex, 0);
  // sleeves crossing toward a weapon held upright on one side
  const arm = (p, q, r) => tube(d, [p, q], r, hex, { sides: 4 });
  arm([-.16, .57, .05], [-.2, .38, .1], .05); arm([-.2, .38, .1], [.02, .4, .13], .04);
  arm([.16, .57, .05], [.21, .43, .1], .05); arm([.21, .43, .1], [.12, .46, .13], .04);
  tube(d, [[.13, .2, .13], [.14, .86, .1]], .014, hex, { sides: 4 });
  addTaperedBox(d, -.3, -.12, 0, .04, -.24, -.12, 0, .05, .06, .36, hex);
  addTaperedBox(d, .12, .3, 0, .04, .12, .2, 0, .05, .04, .3, hex);
  const ear = (w, h, x = .05, y = .75) => { for (const s of [-1, 1]) tube(d, [[s * x, y, .05], [s * (x + w), y + h, .05]], .018, hex, { sides: 4 }); };
  const snout = (l, r, y = .67) => ball(d, 0, y, .11 + l / 2, r, r * .85, l, hex, 0);
  ({ rat: () => { ear(.02, .06); snout(.06, .035); }, ox: () => { ear(.09, .08, .05); snout(.06, .055); }, tiger: () => { ear(.02, .05, .06); snout(.04, .06); },
    rabbit: () => { ear(.01, .17, .03); snout(.03, .04); }, dragon: () => { ear(.05, .15, .03); snout(.09, .05); }, snake: () => { snout(.09, .04, .7); },
    horse: () => { ear(.0, .09, .04); snout(.11, .045, .65); }, sheep: () => { ear(.1, -.02, .06); snout(.06, .045); }, monkey: () => { ear(.05, .0, .07, .69); snout(.03, .05); },
    rooster: () => { tube(d, [[0, .76, .0], [0, .86, .05], [0, .8, .12]], .022, hex, { sides: 4 }); snout(.08, .02, .69); }, dog: () => { ear(.04, -.06, .07); snout(.07, .045); }, pig: () => { ear(.03, .05, .05); snout(.06, .055, .66); } })[kind]();
}

/** Retaining wall of a royal tomb: footing, slabs, projecting struts, cap stones. */
export function guardStones(L, { r, h = .95, bays = 24, zodiacEvery = 2, seed = 5, foot = .22, cap = .24 }) {
  const { b, d } = L, S = shades(seed), wedge = Math.PI * 2 / bays;
  ring(b, r - .5, r + .42, -1.5, foot, bays, () => S.stone(), { inner: false });
  for (let i = 0; i < bays; i++) {
    const a = i * wedge, n = [Math.cos(a), Math.sin(a)], half = Math.tan(wedge / 2) * r;
    // slab centred between two struts
    const m = a + wedge / 2, P = place(b, { x: Math.cos(m) * r, z: Math.sin(m) * r, ry: Math.PI / 2 - m });
    const col = S.stone();
    P.pushQuad(0, [-half, foot, 0], [half, foot, 0], [half, foot + h, 0], [-half, foot + h, 0], col, [0, 0, 1]);
    place(d, { x: Math.cos(m) * r, z: Math.sin(m) * r, ry: Math.PI / 2 - m }).pushQuad(0, [-.012, foot, .01], [.012, foot, .01], [.012, foot + h, .01], [-.012, foot + h, .01], 0x7d776a, [0, 0, 1]);
    const o = { x: n[0] * r, z: n[1] * r, ry: Math.PI / 2 - a }, Q = both(L, o), sc = S.stone();
    addBox(Q.b, -.31, .31, foot, foot + h, -.2, .16, sc);
    if (i % zodiacEvery === 0) zodiac(both(L, { x: n[0] * (r + .15), z: n[1] * (r + .15), y: foot + .03, ry: Math.PI / 2 - a, s: h / .92 }), i / zodiacEvery, S.vary(0xc4bcab, .03));
  }
  ring(b, r - .6, r + .32, foot + h, foot + h + cap, bays * 2, () => S.stone(), { inner: false });
  return foot + h + cap;
}

/** Ring of square posts whose stone rails are lost: only the sockets are left. */
export function postRing(L, { r, n, h = 1.5, y = 0, seed = 9, gap = null, from = 0, w = .28 }) {
  const { b, d } = L, S = shades(seed);
  for (let i = 0; i < n; i++) {
    if (gap?.(i)) continue;
    const a = from + i / n * Math.PI * 2, P = both(L, { x: Math.cos(a) * r, z: Math.sin(a) * r, y, ry: Math.PI / 2 - a }), c = S.stone(), t = h - S.r() * .12;
    addBox(P.b, -w / 2, w / 2, -.8, t - .12, -w / 2, w / 2, c);
    addTaperedBox(P.b, -w * .58, w * .58, -w * .58, w * .58, -w * .3, w * .3, -w * .3, w * .3, t - .12, t, c);
    for (const s of [-1, 1]) for (const k of [.36, .7]) P.d.pushQuad(0, [s * (w / 2 + .006), h * k - .08, -.07], [s * (w / 2 + .006), h * k - .08, .07], [s * (w / 2 + .006), h * k + .08, .07], [s * (w / 2 + .006), h * k + .08, -.07], 0x5f594f, [s, 0, 0]);
  }
}

/** Stone table in front of a tomb. */
export function altar(L, x, z, ry, S) {
  const P = both(L, { x, z, ry });
  block(P.b, 0, -3.6, 0, 2.3, 3.75, 1.35, S.stone());
  for (const sx of [-1, 1]) block(P.b, sx * .72, .15, 0, .42, .62, .95, S.stone());
  block(P.b, 0, .15, -.05, .9, .6, .7, S.stone());
  block(P.b, 0, .77, 0, 2.2, .24, 1.3, S.stone());
  block(P.d, 0, .72, 0, 2.05, .05, 1.16, 0x9b9484);
}

/** Raised seam or tile line on a slope: two thin faces, no hidden sides. Across is (x, z). */
export function rib(b, p, q, w, h, [ax, az], hex) {
  const m = (a, k, y) => [a[0] + ax * k, a[1] + y, a[2] + az * k];
  for (const k of [-1, 1]) b.pushQuad(0, m(p, k * w, 0), m(q, k * w, 0), m(q, 0, h), m(p, 0, h), hex, [ax * k, .8, az * k]);
}

/** Ground height from a small table of terrain samples: rows run along z. */
export function groundOf({ x0, z0, step, rows, lift = 0 }) {
  return (x, z) => {
    const u = Math.min(rows[0].length - 1.001, Math.max(0, (x - x0) / step)), v = Math.min(rows.length - 1.001, Math.max(0, (z - z0) / step));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
    return (rows[j][i] * (1 - a) + rows[j][i + 1] * a) * (1 - c) + (rows[j + 1][i] * (1 - a) + rows[j + 1][i + 1] * a) * c - lift;
  };
}

/** Grass bank from a level platform edge down (or up) to the ground round it. */
export function bank(b, r0, r1, y, ground, sides, hex, { sink = .35 } = {}) {
  const P = (r, t, h) => [Math.cos(t) * r, h, Math.sin(t) * r];
  const low = t => ground(Math.cos(t) * r1, Math.sin(t) * r1) - sink;
  for (let i = 0; i < sides; i++) {
    const a = i / sides * Math.PI * 2, e = (i + 1) / sides * Math.PI * 2;
    b.pushQuad(0, P(r0, a, y), P(r0, e, y), P(r1, e, low(e)), P(r1, a, low(a)), hex(i), [0, 1, 0]);
  }
}

/** Rough field stone: a box with loose corners. Front is +z. */
export function rough(b, S, x, y, z, w, h, d, hex, amt = .14) {
  const j = v => v * (1 + (S.r() - .5) * 2 * amt), k = [];
  for (const u of [-1, 1]) for (const v of [0, 1]) for (const t of [-1, 1]) k.push([x + u * j(w) / 2, y + (v ? j(h) : 0), z + t * j(d) / 2 * (v && t > 0 ? .86 : 1)]);
  const q = (a, c, e, f) => b.pushQuad(0, k[a], k[c], k[e], k[f], hex);
  q(1, 5, 7, 3); q(3, 7, 6, 2); q(5, 4, 6, 7); q(0, 1, 3, 2);
}

/** Broken rock skin over a grid, facet by facet. Equal points move alike, so skins meet. */
export function skin(b, S, at, nu, nv, tones, amt, out, pin = false) {
  const hash = (p, k) => { const v = Math.sin(Math.round(p[0] * 50) * 12.99 + Math.round(p[1] * 50) * 78.23 + Math.round(p[2] * 50) * 37.72 + k * 9.1) * 43758.5; return v - Math.floor(v) - .5; };
  const P = (i, j) => { const p = at(i / nu, j / nv); return p.map((v, k) => v + hash(p, k) * (pin && j === nv ? 0 : amt)); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = P(i, j), c = P(i + 1, j), e = P(i + 1, j + 1), f = P(i, j + 1), hex = S.vary(S.pick(tones), .03);
    for (const t of [[a, c, e], [a, e, f]]) {
      const u = t[1].map((v, k) => v - t[0][k]), w = t[2].map((v, k) => v - t[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const s = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1;
      b.pushTri(0, ...t, hex, n.map(v => v * s));
    }
  }
}
