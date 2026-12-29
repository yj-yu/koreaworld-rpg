// Fills one part of an industrial site: gate, docks with their lorries, what serves the halls, goods along the walls and the edge, stores in the open ground.
//   Rules: nothing on a building, road, path, rail or parked car; every thing that is loaded has a lane of 6 m before it that a lorry reaches from the road; things that stand
//   free have it on all sides. ESTIMATED: what stands where, drawn from the place.
import { hash } from '../../../../public/nature/kit.js';
import { BAY, LORRIES } from '../../../../public/grounds/factories/format.js';
import { gridOver, onBuilding } from '../clear.mjs';
import { placer } from '../shapes.mjs';
import { atGate, fences, gateOf, greens } from './entrance.mjs';
import { before, sidesOf } from './halls.mjs';
import { choices, sized } from './things.mjs';
import { USES, useIn } from './uses.mjs';

const GAP = 1.7;       // metres from a wall to what stands along it: people pass behind it
const LOOK = 6;        // metres between the places of a box that are asked for
const TOUCH = .05;     // metres from a wall to a dock
const FENCED = 1.5e5;  // square metres of a site up to which it has one fence and one gate
const GRID = 15;       // metres between the places tried in open ground
const PER = { ship: 3500, steel: 4000, car: 2200, scrap: 1500, timber: 2500, chemical: 5000, depot: 3000 }; // square metres of land for one store in the open
const CHIMNEY = { size: 4000, out: 7, r: 3 }; // where public/props/industry.js may guess one: before the middle of the longest wall
const NO_LANE = new Set(['hose', 'lamp', 'pen', 'filter', 'cooler', 'flue', 'cyclone', 'silos', 'columns', 'rack']);
const SMALL = new Set(['hose', 'lamp']);

const rounded = t => ({ ...t, x: Math.round(t.x * 10) / 10, z: Math.round(t.z * 10) / 10, yaw: Math.round(t.yaw * 1000) / 1000 });

