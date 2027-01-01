// One thing of a yard from its name in USES: its kind with sizes drawn from the place, the larger ones first, each with the box it covers.
import { hash } from '../../../../public/nature/kit.js';
import { KINDS, LOADS, METAL, boxOf } from '../../../../public/grounds/factories/format.js';

const PART = { block: 0, vessel: 1, tower: 2 };

/** draw(k): 0 to 1, the same for the same place. Lists of numbers for each kind, from which it is made */
const SIZES = {
  goods: (draw, what) => [[5, 2, 2], [3, 2, 2], [3, 1, 2], [2, 1, 1]].slice(Math.floor(draw(1) * 3)).map(([nx, nz, tiers]) => ({ load: LOADS.indexOf(what), nx, nz, tiers: what === 'drums' || what === 'bags' ? 1 : tiers })),
  boxes: draw => [[40, 3, 2], [20, 3, 2], [40, 1, 1], [20, 1, 1]].slice(Math.floor(draw(1) * 3)).map(([feet, rows, tiers]) => ({ feet, rows, tiers: tiers + (draw(2) < .25) })),
  steel: (draw, what) => [{ load: what ? METAL.indexOf(what) : Math.floor(draw(1) * METAL.length) }],
  coils: draw => [6, 4, 2].slice(Math.floor(draw(1) * 2)).map(n => ({ n })),
  part: (draw, what) => [{ form: what === 'vessel' && draw(1) < .3 ? PART.tower : PART[what] }],
  scrap: draw => [[16, 11], [11, 8], [7, 5]].slice(Math.floor(draw(1) * 2)).map(([long, wide]) => ({ long: long + 2 * draw(2), wide: wide + draw(3) })),
  logs: draw => [14, 9].slice(Math.floor(draw(1) * 2)).map(long => ({ long })),
  bunker: draw => [4, 3, 2].slice(Math.floor(draw(1) * 2)).map(n => ({ n, load: Math.floor(draw(2) * 5) })),
  cars: () => [[7, 2], [5, 2], [6, 1]].map(([nx, nz]) => ({ nx, nz })),
  silos: draw => [[4, 1.7], [3, 1.7], [2, 1.5], [1, 1.5]].slice(Math.floor(draw(1) * 3)).map(([n, size]) => ({ n, size, high: 7.5 + 4 * draw(2) })),
  columns: draw => [3, 2].slice(Math.floor(draw(1) * 2)).map(n => ({ n, high: 13 + 13 * draw(2) })),
  rack: () => [28, 21, 14].map(long => ({ long })),
  filter: draw => [3, 2, 1].slice(Math.floor(draw(1) * 2)).map(n => ({ n, high: 6.6 + 2 * draw(2) })),
  cooler: draw => [3, 2, 1].slice(Math.floor(draw(1) * 2)).map(n => ({ n })),
  flue: draw => [{ high: 12 + 5 * draw(1) }],
  bikes: draw => [{ n: 3 + Math.floor(4 * draw(1)) }],
  gantry: () => [[24, 42], [20, 30]].map(([span, long]) => ({ span, long, high: span > 20 ? 12 : 10.5 })),
};

/** name: a kind, or kind:what. Answers the things to try, one after the other */
export function choices(name, seed, n) {
  const [kind, what] = name.split(':');
  const draw = k => hash(seed + n, k, 123);
  const look = Math.floor(draw(9) * 16);
  return (SIZES[kind]?.(draw, what) || [{}]).map(sizes => sized({ kind, look, ...sizes }));
}

const dm = v => Math.round(v * 10) / 10;
/** A thing with the box it covers, its lengths as the row keeps them */
export function sized(thing) {
  const t = { ...thing };
  for (const k of KINDS[t.kind].sizes || []) t[k] = dm(t[k]);
  const [w, d] = boxOf(t);
  return { ...t, w, d };
}
