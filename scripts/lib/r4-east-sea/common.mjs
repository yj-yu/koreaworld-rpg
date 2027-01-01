// Shared helpers of the r4-east-sea set: turned frames, windows, rails, lettering.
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
export const south = (x0, x1, z) => edge([x0, z], [x1, z], 1 * -1);
export const north = (x0, x1, z) => edge([x1, z], [x0, z], -1);
export const east = (z0, z1, x) => edge([x, z1], [x, z0], -1);
export const west = (z0, z1, x) => edge([x, z0], [x, z1], -1);

/** Framed window on a wall edge: frame and glass always, bars and sill up close. */
export function win({ b, d }, e, s, y, w, h, { frame = 0xc9cbc8, glass = 0x3d5360, bars = [1, 0], sill = 0xb9b8b1, glow = false, o = 0 } = {}) {
  e.quad(b, s - .07, s + w + .07, y - .07, y + h + .07, o + .03, frame);
  e.quad(b, s, s + w, y, y + h, o + .055, glow ? 0x6f6a58 : glass, glow ? GLOW : GLASS);
  const [nu, nv] = bars;
  for (let i = 1; i <= nu; i++) { const x = s + w * i / (nu + 1); e.quad(d, x - .03, x + .03, y, y + h, o + .08, frame); }
  for (let i = 1; i <= nv; i++) { const v = y + h * i / (nv + 1); e.quad(d, s, s + w, v - .03, v + .03, o + .085, frame); }
  if (sill) e.bar(d, s - .14, s + w + .14, y - .16, y - .06, o, o + .16, sill);
}

/** Rail with flat posts, crossed up close. mid = number of lower bars. */
export function rail({ b, d }, p, { h = 1.1, gap = 1.8, hex = 0x8d9699, mid = 2, wide = .06, post = .06 } = {}) {
  const up = y => p.map(q => [q[0], q[1] + y, q[2]]);
  ribbon(b, up(h), wide, hex);
  for (let k = 1; k <= mid; k++) ribbon(k === 1 ? b : d, up(h * k / (mid + 1)), wide * .6, hex);
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, c] = [p[i], p[i + 1]], l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, n = Math.max(1, Math.round(l / gap)), ax = [(c[0] - a[0]) / l, 0, (c[2] - a[2]) / l];
    ribbon(d, [up(h)[i], up(h)[i + 1]], wide, hex, { across: [-ax[2], 0, ax[0]] });
    for (let k = 0; k <= n; k++) { if (k === n && i + 2 < p.length) continue; const q = a.map((v, m) => v + (c[m] - v) * k / n), t = [q[0], q[1] + h, q[2]]; ribbon(b, [q, t], post, hex, { across: ax }); ribbon(d, [q, t], post, hex, { across: [-ax[2], 0, ax[0]] }); }
  }
}

/** Closed box band round a rectangle: an eave, a coping, a slab edge. */
export const plate = (b, x0, x1, y0, y1, z0, z1, hex, bottom = true) => addBox(b, x0, x1, y0, y1, z0, z1, hex, 0, { bottom });
export const lamp = (b, x, y, z, hex = 0xd9c79c, s = .14) => addBox(b, x - s, x + s, y - s * .5, y + s * .5, z - s, z + s, hex, GLOW);

