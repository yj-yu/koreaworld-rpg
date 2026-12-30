// Colours and small helpers that the shapes of the waterworks share. Colours are ESTIMATED from the usual look of the materials.
import { hash, tint } from '../nature/kit.js';

export const CONC = [.68, .665, .62];
export const DARK = [.5, .49, .455];
export const WET = [.4, .395, .37];
export const PALE = [.77, .76, .72];
export const ROCK = [[.49, .475, .45], [.53, .515, .485], [.455, .44, .415], [.51, .48, .44], [.56, .545, .52]];
export const ROAD = [.36, .36, .365];
export const RAIL = [.72, .74, .74];
export const STEEL = [.42, .47, .49];
export const GATE = { tainter: [.3, .43, .5], lift: [.36, .47, .52], flap: [.44, .5, .52], sector: [.33, .45, .53], radial: [.52, .56, .57] };
export const ROOF = [.42, .47, .45];
export const GLASS = [.16, .2, .23];
export const LAMP = [1, .9, .7];

export const stone = (seed, i, j) => tint(ROCK[Math.floor(hash(seed, i, j) * ROCK.length)], .9 + .2 * hash(j, seed, i));
/** Concrete poured in blocks: every block has dried a little differently */
export const pour = (i, j) => tint(CONC, .93 + .12 * hash(i, j, 17));
export const seedOf = id => [...id].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 7);

/** A four sided face that is seen from the side of (nx, ny, nz), whichever way round its corners come */
export function face(S, q, n, col, more = col) {
  const [a, b, c] = q;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const out = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
  const [p, r, t, w] = out >= 0 ? q : [q[0], q[3], q[2], q[1]];
  S.tri(p, r, t, col);
  S.tri(p, t, w, more);
  return S;
}
