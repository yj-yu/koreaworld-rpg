// Shared parts of the r5-civic set: faces, window rows, glazing, parapets, doors, Korean lettering, flags.
// fin, parapet and plant follow scripts/lib/r4-west-inland/modern.mjs (same repository, same licence).
import { slab, edge, ringArea, addBox, addPolyFrustum, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';

export { GLASS, GLOW };
export const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const tone = (hex, k) => [16, 8, 0].reduce((s, n) => s | Math.min(255, Math.round((hex >> n & 255) * k)) << n, 0);
/** Four faces of a box; s always runs left to right as seen from outside. */
export const faces = (x0, x1, z0, z1) => ({ f: edge([x0, z1], [x1, z1], -1), r: edge([x1, z1], [x1, z0], -1), k: edge([x1, z0], [x0, z0], -1), l: edge([x0, z0], [x0, z1], -1) });

/** Turn a finished model about the vertical axis into world axes. */
export function turn(L, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const k of [L.b, L.d]) for (const q of k.buckets) for (const a of [q.pos, q.norm]) for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; a[i] = x * c + z * s; a[i + 2] = -x * s + z * c; }
  return L;
}
export const spin = (ry, pts) => pts.map(([x, z]) => [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)]);

export function fin(b, e, s0, s1, y0, y1, o0, o1, hex) {
  e.quad(b, s0, s1, y0, y1, o1, hex);
  if (s1 - s0 > y1 - y0) { b.pushQuad(0, e.p(s0, y1, o0), e.p(s0, y1, o1), e.p(s1, y1, o1), e.p(s1, y1, o0), hex, [0, 1, 0]); b.pushQuad(0, e.p(s0, y0, o0), e.p(s0, y0, o1), e.p(s1, y0, o1), e.p(s1, y0, o0), hex, [0, -1, 0]); }
  else for (const [s, k] of [[s0, -1], [s1, 1]]) b.pushQuad(0, e.p(s, y0, o0), e.p(s, y1, o0), e.p(s, y1, o1), e.p(s, y0, o1), hex, [e.dx * k, 0, e.dz * k]);
}

/**
 * Storeys of windows between solid bands. ys = floor levels, last one is the wall top. Each window is
 * recessed with a sill; reveals, frames and mullions belong to the close version.
 */
export function rows({ b, d }, e, s0, s1, ys, { cols, pier = .6, sill = .9, head = .6, wall, band = wall, glass = 0x566872, frame = 0xc9cccb, depth = .16, mull = 1, transom = .7, lit = null, glow = 0x9c977f, skip = null, end = pier / 2 } = {}) {
  const w = (s1 - s0 - 2 * end + pier) / cols, at = c => s0 + end + c * w, dim = tone(wall, .86);
  let y = ys[0];
  for (let r = 0; r + 1 < ys.length; r++) {
    const a = ys[r] + sill, t = ys[r + 1] - head;
    e.quad(b, s0, s1, y, a, 0, band); y = t;
    let from = s0;
    for (let c = 0; c < cols; c++) {
      if (skip?.(c, r)) continue;
      const l = at(c), k = l + w - pier, on = lit?.(c, r), o = -depth + .025;
      if (l - from > .001) e.quad(b, from, l, a, t, 0, wall);
      from = k;
      e.quad(b, l, k, a, t, -depth, on ? glow : glass, on ? GLOW : GLASS);
      b.pushQuad(0, e.p(l, a, 0), e.p(l, a, -depth), e.p(k, a, -depth), e.p(k, a, 0), frame, [0, 1, 0]);
      for (const [s, q] of [[l, 1], [k, -1]]) d.pushQuad(0, e.p(s, a, 0), e.p(s, t, 0), e.p(s, t, -depth), e.p(s, a, -depth), dim, [e.dx * q, 0, e.dz * q]);
      d.pushQuad(0, e.p(l, t, 0), e.p(l, t, -depth), e.p(k, t, -depth), e.p(k, t, 0), dim, [0, -1, 0]);
      for (let m = 1; m <= mull; m++) { const s = l + (k - l) * m / (mull + 1); e.quad(d, s - .035, s + .035, a, t, o, frame); }
      if (transom) { const v = a + (t - a) * transom; e.quad(d, l, k, v - .03, v + .03, o + .01, frame); }
      e.quad(d, l, k, a, a + .06, o + .01, frame);
    }
    if (s1 - from > .001) e.quad(b, from, s1, a, t, 0, wall);
  }
  e.quad(b, s0, s1, y, ys.at(-1), 0, band);
}

