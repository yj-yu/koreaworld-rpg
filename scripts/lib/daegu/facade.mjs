// Cheap wall types shared by the Daegu public buildings. Every edge faces outward.
import { slab, walls, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { grow, loft } from './shapes.mjs';

/** Plain wall with panel joints that only the close-up version draws. */
export function panelWall({ b, d }, e, y0, y1, hex, { w = 3, h = 2, joint = 0x9a9a95, s0 = 0, s1 = e.len, from = y0, tone = 0 } = {}) {
  e.quad(b, s0, s1, y0, y1, 0, hex);
  const n = Math.max(1, Math.round((s1 - s0) / w)), m = Math.max(1, Math.round((y1 - from) / h));
  for (let i = 1; i < n; i++) { const s = s0 + (s1 - s0) * i / n; e.quad(d, s - .025, s + .025, from, y1, .03, joint); }
  for (let j = 1; j < m; j++) { const y = from + (y1 - from) * j / m; e.quad(d, s0, s1, y - .025, y + .025, .03, joint); }
  // A few panels in a second shade keep big closed walls from looking blank.
  if (tone) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if ((i * 7 + j * 5 + (i * j) % 3) % 6 === 0) e.quad(b, s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n, from + (y1 - from) * j / m, from + (y1 - from) * (j + 1) / m, .015, tone);
}

/** Floors of windows behind upright fins: one glass sheet, a spandrel per floor. */
export function finWall({ b, d }, e, { s0 = 0, s1 = e.len, y0, y1, rows, bay = 3.5, wall, fin = wall, glass = 0x50636f, frame = 0xc9ccca, sill = .34, finW = .4, finD = .45, lit = null, glow = 0x8f8b7c }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, h = (y1 - y0) / rows;
  e.quad(b, s0, s1, y0, y1, 0, glass, GLASS);
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * h;
    e.bar(b, s0, s1, y, y + h * sill, 0, .2, wall);
    for (let c = 0; c < n; c++) {
      if (lit?.(c, r)) e.quad(b, s0 + c * w + finW / 2, s0 + (c + 1) * w - finW / 2, y + h * sill, y + h, .12, glow, GLOW);
      const m = s0 + (c + .5) * w; e.quad(d, m - .04, m + .04, y + h * sill, y + h, .08, frame);
    }
    e.quad(d, s0, s1, y + h * .8, y + h * .8 + .07, .08, frame); e.bar(d, s0, s1, y + h * sill, y + h * sill + .07, .2, .3, frame);
  }
  for (let c = 0; c <= n; c++) { const s = Math.min(s1 - finW / 2, Math.max(s0 + finW / 2, s0 + c * w)); e.bar(b, s - finW / 2, s + finW / 2, y0, y1, 0, finD, fin); }
}

/** Flat roof with a raised rim. */
export function roofRim(b, ring, y, { rise = .9, out = .25, hex = 0xc9c7bf, top = 0x9d9c96, t = .4 } = {}) {
  const o = grow(ring, out), i = grow(ring, -t);
  slab(b, i, y, top); loft(b, o, y - .5, o, y + rise, hex); slab(b, o, y + rise, hex, { holes: [i] });
  walls(i, e => e.quad(b, 0, e.len, y, y + rise, 0, hex)); if (out > .01) slab(b, o, y - .5, hex, { holes: [i], down: true });
}

/** Box on a roof: plant room, lift head or roof light. */
export function block(b, ring, y0, y1, hex, { top = hex, bucket = 0 } = {}) { walls(ring, e => e.quad(b, 0, e.len, y0, y1, 0, hex, bucket)); slab(b, ring, y1, top, { bucket }); }

/** Quad ring in a turned frame: at(u, v) gives the world point. */
export const rectOf = (at, u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];

/** Glass doors in a frame with a lit strip above. */
export function doors({ b, d }, e, s, w, y, h = 2.7, o = .1) {
  e.bar(b, s - w / 2 - .2, s + w / 2 + .2, y, y + h + .9, 0, o, 0x8d9699);
  e.quad(b, s - w / 2, s + w / 2, y + .03, y + h, o + .03, 0x33434d); e.quad(b, s - w / 2, s + w / 2, y + h + .2, y + h + .65, o + .03, 0xdcd8c8, GLOW);
  const n = Math.max(2, Math.round(w / 1.1)); for (let k = 0; k <= n; k++) { const x = s - w / 2 + w * k / n; e.quad(k % 2 ? d : b, x - .04, x + .04, y, y + h, o + .07, 0xc4c9ca); }
  e.quad(d, s - w / 2, s + w / 2, y + 1.05, y + 1.1, o + .08, 0xd5d8d8);
}
export { edge, walls, slab, grow, loft, GLASS, GLOW };
