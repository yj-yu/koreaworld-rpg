// A farmyard furnished. MEASURED: its outline and its buildings, which the game draws. ESTIMATED: what is kept there, and all that stands round the buildings; sheds
// only where the yard has room that no building of the map takes.
import { hash } from '../../../../public/nature/kit.js';
import { lcAt } from '../../korea-landcover.mjs';
import { spots } from '../pits/plot.mjs';
import { area, fromSegment, inside, smallestRect } from '../shapes.mjs';
import { lookOf, put, thing } from './lay.mjs';
import { trade } from './region.mjs';

const TREES = 1;
const EMPTY = .06;     // share under buildings below which a yard gets sheds of its own
const AREA = 2600;     // square metres of a yard for each shed
const SHEDS = 4;
const FAR = 90;        // metres from the first shed or the buildings within which the rest stands
const HERD = { cattle: 1, dairy: 2 };

// what else stands there: [kind, count for a yard of 3000 m2, or a function]
const THINGS = {
  cattle: ['bales', 'manure', 'mixer', 'silage', 'machines', 'bales', 'tractor', 'kennel', 'bin', 'bales'],
  dairy: ['silage', 'bales', 'manure', 'bin', 'mixer', 'machines', 'silage', 'bales', 'tractor'],
  pigs: ['bin', 'bin', 'manure', 'kennel', 'bin'],
  poultry: ['bin', 'bin', 'manure', 'bin', 'tractor'],
  fields: ['machines', 'drying', 'tractor', 'rolls', 'kennel', 'crates', 'bales'],
};
const SIZES = {
  manure: q => ({ long: 10 + 2 * Math.floor(q * 6), wide: 8 + Math.floor(q * 3) }),
  machines: q => ({ long: 9 + 4.5 * Math.floor(q * 3), wide: 7 }),
  silage: q => ({ long: 14 + 2 * Math.floor(q * 9) }),
  drying: q => ({ long: 12 + 2 * Math.floor(q * 6), wide: 8 + 2 * Math.floor(q * 3) }),
  bales: q => ({ count: 5 + Math.floor(q * 14) }),
};
const SHED = {
  cattle: q => ['cowshed', [[60, 14], [45, 14], [35, 13], [25, 12], [15, 10]].slice(Math.floor(q * 3))],
  pigs: () => ['pighouse', [[60, 14], [45, 13], [30, 12], [20, 10]]],
  poultry: () => ['henhouse', [[90, 14], [70, 13], [50, 12], [30, 10]]],
};
SHED.dairy = SHED.cattle;

/** Metres to the nearest building of a list, up to 200 */
const toBuildings = (x, z, buildings) => buildings.reduce((d, P) => Math.min(d, ...P.map((p, i) => fromSegment(x, z, P.at(i - 1), p))), 200);

export function yard({ plot, buildings, built, gate, seed }) {
  const { ring } = plot;
  const box = smallestRect(ring);
  const size = Math.abs(area(ring));
  const own = buildings.map(smallestRect).filter(b => b && inside(b.x, b.z, ring));
  const kept = trade(box.x, box.z, seed, own.some(b => b.long > 48 && b.long > 4 * b.wide));
  const largest = own.sort((a, b) => b.long * b.wide - a.long * a.wide)[0];
  const yaw = largest?.yaw ?? box.yaw;
  const ways = [yaw, yaw + Math.PI / 2];
  const from = gate || { x: box.x, z: box.z };
  const all = spots(ring, from, { step: 5, most: 500 }).filter(p => size < 5e3 || lcAt(p.x, p.z) !== TREES);
  const things = [];
  const q = k => hash(seed, k, 506);

  if (built < EMPTY && SHED[kept] && size > 350) {
    const [kind, sizes] = SHED[kept](q(1));
    const middle = [...all].sort((a, b) => Math.hypot(a.x - box.x, a.z - box.z) - Math.hypot(b.x - box.x, b.z - box.z) || a.x - b.x);
    let first = null;
    for (let k = 0; k < Math.min(SHEDS, Math.ceil(size / AREA)); k++) {
      // the second one stands beside the first
      const places = first ? middle.filter(p => Math.hypot(p.x - first.x, p.z - first.z) < 70).sort((a, b) => Math.hypot(a.x - first.x, a.z - first.z) - Math.hypot(b.x - first.x, b.z - first.z) || a.x - b.x) : middle;
      let t = null;
      for (const [long, wide] of first ? [[first.long, first.wide]] : sizes) {
        t = put(plot, places.slice(0, 160), first ? [first.yaw] : ways, (x, z, turn) => thing(kind, x, z, turn, { long, wide, look: lookOf(seed, 2), herd: HERD[kept] || 0 }), { level: 1.3, margin: 1 });
        if (t) break;
      }
      if (!t) break;
      first ||= t;
      things.push(t);
    }
  }

  const heart = things[0] || (own[0] && { x: own[0].x, z: own[0].z });
  const near = heart ? all.filter(p => Math.hypot(p.x - heart.x, p.z - heart.z) < FAR) : all;
  const scattered = near.map((p, i) => ({ ...p, q: hash(seed, i, 507) })).sort((a, b) => a.q - b.q);
  const beside = [...near].sort((a, b) => toBuildings(a.x, a.z, buildings) - toBuildings(b.x, b.z, buildings) || a.x - b.x);
  const count = Math.min(THINGS[kept].length, 1 + Math.floor(Math.sqrt(size * (1 - built)) / 9));
  for (let k = 0; k < count; k++) {
    const kind = THINGS[kept][k];
    const more = { look: lookOf(seed, 10 + k), ...SIZES[kind]?.(q(20 + k)) };
    // large things lie in line with the buildings, small ones a little turned
    const small = ['tractor', 'mixer', 'crates', 'kennel'].includes(kind);
    const turns = small ? [yaw + (q(30 + k) - .5) * .4, yaw + Math.PI / 2] : [0, 1, 2, 3].map(i => yaw + (i + Math.floor(q(40 + k) * 4)) * Math.PI / 2);
    const shed = kind === 'tractor' && things.find(t => t.kind === 'machines');
    if (shed) { // it stands in there, looking out
      things.push(thing('tractor', shed.x, shed.z, shed.yaw, more));
      continue;
    }
    const t = put(plot, kind === 'bin' || kind === 'kennel' ? beside : scattered, turns, (x, z, turn) => thing(kind, x, z, turn, more), { level: 1, margin: .3 });
    if (t) things.push(t);
  }
  return { things, kind: kept };
}
