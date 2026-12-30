// Whether a place of a mapped ground is free in the game: buildings, roads and rails of the national tiles (scripts/lib/korea-cells.mjs)
import { cellOf, inPoly, railOf, segD } from '../korea-cells.mjs';

const CELL = 500;

function* cells(x, z, r, of) {
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) {
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) yield of(i, j);
  }
}

/** A building of the game covers the place, or stands within gap metres of it */
export function onBuilding(x, z, gap = 0) {
  for (const c of cells(x, z, 60, cellOf)) {
    for (const B of c.b) {
      if (inPoly(x, z, B)) return true;
      if (gap) for (let i = 0, j = B.length - 2; i < B.length; j = i, i += 2) if (segD(x, z, B[j], B[j + 1], B[i], B[i + 1]) < gap) return true;
    }
  }
  return false;
}

/**
 * The place lies within gap metres of the edge of a road. upTo: the last class that counts, 9 with footpaths, 6 without them.
 * Bridges above the ground do not count.
 */
export function onRoad(x, z, gap = 0, upTo = 6) {
  for (const c of cells(x, z, 40, cellOf)) {
    for (const [half, P, kind, bridge] of c.r) {
      if (bridge || kind > upTo) continue;
      for (let i = 0; i + 3 < P.length; i += 2) if (segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) < half + gap) return true;
    }
  }
  return false;
}

export function onRail(x, z, gap = 2.5) {
  for (const lines of cells(x, z, 20, railOf)) for (const [ax, az, bx, bz] of lines) if (segD(x, z, ax, az, bx, bz) < gap) return true;
  return false;
}

/** Nothing of the game stands or runs here */
export const isFree = (x, z, gap = .5, upTo = 6) => !onBuilding(x, z, gap) && !onRoad(x, z, gap, upTo) && !onRail(x, z, 2.5 + gap);

/** Places every step metres over a rectangle { long, wide } and on its edges, in its own metres */
export function* gridOver({ long, wide }, step = 5) {
  const [n, m] = [Math.max(1, Math.ceil(long / step)), Math.max(1, Math.ceil(wide / step))];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) yield [(i / n - .5) * long, (j / m - .5) * wide];
}
