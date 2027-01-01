// Wall with punched windows for the Nampo area. Vertical piers run full height, so spans stay few.
import { GLASS, GLOW } from '../leveled-kit.mjs';

/** rows = [[y0, y1], ...]. ww = window width. Panes sit `depth` back, cut into `split` lights. */
export function punched({ b, d }, e, { s0 = 0, s1 = e.len, y0, y1, rows, cols, ww, wall, depth = .22, frame = 0xd2cfc6, glass = [0x3f5058, 0x475a63, 0x38484f], plain = false, split = 2, transom = .64, sill = null, head = null, lit = null, glow = 0x6f6b5c, skip = null, reveal = wall }) {
  const w = (s1 - s0) / cols, side = (w - ww) / 2;
  const at = c => s0 + c * w + side;
  for (let c = 0; c <= cols; c++) e.quad(b, c ? at(c - 1) + ww : s0, c < cols ? at(c) : s1, y0, y1, 0, wall);
  for (let c = 0; c < cols; c++) {
    const a = at(c), z = a + ww; let y = y0;
    rows.forEach(([ya, yb], r) => {
      if (skip?.(c, r)) return;
      e.quad(b, a, z, y, ya, 0, wall); y = yb;
      e.quad(b, a, z, ya, yb, -depth, frame);
      const on = lit?.(c, r), f = .09, pw = (ww - f * (split + 1)) / split, yt = transom ? ya + (yb - ya) * transom : yb;
      for (let k = 0; k < split; k++) {
        const p = a + f + k * (pw + f), g = on ? glow : glass[(c * 7 + r * 5 + k * 3) % glass.length];
        e.quad(b, p, p + pw, ya + f, yt - f / 2 * (transom ? 1 : 2), -depth + .06, g, on ? GLOW : GLASS);
        if (transom) e.quad(b, p, p + pw, yt + f / 2, yb - f, -depth + .06, g, on ? GLOW : GLASS);
        if (!plain && yt - ya > 1.5) e.quad(d, p, p + pw, (ya + yt) / 2 - .025, (ya + yt) / 2 + .025, -depth + .09, frame);
      }
      if (plain) return;
      for (const [s, o] of [[a, 1], [z, -1]]) d.pushQuad(0, e.p(s, ya, 0), e.p(s, yb, 0), e.p(s, yb, -depth), e.p(s, ya, -depth), reveal, [e.dx * o, 0, e.dz * o]);
      d.pushQuad(0, e.p(a, yb, 0), e.p(z, yb, 0), e.p(z, yb, -depth), e.p(a, yb, -depth), reveal, [0, -1, 0]);
      if (sill) { e.quad(b, a - .12, z + .12, ya - .16, ya, .12, sill); d.pushQuad(0, e.p(a - .12, ya, .12), e.p(z + .12, ya, .12), e.p(z + .12, ya, -depth), e.p(a - .12, ya, -depth), sill, [0, 1, 0]); }
      if (head) { e.quad(b, a - .16, z + .16, yb, yb + .34, .05, head); e.quad(d, (a + z) / 2 - .16, (a + z) / 2 + .16, yb - .04, yb + .46, .09, head); }
    });
    e.quad(b, a, z, y, y1, 0, wall);
  }
}

/** Office grid for tall blocks: recessed panes, floor bands and full height piers. Few triangles a floor.
 * band = band height as a share of the floor. */
export function bandGrid({ b, d }, e, { ys, n, band = .42, wall, pier = wall, pierW = .5, pierOut = .05, depth = .25, tints = [0x4a5f69, 0x546973, 0x43565f], lit = null, glow = 0x6f6b5c, every = 1, mull = 0xc4c7c5 }) {
  const w = e.len / n;
  for (let f = 0; f + 1 < ys.length; f++) {
    const y0 = ys[f], h = ys[f + 1] - y0, ya = y0 + h * band;
    e.quad(b, 0, e.len, y0, ya, 0, wall); b.pushQuad(0, e.p(0, ya, 0), e.p(e.len, ya, 0), e.p(e.len, ya, -depth), e.p(0, ya, -depth), wall, [0, 1, 0]);
    for (let k = 0; k < n; k++) { const on = lit?.(k, f); e.quad(b, k * w, (k + 1) * w, ya, y0 + h, -depth, on ? glow : tints[(k * 5 + f * 7) % tints.length], on ? GLOW : GLASS); }
    for (let k = 0; k < n; k++) e.quad(d, (k + .5) * w - .035, (k + .5) * w + .035, ya, y0 + h, -depth + .07, mull);
  }
  for (let k = 0; k <= n; k += every) { const s = Math.max(pierW / 2, Math.min(e.len - pierW / 2, k * w)); e.quad(b, s - pierW / 2, s + pierW / 2, ys[0], ys.at(-1), pierOut, pier); if (pierOut > .1) for (const q of [-1, 1]) b.pushQuad(0, e.p(s + q * pierW / 2, ys[0], 0), e.p(s + q * pierW / 2, ys.at(-1), 0), e.p(s + q * pierW / 2, ys.at(-1), pierOut), e.p(s + q * pierW / 2, ys[0], pierOut), pier, [e.dx * q, 0, e.dz * q]); }
}
