// How the strokes inside a zone run. The survey has the outline and the colour, not the strokes: their direction follows the
// road sign rules for marking 531 (chevrons that open with the traffic between two streams, plain slanted strokes at a kerb)
// and is an estimate, like their width and spacing.
import { samples } from './clearance.mjs';
import { inside, box } from './rings.mjs';
const { atan2, cos, sin, hypot, min, max, PI } = Math;

export function hatch(zone, links) {
  // Long axis of the area.
  const pts = samples(zone), n = pts.length, mx = pts.reduce((s, p) => s + p[0] / n, 0), mz = pts.reduce((s, p) => s + p[1] / n, 0);
  let xx = 0, xz = 0, zz = 0; for (const [x, z] of pts) { xx += (x - mx) ** 2; xz += (x - mx) * (z - mz); zz += (z - mz) ** 2; }
  let a = .5 * atan2(2 * xz, xx - zz), ux = cos(a), uz = sin(a);
  // Traffic beside it: which way it goes, and whether it passes on both sides.
  const [x0, z0, x1, z1] = box(zone.P), seen = new Set(); let along = 0, left = 0, right = 0;
  for (const s of links.near(zone.x, zone.z, hypot(x1 - x0, z1 - z0) / 2 + 7)) {
    if (seen.has(s) || !s[4]) continue; seen.add(s);
    const x = (s[0] + s[2]) / 2, z = (s[1] + s[3]) / 2, dx = s[2] - s[0], dz = s[3] - s[1], l = hypot(dx, dz), side = -(x - mx) * uz + (z - mz) * ux, t = (x - mx) * ux + (z - mz) * uz;
    if (l < .1 || Math.abs(t) > hypot(x1 - x0, z1 - z0) / 2 || !nearZone(zone.P, x, z, 5.5)) continue;
    along += dx * ux + dz * uz; if (side < 0) left += l; else right += l;
  }
  if (along < 0) { ux = -ux; uz = -uz; a += PI; }
  const chevron = min(left, right) > .15 * max(left, right) && min(left, right) > 2, across = zone.P.map(([x, z]) => -(x - mx) * uz + (z - mz) * ux);
  // The tip of the chevrons follows the middle of the area. Slanted strokes start at the far edge of the zone instead.
  return { axis: ((a % (2 * PI)) + 2 * PI) % (2 * PI), chevron, x: mx, z: mz, off: chevron ? 0 : min(...across) };
}
const nearZone = (P, x, z, r) => inside(P, x, z) || P.some(([ax, az], i) => { const [bx, bz] = P[(i + 1) % P.length], dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - ax - dx * t, z - az - dz * t) < r; });
