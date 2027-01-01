// Small helpers shared by the central Busan landmarks.
import { GLASS, GLOW, addBox, walls, slab, ringArea } from '../leveled-kit.mjs';

export const mix = (a, b, t) => a + (b - a) * t;
/** Blend two sRGB hex colours. */
export const blend = (a, b, t) => [16, 8, 0].reduce((s, k) => s | Math.round(mix(a >> k & 255, b >> k & 255, t)) << k, 0);
/** Repeatable 0..1 noise from integers. */
export const hash = (...n) => { let h = 2166136261; for (const v of n) { h ^= Math.round(v * 8) + 0x9e37; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; } h = Math.imul(h, 0x85ebca6b); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
export const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Rotate a local point about the origin. a in radians, x east, z south. */
export const turn = (a, ox = 0, oz = 0) => (x, z) => [ox + x * Math.cos(a) - z * Math.sin(a), oz + x * Math.sin(a) + z * Math.cos(a)];
/** Move a ring outward by d (convex or gently concave rings). */
export function offset(ring, d) {
  const s = ringArea(ring) > 0 ? 1 : -1, n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n];
    const u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const n0 = [u[1] / lu * s, -u[0] / lu * s], n1 = [v[1] / lv * s, -v[0] / lv * s];
    const k = d / Math.max(.3, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
  });
}
/** Roof with parapet: slab, inner parapet faces and coping. */
export function roof(b, ring, y, { up = 1.1, t = .35, wall = 0xcfcdc6, top = 0x9a9c99 } = {}) {
  const inner = offset(ring, -t);
  slab(b, inner, y, top);
  slab(b, ring, y + up, wall, { holes: [inner] });
  walls(ring, e => e.quad(b, 0, e.len, y - .4, y + up, 0, wall));
  walls(inner, e => e.quad(b, 0, e.len, y, y + up, 0, wall));
}
/** Ribbon or bay facade: glass plane set back between floor bands, piers in front. */
export function facade({ b, d }, e, { s0 = 0, s1 = e.len, y0, floors, fh, wall, glass = 0x4d6675, band = 1.15, bay = 0, pier = .5, depth = .25, mull = 1.6, frame = 0x8d979c, lit = .12, seed = 1, glow = 0x7f969f, detail = true }) {
  const y1 = y0 + floors * fh, L = s1 - s0, nb = bay ? Math.max(1, Math.round(L / bay)) : Math.max(1, Math.round(L / 9)), w = L / nb;
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * fh, a = y + band;
    e.quad(b, s0, s1, y, a, 0, wall);
    b.pushQuad(0, e.p(s0, a, 0), e.p(s0, a, -depth), e.p(s1, a, -depth), e.p(s1, a, 0), wall, [0, 1, 0]);
    for (let k = 0; k < nb; k++) {
      const r = hash(seed, f, k), on = r < lit;
      e.quad(b, s0 + k * w, s0 + (k + 1) * w, a, y + fh, -depth, on ? glow : blend(glass, r > .6 ? 0x93a9b2 : 0x2c3b46, hash(k, f, seed) * .35), on ? GLOW : GLASS);
    }
    if (detail) { const n = Math.max(1, Math.round(L / mull)); for (let k = 1; k < n; k++) e.quad(d, s0 + k * L / n - .04, s0 + k * L / n + .04, a, y + fh, -depth + .05, frame); e.quad(d, s0, s1, a + .72, a + .79, -depth + .05, frame); }
  }
  if (bay) for (let k = 0; k <= nb; k++) { const c = s0 + k * w, l = Math.max(s0, c - pier / 2), r = Math.min(s1, c + pier / 2); e.bar(b, l, r, y0, y1, -depth, .12, wall); }
  return y1;
}
/** Glazed doors with a frame on one edge, standing just proud of the wall. */
export function doors({ b, d }, e, s, { w = 3.6, h = 2.7, y = 0, n = 4, o = .06, frame = 0xb9bfc2, lit = true } = {}) {
  e.quad(b, s - w / 2, s + w / 2, y, y + h, o, lit ? 0x71858c : 0x3f525d, lit ? GLOW : GLASS);
  e.bar(b, s - w / 2 - .14, s + w / 2 + .14, y + h, y + h + .16, o - .06, o + .1, frame);
  for (let k = 0; k <= n; k++) e.bar(d, s - w / 2 + k * w / n - .05, s - w / 2 + k * w / n + .05, y, y + h, o, o + .08, frame);
  for (let k = 0; k < n; k++) { const c = s - w / 2 + (k + (k % 2 ? .15 : .85)) * w / n; e.bar(d, c - .025, c + .025, y + .8, y + 1.7, o + .05, o + .14, 0x6d7478); }
}
/** Straight flight of steps climbing against +o from ground to y1. */
export function steps(b, e, s0, s1, y1, n, tread, hex, o0 = 0) {
  const r = y1 / n;
  for (let k = 0; k < n; k++) {
    const o = o0 + (n - k) * tread, y = (k + 1) * r;
    e.quad(b, s0, s1, k ? y - r : -1.5, y, o, hex);
    b.pushQuad(0, e.p(s0, y, o), e.p(s0, y, o - tread), e.p(s1, y, o - tread), e.p(s1, y, o), hex, [0, 1, 0]);
    for (const [s, m] of [[s0, -1], [s1, 1]]) b.pushQuad(0, e.p(s, -1.5, o), e.p(s, y, o), e.p(s, y, o - tread), e.p(s, -1.5, o - tread), hex, [e.dx * m, 0, e.dz * m]);
  }
}
/** Rooftop plant boxes with louvres. */
export function plant({ b, d }, x0, x1, y, h, z0, z1, hex = 0xb4b7b5) {
  addBox(b, x0, x1, y, y + h, z0, z1, hex);
  for (let k = 1; k < 5; k++) for (const z of [z0 - .04, z1 + .04]) addBox(d, x0 + .4, x1 - .4, y + h * k / 5, y + h * k / 5 + .12, z - .03, z + .03, 0x868b8b);
}
