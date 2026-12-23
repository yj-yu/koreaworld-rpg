// Copied from scripts/lib/west-gyeongnam/modern.mjs (same repository, same licence).
// Wall, glazing and roof helpers for the modern buildings of the r4-west-inland set.
import { surface, slab, walls, edge, ringArea, addBox, addStrut, GLASS, GLOW } from '../leveled-kit.mjs';

export const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Thin projecting bar: front and two sides only. */
export function fin(b, e, s0, s1, y0, y1, o0, o1, hex) {
  e.quad(b, s0, s1, y0, y1, o1, hex);
  const flat = s1 - s0 > y1 - y0, up = [0, 1, 0], dn = [0, -1, 0], a = e.p(0, 0), c = e.p(1, 0), t = c.map((v, i) => v - a[i]);
  if (flat) { b.pushQuad(0, e.p(s0, y1, o0), e.p(s0, y1, o1), e.p(s1, y1, o1), e.p(s1, y1, o0), hex, up); b.pushQuad(0, e.p(s0, y0, o0), e.p(s0, y0, o1), e.p(s1, y0, o1), e.p(s1, y0, o0), hex, dn); }
  else for (const [s, k] of [[s0, -1], [s1, 1]]) b.pushQuad(0, e.p(s, y0, o0), e.p(s, y1, o0), e.p(s, y1, o1), e.p(s, y0, o1), hex, t.map(v => v * k));
}

/** Glass wall set back by `depth`, mullions in the near version, some lit panes. */
export function curtain({ b, d }, e, s0, s1, y0, y1, { step = 1.6, rows = 3, glass = 0x5c7583, frame = 0xc6c9c9, depth = .2, lit = null, glow = 0x82959b, major = 0, w = .045 } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / step)), W = (s1 - s0) / n, H = (y1 - y0) / rows;
  e.quad(b, s0, s1, y0, y1, -depth, glass, GLASS);
  if (depth) for (const [s, k] of [[s0, 1], [s1, -1]]) { const a = e.p(0, 0), c = e.p(1, 0); b.pushQuad(0, e.p(s, y0, 0), e.p(s, y1, 0), e.p(s, y1, -depth), e.p(s, y0, -depth), frame, c.map((v, i) => (v - a[i]) * k)); }
  if (depth) { b.pushQuad(0, e.p(s0, y0, 0), e.p(s0, y0, -depth), e.p(s1, y0, -depth), e.p(s1, y0, 0), frame, [0, 1, 0]); b.pushQuad(0, e.p(s0, y1, 0), e.p(s0, y1, -depth), e.p(s1, y1, -depth), e.p(s1, y1, 0), frame, [0, -1, 0]); }
  if (lit) for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) if (lit(c, r)) e.quad(b, s0 + c * W + .06, s0 + (c + 1) * W - .06, y0 + r * H + .08, y0 + (r + 1) * H - .08, -depth + .02, glow, GLOW);
  for (let c = 1; c < n; c++) { const big = major && c % major === 0; fin(big ? b : d, e, s0 + c * W - (big ? .1 : w), s0 + c * W + (big ? .1 : w), y0, y1, -depth, big ? .06 : -depth + .1, frame); }
  for (let r = 1; r < rows; r++) fin(d, e, s0, s1, y0 + r * H - w, y0 + r * H + w, -depth, -depth + .09, frame);
}

/** Flat wall with joints drawn as fine dark lines in the near version. */
export function panels({ b, d }, e, s0, s1, y0, y1, hex, { w = 3, h = 1.2, o = 0, joint = 0x8d8e8b, line = .025 } = {}) {
  e.quad(b, s0, s1, y0, y1, o, hex);
  const n = Math.round((s1 - s0) / w), m = Math.round((y1 - Math.max(0, y0)) / h), base = Math.max(0, y0);
  for (let i = 1; i < n; i++) { const s = s0 + (s1 - s0) * i / n; e.quad(d, s - line, s + line, base, y1, o + .02, joint); }
  for (let i = 1; i < m; i++) { const y = base + (y1 - base) * i / m; e.quad(d, s0, s1, y - line, y + line, o + .02, joint); }
}

