// Surveyed roundabouts outside Seoul (NGII HD road map, scripts/build-regional-roundabouts.mjs), for the page. One table of
// a few kilobytes for the country. While it is missing the roads cross as before, and a later tile asks again.
import { decodeRounds } from './codec.js';
import { putRounds, clearCrossings } from './cut.js';
const { floor } = Math, CHUNK = 500, REACH = 330; // a road record belongs to one tile and may run on this far beyond it

export function roundIndex(list) {
  const near = new Map(), own = new Map(), none = [], push = (m, k, r) => (m.get(k) || m.set(k, []).get(k)).push(r);
  for (const r of list) {
    push(own, floor(r.x / CHUNK) + ',' + floor(r.z / CHUNK), r);
    for (let a = floor((r.x - REACH) / CHUNK); a <= floor((r.x + REACH) / CHUNK); a++) for (let b = floor((r.z - REACH) / CHUNK); b <= floor((r.z + REACH) / CHUNK); b++) push(near, a + ',' + b, r);
  }
  return { list, near: (tx, tz) => near.get(tx + ',' + tz) || none, own: (tx, tz) => own.get(tx + ',' + tz) || none };
}

// Lanes of the roundabout at a place, for the traffic graph: its roads carry only a width. 0 where none is known.
let known;
export const lanesAt = (x, z) => known?.near(floor(x / CHUNK), floor(z / CHUNK)).find(r => (r.x - x) ** 2 + (r.z - z) ** 2 < 9)?.lanes || 0;

export function createRounds({ assetUrl, tileFiles }) {
  const table = tileFiles(1, async (_, signal) => {
    const r = await fetch(assetUrl('data/regional-roundabouts.bin'), { signal });
    if (!r.ok) throw Error('Missing roundabouts');
    return known = roundIndex(decodeRounds(await r.arrayBuffer()));
  });
  return {
    async roads(list, tx, tz) { const t = await table('all'); return t ? putRounds(list, t.near(tx, tz), t.own(tx, tz)) : list; },
    async crossings(xw, tx, tz) { const t = await table('all'); return t ? clearCrossings(xw, t.near(tx, tz)) : xw; },
  };
}
