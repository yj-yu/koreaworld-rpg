// What stands in a mapped orchard besides its trees. ESTIMATED: all of it. It is put down first, near the way in, and the rows of trees are laid round it.
import { GEAR } from '../../../../public/grounds/orchards/format.js';
import { FRUITS } from '../../../../public/grounds/orchards/fruits.js';
import { hash } from '../../../../public/nature/kit.js';
import { edgePieces } from '../pits/landfill.mjs';
import { maker, spots } from '../pits/plot.mjs';
import { first } from '../pits/quarry.mjs';
import { area } from '../shapes.mjs';

export const thing = maker(GEAR);
// [square metres from which an orchard may have it, share of those that do]
const SHARE = { shed: [1200, .4], sprayer: [4000, .4], boxes: [700, .85], fan: [4000, .25] };
const SPRAYED = new Set(['apple', 'pear', 'peach', 'persimmon', 'citrus']);
const FROST = new Set(['apple', 'pear', 'peach', 'persimmon']);
const EACH = 6000;  // square metres of orchard that one wind machine covers
const FANS = 8;
const CEDARS = 20;  // metres of a piece of the windbreak
const WINDY = 900;  // square metres from which a citrus orchard has one

/** The places inside an outline, the nearest to the way in first */
export const fromGate = (ring, gate, how) => spots(ring, gate || { x: ring[0][0], z: ring[0][1] }, how);

export function layGear(plot, gate, { fruit, look, seed }) {
  const size = Math.abs(area(plot.ring));
  const { name } = FRUITS[fruit];
  const out = [];
  if (name === 'citrus' && size > WINDY) out.push(...edgePieces(plot, 'windbreak', { piece: CEDARS, back: 1.6, make: thing }).map(t => ({ ...t, look })));
  const near = fromGate(plot.ring, gate, { step: 4, most: 260 });
  const has = (kind, k) => size > SHARE[kind][0] && hash(seed, k, 252) < SHARE[kind][1];
  const add = (kind, more, list = near) => {
    const t = first(plot, list, (p, yaw) => thing(kind, p.x, p.z, yaw, { look, ...more }), { yaw: gate ? gate.yaw : 0, turns: 2 });
    if (t) out.push(t);
  };
  if (has('shed', 1)) add('shed');
  if (SPRAYED.has(name) && has('sprayer', 2)) add('sprayer');
  if (has('boxes', 3)) for (let k = 0; k < Math.min(4, 1 + Math.floor(size / 5000)); k++) add('boxes', { fruit }, k ? fromGate(plot.ring, gate, { step: 9, most: 300 }).filter((_, i) => i % 5 === k) : near);
  if (FROST.has(name) && has('fan', 4)) {
    const step = Math.max(Math.sqrt(EACH), Math.sqrt(size / FANS));
    for (const p of fromGate(plot.ring, gate, { step, most: FANS }).slice(0, FANS)) add('fan', {}, fromGate(plot.ring, p, { step: 7, most: 200 }).slice(0, 12));
  }
  return out;
}
