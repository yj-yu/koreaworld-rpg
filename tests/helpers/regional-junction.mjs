// The same tile neighbourhood and driving graph for the graph regression
// and for the optional all-turns body clearance audit.
import { putRounds } from '../../public/structs/roundabouts/cut.js';
import { regionalWays } from '../../public/traffic-ext/regional.js';
import { buildRoadGraph } from '../../src/traffic/index.js';

export function regionalJunction(o, packs, index, raw) {
  const tx = Math.floor(o.x / 500), tz = Math.floor(o.z / 500), ways = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const x = tx + a, z = tz + b, tile = packs.get(x + ',' + z);
    if (!tile) continue;
    if (raw) raw.push(...tile.roads.filter(r => r.c <= 5));
    const roads = tile.roads.map(q => ({ c: q.c, w: q.w10 / 10, flags: q.fl, pts: q.pts }));
    for (const w of putRounds(roads, index.near(x, z), index.own(x, z))) {
      if (w.c > 4) continue;
      ways.push({
        c: w.c, w: w.w, f: w.flags, o: +!!(w.flags & 2 && !(w.flags & 128)), bridge: !!(w.flags & 1),
        pts: Array.from({ length: w.pts.length / 2 }, (_, i) => [w.pts[2*i], w.pts[2*i + 1]]),
      });
    }
  }
  const [R, O] = regionalWays(ways);
  const { edges, nodes } = buildRoadGraph(R, null, null, O, undefined, { arms: 1 });
  const ring = edges.filter(e => e.ring && Math.hypot(e.mx - o.x, e.mz - o.z) < o.outer + 2);
  return { edges, nodes, ways, ring, profiles: R };
}
