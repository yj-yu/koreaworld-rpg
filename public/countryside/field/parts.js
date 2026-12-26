// Pieces that several shapes of this theme are made of, drawn through the current frame of a sculpt().
const { PI, cos, sin } = Math;

export const CONCRETE = [.62, .61, .57];
export const STEEL = [.55, .57, .58];
export const DARK = [.13, .13, .14];
export const RUBBER = [.1, .1, .11];
export const WOOD = [.45, .35, .25];
export const STRAW = [.76, .66, .42];
export const LEAF = [.3, .43, .17];
export const GLASS = [.2, .27, .31];

/**
 * Flat panel on a wall. It lies 4 cm or more before the wall: far in the south a coordinate in metres is stored in steps of 3 cm.
 * side: 0 front, 1 right, 2 back, 3 left; out: distance from the middle; u: along the wall, to the right for who looks at it
 */
export function panel(S, side, out, u, y, w, h, col) {
  const c = cos(side * PI / 2);
  const s = sin(side * PI / 2);
  const p = (a, b) => [a * c + out * s, b, -a * s + out * c];
  S.quad(p(u - w / 2, y), p(u + w / 2, y), p(u + w / 2, y + h), p(u - w / 2, y + h), col);
}

/** Gable roof over w by l metres, ridge along z, eaves at y. Closed below, so it can be looked at from the ground */
export function gable(S, x, y, z, w, l, rise, over, col, under = col) {
  const e = w / 2 + over;
  const f = l / 2 + over;
  const low = y - rise * over / (w / 2);
  const t = .07;
  for (const [h, c] of [[t, col], [0, under]]) {
    const a = [x + e, low + h, z + f];
    const b = [x + e, low + h, z - f];
    const c1 = [x - e, low + h, z + f];
    const d = [x - e, low + h, z - f];
    const r1 = [x, y + rise + h, z + f];
    const r2 = [x, y + rise + h, z - f];
    if (h) S.quad(a, b, r2, r1, c).quad(d, c1, r1, r2, c);
    else S.quad(b, a, r1, r2, c).quad(c1, d, r2, r1, c);
  }
}

/** The two triangles of wall under a gable roof */
export function gableEnds(S, x, y, z, w, l, rise, col) {
  S.tri([x - w / 2, y, z + l / 2], [x + w / 2, y, z + l / 2], [x, y + rise, z + l / 2], col);
  S.tri([x + w / 2, y, z - l / 2], [x - w / 2, y, z - l / 2], [x, y + rise, z - l / 2], col);
}

/** Four sided roof with a flat underside */
export function hip(S, y, w, d, rise, col, under = col) {
  const a = w / 2;
  const b = d / 2;
  const f = [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]];
  for (let i = 0; i < 4; i++) S.tri(f[i], f[(i + 1) % 4], [0, y + rise, 0], col);
  S.quad(f[3], f[2], f[1], f[0], under);
}

/** Wheel with its axle along x */
export function wheel(S, x, y, z, r, w, sides = 10, col = RUBBER, hub = null) {
  S.bar([x - w / 2, y, z], [x + w / 2, y, z], r, r, sides, col, 2);
  if (hub) for (const e of [-1, 1]) S.bar([x, y, z], [x + e * (w / 2 + .015), y, z], r * .5, r * .5, 6, hub, 1);
}

/** Hand wheel lying flat: a rim of six bars and three spokes */
export function handWheel(S, x, y, z, r, col) {
  for (let k = 0; k < 6; k++) {
    const p = q => [x + r * cos(q * PI / 3), y, z + r * sin(q * PI / 3)];
    S.bar(p(k), p(k + 1), .018, .018, 3, col);
    if (k % 2) S.bar([x, y, z], p(k), .012, .012, 3, col);
  }
}

/** Thin cloth or tape between two points, seen from both sides. h: its height */
export function ribbon(S, a, b, h, col, back = col) {
  const up = p => [p[0], p[1] + h, p[2]];
  S.quad(a, b, up(b), up(a), col).quad(b, a, up(a), up(b), back);
}

/** Bank of earth along x with sloping sides. nodes: [{ t, y }] */
export function ridge(S, nodes, z, foot, top, h, col) {
  for (let i = 1; i < nodes.length; i++) {
    const { t: a, y: p } = nodes[i - 1];
    const { t: b, y: q } = nodes[i];
    S.quad([a, p - .15, z + foot], [b, q - .15, z + foot], [b, q + h, z + top], [a, p + h, z + top], col);
    S.quad([b, q - .15, z - foot], [a, p - .15, z - foot], [a, p + h, z - top], [b, q + h, z - top], col);
    S.quad([a, p + h, z + top], [b, q + h, z + top], [b, q + h, z - top], [a, p + h, z - top], col);
  }
  const ends = [[nodes[0], -1], [nodes.at(-1), 1]];
  for (const [{ t, y }, way] of ends) {
    S.quad([t, y - .15, z + way * foot], [t, y - .15, z - way * foot], [t, y + h, z - way * top], [t, y + h, z + way * top], col);
  }
}
