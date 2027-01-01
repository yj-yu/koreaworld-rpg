// Pieces that several shapes of this theme are made of, on top of sculpt() of public/nature/kit.js and the forms of the village.
import { tint } from '../../nature/kit.js';
import { LAYER, face } from '../village/forms.js';

export { LAYER, face };
export const STEEL = [.62, .64, .65];
export const CONCRETE = [.64, .63, .6];
export const DARK = [.16, .16, .17];
export const FILM = [.8, .83, .82];
export const PLASTIC = [.24, .42, .6];
export const LEAF = [.27, .44, .2];

/** Half round section of a tunnel, foot left to foot right: shares of width and height */
export const ARCH = [[-.5, 0], [-.49, .42], [-.41, .72], [-.24, .93], [0, 1], [.24, .93], [.41, .72], [.49, .42], [.5, 0]];

/** A strip through section points [x, y] from z0 to z1, seen from outside; both: from inside as well */
export function skin(S, P, z0, z1, col, both = null) {
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1];
    const [bx, by] = P[i];
    S.quad([ax, ay, z1], [bx, by, z1], [bx, by, z0], [ax, ay, z0], col);
    if (both) S.quad([bx, by, z1], [ax, ay, z1], [ax, ay, z0], [bx, by, z0], both);
  }
}

/** Upright end wall over the same points: way 1 looks to the front, -1 to the back */
export const endWall = (S, P, z, way, col) => face(S, P.map(([x, y]) => [x, y, z]), col, [0, 0, way]);

/** Flat field on a face that looks to the front (way 1) or the back (-1) */
export const pane = (S, x, y, z, w, h, col, way = 1) => face(S, [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], col, [0, 0, way]);

/** The same on a face that looks along x */
export const sidePane = (S, x, y, z, l, h, col, way) => face(S, [[x, y, z - l / 2], [x, y, z + l / 2], [x, y + h, z + l / 2], [x, y + h, z - l / 2]], col, [way, 0, 0]);

/** Footing under a thing on uneven ground: w by d, its top `up` over the highest ground */
export const footing = (S, x, z, w, d, drop, up = .1, col = CONCRETE) => S.box(x, -drop, z, w, drop + up, d, col);

/** Upright tank with a low cone for a lid */
export function drum(S, x, z, r, y, h, lid, sides, col) {
  S.bar([x, y, z], [x, y + h, z], r, r, sides, col);
  S.bar([x, y + h, z], [x, y + h + lid, z], r, r * .12, sides, tint(col, .93), 1);
}

/** Lying tank along x on two saddles */
export function lyingTank(far, near, x, z, r, l, y, drop, col) {
  far.bar([x - l / 2, y + r, z], [x + l / 2, y + r, z], r, r, 10, col, 2);
  for (const e of [-1, 1]) far.box(x + e * l * .3, -drop, z, .16, drop + y + r * .4, r * 1.5, CONCRETE);
  near.bar([x, y + 2 * r - .04, z], [x, y + 2 * r + .16, z], .16, .16, 7, tint(col, .7), 1);
}

/** Stack of picking crates, n high, seen as one body from afar and with their rims close by */
export function crateStack(far, near, x, z, n, col) {
  const h = .3;
  far.box(x, .04, z, .56, n * h, .38, col, { bottom: true });
  for (let i = 1; i <= n; i++) near.box(x, i * h - .02, z, .6, .05, .42, tint(col, .78), { bottom: true });
}
