// Shared helpers of the r5-parks set: turned frames, windows, rails, roofs, steps, strokes.
import { ribbon, addBox, edge, GLASS, GLOW } from '../leveled-kit.mjs';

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

/** Side of a box as an edge whose s runs left to right for someone facing it. */
export const south = (x0, x1, z) => edge([x0, z], [x1, z], -1);
export const north = (x0, x1, z) => edge([x1, z], [x0, z], -1);
export const east = (z0, z1, x) => edge([x, z1], [x, z0], -1);
export const west = (z0, z1, x) => edge([x, z0], [x, z1], -1);

/** Framed window on a wall edge: frame and glass always, bars and sill up close. */
export function win({ b, d }, e, s, y, w, h, { frame = 0xc9cbc8, glass = 0x3d5360, bars = [1, 0], sill = 0xb9b8b1, glow = false } = {}) {
  e.quad(b, s - .07, s + w + .07, y - .07, y + h + .07, .03, frame);
  e.quad(b, s, s + w, y, y + h, .055, glow ? 0x6f6a58 : glass, glow ? GLOW : GLASS);
  const [nu, nv] = bars;
  for (let i = 1; i <= nu; i++) { const x = s + w * i / (nu + 1); e.quad(d, x - .03, x + .03, y, y + h, .08, frame); }
  for (let i = 1; i <= nv; i++) { const v = y + h * i / (nv + 1); e.quad(d, s, s + w, v - .03, v + .03, .085, frame); }
  if (sill) e.bar(d, s - .14, s + w + .14, y - .16, y - .06, 0, .16, sill);
}

/** Rail with flat posts, crossed up close. mid = number of lower bars. */
export function rail({ b, d }, p, { h = 1.1, gap = 1.8, hex = 0x8d9699, mid = 2, wide = .06, post = .06 } = {}) {
  const up = y => p.map(q => [q[0], q[1] + y, q[2]]);
  ribbon(b, up(h), wide, hex);
  for (let k = 1; k <= mid; k++) ribbon(k === 1 ? b : d, up(h * k / (mid + 1)), wide * .6, hex);
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, c] = [p[i], p[i + 1]], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, n = Math.max(1, Math.round(l / gap)), ax = [(c[0] - a[0]) / l, 0, (c[2] - a[2]) / l];
    ribbon(d, [up(h)[i], up(h)[i + 1]], wide, hex, { across: [-ax[2], 0, ax[0]] });
    for (let k = 0; k <= n; k++) {
      if (k === n && i + 2 < p.length) continue;
      const q = a.map((v, m) => v + (c[m] - v) * k / n), t = [q[0], q[1] + h, q[2]];
      ribbon(b, [q, t], post, hex, { across: ax }); ribbon(d, [q, t], post, hex, { across: [-ax[2], 0, ax[0]] });
    }
  }
}

/** Closed box: a slab edge, an eave, a coping. */
export const plate = (b, x0, x1, y0, y1, z0, z1, hex) => addBox(b, x0, x1, y0, y1, z0, z1, hex, 0, { bottom: true });
export const lamp = (b, x, y, z, hex = 0xd9c79c, s = .12) => addBox(b, x - s, x + s, y - s, y + s, z - s, z + s, hex, GLOW);

/** Gable roof with thickness, ridge along x, walls x0..x1, z0..z1. */
export function gable(b, x0, x1, z0, z1, y, rise, over, hex, { t = .16, wall = null, soffit = 0x8a6f52 } = {}) {
  const m = (z0 + z1) / 2, half = (z1 - z0) / 2, s = rise / half, [a, c] = [x0 - over, x1 + over];
  for (const k of [-1, 1]) {
    const ze = m + k * (half + over), ye = y - s * over, yr = y + rise;
    b.pushQuad(0, [a, ye + t, ze], [c, ye + t, ze], [c, yr + t, m], [a, yr + t, m], hex);
    b.pushQuad(0, [a, ye, ze], [c, ye, ze], [c, yr, m], [a, yr, m], soffit, [0, -1, -k * .2]);
    b.pushQuad(0, [a, ye, ze], [c, ye, ze], [c, ye + t, ze], [a, ye + t, ze], soffit, [0, 0, k]);
    for (const [x, n] of [[a, -1], [c, 1]]) b.pushQuad(0, [x, ye, ze], [x, ye + t, ze], [x, yr + t, m], [x, yr, m], soffit, [n, 0, 0]);
  }
  if (wall != null) for (const [x, n] of [[x0, -1], [x1, 1]]) b.pushTri(0, [x, y, z0], [x, y, z1], [x, y + rise, m], wall, [n, 0, 0]);
}

/** Straight flight along +z from (y0, z0) to (y1, z1), solid below. */
export function steps(b, x0, x1, y0, y1, z0, z1, n, hex, base = Math.min(y0, y1) - .6) {
  const dy = (y1 - y0) / n, dz = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const z = z0 + i * dz; addBox(b, x0, x1, base, y0 + (i + 1) * dy, Math.min(z, z + dz), Math.max(z, z + dz), hex); }
}

// Letters as plain strokes on a unit square (own drawing, no font).
const O = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = i / 4 * Math.PI, c = (i + 1) / 4 * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(c) * r, y + Math.sin(c) * r]; });
const LET = {
  동: [[.2, .92, .8, .92], [.2, .92, .2, .62], [.2, .62, .8, .62], [.5, .62, .5, .46], [.05, .46, .95, .46], ...O(.5, .19, .16)],
  물: [[.24, .95, .76, .95], [.24, .95, .24, .68], [.76, .95, .76, .68], [.24, .68, .76, .68], [.05, .54, .95, .54], [.5, .54, .5, .4], [.22, .37, .78, .37], [.78, .37, .78, .21], [.22, .21, .78, .21], [.22, .21, .22, .05], [.22, .05, .8, .05]],
  원: [...O(.36, .82, .13), [.05, .56, .68, .56], [.36, .56, .36, .4], [.62, .4, .84, .4], [.84, .98, .84, .24], [.2, .26, .2, .05], [.2, .05, .88, .05]],
};
/** Letters on a wall edge, centred at s, size m high. */
export function letters(b, e, text, s, y, size, hex, o = .06) {
  const gap = size * 1.12, w = size * .09, from = s - gap * text.length / 2;
  [...text].forEach((ch, i) => {
    for (const [x0, y0, x1, y1] of LET[ch] ?? []) {
      const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2, at = (x, v) => e.p(from + i * gap + x * size, y + v * size, o);
      const f = (x, v, k) => { const p = at(x, v), u = at(x + nx / size * k, v + ny / size * k); return u; };
      b.pushQuad(0, f(x0, y0, -1), f(x1, y1, -1), f(x1, y1, 1), f(x0, y0, 1), hex, [e.dz, 0, -e.dx].map(v => v * -1));
    }
  });
}
