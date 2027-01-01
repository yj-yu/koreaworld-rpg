// All distances in metres. Work in the frame of the existing hall and the
// original west apron layout. None of these calculations run in the browser.
import { cn, sn, distance, level, north } from '../fit-nodeul.mjs';
import { surface } from './han-meter.mjs';
import { inBounds } from './nodeul-lattice.mjs';

const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
function local(x, z) {
  const dx = x + 1761.5710671167, dz = z - 5365.43105;
  return [dx * cn + dz * sn, dz * cn - dx * sn];
}

// The survey stops mid-path west of Hangang Bridge. Start the missing square
// on the existing triangles. This is modelled infill, outside the bridge mask.
export function fillApproach(tile) {
  const key = -36 * 2048 + 106, grid = new Int16Array(2927);
  if (tile.fine.has(key)) throw Error('Expected original Nodeul bank input');
  for (let z = 0; z <= 50; z++) for (let x = 0; x <= 50; x++) {
    grid[z * 51 + x] = Math.round(surface(tile, -1800 + x, 5300 + z) * 100);
  }
  tile.fine.set(key, grid);
}

export function targets(points, original) {
  for (const p of points) {
    if (p.fixed) continue;
    const { x, z, h } = p, [u, v] = local(x, z);
    // The court floor extends under the plaza. Include a cell diagonal
    // around its outline to keep interpolated terrain below the paving.
    const court = u >= -37 && u <= -9.3 && v >= 23.8 && v <= 46;
    const west = x > -1990 && x < -1700 && (
      ((u < -29 || court) && v < 89 && x < -1780) || (v < -18 && x < -1725) ||
      (u < -81 && v < 122 && z < 5460) || (u < -135 && v < 132));
    const east = x > -1602 && x < -1464 && v < -24;
    // Do not move the hall's reference height, the bridge landings or the
    // steps on the east side. Only the lower path continues under the bridge.
    const hall = x > -1780 && x < -1740 && z > 5345 && z < 5430;
    const below = z > 5300 && z <= 5330 && x >= -1750 && x < -1725;
    const landing = (u > -78 && v > 63 && x >= -1842) || (x > -1751 && u > -25 && !below);
    if ((!west && !east) || hall || (west && landing)) {
      p.fixed = true;
      continue;
    }
    if (court) {
      p.level = true;
      p.y = 8.7;
    } else if (east) {
      const d = distance(u, v, north);
      const w = smooth((x + 1602) / 19) * smooth((-x - 1465) / 29) * smooth((29 - d) / 19) * smooth((-v - 24) / 14);
      const bank = 4.115 + Math.min(4.45, Math.max(0, (u - 201) * .063));
      p.y = h + (bank - h) * w;
    } else if (u < -17 && v > -62 && v < 124) {
      const plan = level(x, z), d = plan?.[1] ?? 10;
      const y = d < 0 ? plan[0] : surface(original, x, z);
      const w = smooth((u + 230) / 38) * smooth((-u - 17) / 20) * smooth((v + 62) / 28) *
        smooth((124 - v) / 24) * smooth((x + 1990) / 27);
      p.y = h + (Math.max(3.63, Math.min(h + .4, y)) - h) * w;
      if (d < -.04 && v < 83 && u > -140 && u < -32) p.y = y;
      if (u > -121 && u < -38 && v >= -8 && v <= 59 && d <= -.1) {
        p.level = true;
        p.y = 8.7;
      }
      p.y = Math.max(3.56, p.y);
    }
    p.low = Math.max(3.56, Math.min(h, p.y) - 3.3);
    p.high = Math.max(h, p.y) + 1.65;
  }
}

// Sample the paths as shipped, leaving bridge decks to their own geometry.
export function* pathPoints(chunks, step) {
  for (const { roads } of chunks) for (const { pts, c, flags, w } of roads) {
    if (c >= 8 || flags & 1) continue;
    for (let j = 2; j < pts.length; j += 2) {
      const a = pts[j - 2], b = pts[j - 1], dx = pts[j] - a, dz = pts[j + 1] - b;
      const length = Math.hypot(dx, dz), n = Math.ceil(length / step);
      if (!n) continue;
      for (let i = 0; i <= n; i++) {
        const x = a + dx * i / n, z = b + dz * i / n;
        if (z < 5210 || z > 5560 || x < -1998 || x > -1405 || !inBounds(x, z, 10)) continue;
        const [u, v] = local(x, z);
        if (v < -106 || v > 144) continue;
        yield { x, z, u, v, w, tx: dx / length, tz: dz / length };
      }
    }
  }
}