/** Glass wall set back by `depth`, main lines in the standard version and fine ones close by. */
export function curtain({ b, d }, e, s0, s1, y0, y1, { cols = 4, levels = [], glass = 0x5c7583, frame = 0xb9bdbd, depth = .2, w = .05, slabs = [], lit = null, glow = 0x9c977f } = {}) {
  const W = (s1 - s0) / cols, vs = [y0, ...levels, y1];
  e.quad(b, s0, s1, y0, y1, -depth, glass, GLASS);
  if (depth > 0) { for (const [s, k] of [[s0, 1], [s1, -1]]) b.pushQuad(0, e.p(s, y0, 0), e.p(s, y1, 0), e.p(s, y1, -depth), e.p(s, y0, -depth), frame, [e.dx * k, 0, e.dz * k]); b.pushQuad(0, e.p(s0, y1, 0), e.p(s0, y1, -depth), e.p(s1, y1, -depth), e.p(s1, y1, 0), frame, [0, -1, 0]); }
  if (lit) for (let r = 0; r + 1 < vs.length; r++) for (let c = 0; c < cols; c++) if (lit(c, r)) e.quad(b, s0 + c * W + .06, s0 + (c + 1) * W - .06, vs[r] + .1, vs[r + 1] - .1, -depth + .02, glow, GLOW);
  for (let c = 1; c < cols; c++) e.quad(b, s0 + c * W - w, s0 + c * W + w, y0, y1, -depth + .06, frame);
  for (const y of levels) e.quad(d, s0, s1, y - w, y + w, -depth + .075, frame);
  for (const y of slabs) e.quad(b, s0, s1, y - .3, y + .3, -depth + .045, tone(glass, .8));
}

/** Roof slab with a parapet and its coping. */
export function parapet(b, ring, y, h, hex, roof = 0x8f918c, t = .3) {
  const s = ringArea(ring) > 0 ? 1 : -1, n = ring.length;
  const inn = ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const nu = [-u[1] / lu * s, u[0] / lu * s], nv = [-v[1] / lv * s, v[0] / lv * s], k = t / Math.max(.3, 1 + nu[0] * nv[0] + nu[1] * nv[1]);
    return [p[0] + (nu[0] + nv[0]) * k, p[1] + (nu[1] + nv[1]) * k];
  });
  slab(b, inn, y, roof);
  ring.forEach((p, i) => { const q = ring[(i + 1) % n], a = inn[i], c = inn[(i + 1) % n], e = edge(p, q, s > 0 ? 1 : -1);
    e.quad(b, 0, e.len, y, y + h, 0, hex); b.pushQuad(0, [p[0], y + h, p[1]], [a[0], y + h, a[1]], [c[0], y + h, c[1]], [q[0], y + h, q[1]], tone(hex, 1.03), [0, 1, 0]);
    const o = e.p(0, 0, -1), z = e.p(0, 0, 0); b.pushQuad(0, [a[0], y, a[1]], [a[0], y + h, a[1]], [c[0], y + h, c[1]], [c[0], y, c[1]], tone(hex, .9), o.map((v, k) => v - z[k])); });
}

/** Plain solid with walls, a roof and a low rim. */
export function solid(b, x0, x1, z0, z1, y0, y1, hex, roof = 0x8f918c) {
  const F = faces(x0, x1, z0, z1); for (const k in F) F[k].quad(b, 0, F[k].len, y0, y1, 0, hex); slab(b, rect(x0, x1, z0, z1), y1, roof);
}

