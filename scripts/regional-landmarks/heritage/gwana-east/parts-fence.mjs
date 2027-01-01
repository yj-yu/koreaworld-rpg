// Low fences round the halls: iron lattice in the pattern of old window bars, brick piers, plain upright bars.
import { quad } from './parts-site.mjs';

// One lattice field in shares of its width and height: a frame inside the frame, tied to the rails by short bars.
const FIELD = [[0.18, 0.24, 0.82, 0.24], [0.18, 0.76, 0.82, 0.76], [0.18, 0.24, 0.18, 0.76], [0.82, 0.24, 0.82, 0.76], [0.5, 0, 0.5, 0.24], [0.5, 0.76, 0.5, 1], [0, 0.5, 0.18, 0.5], [0.82, 0.5, 1, 0.5], [0.38, 0.24, 0.38, 0.76], [0.62, 0.24, 0.62, 0.76]];
const both = (f, a, b, c, d, hex) => { quad(f, a, b, c, d, 0.012, hex); f.poly([[b, c, -0.012], [a, c, -0.012], [a, d, -0.012], [b, d, -0.012]], hex); };

/** Along [x, z] corners on the level y. kind: 'lattice' or 'bars', field: width of a field, gap: distance of the bars, post: every how many fields a post stands. */
export function fence(k, line, y, { h = 0.45, foot = 0.08, hex = '#2f2c2a', field = 0.8, bar = 0.028, kind = 'lattice', gap = 0.13, post = 2, postHex = hex } = {}) {
  line.slice(1).forEach(([x1, z1], j) => {
    const [x0, z0] = line[j], L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), y), n = Math.max(1, Math.round(L / field)), w = L / n, H = h - foot, c = f.v(hex, 0.05), t = bar / 2;
    for (const v of [foot, h]) f.beam([0, v, 0], [L, v, 0], 0.045, 0.045, c, { ends: '' });
    for (let i = 0; i <= n; i++) if (i % post === 0 || i === n) f.box(w * i - 0.03, w * i + 0.03, -0.2, h + 0.05, -0.03, 0.03, postHex); else both(f, w * i - t, w * i + t, foot, h, c);
    for (let i = 0; i < n; i++) {
      if (kind === 'bars') { for (let m = 1, q = Math.round(w / gap); m < q; m++) both(f, w * (i + m / q) - t, w * (i + m / q) + t, foot, h, c); continue; }
      for (const [a, b, p, q] of FIELD) { const X0 = w * (i + a), X1 = w * (i + p), Y0 = foot + H * b, Y1 = foot + H * q; both(f, X0 - (a === p ? t : 0), X1 + (a === p ? t : 0), Y0 - (b === q ? t : 0), Y1 + (b === q ? t : 0), c); }
    }
  });
}

/** Square pier with a flat cap. */
export function pier(k, x, z, y, { w = 0.4, h = 1.2, hex = '#94503c', cap = '#c9c3b6', out = 0.05, courses = 0 } = {}) {
  const r = w / 2; k.box(x - r, x + r, y - 0.6, y + h, z - r, z + r, hex, { skip: 'tb', low: 0.8 });
  if (cap) k.box(x - r - out, x + r + out, y + h, y + h + 0.1, z - r - out, z + r + out, cap, { skip: '' });
  for (let i = 1; i < courses; i++) for (const t of [0, 1, 2, 3]) quad(k.at(x, z, t * Math.PI / 2), -r, r, y + h * i / courses - 0.008, y + h * i / courses + 0.008, r + 0.003, '#b9a493');
}
