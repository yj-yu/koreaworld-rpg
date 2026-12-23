// Shared helpers for the Daegu civic landmarks: a turned local frame, applied windows, simple letters.
import { slab, edge, ringArea, GLASS, GLOW } from '../leveled-kit.mjs';

export const hash = (...a) => { let h = 2166136261; for (const v of a) h = Math.imul(h ^ Math.round(v * 97 + 13), 16777619) ^ (h >>> 13); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/** Local frame at world (ox, oz): u runs along `dir`, v to the right of it seen from above (south when u is east). */
export function frame(dir = [1, 0], ox = 0, oz = 0, ground = null) {
  const l = Math.hypot(...dir), a = [dir[0] / l, dir[1] / l], c = [-a[1], a[0]];
  const T = (u, v) => [ox + a[0] * u + c[0] * v, oz + a[1] * u + c[1] * v];
  const P = (u, y, v) => { const [x, z] = T(u, v); return [x, ground ? ground(u, y, v) : y, z]; };
  const N = (u, y, v) => [a[0] * u + c[0] * v, y, a[1] * u + c[1] * v];
  const ring = (u0, u1, v0, v1) => [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)];
  const quad = (B, p, q, r, s, hex, bucket = 0, n) => B.pushQuad(bucket, P(...p), P(...q), P(...r), P(...s), hex, n && N(...n));
  const tri = (B, p, q, r, hex, bucket = 0, n) => B.pushTri(bucket, P(...p), P(...q), P(...r), hex, n && N(...n));
  // Faces to leave out are named in `no`: t top, b bottom, w e n s sides (u-, u+, v-, v+).
  const box = (B, u0, u1, y0, y1, v0, v1, hex, bucket = 0, no = 'b') => {
    const f = (k, p, q, r, s, n) => { if (!no.includes(k)) quad(B, p, q, r, s, hex, bucket, n); };
    f('s', [u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1], [0, 0, 1]); f('n', [u0, y0, v0], [u0, y1, v0], [u1, y1, v0], [u1, y0, v0], [0, 0, -1]);
    f('e', [u1, y0, v0], [u1, y1, v0], [u1, y1, v1], [u1, y0, v1], [1, 0, 0]); f('w', [u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0], [-1, 0, 0]);
    f('t', [u0, y1, v0], [u0, y1, v1], [u1, y1, v1], [u1, y1, v0], [0, 1, 0]); f('b', [u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], [0, -1, 0]);
  };
  // Edge between two local points, outward to the left of the walk (north when walking east).
  const E = (p, q, side = 1) => edge(T(...p), T(...q), side);
  const at = (u0, u1, v0, v1, h) => ({ pts: ring(u0, u1, v0, v1).map(p => p.map(x => +x.toFixed(1))), h });
  return { T, P, N, ring, quad, tri, box, E, at };
}

/** Flat window laid on a wall: a pane and sill, close up a raised surround and sash bars. arch > 0 adds a round head of that rise. */
export function pane({ b, d }, e, s0, s1, y0, y1, { o = .03, glass = 0x47596a, lit = false, glow = 0xffdf9f, frame = 0xd8d6d0, trim = .1, sill = frame, cols = 1, rows = 1, arch = 0, seg = 6, sash = frame } = {}) {
  const hex = lit ? glow : glass, k = lit ? GLOW : GLASS, m = (s0 + s1) / 2, r = (s1 - s0) / 2;
  e.quad(b, s0, s1, y0, y1, o, hex, k);
  const n = e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]), A = (a, g = 0) => [m - Math.cos(a) * (r + g), y1 + Math.sin(a) * (arch + g * (arch ? 1 : 0))];
  if (arch) for (let i = 0; i < seg; i++) { const p = A(i / seg * Math.PI), q = A((i + 1) / seg * Math.PI); b.pushTri(k, e.p(m, y1, o), e.p(...p, o), e.p(...q, o), hex, n);
    if (trim) { const u = A(i / seg * Math.PI, trim * 1.6), w = A((i + 1) / seg * Math.PI, trim * 1.6); d.pushQuad(0, e.p(...p, o + .06), e.p(...u, o + .06), e.p(...w, o + .06), e.p(...q, o + .06), frame, n); } }
  if (sill !== null) e.bar(d, s0 - trim, s1 + trim, y0 - .13, y0, 0, .16, sill);
  if (trim) { for (const [a, c] of [[s0 - trim, s0], [s1, s1 + trim]]) e.quad(d, a, c, y0, y1, o + .06, frame); if (!arch) e.bar(d, s0 - trim, s1 + trim, y1, y1 + trim, 0, o + .06, frame); }
  for (let i = 1; i < cols; i++) { const s = s0 + (s1 - s0) * i / cols; e.quad(d, s - .035, s + .035, y0, y1 + arch * .92, o + .03, sash); }
  for (let i = 1; i < rows + (arch ? 1 : 0); i++) { const y = y0 + (y1 - y0) * i / rows; e.quad(d, s0, s1, y - .03, y + .03, o + .03, sash); }
}

