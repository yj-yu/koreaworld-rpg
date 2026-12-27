// Carved creatures of the guesthouse of Seonsan and the stone animals beside the gate of Seosan. Boards are flat outlines with a few
// raised features, drawn from what the record names (ghost faces, dogs, elephants, lions), not from close photographs.
import { boulder } from '../halls-south/parts-rock.mjs';

const disc = (f, x, y, r, z, c, n = 8) => f.poly(Array.from({ length: n }, (_, i) => [x + r * Math.cos(i * 2 * Math.PI / n), y + r * Math.sin(i * 2 * Math.PI / n), z]), c);
const plate = (f, P, z, t, c) => { // outline as a board of thickness t whose face lies at z; concave outlines come as several convex pieces
  const col = f.v(c, 0.05), lo = col.map(v => v * 0.6); f.poly(P.map(([u, v]) => [u, v, z]), col);
  P.forEach(([u, v], i) => { const [p, q] = P[(i + 1) % P.length]; f.poly([[u, v, z - t], [p, q, z - t], [p, q, z], [u, v, z]], lo); });
};

/** Ghost face on a board that widens upwards: brows, round eyes, broad nose, teeth. x, y: middle of its foot, s: height. */
export function mask(f, x, y, z, s, { hex = '#6d3a2c', brow = '#3b2a22', eye = '#e9dfc4', tooth = '#efe7d2' } = {}) {
  const at = P => P.map(([u, v]) => [x + u * s, y + v * s]);
  plate(f, at([[-0.3, 0], [0.3, 0], [0.62, 0.45], [0.7, 1], [-0.7, 1], [-0.62, 0.45]]), z, 0.12, hex);
  for (const q of [-1, 1]) {
    disc(f, x + q * 0.27 * s, y + 0.64 * s, 0.14 * s, z + 0.02, eye); disc(f, x + q * 0.25 * s, y + 0.63 * s, 0.065 * s, z + 0.028, '#1d1714', 6);
    const b = at([[q * 0.08, 0.76], [q * 0.56, 0.84], [q * 0.6, 0.98], [q * 0.12, 0.86]]); f.poly((q > 0 ? b : b.reverse()).map(([u, v]) => [u, v, z + 0.03]), brow);
  }
  plate(f, at([[-0.15, 0.4], [0.15, 0.4], [0.07, 0.66], [-0.07, 0.66]]), z + 0.09, 0.09, hex);
  f.poly(at([[-0.34, 0.16], [0.34, 0.16], [0.44, 0.34], [-0.44, 0.34]]).map(([u, v]) => [u, v, z + 0.016]), '#2a1512');
  for (const u of [-0.24, -0.08, 0.08, 0.24]) f.poly(at([[u - 0.06, 0.22], [u + 0.06, 0.22], [u + 0.07, 0.34], [u - 0.07, 0.34]]).map(([a, b]) => [a, b, z + 0.024]), tooth);
}

// Side views as convex pieces, looking to the right, in shares of the height.
const BEASTS = {
  elephant: [[[-0.75, 0.32], [0.3, 0.3], [0.42, 0.62], [0.25, 0.95], [-0.45, 0.98], [-0.78, 0.7]], [[0.2, 0.45], [0.62, 0.42], [0.78, 0.7], [0.6, 0.98], [0.25, 0.95]], [[0.62, 0.46], [0.74, 0.08], [0.88, 0.1], [0.8, 0.66]], [[-0.7, 0], [-0.44, 0], [-0.4, 0.36], [-0.72, 0.36]], [[0.02, 0], [0.28, 0], [0.3, 0.36], [0, 0.36]]],
  dog: [[[-0.6, 0.36], [0.3, 0.34], [0.36, 0.7], [-0.55, 0.68]], [[0.2, 0.52], [0.72, 0.6], [0.7, 0.74], [0.46, 0.96], [0.24, 0.9]], [[-0.58, 0], [-0.42, 0], [-0.32, 0.42], [-0.6, 0.42]], [[0.1, 0], [0.26, 0], [0.32, 0.42], [0.06, 0.42]], [[-0.58, 0.6], [-0.5, 0.68], [-0.72, 1], [-0.82, 0.94]]],
};
/** Animal in relief on the wall frame f, x middle, y foot, s height; dir -1 looks to the left. */
export function beast(f, kind, x, y, z, s, { hex = '#7b6a55', dir = 1, eye = '#1d1714' } = {}) {
  BEASTS[kind].forEach((P, i) => { const Q = P.map(([u, v]) => [x + u * s * dir, y + v * s]); plate(f, dir > 0 ? Q : Q.reverse(), z + (i === 1 ? 0.05 : i * 0.004), 0.12, hex); });
  disc(f, x + 0.48 * s * dir, y + 0.76 * s, 0.045 * s, z + 0.058, eye, 6);
  if (kind === 'elephant') { const P = [[0.2, 0.5], [0.42, 0.56], [0.4, 0.88], [0.2, 0.9]].map(([u, v]) => [x + u * s * dir, y + v * s, z + 0.07]); f.poly(dir > 0 ? P : P.reverse(), f.v(hex).map(v => v * 0.75)); }
}

/** Small seated lion of fired clay on a ridge, looking along +z of the frame f; y: top of the ridge. */
export function ridgeLion(f, y, { s = 0.6, hex = '#4b4e50' } = {}) {
  const c = f.v(hex, 0.08); f.beam([0, y + 0.02 * s, -0.24 * s], [0, y + 0.62 * s, 0.1 * s], 0.42 * s, 0.4 * s, c, { ends: 'both' });
  f.box(-0.24 * s, 0.24 * s, y + 0.5 * s, y + 0.98 * s, -0.06 * s, 0.36 * s, c, { skip: '', low: 0.8 }); f.box(-0.13 * s, 0.13 * s, y + 0.54 * s, y + 0.74 * s, 0.36 * s, 0.5 * s, c, { skip: 'n' });
  for (const q of [-1, 1]) { f.box(q * 0.17 * s - 0.07 * s, q * 0.17 * s + 0.07 * s, y - 0.05, y + 0.5 * s, 0.12 * s, 0.28 * s, c, { skip: 'tb' }); f.box(q * 0.2 * s - 0.05 * s, q * 0.2 * s + 0.05 * s, y + 0.98 * s, y + 1.1 * s, 0, 0.1 * s, c); }
}

/** Crouching stone animal on the ground, worn smooth, head towards +x of k.at(x, z, turn). */
export function stoneBeast(k, x, z, turn, y, { s = 1, hex = '#aaa595', seed = 3 } = {}) {
  const f = k.at(x, z, turn);
  f.box(-0.95 * s, 0.95 * s, y - 0.4, y + 0.12 * s, -0.42 * s, 0.42 * s, hex, { amt: 0.1, low: 0.7 });
  boulder(f, -0.15 * s, y + 0.42 * s, 0, 0.8 * s, 0.36 * s, 0.4 * s, hex, seed, { nu: 7, nv: 4 }); boulder(f, 0.62 * s, y + 0.62 * s, 0, 0.32 * s, 0.32 * s, 0.32 * s, hex, seed + 1, { nu: 6, nv: 3 });
  for (const q of [-1, 1]) f.box(0.3 * s, 0.86 * s, y + 0.1 * s, y + 0.32 * s, q * 0.3 * s - 0.1 * s, q * 0.3 * s + 0.1 * s, hex, { low: 0.7 });
}
