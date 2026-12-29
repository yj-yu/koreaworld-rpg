// Find a plausible crossing and clear space for both full flights.
// Nothing from a failed candidate is written to the runtime survey.
import { axis, RUN, shortRow, tile } from '../../../public/structs/overpasses/axis.js';
import { segD } from '../korea-cells.mjs';

export function nearest(x, z, length, width, lines) {
  let best = null;
  for (const line of lines) {
    if (!line.walkable || line.c > 3 || line.half < 3 || line.half * 2 + 5 > length) continue;
    const { ax, az, bx, bz } = line, n = Math.hypot(bx - ax, bz - az);
    if (n < 6) continue;
    const u = (bx - ax) / n, v = (bz - az) / n;
    const s = Math.max(0, Math.min(n, (x - ax) * u + (z - az) * v));
    const a = ax + u * s, b = az + v * s, d = Math.hypot(x - a, z - b);
    if (d > Math.min(22, length / 2) || d >= (best?.d ?? Infinity)) continue;
    best = { row: shortRow(a, b, u, v, length, width), d };
  }
  return best?.row;
}

export function roadClear(row, lines) {
  const { a, b, ux, uz, half, w, at } = axis(row);
  for (const { ax, az, bx, bz, half: road, c, bridge, walkable } of lines) {
    const distance = (x, z) => segD(x, z, ax, az, bx, bz) - road;
    if (distance(a, b) <= half + 3) {
      if (bridge || c === 0 || !walkable) return false;
      if (Math.abs((bx - ax) * ux + (bz - az) * uz) > .4 * Math.hypot(bx - ax, bz - az)) return false;
    }
    for (const side of [-1, 1]) for (let s = -1; s <= RUN + 2; s += 1) {
      if (distance(...at(side * (half + s))) < w / 2 + .8) return false;
    }
  }
  return true;
}

// Reject overhangs into adjacent worker cells. Check the actual quantized
// line and a clear strip around both sides, not just the reported point.
export function sameCell(row, dry) {
  const { half, w, at } = axis(row);
  for (const side of [-1, 1]) for (let s = 0; s <= Math.ceil(half + RUN + 2); s += 1) {
    for (const edge of [-1, 0, 1]) {
      const [x, z] = at(s * side, (w / 2 + 1) * edge);
      if (tile(x) !== row[0] || tile(z) !== row[1] || !dry(x, z)) return false;
    }
  }
  return true;
}