export function plant({ b, d }, x, z, y, w, l, h, hex = 0xa9aba8) {
  addBox(b, x - w / 2, x + w / 2, y, y + h, z - l / 2, z + l / 2, hex);
  for (let i = 1; i < 4; i++) for (const k of [1, -1]) d.pushQuad(0, [x - w / 2 + .1, y + h * i / 4, z + k * (l / 2 + .02)], [x + w / 2 - .1, y + h * i / 4, z + k * (l / 2 + .02)], [x + w / 2 - .1, y + h * i / 4 + .1, z + k * (l / 2 + .02)], [x - w / 2 + .1, y + h * i / 4 + .1, z + k * (l / 2 + .02)], 0x7c7f7a, [0, 0, k]);
}

/** Outdoor cooling units standing at a wall or on a roof (close version). */
export function units(d, pts, y) {
  for (const [x, z, ax = 0] of pts) { const w = ax ? .2 : .45, l = ax ? .45 : .2; addBox(d, x - w, x + w, y + .1, y + 1.3, z - l, z + l, 0xc4c6c1); addPolyFrustum(d, { cx: x, cz: z, y0: y + 1.3, y1: y + 1.33, r0: .19, r1: .19, sides: 6, hex: 0x5c5f5e }); }
}

/** Pair of glass doors standing on a face at offset o. */
export function doors({ b, d }, e, s, y, { w = 1.8, h = 2.3, o = .03, glass = 0x6d7f87, frame = 0x6f7577 } = {}) {
  e.quad(b, s - w / 2 - .08, s + w / 2 + .08, y, y + h + .08, o, frame);
  for (const k of [-1, 1]) { const m = s + k * w / 4; e.quad(b, m - w / 4 + .06, m + w / 4 - .06, y + .1, y + h - .04, o + .02, glass, GLASS); e.quad(d, s + k * .16 - .02, s + k * .16 + .02, y + .8, y + 1.5, o + .05, 0xd2d4d3); }
}

/** Steps falling outward from z0 along +z over a width. */
export function steps(b, x0, x1, z, y0, y1, n, hex, run = .32) {
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const y = y1 - i * h, a = z + i * run, c = a + run; b.pushQuad(0, [x0, y, a], [x1, y, a], [x1, y, c], [x0, y, c], hex, [0, 1, 0]); b.pushQuad(0, [x0, y - h, c], [x1, y - h, c], [x1, y, c], [x0, y, c], tone(hex, .86), [0, 0, 1]); for (const [x, k] of [[x0, -1], [x1, 1]]) b.pushQuad(0, [x, y0 - .4, a], [x, y0 - .4, c], [x, y, c], [x, y, a], tone(hex, .9), [k, 0, 0]); }
}

