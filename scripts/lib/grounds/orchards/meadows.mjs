// What lies on a mapped meadow. MEASURED: its outline, for a few that it is a pasture or cut for hay (tag meadow). ESTIMATED: that a large meadow on ground which the
// satellites see as fields or grass is cut for silage, where bales lie, the fence of a pasture. All others are only grass: the ground is painted, with tufts near by.
import { hash } from '../../../../public/nature/kit.js';
import { lcAt } from '../../korea-landcover.mjs';
import { edgePieces } from '../pits/landfill.mjs';
import { first } from '../pits/quarry.mjs';
import { area } from '../shapes.mjs';
import { fromGate, thing } from './gear.mjs';

const CUT = 3000;      // square metres from which a machine cuts it
const OPEN = .6;       // share of it that has to be fields or grass
const PER_BALE = 560;  // square metres for one bale of 500 kg: some 18 on a hectare
const [FIELD, SWARD] = [36, 30]; // metres from one place to the next
const MOST = { bales: 260, sward: 160 }; // of one meadow, further apart on a large one
const POSTS = 24;      // metres of a piece of fence
const [TREES, GRASS, CROPS] = [1, 2, 11];

/** 'pasture', 'hay' or 'grass' */
export function useOf({ tags, points }) {
  if (tags.meadow === 'pasture') return 'pasture';
  const size = Math.abs(area(points));
  if (size < CUT) return 'grass';
  if (tags.meadow === 'agricultural') return 'hay';
  const all = fromGate(points, null, { step: 12, most: 120 }).map(p => lcAt(p.x, p.z));
  return all.filter(c => c === GRASS || c === CROPS).length >= OPEN * all.length ? 'hay' : 'grass';
}

/** fenced(x, z): a wall or fence of the map runs there */
export function layMeadow(plot, gate, use, { look, seed, fenced }) {
  const size = Math.abs(area(plot.ring));
  const out = [];
  if (use === 'pasture') {
    out.push(...edgePieces(plot, 'fence', { piece: POSTS, back: .5, make: thing, wanted: p => lcAt(p.x, p.z) !== TREES && !fenced(p.x, p.z, 4) }).map(t => ({ ...t, look })));
  }
  const step = (metres, most) => Math.max(metres, Math.sqrt(size / most));
  if (use === 'hay') {
    const count = Math.min(10, Math.floor(size / 1500));
    const heap = count > 3 && first(plot, fromGate(plot.ring, gate, { step: 5, most: 240 }), (p, yaw) => thing('stack', p.x, p.z, yaw, { count, look }), { yaw: gate ? gate.yaw : 0, turns: 2 });
    if (heap) out.push(heap);
    // tracks and bales run along the longest side in lines
    for (const p of fromGate(plot.ring, gate, { step: step(FIELD, MOST.bales), most: MOST.bales * 2 })) {
      const n = Math.max(1, Math.round(FIELD ** 2 / PER_BALE + hash(seed, Math.round(p.x), Math.round(p.z)) - .5));
      const t = thing('bales', p.x, p.z, plot.yaw, { count: n, look });
      if (plot.fits([t])) out.push(t);
    }
  }
  for (const p of fromGate(plot.ring, gate, { step: step(SWARD, MOST.sward), most: MOST.sward * 2 })) {
    const t = thing('sward', p.x, p.z, 0);
    if (plot.fits([t], { margin: -2 })) out.push(t);
  }
  return out;
}
