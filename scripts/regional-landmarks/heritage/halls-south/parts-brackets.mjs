// Bracket sets under the eaves: rising tongues, cross arms with bearing blocks, dragon heads, lotus buds.
// Everything is drawn in the frame f of one side: local x along the wall, +z outwards, d the wall plane.
import { C } from './parts-site.mjs';

/** Rectangular sections [z, y centre, width, height] joined along z. open leaves the top off (never seen from below). */
export function loft(f, x, S, c, { open = false, cap = true, lean = 0 } = {}) {
  const col = Array.isArray(c) ? c : f.v(c, 0.07), lo = col.map(v => v * 0.62);
  const P = S.map(([z, y, w, h], i) => { const X = x + lean * i; return [[X - w / 2, y - h / 2, z], [X + w / 2, y - h / 2, z], [X + w / 2, y + h / 2, z], [X - w / 2, y + h / 2, z]]; });
  // One normal a side, so that neighbouring sections share their corners in the file.
  const N = [[1, 0, 0], [-1, 0, 0], [0, -1, 0]].map(n => [n, n, n, n]);
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1];
    f.poly([b[1], a[1], a[2], b[2]], [lo, lo, col, col], 0, N[0]); f.poly([a[0], b[0], b[3], a[3]], [lo, lo, col, col], 0, N[1]);
    f.poly([a[0], a[1], b[1], b[0]], lo, 0, N[2]); if (!open) f.poly([b[3], b[2], a[2], a[3]], col);
  }
  if (cap) f.poly(P.at(-1), col);
}

/** Tongue that leaves the wall level and curls up at its tip. */
export const tongue = (f, x, y, z, L, up, { w = 0.12, h = 0.18, c, n = 2, lean = 0 }) =>
  loft(f, x, Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [z + L * t, y - 0.05 * Math.sin(t * Math.PI) + up * t ** 2.4, w * (1 - 0.35 * t), h * (1 - 0.72 * t * t)]; }), c, { open: true, lean });

/** Cross arm with three bearing blocks ('front': only their faces, false: none). */
export function arm(f, x, y, z, half, c, block, { h = 0.15, t = 0.1, blocks = true } = {}) {
  const col = f.v(c, 0.07), lo = col.map(v => v * 0.6);
  f.poly([[x - half, y + h * 0.45, z + t / 2], [x - half * 0.72, y, z + t / 2], [x + half * 0.72, y, z + t / 2], [x + half, y + h * 0.45, z + t / 2], [x + half, y + h, z + t / 2], [x - half, y + h, z + t / 2]], col);
  f.poly([[x - half * 0.72, y, z - t / 2], [x + half * 0.72, y, z - t / 2], [x + half * 0.72, y, z + t / 2], [x - half * 0.72, y, z + t / 2]], lo);
  for (const s of [1, -1]) { const e = [[x + s * half, y + h * 0.45, z + t / 2], [x + s * half, y + h * 0.45, z - t / 2], [x + s * half, y + h, z - t / 2], [x + s * half, y + h, z + t / 2]]; f.poly(s > 0 ? e : e.reverse(), lo); }
  if (blocks) for (const u of [-0.82, 0, 0.82]) f.box(x + u * half - 0.075, x + u * half + 0.075, y + h, y + h + 0.1, z - 0.02, z + t / 2 + 0.03, block, { skip: blocks === 'front' ? 'ntbew' : 'ntb', low: 0.6 });
}