// Korean letters as strokes in a unit box, y up. O marks a ring.
const O = (x = .5, y = .5, rx = .42, ry = .42) => [['o', x, y, rx, ry]];
const C = {
  ㄱ: [[0, .92, 1, .92], [.94, .92, .94, 0]], ㄴ: [[.06, 1, .06, .08], [0, .08, 1, .08]], ㄷ: [[0, .92, 1, .92], [.06, .92, .06, .08], [0, .08, 1, .08]],
  ㄹ: [[0, .93, 1, .93], [.94, .93, .94, .5], [0, .5, 1, .5], [.06, .5, .06, .07], [0, .07, 1, .07]], ㅁ: [[0, .93, 1, .93], [.06, .93, .06, .07], [.94, .93, .94, .07], [0, .07, 1, .07]],
  ㅂ: [[.06, 1, .06, 0], [.94, 1, .94, 0], [0, .52, 1, .52], [0, .07, 1, .07]], ㅅ: [[.5, 1, .04, 0], [.5, .72, .96, 0]], ㅇ: O(), ㅈ: [[0, .93, 1, .93], [.5, .93, .04, 0], [.5, .6, .96, 0]],
  ㅊ: [[.3, 1, .7, 1], [0, .74, 1, .74], [.5, .74, .04, 0], [.5, .48, .96, 0]], ㅌ: [[0, .93, 1, .93], [0, .5, 1, .5], [.06, .93, .06, .07], [0, .07, 1, .07]], ㅎ: [[.3, 1, .7, 1], [0, .76, 1, .76], ...O(.5, .3, .32, .3)],
};
const V = { ㅏ: [[.3, 1, .3, 0], [.3, .5, 1, .5]], ㅐ: [[.15, 1, .15, 0], [.8, 1, .8, 0], [.15, .5, .8, .5]], ㅑ: [[.3, 1, .3, 0], [.3, .65, 1, .65], [.3, .35, 1, .35]], ㅓ: [[.8, 1, .8, 0], [0, .5, .8, .5]], ㅔ: [[.45, 1, .45, 0], [.95, 1, .95, 0], [-.2, .5, .45, .5]], ㅕ: [[.8, 1, .8, 0], [0, .65, .8, .65], [0, .35, .8, .35]], ㅣ: [[.5, 1, .5, 0]] };
const H = { ㅗ: [[0, .1, 1, .1], [.5, .1, .5, 1]], ㅛ: [[0, .1, 1, .1], [.32, .1, .32, 1], [.68, .1, .68, 1]], ㅜ: [[0, .9, 1, .9], [.5, .9, .5, 0]], ㅡ: [[0, .5, 1, .5]] };
const LEAD = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], VOW = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], TAIL = [...' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const DIGIT = { 1: [[.55, 1, .55, 0], [.55, 1, .3, .8]], 9: [['o', .5, .7, .3, .28], [.8, .7, .62, 0]] };
function glyph(ch) {
  const out = [], put = (set, x0, x1, y0, y1) => { for (const q of set) out.push(q[0] === 'o' ? ['o', x0 + q[1] * (x1 - x0), y0 + q[2] * (y1 - y0), q[3] * (x1 - x0), q[4] * (y1 - y0)] : [x0 + q[0] * (x1 - x0), y0 + q[1] * (y1 - y0), x0 + q[2] * (x1 - x0), y0 + q[3] * (y1 - y0)]); };
  if (DIGIT[ch]) { put(DIGIT[ch], .1, .9, .04, .96); return out; }
  const n = ch.charCodeAt(0) - 0xac00, l = LEAD[Math.floor(n / 588)], v = VOW[Math.floor(n % 588 / 28)], t = TAIL[n % 28], f = t !== ' ';
  if (v === 'ㅢ') { put(C[l], .1, .62, .5, .96); put(H.ㅡ, .02, .72, .12, .34); put(V.ㅣ, .76, .96, .02, .98); return out; }
  if (v === 'ㅝ') { put(C[l], .1, .58, f ? .68 : .56, .97); put(H.ㅜ, .02, .66, f ? .36 : .06, f ? .58 : .46); put(V.ㅓ, .62, 1, f ? .3 : .02, .98); if (f) put(C[t], .2, .9, .02, .26); return out; }
  if (V[v]) { put(C[l], .05, .54, f ? .46 : .12, f ? .96 : .9); put(V[v], .64, .96, f ? .42 : .02, .98); if (f) put(C[t], .2, .9, .02, .34); } else { put(C[l], .16, .84, f ? .66 : .5, .98); put(H[v], .03, .97, f ? .4 : .08, f ? .58 : .4); if (f) put(C[t], .16, .84, .01, .31); }
  return out;
}
/** Lettering on a face: s, y = lower left corner, size = letter height. Returns its width. */
export function letters(b, e, text, s, y, size, o, hex, { bucket = 0, weight = .1, gap = 1.12, sides = 10 } = {}) {
  let k = 0;
  for (const ch of text) {
    const digit = !!DIGIT[ch], x = s + k * size * gap - (digit ? size * .16 : 0), P = (u, v) => e.p(x + u * size, y + v * size, o), h = weight / 2, n = e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]);
    for (const q of glyph(ch)) if (q[0] === 'o') { const [, cx, cy, rx, ry] = q; for (let i = 0; i < sides; i++) { const [a, c] = [i, i + 1].map(j => j / sides * Math.PI * 2), R = (t, g) => P(cx + Math.cos(t) * (rx + g), cy + Math.sin(t) * (ry + g)); b.pushQuad(bucket, R(a, -h), R(a, h), R(c, h), R(c, -h), hex, n); } }
      else { const [x0, y0, x1, y1] = q, l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = -(y1 - y0) / l * h, uy = (x1 - x0) / l * h; b.pushQuad(bucket, P(x0 - ux, y0 - uy), P(x0 + ux, y0 + uy), P(x1 + ux, y1 + uy), P(x1 - ux, y1 - uy), hex, n); }
    k += digit ? .68 : 1;
  }
  return k * size * gap - (gap - 1) * size;
}

