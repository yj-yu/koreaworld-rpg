// What lies on ground that was built on and waits for something new. MEASURED: its outline. ESTIMATED: weeds, what is left of the floors, heaps of rubble, and
// a hoarding where a street passes, on some of them.
import { hash } from '../../../../public/nature/kit.js';
import { lcAt } from '../../korea-landcover.mjs';
import { onBuilding } from '../clear.mjs';
import { area } from '../shapes.mjs';
import { edgePieces } from './landfill.mjs';
import { roadNear, spots } from './plot.mjs';
import { first, thing } from './quarry.mjs';

const HOARDED = .6;   // share with a hoarding
const STREET = 14;    // metres to the street beside which it stands
const MOST = 170;     // patches of weeds, further apart on a large one
const APART = 13;     // metres between two of them at least
const WATER = 13;
const TREES = 1;

const STANDING = .12; // share of the ground under buildings from which it is no cleared ground any more, or not yet

/** Whether the buildings of the game still, or again, stand all over it */
export function builtOver(ring) {
  const all = spots(ring, { x: ring[0][0], z: ring[0][1] }, { step: 6, most: 500 });
  return all.filter(p => onBuilding(p.x, p.z)).length > all.length * STANDING;
}

export function brownfield({ plot, gate, seed }) {
  const { ring } = plot;
  const size = Math.abs(area(ring));
  const out = [];
  if (hash(seed, 1, 81) < HOARDED) out.push(...edgePieces(plot, 'hoarding', { piece: 19, back: 1, wanted: p => roadNear(p.x, p.z, STREET) }));
  const from = gate || { x: ring[0][0], z: ring[0][1] };
  const dry = p => lcAt(p.x, p.z) !== WATER;
  const mixed = spots(ring, from, { step: 9, most: 600 }).filter(p => dry(p) && lcAt(p.x, p.z) !== TREES)
    .map(p => ({ ...p, d: hash(Math.round(p.x), Math.round(p.z), 82) })).sort((a, b) => a.d - b.d);
  const add = (n, make, how) => {
    for (let k = 0; k < n; k++) {
      const t = first(plot, mixed, (p, yaw) => make(p, yaw, k), how);
      if (t) out.push(t);
    }
  };
  // the floors of one works lie in line with its longest side
  const longest = ring.map((p, i) => [p, ring[(i + 1) % ring.length]]).sort((a, b) => Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) - Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]))[0];
  const yaw = Math.atan2(longest[0][1] - longest[1][1], longest[1][0] - longest[0][0]);
  add(Math.min(6, Math.floor(size / 2500)), (p, turn, k) => thing('slab', p.x, p.z, turn, { long: 10 + hash(seed, k, 83) * 10, wide: 7 + hash(seed, k, 84) * 6, look: seed % 16 }), { yaw, turns: 2 });
  add(Math.min(8, Math.floor(size / 1800)), (p, _, k) => thing('rubble', p.x, p.z, 0, { size: 2 + hash(seed, k, 85) * 2.4 }), { turns: 1 });
  const step = Math.max(APART, Math.sqrt(size / MOST));
  for (const p of spots(ring, from, { step, most: MOST * 2 })) {
    const h = k => hash(Math.round(p.x), Math.round(p.z), k);
    const t = thing('weeds', p.x + (h(86) - .5) * step * .9, p.z + (h(87) - .5) * step * .9, 0, { size: 2.6 + 2.2 * h(88), look: Math.floor(h(89) * 16) });
    if (!dry(t) || !plot.fits([t])) continue;
    plot.take(t);
    out.push(t);
  }
  return out;
}
