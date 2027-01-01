// Where the survey and the game both have a road on the ground, near a deck: [x, z, surveyed height].
// A deck stands as far above these places as the survey says. They are thinned to a grid that is fine under the deck and
// coarse beside it, and the road at the foot of every ramp is always kept.
import { walk, cellMap } from './road-net.mjs';
import { levelsAt } from './lane-heights.mjs';

const { floor, hypot } = Math;
const CLOSE = 60, FINE = 40, COARSE = 130;
export const REACH = 420;

export function groundAnchors(net, decks, lanes) {
  const by = cellMap(REACH);
  for (const d of decks) for (const p of d.P) if (by.size) by.add(p[0], p[1], p);
  const best = new Map(), feet = [];
  const landings = cellMap(12);
  for (const d of decks) for (const e of [0, 1]) if (d.land[e]) landings.add(...d.P.at(e ? -1 : 0), d);
  for (const r of net.ground) {
    if (!by.has(r.pts[0], r.pts[1]) && !by.has(r.pts.at(-2), r.pts.at(-1))) continue;
    for (const [x, z, ux, uz] of walk(r.pts, 20)) {
      let d = Infinity; for (const p of by.near(x, z)) { const q = hypot(p[0] - x, p[1] - z); if (q < d) d = q; if (d < 3) break; }
      if (d > REACH) continue;
      const foot = landings.has(x, z, 6), size = d < CLOSE ? FINE : COARSE, key = size + ':' + floor(x / size) + ',' + floor(z / size);
      const c = hypot(x - (floor(x / size) + .5) * size, z - (floor(z / size) + .5) * size), old = best.get(key);
      if (!foot && old && old.c <= c) continue;
      const G = levelsAt(lanes, x, z, ux, uz, r.w10 / 20 + 2.5).filter(g => g.raised < .5);
      if (G.length !== 1) continue; // nothing there, or two streets above each other
      const a = [x, z, G[0].y];
      if (foot) feet.push(a); else best.set(key, { a, c });
    }
  }
  const all = cellMap(6), out = [];
  for (const a of feet.concat([...best.values()].map(b => b.a))) { if ([...all.near(a[0], a[1], 4)].some(b => hypot(b[0] - a[0], b[1] - a[1]) < 4)) continue; all.add(a[0], a[1], a); out.push(a); }
  return out;
}
