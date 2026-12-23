// Small shared helpers for the east-sea landmark set (Ulleungdo, Dokdo, Uljin).
import { tube, lathe, ribbon, addBox, edge, GLASS, GLOW } from '../leveled-kit.mjs';

export const cyl = (cx, cz, a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];

/** Run fn, then turn (ry as in three.js) and move everything it added. */
export function place(L, { x = 0, y = 0, z = 0, ry = 0 }, fn) {
  const all = [...L.b.buckets, ...L.d.buckets], from = all.map(k => k.pos.length), c = Math.cos(ry), s = Math.sin(ry);
  fn(L);
  all.forEach((k, n) => {
    for (let i = from[n]; i < k.pos.length; i += 3) {
      const a = k.pos[i], q = k.pos[i + 2], u = k.norm[i], w = k.norm[i + 2];
      k.pos[i] = x + a * c + q * s; k.pos[i + 1] += y; k.pos[i + 2] = z - a * s + q * c;
      k.norm[i] = u * c + w * s; k.norm[i + 2] = -u * s + w * c;
    }
  });
}
export const at = ({ x = 0, z = 0, ry = 0 }, [a, q]) => [x + a * Math.cos(ry) + q * Math.sin(ry), z - a * Math.sin(ry) + q * Math.cos(ry)].map(v => +v.toFixed(2));
export const boxPts = (f, x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => at(f, p));

/** Framed window laid on a wall edge: frame and glass always, bars and sill up close. */
export function win({ b, d }, e, s, y, w, h, { frame = 0xc9cbc8, glass = 0x33454f, bars = [1, 1], sill = 0xc4c3bc, glow = false } = {}) {
  e.quad(b, s - .07, s + w + .07, y - .07, y + h + .07, .025, frame);
  e.quad(b, s, s + w, y, y + h, .045, glow ? 0x4a5150 : glass, glow ? GLOW : GLASS);
  const [nu, nv] = bars;
  for (let i = 1; i <= nu; i++) { const x = s + w * i / (nu + 1); e.quad(d, x - .03, x + .03, y, y + h, .065, frame); }
  for (let i = 1; i <= nv; i++) { const v = y + h * i / (nv + 1); e.quad(d, s, s + w, v - .03, v + .03, .07, frame); }
  if (sill) e.bar(d, s - .14, s + w + .14, y - .16, y - .06, 0, .15, sill);
}

/** Steel rail: ribbons for rails always, flat posts always, finer bars up close. */
export function rail({ b, d }, pts, { h = 1.1, gap = 1.6, hex = 0x8d9699, mid = 2, closed = false, fine = 0, wide = .06 } = {}) {
  const p = closed ? [...pts, pts[0]] : pts;
  const up = y => p.map(q => [q[0], q[1] + y, q[2]]);
  ribbon(b, up(h), wide, hex);
  for (let i = 0; i + 1 < p.length; i++) ribbon(b, [up(h)[i], up(h)[i + 1]], wide, hex, { across: [-(p[i + 1][2] - p[i][2]) || 1e-6, 0, p[i + 1][0] - p[i][0]].map((v, k, a) => v / Math.hypot(...a)) });
  for (let k = 1; k <= mid; k++) ribbon(k === 1 ? b : d, up(h * k / (mid + 1)), .035, hex);
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, c] = [p[i], p[i + 1]], l = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.max(1, Math.round(l / gap)), ax = [(c[0] - a[0]) / l, 0, (c[2] - a[2]) / l], f = t => a.map((v, k) => v + (c[k] - v) * t);
    for (let k = 0; k < n; k++) { const q = f(k / n); ribbon(b, [q, [q[0], q[1] + h, q[2]]], .06, hex, { across: ax }); ribbon(d, [q, [q[0], q[1] + h, q[2]]], .06, hex, { across: [ax[2], 0, -ax[0]] }); }
    if (fine) for (let k = 0, m = Math.round(l / fine); k < m; k++) { const q = f((k + .5) / m); ribbon(d, [[q[0], q[1] + .1, q[2]], [q[0], q[1] + h, q[2]]], .02, hex, { across: ax }); }
  }
}

/** Round gallery rail, lantern room with a warm lamp, dome and vent on a round tower.
 * y is the gallery floor. Returns the top height. */
