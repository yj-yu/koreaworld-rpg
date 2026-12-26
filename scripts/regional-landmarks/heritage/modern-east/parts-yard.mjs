// Yards: clipped conifers, cloud pruned pines, round shrubs, planters, paving slabs and jars. Heights y are model heights of the ground.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { lathe } from '../../../lib/modern-kit.mjs';
const { cos, sin, max, round } = Math;
const GREEN = { hex: '#4f6440', shadeHex: '#35472e', sunHex: '#6f8353' };
export function arborvitae(k, x, z, h, { seed = 1, y = 0, r = h * .17, clear = h * .3, tone = GREEN } = {}) {
  k.cyl(x, z, y - .3, y + h * .7, .15, .08, 5, '#6d5746');
  for (let i = 0; i < 4; i++) { const t = i / 3, g = (1 - t * .55) * r * 1.25; addBlob(k.b, { x: x + sin(seed * 3 + i * 2) * r * .3, z: z + cos(seed * 5 + i * 2.4) * r * .3, y: y + clear + (h - clear) * (.16 + t * .7), rx: g, rz: g, ry: (h - clear) * .24, ...tone, sub: 1, jit: .22, seed: seed * 7 + i }); }
}
/** Garden pine pruned into separate cushions. */
export function cloudPine(k, x, z, h, { seed = 1, y = 0 } = {}) {
  let p = [x, y - .2, z]; const n = 5;
  for (let i = 1; i <= n; i++) {
    const a = seed * 2 + i * 2.4, q = [x + sin(a) * h * .1, y + h * .82 * i / n, z + cos(a) * h * .1]; k.beam(p, q, .2 - i * .022, .2 - i * .022, '#6e513e', { ends: '' }); p = q;
    if (i < 2) continue; const s = h * (.3 - i * .022), c = [q[0] + sin(a) * h * .2 * (i < n), q[2] + cos(a) * h * .2 * (i < n)];
    if (i < n) k.beam(q, [c[0], q[1] + .1, c[1]], .07, .07, '#6e513e', { ends: '' });
    addBlob(k.b, { x: c[0], z: c[1], y: q[1] + .2, rx: s, rz: s, ry: s * .48, ...GREEN, sub: 1, jit: .12, seed: seed + i });
  }
}
export const shrub = (k, x, z, r, { y = 0, h = r * .8, hex = '#5f7a3d', seed = 1, sub = 1 } = {}) => addBlob(k.b, { x, z, y: y + h * .7, rx: r, rz: r, ry: h, hex, sub, jit: .1, seed });
/** Low kerbed bed, soil on top. */
export function planter(k, x0, x1, z0, z1, h, { hex = '#bdb6a8', soil = '#6b5842', t = .14, deep = 1.5 } = {}) {
  for (const [a, b, c, d] of [[x0, x1, z1 - t, z1], [x0, x1, z0, z0 + t], [x0, x0 + t, z0 + t, z1 - t], [x1 - t, x1, z0 + t, z1 - t]]) k.box(a, b, -deep, h, c, d, hex);
  k.poly([[x0 + t, h - .06, z1 - t], [x1 - t, h - .06, z1 - t], [x1 - t, h - .06, z0 + t], [x0 + t, h - .06, z0 + t]], soil);
}
/** Slabs over a rectangle, laid on a body that reaches below the ground. */
export function paving(k, x0, x1, z0, z1, y, { step = 1.2, hex = '#aaa397', amt = .07, gap = .015, deep = 1.5, joint = '#7d776c' } = {}) {
  k.box(x0, x1, -deep, y - .012, z0, z1, joint);
  const n = max(1, round((x1 - x0) / step)), m = max(1, round((z1 - z0) / step)), W = (x1 - x0) / n, D = (z1 - z0) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + W * i + gap, b = x0 + W * (i + 1) - gap, c = z0 + D * j + gap, d = z0 + D * (j + 1) - gap; k.poly([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], k.v(hex, amt)); }
}
/** Large earthenware jar of a brewery. */
export const jar = (k, x, z, s, y = 0) => { const [X, Y, Z] = k.w([x, y, z]); lathe(k.b, X, Z, [[.24, 0], [.42, .4], [.44, .62], [.3, .92], [.35, .95], [.34, 1], [.02, 1.06]].map(([r, h]) => [r * s, Y + h * s]), '#543627', { sides: 9 }); };