/** Flag poles on a low stone base; the national flag in the middle, plain cloths beside it. */
export function flags({ b, d }, x, z, y, { h = 9, gap = 2, cloth = [0x3f7a5c, 0xe2e0da, 0x4a6f9c] } = {}) {
  const w = gap * cloth.length; addBox(b, x - w / 2, x + w / 2, y - .5, y + .4, z - .6, z + .6, 0xa7a49b);
  cloth.forEach((hex, i) => {
    const px = x + (i - (cloth.length - 1) / 2) * gap, t = y + h + (i === 1 ? .8 : 0); addPolyFrustum(b, { cx: px, cz: z, y0: y + .4, y1: t, r0: .07, r1: .045, sides: 5, hex: 0xc6c9c9 });
    const F = (u, v) => [px + .06 + u * 1.5, t - 1.15 + v - u * .22, z + Math.sin(u * 4) * .12]; for (let k = 0; k < 3; k++) b.pushQuad(0, F(k / 3, 0), F((k + 1) / 3, 0), F((k + 1) / 3, 1), F(k / 3, 1), hex);
    if (i === 1) for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const [a, c] = [k, k + 1].map(j => s * j / 5 * Math.PI), G = (q, r) => { const p = F(.5 + Math.cos(q) * .17 * r, .5 + Math.sin(q) * .25 * r); return [p[0], p[1], p[2]]; }; for (const oz of [.02, -.02]) { const m = p => [p[0], p[1], p[2] + oz]; d.pushTri(0, m(G(a, 0)), m(G(a, 1)), m(G(c, 1)), s > 0 ? 0xb03a3a : 0x2f4f86); } }
  });
}
/** Thin joints on a plain wall, close version. */
export function joints(d, e, s0, s1, ys, xs, hex, o = .012) { for (const y of ys) e.quad(d, s0, s1, y - .02, y + .02, o, hex); for (const s of xs) e.quad(d, s - .02, s + .02, ys[0], ys.at(-1), o, hex); }
/** Low metal rail between points at one height. */
export function rail(b, pts, y, hex = 0x9ea4a6, h = 1.05) { for (const v of [.4, .75, h]) ribbon(b, pts.map(([x, z]) => [x, y + v, z]), v === h ? .07 : .035, hex); for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.6)); for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; ribbon(b, [[x, y, z], [x, y + h, z]], .05, hex, { across: [(q[0] - p[0]) / L, 0, (q[1] - p[1]) / L] }); } } }
/** Paving inside the building's own plot. */
export function apron(b, x0, x1, z0, z1, y, hex = 0x9c988e, deep = -2.5) { const F = faces(x0, x1, z0, z1); for (const k in F) F[k].quad(b, 0, F[k].len, deep, y, 0, tone(hex, .85)); slab(b, rect(x0, x1, z0, z1), y, hex); }
