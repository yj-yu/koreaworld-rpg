// Which names go on a sign. For every place (places.mjs) the quickest way over the game's main roads is followed from the
// junction, and the place belongs to the road that way takes. So a name to the left is a place that one reaches by turning left.
// A road that is nobody's quickest way still leads somewhere: it may carry a place that comes nearer by road as one follows it.
// The choice among the places of one road is an estimate in the spirit of the Korean rule: a near place and a far, more important one.
import { nodeFinder, routesTo } from './network.mjs';
import { turn } from './junctions.mjs';

// kind of place -> metres of road from which it may be named, and how far its point may lie from a main road
const REACH = [0, 9e3, 18e3, 60e3, 80e3], SNAP = [0, 1500, 2500, 5e3, 5e3], CLOSE = 700;

// Fills approach.found: [{ place, metres, side, direct }]
export function assignPlaces(net, places, list) {
  const find = nodeFinder(net), byNode = new Map();
  for (const a of list) { a.found = []; const q = byNode.get(a.entry); if (q) q.push(a); else byNode.set(a.entry, [a]); }
  let lost = 0;
  for (const place of places) {
    const goal = find(place.x, place.z, SNAP[place.kind]);
    if (!goal) { lost++; continue; }
    const next = new Map(), left = new Map(), hits = [];
    routesTo(net, goal[0], REACH[place.kind], (n, metres, edge) => { left.set(n, metres); if (edge) next.set(n, edge); if (byNode.has(n)) hits.push([n, metres]); });
    for (const [n, metres] of hits) for (const a of byNode.get(n)) {
      let e = next.get(n);
      for (let k = 0; e && a.junction.nodes.has(e.v) && k < 12; k++) e = next.get(e.v);
      const exit = e && a.exits.get(e);
      if (metres > CLOSE) for (const q of a.exits.values()) {
        const nearer = q !== exit && left.get(q.end) + q.L * .5 < metres;
        if ((q === exit || nearer) && lies(a, place, q.side)) a.found.push({ place, metres, side: q.side, direct: q === exit });
      }
    }
  }
  return lost;
}

// the place itself must lie on the side the arrow points to, not only the road
export function lies(a, place, side) {
  const [x, z] = [place.x - a.junction.x, place.z - a.junction.z];
  if (Math.hypot(x, z) < CLOSE) return false;
  const t = turn(a.ux, a.uz, x, z);
  return side ? t * side > 10 && t * side < 170 : Math.abs(t) < 75;
}

// The same from the post, where the road may still bend towards the junction: a sign never points away from what it names
export const seen = (m, place, side) => { const t = turn(m.ux, m.uz, place.x - m.x, place.z - m.z); return side ? t * side > 0 : Math.abs(t) < 90; };

// smaller is better: a large city is worth a longer way
const weight = p => p.kind === 4 ? 6 : p.kind === 3 ? 2 + Math.min(2, (p.pop || 0) / 3e5) : p.kind === 2 ? 1.4 : 1;
const cost = f => f.metres / weight(f.place) * (f.direct ? 1 : 2);

// [near, far] ahead, one name to the left and one to the right. Places, null where the road leads to none
export function choose(found) {
  const used = new Set(), pick = (side, ok) => {
    const f = found.filter(q => q.side === side && ok(q) && !used.has(q.place.ko)).sort((a, b) => cost(a) - cost(b) || (a.place.ko < b.place.ko ? -1 : 1))[0];
    if (f) used.add(f.place.ko);
    return f || null;
  };
  const far = pick(0, q => q.place.kind > 2), near = pick(0, q => q.place.kind < 3 && (!far || q.metres < far.metres)) || pick(0, q => q.place.kind > 2);
  const ahead = [near, far].filter(Boolean).sort((a, b) => a.metres - b.metres);
  return { ahead, left: pick(-1, () => true), right: pick(1, () => true) };
}