/** Flat roof behind a parapet around a ring. */
export function parapet(b, ring, y, up, hex, { top = 0x9a9a92, thick = .3, cap = hex } = {}) {
  slab(b, ring, y, top);
  const out = ringArea(ring) > 0 ? 1 : -1;
  ring.forEach((p, i) => { const e = edge(p, ring[(i + 1) % ring.length], out); e.quad(b, 0, e.len, y - .02, y + up, 0, hex); e.quad(b, thick, e.len - thick, y, y + up, -thick, hex);
    b.pushQuad(0, e.p(0, y + up, 0), e.p(thick, y + up, -thick), e.p(e.len - thick, y + up, -thick), e.p(e.len, y + up, 0), cap, [0, 1, 0]); });
}

const O = (x, y, r) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2, c = (i + 1) / 10 * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(c) * r, y + Math.sin(c) * r]; });
// Place names as plain strokes on a unit square per letter (our own drawing, no font).
const LET = {
  칠: [[.2, .98, .42, .98], [.06, .85, .56, .85], [.31, .85, .06, .5], [.3, .7, .56, .5], [.84, .98, .84, .46], [.2, .36, .84, .36], [.84, .36, .84, .2], [.84, .2, .2, .2], [.2, .2, .2, .03], [.2, .03, .88, .03]],
  성: [[.3, .92, .06, .5], [.26, .76, .52, .5], [.56, .72, .8, .72], [.8, .98, .8, .42], ...O(.5, .18, .16)],
  서: [[.3, .86, .08, .2], [.25, .62, .5, .2], [.55, .56, .82, .56], [.82, .98, .82, .02]],
  부: [[.2, .97, .2, .55], [.8, .97, .8, .55], [.2, .78, .8, .78], [.2, .55, .8, .55], [.05, .36, .95, .36], [.5, .36, .5, .02]],
  정: [[.08, .92, .5, .92], [.3, .92, .08, .5], [.27, .72, .5, .5], [.56, .7, .8, .7], [.8, .98, .8, .42], ...O(.5, .18, .16)],
  류: [[.2, .97, .8, .97], [.8, .97, .8, .8], [.8, .8, .2, .8], [.2, .8, .2, .6], [.2, .6, .82, .6], [.05, .42, .95, .42], [.35, .42, .35, .03], [.65, .42, .65, .03]],
  시: [[.3, .86, .08, .2], [.25, .62, .52, .2], [.82, .98, .82, .02]],
  장: [[.08, .92, .56, .92], [.32, .92, .08, .5], [.28, .72, .56, .5], [.74, .98, .74, .42], [.74, .7, .95, .7], ...O(.5, .18, .16)],
  경: [[.08, .92, .46, .92], [.46, .92, .2, .46], [.52, .82, .8, .82], [.52, .62, .8, .62], [.8, .98, .8, .42], ...O(.52, .18, .16)],
  북: [[.2, .95, .2, .62], [.8, .95, .8, .62], [.2, .8, .8, .8], [.2, .62, .8, .62], [.05, .48, .95, .48], [.5, .48, .5, .3], [.2, .26, .8, .26], [.8, .26, .8, .02]],
  대: [[.08, .8, .5, .8], [.08, .8, .08, .3], [.08, .3, .5, .3], [.66, .95, .66, .05], [.66, .5, .88, .5], [.88, .98, .88, .02]],
  학: [[.2, .98, .42, .98], [.06, .86, .56, .86], ...O(.31, .64, .13), [.76, .98, .76, .4], [.76, .7, .95, .7], [.2, .3, .76, .3], [.76, .3, .76, .02]],
  교: [[.2, .9, .8, .9], [.8, .9, .76, .5], [.35, .5, .35, .18], [.65, .5, .65, .18], [.05, .16, .95, .16]],
};
/** Write text on edge e, s at the left of the first letter, y at its foot. */
export function write(b, e, text, { s, y, size, gap = .22, w = .055, o = .1, hex = 0xd8d6d0, bucket = GLOW, dir = 1 }) {
  const n = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
  [...text].forEach((ch, i) => { for (const [x0, y0, x1, y1] of LET[ch]) {
    const l = Math.hypot(x1 - x0, y1 - y0), px = (x1 - x0) / l * w, py = (y1 - y0) / l * w, r = l < .15 ? .3 : 1, ux = px * r, uy = py * r, at = (x, v) => e.p(s + dir * (i * (1 + gap) + x) * size, y + v * size, o);
    b.pushQuad(bucket, at(x0 - ux - py, y0 - uy + px), at(x1 + ux - py, y1 + uy + px), at(x1 + ux + py, y1 + uy - px), at(x0 - ux + py, y0 - uy - px), hex, n);
  } });
}
export { GLASS, GLOW };