/** site: { ring, size, use, shift, seed, whole (all of it in this part) }, ground: groundIn() of the part, yard and others: yard.mjs, others.mjs. Answers the things */
export function fill(site, part, ground, yard, others) {
  const { buildings } = ground;
  const { ring, size, seed } = site;
  const out = [];
  const plan = USES[site.use];
  yard.map(ground);

  /** Whether nothing that is only known by asking lies under a box */
  const clear = b => {
    const place = placer(b);
    for (const [u, v] of gridOver({ long: b.w, wide: b.d }, LOOK)) if (others.taken(...place(u, v))) return false;
    return others.firm(b.x, b.z);
  };
  /** access: the box whose front a lorry has to reach, or null */
  const keep = (thing, options, access) => {
    yard.take(thing, options);
    out.push({ ...thing, access, taken: options });
  };
  const put = (thing, options = {}) => {
    const t = rounded(thing);
    if (!yard.fits(t, options) || !clear(t)) return false;
    keep(t, options, options.ahead === 0 ? null : t);
    return true;
  };

  if (site.whole && size < FENCED) {
    const gate = gateOf(yard, ring, others);
    if (gate) {
      atGate(yard, gate, { seed, shift: site.shift, size, put });
      if (size > 2500 && hash(seed, 10, 125) < .6) for (const t of fences(yard, ring, { seed, forms: plan.fence, others })) keep(rounded(t), { ahead: 0 }, null);
      greens(gate, ring, { seed, size, put });
    }
  }
  yard.reach();

  const halls = buildings.filter(b => b.size > 120 && b.x >= part[0] && b.x < part[2] && b.z >= part[1] && b.z < part[3] && yard.inside(b.x, b.z));
  for (const b of buildings) {
    if (b.size < CHIMNEY.size) continue;
    const [side] = sidesOf(b.P);
    if (side) yard.spot(side.x + side.nx * CHIMNEY.out, side.z + side.nz * CHIMNEY.out, CHIMNEY.r);
  }

  /** Along one of the sides, wherever there is room first. The order is drawn */
  function along(sides, name, own, n, { tries = 16, gap = GAP } = {}) {
    const kind = name.split(':')[0];
    const bare = NO_LANE.has(kind);
    for (const thing of choices(name, own, n)) {
      for (let k = 0; k < tries; k++) {
        const side = sides[Math.floor(hash(own + n, k, 130) ** 1.6 * sides.length)];
        if (!side || side.long < Math.min(thing.w, 9)) continue;
        const t = (hash(own + n, k, 131) - .5) * Math.max(0, side.long - thing.w - 1);
        const box = rounded({ ...thing, ...before(side, t, gap, thing) });
        if (!bare && !yard.comes(box)) continue;
        if (put(box, bare ? { ahead: SMALL.has(kind) ? 0 : 1.5 } : {})) return out.at(-1);
      }
    }
    return null;
  }

  /** Dock at a long side of a hall, with lorries at its doors where there is room for them */
  function docks(hall, sides, use, shift, own) {
    const { lorry, load = [1] } = USES[use];
    const first = Math.floor(hash(own, 1, 132) * lorry.length);
    for (const side of sides.slice(0, 4)) {
      const most = Math.min(5, Math.floor((side.long - 1) / BAY), Math.ceil(hall.size / 700));
      for (let bays = most; bays >= Math.min(2, most) && bays > 0; bays--) {
        const thing = sized({ kind: 'dock', look: Math.floor(hash(own, 2, 132) * 16), bays, shift });
        for (const type of new Set([lorry[first], 'rigid'])) {
          const model = LORRIES.findIndex(l => l.name === type);
          const stand = { w: bays * BAY, d: LORRIES[model].long + .4 };
          for (const t of [0, .3, -.3]) {
            const shiftBy = t * (side.long - thing.w);
            const at = rounded(before(side, shiftBy, TOUCH, thing));
            const room = rounded(before(side, shiftBy, TOUCH + thing.d + .1, stand));
            if (!yard.fits(room) || !yard.comes(room) || !clear(room) || !clear({ ...thing, ...at })) continue;
            const place = placer(at);
            if (Array.from({ length: bays * 4 + 1 }, (_, i) => place((i / (bays * 4) - .5) * thing.w, -.4)).some(p => onBuilding(...p))) continue;
            keep({ ...thing, ...at }, { ahead: 0 }, room);
            yard.take(room);
            const row = placer(room);
            for (let i = 0; i < bays; i++) {
              if (hash(own, 10 + i, 132) > .75) continue;
              const [x, z] = row((i - (bays - 1) / 2) * BAY, 0);
              keep(rounded({ ...sized({ kind: 'lorry', look: Math.floor(hash(own, 20 + i, 132) * 16), type: model, shift, load: load[i % load.length] }), x, z, yaw: room.yaw }), { ahead: 0, noted: true }, room);
            }
            return true;
          }
        }
      }
    }
    return false;
  }

  for (const hall of halls) {
    const own = Math.floor(hash(Math.round(hall.x), Math.round(hall.z), 129) * 1e6);
    const use = site.whole ? site.use : useIn(site.use, hall.x, hall.z, own);
    const { wall, serve, small, dock, shift: share } = USES[use];
    const shift = Number(hall.size > 2000 && hash(own, 1, 133) < share);
    const sides = sidesOf(hall.P);
    if (!sides.length) continue;
    if (hall.size > 600 && hall.high > 5 && hash(own, 2, 133) < dock) docks(hall, sides, use, shift, own);
    if (hall.size > 2200) for (let n = 0; n < Math.min(3, hall.size / 3500) && n < serve.length; n++) along(sides, serve[n], own, 40 + n);
    if (small && hall.size > 500 && hall.size < CHIMNEY.size * .8 && hash(own, 8, 133) < .2) along(sides, small, own, 45);
    if (hall.size > 2000 && hash(own, 3, 133) < .55) along(sides, 'pen', own, 50);
    if (hall.size > 1000 && hash(own, 4, 133) < .2) along(sides, 'hose', own, 51, { gap: 1.6 });
    const lamps = hall.size > 2000 ? Math.min(2, Math.ceil(hall.size / 9000)) : 0;
    for (let n = 0; n < lamps; n++) {
      const lamp = along(sides, 'lamp', own, 52 + n, { gap: 1.6 });
      if (lamp) lamp.shift = shift;
    }
    const want = hall.size < 500 ? Number(hash(own, 5, 133) < .15) : Math.min(4, Math.round(Math.sqrt(hall.size) / 60 + .8 * hash(own, 7, 133) - .3));
    const from = Math.floor(hash(own, 6, 133) * Math.min(3, wall.length));
    for (let n = 0; n < want; n++) along(sides, wall[(from + n) % wall.length], own, n);
  }

  if (site.whole && size < FENCED && size > 600) {
    const sides = sidesOf(ring, -1, 8);
    for (let n = 0; n < Math.min(4, size / 6000); n++) along(sides, plan.wall[(n + 1) % plan.wall.length], seed, 200 + n, { gap: 2.2 });
  }

  /** A gantry crane with two rows of steel below it and a lane between them */
  function crane(at, own, n) {
    for (const thing of choices('gantry', own, n)) {
      const b = rounded({ ...thing, ...at });
      const options = { sides: 1.5 };
      if (!yard.fits(b, options) || !yard.comes(b) || !clear(b)) continue;
      keep(b, options, b);
      const place = placer(b);
      const rows = Math.floor((thing.long - 2) / 13.4);
      for (const s of [-1, 1]) {
        for (let i = 0; i < rows; i++) {
          const load = sized({ kind: 'steel', look: Math.floor(hash(own + i, s + 2, 134) * 16), load: site.use === 'ship' ? 0 : Math.floor(hash(own + i, s + 3, 134) * 4) });
          const [x, z] = place(s * (thing.span / 2 - 2.6), (i - (rows - 1) / 2) * 13.4);
          keep(rounded({ ...load, x, z, yaw: b.yaw - s * Math.PI / 2 }), { noted: true }, b);
        }
      }
      return true;
    }
    return false;
  }

  // the open ground, square by square
  const most = (part[2] - part[0]) * (part[3] - part[1]) / (PER[site.use] || 12000);
  let n = 0;
  const { yaw } = sidesOf(ring, 1, 1)[0] || { yaw: 0 };
  for (let i = 0; part[0] + (i + .5) * GRID < part[2]; i++) {
    for (let j = 0; part[1] + (j + .5) * GRID < part[3]; j++) {
      if (n >= most) break;
      const q = seed + i * 977 + j;
      const [x, z] = [part[0] + (i + .3 + .4 * hash(q, 1, 135)) * GRID, part[1] + (j + .3 + .4 * hash(q, 2, 135)) * GRID];
      if (!yard.inside(x, z) || yard.codeAt(x, z) || yard.kept(x, z)) continue;
      const near = halls.reduce((best, h) => (Math.hypot(h.x - x, h.z - z) < (best ? Math.hypot(best.x - x, best.z - z) : 150) ? h : best), null);
      const use = site.whole || !near ? site.use : useIn(site.use, near.x, near.z, Math.floor(hash(Math.round(near.x), Math.round(near.z), 129) * 1e6));
      const list = USES[use].yard;
      const name = list[Math.floor(hash(q, 3, 135) * list.length)];
      const at = { x, z, yaw: (near ? sidesOf(near.P)[0]?.yaw ?? yaw : yaw) + Math.floor(hash(q, 4, 135) * 4) * Math.PI / 2 };
      if (name === 'gantry') {
        if (crane(at, q, 1)) n++;
        continue;
      }
      const things = name === 'lorry'
        ? [sized({ kind: 'lorry', look: Math.floor(hash(q, 5, 135) * 16), type: [0, 1, 4][Math.floor(hash(q, 6, 135) * 3)], shift: site.shift, load: 1 })] : choices(name, q, 7);
      for (const thing of things) {
        const b = rounded({ ...thing, ...at });
        if (!yard.comes(b) || !put(b, { sides: 6 })) continue;
        n++;
        break;
      }
    }
  }

  // now that all stands, only what a lorry still gets to stays
  yard.reach();
  return out.filter(t => !t.access || yard.comes(t.access)).map(({ access, taken, ...t }) => ({ ...t, lane: taken.noted ? 0 : taken.ahead ?? 6 }));
}
