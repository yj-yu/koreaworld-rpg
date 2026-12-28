// Colours (sRGB, 0 to 1) and small helpers that the pieces of the beaches share.
import { UNWORN as SOFT, hash } from '../../nature/kit.js';

export { SOFT }; // mark(0, SOFT): cloth, foam, sand and plants do not rust like the paint of street furniture

export const RED = [.8, .12, .1];
export const YELLOW = [.95, .75, .12];
export const GREEN = [.12, .55, .3];
export const ORANGE = [.95, .42, .08];
export const WHITE = [.94, .94, .92];
export const BLUE = [.12, .36, .62];
export const STEEL = [.68, .7, .71];
export const DARK = [.14, .15, .17];
export const WOOD = [.6, .47, .33];
export const GREY_WOOD = [.56, .53, .48];
export const BAMBOO = [.66, .58, .38];
export const CONCRETE = [.66, .65, .61];
export const TARP = [.2, .36, .52];
export const FLAGS = { green: GREEN, yellow: YELLOW, red: RED };

export const oneOf = (list, seed, q) => list[Math.floor(hash(seed, q, 11) * list.length)];

/** Ring lying flat (or standing, facing +z) with a cross section of three sides */
export function ring(S, x, y, z, r, thick, col, other = col, { sides = 8, up = false } = {}) {
  const at = i => {
    const a = i / sides * 2 * Math.PI;
    return up ? [x + Math.cos(a) * r, y + Math.sin(a) * r, z] : [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
  };
  for (let i = 0; i < sides; i++) S.bar(at(i), at(i + 1), thick, thick, 3, i % 2 ? col : other);
  return S;
}

/** Cloth on a pole that stands at x, z: it blows along +x, more at its free end */
export function cloth(S, x, y, z, long, high, col, { tail = 1 } = {}) {
  S.mark(0, SOFT, p => Math.max(0, (p[0] - x) / long) ** 1.4);
  const n = 3;
  for (let i = 0; i < n; i++) {
    const [a, c] = [i / n, (i + 1) / n];
    const h = k => high / 2 * (1 - (1 - tail) * k);
    const q = [[x + a * long, y - h(a), z], [x + c * long, y - h(c), z], [x + c * long, y + h(c), z], [x + a * long, y + h(a), z]];
    S.quad(...q, col).quad(q[1], q[0], q[3], q[2], col);
  }
  return S.mark();
}
