// Halls under a broken gable roof, steeper at the eaves than at the ridge: the roof, walls under its line, and porches with a round
// cornered slab on brick pillars set cornerwise.
import { addStrut, jitter, shade } from '../../../lib/honam-kit.mjs';
import { flat, prism } from '../../../lib/modern-kit.mjs';

const { PI, cos, hypot, max, round, sin } = Math;

/**
 * Broken gable roof, ridge along x from x0 to x1. line: [[distance from the ridge, height], ...] from ridge to eave tip.
 * seams stand every `step` metres; verge: colours of the band along both ends, upper and lower.
 */
export function gambrel(b, x0, x1, line, { hex, step = .9, rib = .045, thick = .2, soffit = 0xb7b1a2, verge = [0x2d6ea6, 0xd8d3c4], gutter = 0xd3cec0 } = {}) {
  const n = round((x1 - x0) / step), w = (x1 - x0) / n, T = verge.length;
  for (const s of [1, -1]) {
    const face = (P, hexes, up = true) => b.pushQuad(0, ...((s > 0) === up ? P : [...P].reverse()), hexes);
    for (let i = 1; i < line.length; i++) {
      const [d0, y0] = line[i - 1], [d1, y1] = line[i], L = hypot(d1 - d0, y1 - y0), ny = (d1 - d0) / L * rib, nz = (y0 - y1) / L * rib;
      for (let j = 0; j < n; j++) {
        const a = x0 + j * w, c = a + w; face([[a, y1, s * d1], [c, y1, s * d1], [c, y0, s * d0], [a, y0, s * d0]], jitter(b, hex, .035)); if (!j) continue;
        const top = [[a, y1 + ny, s * (d1 + nz)], [a, y0 + ny, s * (d0 + nz)]];
        face([[a - rib, y1, s * d1], top[0], top[1], [a - rib, y0, s * d0]], shade(hex, 1.1)); face([top[0], [a + rib, y1, s * d1], [a + rib, y0, s * d0], top[1]], shade(hex, .82));
      }
      face([[x0, y1 - thick, s * d1], [x1, y1 - thick, s * d1], [x1, y0 - thick, s * d0], [x0, y0 - thick, s * d0]], soffit, false);
      // Verge in bands, one over the other, at both ends.
      for (const [x, e] of [[x0, -1], [x1, 1]]) for (let t = 0; t < T; t++) {
        const hi = .06 - thick * 1.3 * t / T, lo = .06 - thick * 1.3 * (t + 1) / T, o = x + e * (.03 + .02 * (T - t)), P = [[o, y1 + lo, s * d1], [o, y0 + lo, s * d0], [o, y0 + hi, s * d0], [o, y1 + hi, s * d1]];
        b.pushQuad(0, ...(s * e > 0 ? P : P.reverse()), verge[t]);
      }
    }
    const [d, y] = line[line.length - 1]; face([[x0, y - thick, s * d], [x1, y - thick, s * d], [x1, y + .02, s * (d + .02)], [x0, y + .02, s * (d + .02)]], gutter);
  }
  addStrut(b, [x0, line[0][1] + .03, 0], [x1, line[0][1] + .03, 0], .1, shade(hex, .85));
}

/** Slab with rounded front corners before a wall at z, w wide and d deep; outline returned for shadows or collision. */
export function roundSlab(b, x, z, w, d, y0, y1, r, hex, { under = shade(hex, .85), n = 5 } = {}) {
  const arc = (cx, a0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + PI / 2 * i / n; return [cx + r * cos(a), z + d - r + r * sin(a)]; });
  const P = [[x - w / 2, z], [x + w / 2, z], ...arc(x + w / 2 - r, 0), ...arc(x - w / 2 + r, PI / 2)];
  prism(b, P, y0, y1, hex, { roofHex: shade(hex, 1.06) }); flat(b, P, y0, under, { up: false }); return P;
}

/** Brick pillar set cornerwise: white foot, shaft in courses, and a head of three courses each set out a little further. */
export function diamondPillar(b, x, z, r, y0, y1, hex, { foot = .5, base = 0xd9d8d1, course = .33 } = {}) {
  const ring = q => [[x, z + q], [x + q, z], [x, z - q], [x - q, z]].reverse(), n = max(1, round((y1 - .5 - y0 - foot) / course)), h = (y1 - .5 - y0 - foot) / n;
  prism(b, ring(r * 1.32), y0 - 1.5, y0 + foot, base);
  for (let i = 0; i < n; i++) prism(b, ring(r), y0 + foot + i * h, y0 + foot + (i + 1) * h, jitter(b, hex, .08), { top: false });
  [1.1, 1.22, 1.36].forEach((k, i) => prism(b, ring(r * k), y1 - .5 + i / 6, y1 - .5 + (i + 1) / 6, jitter(b, hex, .06), { top: false, bottom: true }));
}