export function lantern({ b, d }, cx, cz, y, { rail: R, r, curb, pane, dome, vent, wall = 0xd8d6d0, metal = 0x5d686d, trim = 0xb9bdba, top }) {
  const ring = (q, h, n = 24) => Array.from({ length: n }, (_, i) => cyl(cx, cz, i / n * 2 * Math.PI, q, h));
  for (const [k, h] of [[b, 1.08], [b, .56], [d, .28], [d, .82]]) tube(k, ring(R, y + h), .024, metal, { sides: 3, closed: true });
  ring(R, y, 12).forEach((p, i) => { const a = i / 12 * 2 * Math.PI; for (const [k, v] of [[b, [-Math.sin(a), 0, Math.cos(a)]], [d, [Math.cos(a), 0, Math.sin(a)]]]) ribbon(k, [p, [p[0], y + 1.08, p[2]]], .06, metal, { across: v }); });
  const p0 = y + curb, p1 = p0 + pane;
  lathe(b, cx, cz, [[r, y], [r, p0]], wall, { sides: 16 });
  lathe(b, cx, cz, [[r + .07, p0 - .08], [r + .07, p0], [r - .04, p0]], metal, { sides: 16 });
  lathe(b, cx, cz, [[r - .04, p0], [r - .04, p1]], 0x4c7078, { sides: 16, bucket: GLASS });
  // Lens behind the panes is drawn as a warm band on them.
  lathe(b, cx, cz, [[r - .02, p0 + pane * .28], [r - .02, p0 + pane * .74]], 0xcbb98f, { sides: 16, bucket: GLOW });
  ring(r + .01, p0, 12).forEach((p, i) => { const a = i / 12 * 2 * Math.PI; ribbon(b, [p, [p[0], p1, p[2]]], .075, metal, { across: [-Math.sin(a), 0, Math.cos(a)] }); });
  lathe(b, cx, cz, [[r - .05, p1], [r + .16, p1], [r + .16, p1 + .12], [r + .01, p1 + .16]], wall, { sides: 20 });
  const y0 = p1 + .16; let prev = [r + .01, y0]; const prof = [prev];
  for (let i = 1; i <= 6; i++) prof.push([(r + .01) * Math.cos(i * Math.PI / 13), y0 + dome * Math.sin(i * Math.PI / 13)]);
  lathe(b, cx, cz, prof, wall, { sides: 20 });
  const v0 = prof.at(-1)[1] - .02;
  lathe(b, cx, cz, [[prof.at(-1)[0], v0], [.3, v0 + .1], [.2, v0 + .14], [.2, v0 + vent * .55], [.29, v0 + vent * .6], [.06, v0 + vent], [0, v0 + vent]], trim, { sides: 10 });
  if (top) ribbon(b, [[cx, v0 + vent - .05, cz], [cx, top, cz]], .04, metal, { across: [1, 0, 0] });
  return Math.max(v0 + vent, top || 0);
}

/** Horizontal ribbon box: fascia band round a ring, y0 to y1. */
export function band(b, ring, y0, y1, hex, o = .03) {
  const A = ring.reduce((s, [x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * z; }, 0) > 0 ? 1 : -1;
  ring.forEach((p, i) => { const e = edge(p, ring[(i + 1) % ring.length], A); e.quad(b, 0, e.len, y0, y1, o, hex); });
}
export const lampBox = (b, x, y, z, s = .12, hex = 0xe8d3a8) => addBox(b, x - s, x + s, y - s * .7, y + s * .7, z - s, z + s, hex, GLOW);

// Simple strokes for a few syllables: [x0, y0, x1, y1] bars and [x, y, r] rings in a unit cell, y up.
const GLYPH = {
  도: [[.2, .88, .8, .97], [.2, .5, .3, .97], [.2, .48, .8, .57], [.45, .14, .55, .48], [.05, .06, .95, .15]],
  동: [[.22, .9, .78, .98], [.22, .64, .31, .98], [.22, .62, .78, .7], [.46, .46, .54, .62], [.05, .4, .95, .48], [.5, .18, .17]],
  항: [[.26, .9, .46, .97], [.08, .78, .64, .85], [.36, .59, .15], [.74, .36, .84, 1], [.84, .64, .98, .72], [.52, .17, .17]],
};
/** Raised place name on a wall edge, starting at s with cells of the given size. */
export function word(b, e, text, s, y, size, hex, { o = .12, bucket = 0, gap = 1.12 } = {}) {
  [...text].forEach((c, i) => {
    const q = s + i * size * gap;
    for (const g of GLYPH[c]) {
      if (g.length === 4) { e.quad(b, q + g[0] * size, q + g[2] * size, y + g[1] * size, y + g[3] * size, o, hex, bucket); continue; }
      const p = (a, r) => e.p(q + (g[0] + Math.cos(a) * r) * size, y + (g[1] + Math.sin(a) * r) * size, o);
      for (let k = 0; k < 10; k++) { const a = k / 5 * Math.PI, c2 = (k + 1) / 5 * Math.PI; b.pushQuad(bucket, p(a, g[2] - .09), p(a, g[2]), p(c2, g[2]), p(c2, g[2] - .09), hex, e.p(0, 0, 1).map((v, m) => v - e.p(0, 0, 0)[m])); }
    }
  });
}
