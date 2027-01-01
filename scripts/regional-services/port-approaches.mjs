import { roadsRound, builtOn } from '../lib/country/ground.mjs';

const probes = [[0, 0], [-5, 0], [5, 0], [0, -5], [0, 5]];
const districtOf = unit => unit?.split('|').slice(0, 2).join(' ');
const stem = name => name.normalize('NFC').replace(/\s+/g, '').replace(/(?:선착장|포구|어항|항구|항)$/, '');

// Long road segments can have wet or distant endpoints while passing
// directly beside a harbour. Sample the interior at the page's metre
// resolution, leaving the original vertices to the existing first pass.
export function* interiorSamples({ ax, az, bx, bz, half, c, bridge }, x, z, reach) {
  if (bridge || c < 3 || c > 7) return;
  const dx = bx - ax, dz = bz - az, length2 = dx * dx + dz * dz;
  if (!length2) return;
  const alongX = Math.abs(dx) >= Math.abs(dz);
  const [start, end, centre] = alongX ? [ax, bx, x] : [az, bz, z];
  const lo = Math.max(Math.floor(Math.min(start, end)) + 1, Math.ceil(centre - reach));
  const hi = Math.min(Math.ceil(Math.max(start, end)) - 1, Math.floor(centre + reach));
  for (let i = lo; i <= hi; i++) {
    const t = (i - start) / (end - start);
    const a = Math.round(ax + dx * t), b = Math.round(az + dz * t);
    const d = Math.hypot(x - a, z - b);
    if (d > reach) continue;
    const h = ((a - ax) * dx + (b - az) * dz) / length2;
    if (h <= 0 || h >= 1) continue;
    const offset = Math.hypot(ax + dx * h - a, az + dz * h - b);
    if (offset <= .5 && offset + .42 <= half) yield { a, b, d, dx, dz };
  }
}

function approach({ name, x, z, year, district }, locate, dry, reach) {
  const area = district || districtOf(locate(x, z));
  if (!area) return;
  let best;
  for (const road of roadsRound(x, z, reach)) {
    for (const point of interiorSamples(road, x, z, reach)) {
      const { a, b, d } = point;
      if (best && (d > best.d || (d === best.d && (a > best.a || (a === best.a && b >= best.b))))) continue;
      const unit = locate(a, b);
      if (districtOf(unit) !== area || builtOn(a, b, 1)) continue;
      if (!probes.every(([u, v]) => dry(a + u, b + v) && locate(a + u, b + v) === unit)) continue;
      best = { name, year, area, unit, x, z, ...point };
    }
  }
  return best;
}

// Never displace a previous arrival, revive a shared vertex, or choose
// between two proposed aliases according to the order of the source rows.
export function distinctApproaches(existing, candidates, reach) {
  const conflicts = (p, q) => Math.hypot(p.a - q.a, p.b - q.b) <= reach ||
    (p.area === q.area && stem(p.name) === stem(q.name));
  return candidates.filter(p => !existing.some(q => conflicts(p, q)) &&
    !candidates.some(q => q !== p && conflicts(p, q)));
}

export function missingApproaches(missed, existing, locate, dry, reach) {
  const candidates = missed.map(row => approach(row, locate, dry, reach)).filter(Boolean);
  return distinctApproaches(existing, candidates, reach);
}
