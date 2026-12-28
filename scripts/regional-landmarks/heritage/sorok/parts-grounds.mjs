// Grounds of the hospital island: evergreens pruned into many separate balls, clipped hedges, lawns with a kerb.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';

const { PI, cos, max, round, sin } = Math;
const GREEN = { hex: '#456437', shadeHex: '#2c4326', sunHex: '#688548' };

/** Evergreen pruned into balls on short boughs, rings of them from near the ground to the top. h high, r wide at the foot. */
export function ballTree(k, x, z, y, h, r, { rings = [5, 4, 3], seed = 1, sub = 1 } = {}) {
  const ball = (u, v, w, s, i) => { const [X, Y, Z] = k.w([u, v, w]); addBlob(k.b, { x: X, y: Y, z: Z, rx: s, ry: s * .62, rz: s, ...GREEN, sub, jit: .07, seed: seed * 11 + i }); };
  k.cyl(x, z, y - .4, y + h * .85, h * .035, h * .018, 5, '#5b4838'); let i = 0;
  rings.forEach((n, q) => {
    const t = (q + .5) / (rings.length + .6), R = r * (1 - t * .75), s = r * (.5 - .1 * t), v = y + h * (.12 + .82 * t);
    for (let j = 0; j < n; j++) { const a = seed + q * .7 + j / n * 2 * PI, u = x + R * .72 * sin(a), w = z + R * .72 * cos(a); k.beam([x, v - .35, z], [u, v - .1, w], .08, .08, '#5b4838', { ends: '', under: false }); ball(u, v + .12 * ((j % 2) - .5), w, s, i++); }
  });
  ball(x, y + h - r * .22, z, r * .42, i);
}
/** Clipped hedge from p to q, w wide and h high: a box whose top edge is rounded off. */
export function hedge(k, [x0, z0], [x1, z1], y, w, h, { hex = '#48653a' } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), y), n = max(1, round(L / 1.6)), a = w / 2, e = w * .28;
  for (let i = 0; i < n; i++) {
    const u = L * i / n, v = L * (i + 1) / n, c = f.v(hex, .12), lo = c.map(m => m * .6), hi = c.map(m => m * 1.25);
    for (const s of [1, -1]) { const g = f.at(s > 0 ? 0 : L, 0, s > 0 ? 0 : PI), [p, q] = s > 0 ? [u, v] : [L - v, L - u]; g.poly([[p, -.6, a], [q, -.6, a], [q, h - e, a], [p, h - e, a]], [lo, lo, c, c]); g.poly([[p, h - e, a], [q, h - e, a], [q, h, a - e], [p, h, a - e]], hi); }
    f.poly([[u, h, a - e], [v, h, a - e], [v, h, e - a], [u, h, e - a]], hi);
  }
  for (const s of [1, -1]) f.at(s > 0 ? L : 0, 0, s * PI / 2).poly([[-a, -.6, 0], [a, -.6, 0], [a, h - e, 0], [a - e, h, 0], [e - a, h, 0], [-a, h - e, 0]], f.v(hex, .08));
}
