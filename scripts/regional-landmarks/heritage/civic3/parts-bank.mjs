// Stone and terracotta details of the bank fronts: crests, framed panels, window grilles, tablets. All on a wall frame f(u, y, d).
import { bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { slab } from '../civic-west/parts-front.mjs';

const { PI, cos, max, round, sin } = Math;
const each = (u0, u1, step, draw) => { const n = max(1, round((u1 - u0) / step)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) draw(u0 + w * (i + .5), w, i); };

/** Row of upright leaves on the edge of a cornice, y their foot, each a pointed tile leaning over the wall face. */
export function crest(b, f, u0, u1, y, { h = .4, step = .5, d = 0, lean = .1, hex }) {
  each(u0, u1, step, (u, w) => {
    const c = jitter(b, hex, .12), s = shade(hex, .7), a = w * .46, P = [f(u - a, y, d), f(u + a, y, d), f(u + a * .8, y + h * .65, d + lean), f(u, y + h, d + lean * 1.2), f(u - a * .8, y + h * .65, d + lean)];
    b.pushQuad(0, P[0], P[1], P[2], P[4], c); b.pushTri(0, P[4], P[2], P[3], c);
    b.pushTri(0, f(u, y, d - .12), P[0], P[3], s); b.pushTri(0, P[1], f(u, y, d - .12), P[3], s);
  });
}

/** Flat field with a raised border, as below the upper windows. */
export function framed(b, f, u0, u1, y0, y1, hex, { w = .12, out = .05, d = 0 } = {}) {
  panel(b, f, u0, u1, y0, y1, d + .01, shade(hex, .92));
  for (const [a, c, p, q] of [[u0, u1, y0, y0 + w], [u0, u1, y1 - w, y1], [u0, u0 + w, y0 + w, y1 - w], [u1 - w, u1, y0 + w, y1 - w]]) bar(b, f, a, c, p, q, d, d + out, hex);
}

/** Wrought grille before a window: uprights in pairs, cross rails and a band of rings at the head and the foot. */
export function grille(b, f, u0, u1, y0, y1, { d = 0, hex = 0xb9b4a8, step = .5, band = .44 } = {}) {
  const line = (a, c, p, q) => panel(b, f, a, c, p, q, d, hex);
  for (const y of [y0, y0 + band, (y0 + y1) / 2, y1 - band, y1 - .04]) line(u0, u1, y, y + .04);
  each(u0, u1, step, (u, w) => {
    for (const s of [-.28, .28]) line(u + s * w - .014, u + s * w + .014, y0, y1);
    for (const y of [y0 + band * .52, y1 - band * .48]) for (let i = 0, n = 6, r = band * .3; i < n; i++) {
      const p = (j, q) => f(u + q * cos(j / n * 2 * PI), y + q * sin(j / n * 2 * PI), d + .01); b.pushQuad(0, p(i, r - .035), p(i, r), p(i + 1, r), p(i + 1, r - .035), hex);
    }
  });
}

/** Inscribed tablet: n square characters suggested by crossed strokes, nothing that can be read. */
export function tablet(b, f, u, y, w, h, n, { hex, ink, d = 0, out = .06 }) {
  slab(b, f, [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u - w / 2, y + h]], d, d + out, hex);
  each(u - w * .46, u + w * .46, w * .92 / n, (c, s, i) => {
    const r = Math.min(s * .36, h * .32), m = y + h / 2, z = d + out + .008, t = .022;
    for (const v of i % 2 ? [-.8, 0, .8] : [-.4, .6]) panel(b, f, c - r, c + r, m + v * r - t, m + v * r + t, z, ink);
    for (const v of i % 3 ? [0] : [-.7, .7]) panel(b, f, c + v * r - t, c + v * r + t, m - r, m + r, z, ink);
  });
}

/** Roller shutter in an opening. */
export function shutter(b, f, u0, u1, y0, y1, { d = 0, hex = 0x9a9c9c, step = .2 } = {}) {
  panel(b, f, u0, u1, y0, y1, d, hex);
  for (let y = y0 + step; y < y1; y += step) panel(b, f, u0, u1, y - .015, y + .015, d + .01, shade(hex, .72));
}