/** One multi-tier set. colors: { tongue: [per tier], arm: [per tier], block }. up is how far the tips curl. */
export function bracketSet(f, x, d, y, H, { tiers = 3, colors, up = 0.2, step = 0.3, blocks = true, wide = 0.42, seat = C.timber, bud = false, lean = 0, n = 2 } = {}) {
  const h = H / tiers, pick = (a, i) => a[i % a.length];
  f.box(x - 0.21, x + 0.21, y, y + 0.18, d - 0.02, d + 0.22, seat, { skip: 'nt', low: 0.6 });
  for (let i = 0; i < tiers; i++) {
    const Y = y + 0.14 + h * i, z = d + 0.1 + step * i;
    arm(f, x, Y, z, wide + 0.09 * (tiers - 1 - i), pick(colors.arm, i), colors.block, { blocks });
    tongue(f, x, Y + 0.09, d, step * (i + 1) + 0.42, up, { c: pick(colors.tongue, i), n, lean });
    if (bud) loft(f, x, [[z + step + 0.02, Y + 0.17, 0.05, 0.05], [z + step + 0.09, Y + 0.24, 0.14, 0.13], [z + step + 0.2, Y + 0.31, 0.03, 0.03]], '#c26a5c', { cap: false });
  }
}

/** Dragon head carried by a beam end: neck, brow, open jaws, horns, mane. */
export function dragon(f, x, y, z, s = 1, c = C.timber, { mouth = '#6b2c22', eye = '#2a221c' } = {}) {
  const S = a => a.map(([dz, dy, w, h]) => [z + dz * s, y + dy * s, w * s, h * s]);
  loft(f, x, S([[-0.1, 0, 0.3, 0.36], [0.3, 0.06, 0.32, 0.4], [0.52, 0.2, 0.36, 0.34], [0.8, 0.2, 0.26, 0.2], [1.02, 0.26, 0.22, 0.16]]), c);
  loft(f, x, S([[0.42, -0.06, 0.24, 0.16], [0.7, -0.09, 0.2, 0.1], [0.93, -0.02, 0.14, 0.07]]), c);
  loft(f, x, S([[0.5, 0.03, 0.16, 0.05], [0.84, 0.05, 0.1, 0.04]]), mouth);
  for (const q of [1, -1]) {
    const h = f.at(x + q * 0.14 * s, z + 0.45 * s, 0, y), o = { w: 0.07 * s, h: 0.09 * s, c, n: 2 };
    h.box(-0.035 * s, 0.035 * s, 0.22 * s, 0.3 * s, 0.03 * s, 0.13 * s, eye, { skip: 'nb' });
    tongue(h.at(0, 0, q * 2.5), 0, 0.33 * s, 0, 0.55 * s, 0.3 * s, o);
    tongue(h.at(0.02 * q * s, 0, q * 1.9), 0, 0.08 * s, 0, 0.36 * s, 0.16 * s, o);
  }
}

/** Sets along one side: a set on every column, `between` more in each bay. every(i, main) may return a changed option. */
export function bracketRow(F, y, H, opt, { between = () => 1, every = () => ({}), ends = true } = {}) {
  const { f, d, P } = F;
  P.forEach((x, i) => {
    if (ends || (i && i < P.length - 1)) bracketSet(f, x, d, y, H, { ...opt, ...every(i, true) });
    if (i === P.length - 1) return;
    const n = between(P[i + 1] - x);
    for (let j = 1; j <= n; j++) bracketSet(f, x + (P[i + 1] - x) * j / (n + 1), d, y, H, { ...opt, ...every(i, false) });
  });
}
/** Diagonal tongues at the four corners X, Z of a hall, a fan of three at the front. */
export function cornerTongues(k, X, Z, y, H, { tiers = 3, colors, up = 0.24 }) {
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
    const f = k.at(sx * X, sz * Z, Math.atan2(sx, sz));
    for (let i = 0; i < tiers; i++) for (const lean of sz > 0 ? [0, 0.05, -0.05] : [0]) tongue(f, lean * 3, y + 0.23 + H / tiers * i, 0, (0.3 * (i + 1) + 0.42) * (lean ? 1.15 : 1.42), up * (lean ? 1 : 1.3), { w: 0.14, h: 0.2, c: colors.tongue[i % colors.tongue.length], lean });
  }
}
