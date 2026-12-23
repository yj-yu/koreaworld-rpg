// Place names as plain strokes on a unit square per letter (our own drawing, no font).
import { GLOW } from '../leveled-kit.mjs';
const O = (x, y, r) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, c = (i + 1) / 12 * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(c) * r, y + Math.sin(c) * r]; });
const LET = {
  동: [[.2, .92, .8, .92], [.2, .92, .2, .62], [.2, .62, .8, .62], [.5, .62, .5, .46], [.05, .46, .95, .46], ...O(.5, .19, .16)],
  대: [[.08, .8, .5, .8], [.08, .8, .08, .3], [.08, .3, .5, .3], [.66, .95, .66, .05], [.66, .5, .88, .5], [.88, .98, .88, .02]],
  구: [[.2, .9, .8, .9], [.8, .9, .76, .56], [.05, .42, .95, .42], [.5, .42, .5, .02]],
  역: [...O(.28, .72, .18), [.84, .98, .84, .42], [.54, .82, .84, .82], [.54, .62, .84, .62], [.2, .3, .84, .3], [.84, .3, .84, .02]],
  서: [[.3, .86, .08, .2], [.25, .62, .5, .2], [.55, .56, .82, .56], [.82, .98, .82, .02]],
  문: [[.22, .95, .78, .95], [.22, .95, .22, .62], [.78, .95, .78, .62], [.22, .62, .78, .62], [.05, .46, .95, .46], [.5, .46, .5, .26], [.2, .3, .2, .06], [.2, .06, .84, .06]],
  시: [[.3, .86, .08, .2], [.25, .62, .52, .2], [.82, .98, .82, .02]],
  장: [[.08, .92, .56, .92], [.32, .92, .08, .5], [.28, .72, .56, .5], [.74, .98, .74, .42], [.74, .7, .95, .7], ...O(.5, .18, .16)],
};
/** Write text on edge e: left s, base y, letter size, gap, stroke half width. dir -1 when s runs right to left for the reader. */
export function write(b, e, text, { s, y, size, gap = .22, w = .055, o = .1, hex = 0xd8d6d0, bucket = GLOW, dir = 1 }) {
  [...text].forEach((ch, i) => { for (const [x0, y0, x1, y1] of LET[ch]) {
    const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l * w, uy = (y1 - y0) / l * w, at = (x, v) => e.p(s + dir * (i * (1 + gap) + x) * size, y + v * size, o);
    b.pushQuad(bucket, at(x0 - ux - uy, y0 - uy + ux), at(x1 + ux - uy, y1 + uy + ux), at(x1 + ux + uy, y1 + uy - ux), at(x0 - ux + uy, y0 - uy - ux), hex, e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]));
  } });
}
