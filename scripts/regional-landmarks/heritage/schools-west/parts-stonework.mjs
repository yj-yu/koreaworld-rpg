// Dressed stone on brick fronts: arches of long voussoirs, block faces, coloured glass and creeper on old walls.
import { GLOW, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { archOpening } from '../../../lib/brick-heritage-kit.mjs';

const { PI, cos, max, min, round, sin } = Math;

/**
 * Round arch of radius r over a door or window of the same width: opening from y0, springing at ys, n voussoirs that reach
 * `long` outwards but never past `limit` metres from the centre line, so that a row of arches meets on its piers.
 */
export function stoneArch(b, f, u, y0, ys, r, { hex, wall, long = .8, limit = r + long, n = 9, out = .1, depth = .5, pane = 0x20272b, frame = 0x9ba0a2, jamb = limit - r, leaves = 2 } = {}) {
  archOpening(b, f, u, y0, r * 2, ys + r - y0, { seg: 10, wall, trim: wall, band: 0, sill: false, key: false, lit: false, pane, depth, vert: leaves - 1, horiz: 1, sash: frame });
  bar(b, f, u - r, u + r, ys - .1, ys + .1, -depth, -depth + .1, frame);
  const P = (a, q, d) => f(u + max(-limit, min(limit, cos(a) * q)), ys + sin(a) * q, d);
  for (let i = 0; i < n; i++) {
    const a = PI * i / n, c = PI * (i + 1) / n, q = r + long * (i % 2 ? .86 : 1), tone = jitter(b, hex, .07), g = .012;
    b.pushQuad(0, P(a + g, r, out), P(a + g, q, out), P(c - g, q, out), P(c - g, r, out), tone);
    b.pushQuad(0, P(a, q, out), P(a, q, 0), P(c, q, 0), P(c, q, out), shade(hex, .8)); b.pushQuad(0, P(a, r, -.1), P(a, r, out), P(c, r, out), P(c, r, -.1), shade(hex, .7));
  }
  if (jamb > .05) for (const s of [-1, 1]) blocks(b, f, min(u + s * r, u + s * (r + jamb)), max(u + s * r, u + s * (r + jamb)), y0, ys, { hex, out, row: .62, len: jamb });
}

// Squared blocks with open joints, `out` before the wall, with a face at both ends.
export function blocks(b, f, u0, u1, y0, y1, { hex, out = .06, row = .5, len = 1, amount = .09, bed = shade(hex, .62) }) {
  const rows = max(1, round((y1 - y0) / row)), h = (y1 - y0) / rows, n = max(1, round((u1 - u0) / len)), w = (u1 - u0) / n;
  bar(b, f, u0, u1, y0, y1, 0, out - .015, bed);
  for (let j = 0; j < rows; j++) for (let i = n > 1 && j % 2 ? -.5 : 0; i < n; i++)
    panel(b, f, max(u0, u0 + i * w) + .012, min(u1, u0 + (i + 1) * w) - .012, y0 + j * h + .012, y0 + (j + 1) * h - .012, out, jitter(b, hex, amount));
}

// Leaded lights of many colours, lit from inside at night.
export function stained(b, f, u0, u1, y0, y1, d, cols, rows, tones = [0x3f6fa8, 0xd8c25a, 0x4f9a86, 0xc7d6d2, 0xb4553f, 0x7fae5a]) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) panel(b, f, u0 + w * i + .015, u0 + w * (i + 1) - .015, y0 + h * j + .015, y0 + h * (j + 1) - .015, d, tones[(b.rng() * tones.length) | 0], GLOW);
}

/**
 * Creeper over a wall: one crumpled sheet of leaves with a ragged lower edge. cover(u) 0..1 is how far down it hangs from y1,
 * holes [[u0, u1, y0, y1]] stay free of leaves, w and h are the size of a fold.
 */
export function creeper(b, f, u0, u1, y0, y1, { cover = () => 1, holes = [], tones = [0x47642d, 0x557335, 0x3f5a2a, 0x5f7c3b], w = .75, h = .7, d = .06, bulge = .22 } = {}) {
  const n = round((u1 - u0) / w), m = round((y1 - y0) / h), W = (u1 - u0) / n, H = (y1 - y0) / m, r = s => (b.rng() - .5) * s;
  const V = Array.from({ length: (n + 1) * (m + 1) }, (_, q) => {
    const i = q % (n + 1), j = (q - i) / (n + 1), edge = i === 0 || i === n;
    return f(u0 + W * (i + (edge ? 0 : r(.75))), y1 - H * (j + (j ? r(.75) : 0)), d + b.rng() * bulge);
  });
  for (let i = 0; i < n; i++) {
    const reach = cover(u0 + W * (i + .5)) + r(.22);
    for (let j = 0; j < m; j++) {
      const u = u0 + W * (i + .5), y = y1 - H * (j + .5); if ((j + .5) / m > reach || holes.some(o => u > o[0] && u < o[1] && y > o[2] && y < o[3])) continue;
      const q = j * (n + 1) + i, [a, c, e, g] = [V[q + n + 1], V[q + n + 2], V[q + 1], V[q]], tone = tones[(Math.abs(sin(i * .9 + j * .6) * 2 + b.rng() * 2) | 0) % tones.length];
      const T = b.rng() < .5 ? [[a, c, e], [a, e, g]] : [[a, c, g], [c, e, g]];
      for (const t of T) b.pushTri(0, ...t, jitter(b, tone, .1));
    }
  }
}
