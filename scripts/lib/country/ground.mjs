// What stands on the ground at a place, for the bakes of the countryside: distance to the next road edge and building.
import { cellOf, inPoly, segD } from '../korea-cells.mjs';

const OVERHANG = 160; // metres a road goes on beyond the chunk that lists it

function* cellsRound(x, z, r) {
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) {
    for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) yield cellOf(tx, tz);
  }
}

/** Road pieces within r metres: { ax, az, bx, bz, half, c, d } with d the distance to the edge of the road */
export function* roadsRound(x, z, r) {
  for (const cell of cellsRound(x, z, r + OVERHANG)) {
    for (const [half, P, c, bridge] of cell.r) {
      for (let i = 0; i + 3 < P.length; i += 2) {
        const d = segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]) - half;
        if (d < r) yield { ax: P[i], az: P[i + 1], bx: P[i + 2], bz: P[i + 3], half, c, bridge, d };
      }
    }
  }
}

/** Whether a circle is free of roads and buildings */
export function clear(x, z, r) {
  for (const road of roadsRound(x, z, r)) if (road.d < r) return false;
  for (const cell of cellsRound(x, z, r + 60)) {
    for (const P of cell.b) {
      if (Math.abs(P[0] - x) > 90 || Math.abs(P[1] - z) > 90) continue;
      if (inPoly(x, z, P)) return false;
      for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD(x, z, P[j], P[j + 1], P[i], P[i + 1]) < r) return false;
    }
  }
  return true;
}