// Place names as plain strokes on a unit square per letter (own drawing, no font).
const O = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = i / 4 * Math.PI, c = (i + 1) / 4 * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(c) * r, y + Math.sin(c) * r, .3]; });
const LET = {
  저: [[.06, .84, .6, .84], [.33, .84, .06, .2], [.34, .56, .6, .2], [.6, .52, .84, .52], [.84, .98, .84, .02]],
  동: [[.2, .92, .8, .92], [.2, .92, .2, .62], [.2, .62, .8, .62], [.5, .62, .5, .46], [.05, .46, .95, .46], ...O(.5, .19, .16)],
  항: [[.24, .98, .46, .98], [.08, .85, .62, .85], ...O(.35, .62, .13), [.78, .98, .78, .38], [.78, .68, .97, .68], ...O(.5, .17, .15)],
  여: [...O(.28, .5, .2), [.84, .98, .84, .02], [.5, .62, .84, .62], [.5, .38, .84, .38]],
  객: [[.08, .88, .46, .88], [.46, .88, .12, .46], [.62, .96, .62, .4], [.62, .68, .84, .68], [.84, .98, .84, .38], [.2, .28, .84, .28], [.84, .28, .84, .02]],
  선: [[.34, .94, .08, .46], [.28, .74, .56, .46], [.6, .7, .84, .7], [.84, .98, .84, .3], [.2, .3, .2, .05], [.2, .05, .86, .05]],
  터: [[.08, .84, .08, .22], [.08, .84, .54, .84], [.08, .54, .5, .54], [.08, .22, .56, .22], [.58, .54, .84, .54], [.84, .98, .84, .02]],
  미: [[.1, .84, .56, .84], [.1, .24, .56, .24], [.1, .84, .1, .24], [.56, .84, .56, .24], [.82, .98, .82, .02]],
  널: [[.1, .94, .1, .54], [.1, .54, .56, .54], [.58, .74, .84, .74], [.84, .98, .84, .46], [.2, .38, .84, .38], [.84, .38, .84, .21], [.2, .21, .84, .21], [.2, .21, .2, .04], [.2, .04, .88, .04]],
  성: [[.34, .96, .08, .5], [.28, .76, .56, .5], [.58, .74, .84, .74], [.84, .98, .84, .4], ...O(.52, .19, .16)],
  류: [[.2, .96, .8, .96], [.8, .96, .8, .8], [.2, .8, .8, .8], [.2, .8, .2, .62], [.2, .62, .84, .62], [.05, .42, .95, .42], [.34, .42, .34, .04], [.66, .42, .66, .04]],
  굴: [[.2, .95, .8, .95], [.8, .95, .77, .66], [.05, .58, .95, .58], [.5, .58, .5, .42], [.2, .4, .8, .4], [.8, .4, .8, .23], [.2, .23, .8, .23], [.2, .23, .2, .05], [.2, .05, .84, .05]],
  죽: [[.18, .95, .82, .95], [.5, .95, .2, .64], [.5, .82, .8, .64], [.05, .5, .95, .5], [.5, .5, .5, .34], [.2, .3, .8, .3], [.8, .3, .8, .02]],
  변: [[.08, .94, .08, .5], [.5, .94, .5, .5], [.08, .72, .5, .72], [.08, .5, .5, .5], [.5, .84, .84, .84], [.5, .64, .84, .64], [.84, .98, .84, .3], [.2, .3, .2, .05], [.2, .05, .86, .05]],
  덕: [[.08, .92, .54, .92], [.08, .92, .08, .52], [.08, .52, .56, .52], [.58, .72, .84, .72], [.84, .98, .84, .4], [.2, .3, .84, .3], [.84, .3, .84, .02]],
  구: [[.2, .9, .8, .9], [.8, .9, .76, .56], [.05, .42, .95, .42], [.5, .42, .5, .02]],
  원: [...O(.34, .8, .15), [.05, .52, .62, .54], [.34, .52, .34, .36], [.6, .42, .82, .42], [.82, .98, .82, .3], [.2, .28, .2, .05], [.2, .05, .86, .05]],
  탕: [[.08, .94, .08, .48], [.08, .94, .5, .94], [.08, .71, .48, .71], [.08, .48, .52, .48], [.74, .98, .74, .4], [.74, .7, .95, .7], ...O(.48, .18, .15)],
};
/** Write text on edge e from s, base y, given letter size. */
export function write(b, e, text, { s, y, size, gap = .2, w = .055, o = .1, hex = 0x2f3b46, bucket = 0 }) {
  const out = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]);
  [...text].forEach((ch, i) => { for (const [x0, y0, x1, y1, cap = 1] of LET[ch] || []) {
    const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l * w, uy = (y1 - y0) / l * w, at = (x, v) => e.p(s + (i * (1 + gap) + x) * size, y + v * size, o);
    b.pushQuad(bucket, at(x0 - ux * cap - uy, y0 - uy * cap + ux), at(x1 + ux * cap - uy, y1 + uy * cap + ux), at(x1 + ux * cap + uy, y1 + uy * cap - ux), at(x0 - ux * cap + uy, y0 - uy * cap - ux), hex, out);
  } });
}
export const textWidth = (text, size, gap = .2) => ([...text].length * (1 + gap) - gap) * size;

/** Repeatable noise in 0..1 for a pair of numbers. */
export const hash = (i, j = 0, k = 7) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
export const mix = (a, b, t) => { let r = 0; for (const s of [16, 8, 0]) { const u = a >> s & 255, v = b >> s & 255; r |= Math.round(u + (v - u) * t) << s; } return r; };