/** Roof slab with a parapet round it. */
export function parapet(b, ring, y, h, hex, roof = 0x9c9d99, t = .35) {
  const s = ringArea(ring) > 0 ? 1 : -1, n = ring.length;
  const inn = ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const nu = [-u[1] / lu * s, u[0] / lu * s], nv = [-v[1] / lv * s, v[0] / lv * s], k = t / Math.max(.3, 1 + nu[0] * nv[0] + nu[1] * nv[1]);
    return [p[0] + (nu[0] + nv[0]) * k, p[1] + (nu[1] + nv[1]) * k];
  });
  slab(b, inn, y, roof);
  ring.forEach((p, i) => { const q = ring[(i + 1) % n], a = inn[i], c = inn[(i + 1) % n], e = edge(p, q, s > 0 ? 1 : -1);
    e.quad(b, 0, e.len, y, y + h, 0, hex); b.pushQuad(0, [p[0], y + h, p[1]], [a[0], y + h, a[1]], [c[0], y + h, c[1]], [q[0], y + h, q[1]], hex, [0, 1, 0]);
    const o = e.p(0, 0, -1), z = e.p(0, 0, 0); b.pushQuad(0, [a[0], y, a[1]], [a[0], y + h, a[1]], [c[0], y + h, c[1]], [c[0], y, c[1]], hex, o.map((v, k) => v - z[k])); });
}

/** Rooftop machines, small and dull. */
export function plant({ b, d }, x, z, y, w, l, h, hex = 0xa9aba8) {
  addBox(b, x - w / 2, x + w / 2, y, y + h, z - l / 2, z + l / 2, hex);
  for (let i = 1; i < 5; i++) addBox(d, x - w / 2 - .03, x + w / 2 + .03, y + h * i / 5, y + h * i / 5 + .06, z - l / 2 - .03, z + l / 2 + .03, 0x83867f, 0, { top: false });
}

/** Solid sheet: curved top, matching underside `t` lower, and closed rims. fn(u, v) returns a point. */
export function sheet(b, fn, nu, nv, t, hex, under = hex, rim = hex) {
  surface(b, fn, nu, nv, hex); surface(b, (u, v) => { const p = fn(1 - u, v); return [p[0], p[1] - t, p[2]]; }, nu, nv, under);
  const side = (f, n) => surface(b, (u, v) => { const p = f(u); return [p[0], p[1] - t * (1 - v), p[2]]; }, n, 1, rim);
  side(u => fn(u, 0), nu); side(u => fn(1 - u, 1), nu); side(u => fn(0, 1 - u), nv); side(u => fn(1, u), nv);
}
export { walls, edge, addStrut };

/** Office front: glass ribbons between projecting floor bands, with full height piers. */
export function bands({ b, d }, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 4.2, band = 1.35, wall = 0xcfccc3, pier = wall, pierW = .5, out = .4, glass = 0x5f7680, frame = 0xb9bdbd, lit = null, mull = 3, low = y0, piers = true, bandOut = .14 }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, top = y0 + floors * h;
  e.quad(b, s0, s1, low, top, -.25, glass, GLASS);
  if (low < y0 - .01) e.quad(b, s0, s1, low, y0, .02, 0x8d8b85);
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * h; fin(b, e, s0, s1, y, y + band, -.25, bandOut, wall);
    for (let c = 0; c < n; c++) {
      if (lit?.(c, f)) e.quad(b, s0 + c * w + pierW / 2, s0 + (c + 1) * w - pierW / 2, y + band, y + h, -.22, 0x70868b, GLOW);
      for (let m = 1; m < mull; m++) { const s = s0 + c * w + w * m / mull; fin(d, e, s - .04, s + .04, y + band, y + h, -.25, -.12, frame); }
    }
    e.quad(d, s0, s1, y + band + (h - band) * .7, y + band + (h - band) * .7 + .06, -.2, frame);
  }
  if (piers) for (let c = 0; c <= n; c++) { const s = Math.min(s1 - pierW / 2, Math.max(s0 + pierW / 2, s0 + c * w)); fin(b, e, s - pierW / 2, s + pierW / 2, low, top, -.25, out, pier); }
  return top;
}

/** Broad straight stair rising from local z = z1 down to z0 toward +z (sz = 1) or -z (sz = -1). */
export function steps(b, x0, x1, z, y, n, sz, hex = 0xbab6ab, tread = .34, rise = .16) {
  for (let i = 0; i < n; i++) { const a = z + sz * i * tread, c = z + sz * (i + 1) * tread; addBox(b, x0, x1, y - (i + 1) * rise - (i === n - 1 ? 2 : .02), y - i * rise, Math.min(a, c), Math.max(a, c), hex); }
}

/** Flag poles without emblems. */
export function poles({ b, d }, xs, z, h = 11) {
  for (const x of xs) { addStrut(b, [x, -.5, z], [x, h, z], .07, 0xc9cccc); addBox(d, x - .3, x + .3, -.5, .5, z - .3, z + .3, 0xb0aca2); addBox(d, x - .1, x + .1, h, h + .18, z - .1, z + .1, 0xc8b069); }
}
