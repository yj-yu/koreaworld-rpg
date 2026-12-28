import { PORTS, LINES } from '../../public/harbours/ports.js';
import { RADII } from '../../public/app-ext/regional/access/plan.js';

// The ferry guide fixes the search at the smallest walking radius. A
// mainland page's box often spans a stretch of empty sea. Keep the proof
// of absence in the same catalog as the boxes, never in a separate cache.
export function landingRanges(groups, radius = RADII[0], ports = PORTS, lines = LINES) {
  const ranges = {};
  for (const id of new Set(lines.flatMap(line => [line.a, line.b]))) {
    const [x, z] = ports[id].at;
    let flags = '';
    for (const rows of groups.values()) {
      const present = rows.some(([, u, v]) =>
        Math.abs(u - x) <= radius && Math.abs(v - z) <= radius && Math.hypot(u - x, v - z) <= radius);
      flags += present ? '1' : '0';
    }
    ranges[x + ',' + z] = flags;
  }
  return { radius, order: [...groups.keys()].join(' '), ranges };
}
