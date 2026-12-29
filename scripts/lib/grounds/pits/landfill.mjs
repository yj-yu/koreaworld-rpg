// What stands on a landfill. MEASURED: its outline and the lie of the ground. ESTIMATED: the rest. Most landfills of the map are full and covered: gas vents all
// over them, gutters on their slopes, the leachate basin at the lowest place, weighbridge and hut at the way in. Some still take waste.
import { hash } from '../../../../public/nature/kit.js';
import { lcAt } from '../../korea-landcover.mjs';
import { area, placer } from '../shapes.mjs';
import { alongRing, spots } from './plot.mjs';
import { entrance, first, thing } from './quarry.mjs';

const VENTS = 45;     // metres from vent to vent
const MOST = 110;     // vents of a landfill, further apart on a large one
const OPEN = .4;      // share of the large ones that still take waste. ESTIMATED
const SLOPE = [.16, .6]; // rise of the ground on which there are gutters
const PIECE = 20;     // metres of a gutter or net
const WATER = 13;

const inOrder = (list, { x, z }) => list.map(p => ({ ...p, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => a.d - b.d || a.x - b.x || a.z - b.z);

/** Gutters along the slope, level, one row every 40 m down it */
function gutters(plot, places) {
  const out = [];
  for (const p of places) {
    const [a, b] = plot.relief.slope(p.x, p.z);
    const rise = Math.hypot(a, b);
    if (!(rise > SLOPE[0] && rise < SLOPE[1])) continue;
    const t = thing('gutter', p.x, p.z, Math.atan2(-a, -b), { long: PIECE });
    if (plot.fits([t], { level: 2.5 })) {
      plot.take(t);
      out.push(t);
    }
  }
  return out;
}

export function landfill({ plot, gate, seed }) {
  const { ring, relief } = plot;
  const size = Math.abs(area(ring));
  const out = [];
  const from = gate || { x: ring[0][0], z: ring[0][1] };
  const near = spots(ring, from, { step: 10, most: 900 }).filter(p => lcAt(p.x, p.z) !== WATER);
  const add = (list, make, how) => {
    const t = first(plot, list, make, how);
    if (t) out.push(t);
    return t;
  };
  if (size > 1e4) {
    if (gate) out.push(...entrance(plot, near, gate, seed));
    const low = [...near].sort((a, b) => relief.at(a.x, a.z) - relief.at(b.x, b.z) || a.d - b.d);
    const long = Math.min(48, 14 + Math.sqrt(size) / 14);
    add(low.map(p => ({ ...p, d: 99 })), (p, yaw) => thing('pond', p.x, p.z, yaw, { long, wide: long * .55, look: seed % 16 }), { level: 1.4, turns: 6, yaw: seed % 3 });
  }
  if (size > 3e4) add(near, (p, yaw) => thing('flare', p.x, p.z, yaw), { from: 60, turns: 1 });
  if (size > 3e4 && hash(seed, 3, 71) < OPEN) {
    const heap = add(near, p => thing('waste', p.x, p.z, 0, { size: 13 }), { from: 80, level: 3.2, turns: 1 });
    if (heap) {
      const round = inOrder(near, heap);
      add(round, (p, yaw) => thing('compactor', p.x, p.z, yaw), { turns: 6, yaw: seed % 6 });
      add(round, (p, yaw) => thing('dumper', p.x, p.z, yaw, { look: seed % 16 }), { turns: 6, yaw: seed % 5 });
      // nets on two sides of it
      for (const side of [0, 1, 2, 3]) {
        const at = placer({ ...heap, yaw: side * Math.PI / 2 + seed % 2 * .4 });
        const [x, z] = at(0, 21);
        const t = thing('net', x, z, side * Math.PI / 2 + seed % 2 * .4, { long: PIECE });
        if (side < 3 && plot.fits([t], { level: 4 })) {
          plot.take(t);
          out.push(t);
        }
      }
    }
  }
  const apart = Math.max(size < 3e3 ? 25 : VENTS, Math.sqrt(size / MOST));
  for (const p of spots(ring, from, { step: apart, most: MOST * 2 })) {
    const t = thing('vent', p.x + (hash(seed, Math.round(p.x), 72) - .5) * 8, p.z + (hash(seed, Math.round(p.z), 73) - .5) * 8, 0, { look: Math.floor(hash(Math.round(p.x), Math.round(p.z), 74) * 16) });
    if (lcAt(t.x, t.z) === WATER || !plot.fits([t], { level: 1.5 })) continue;
    plot.take(t);
    out.push(t);
  }
  out.push(...gutters(plot, spots(ring, from, { step: 34, most: 260 })));
  return out;
}

/** Fence pieces along an outline, inwards by `back` metres. wanted(p): whether this piece is there. make: thing() of another format */
export function edgePieces(plot, kind, { piece = PIECE, back = 1.2, level = 3, wanted = () => true, make = thing } = {}) {
  const out = [];
  for (const p of alongRing(plot.ring, piece)) {
    if (p.long < 4 || !wanted(p)) continue;
    const t = make(kind, p.x + p.nx * back, p.z + p.nz * back, p.yaw, { long: p.long - .4, look: Math.floor(hash(Math.round(plot.ring[0][0]), 5, 75) * 16) });
    if (plot.fits([t], { level })) out.push(t);
  }
  plot.take(...out); // together: neighbours stand close to each other
  return out;
}
