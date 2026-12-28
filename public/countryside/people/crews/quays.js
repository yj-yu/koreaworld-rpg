// At the small harbours of ../../harbour: people who mend nets beside the heaps and racks, and on Jeju the women divers who come out of the sea with their floats
// and sort the catch at the stone ring where they warm themselves.
// ESTIMATED: a third of the quays with nets have somebody mending; divers come ashore round noon whatever the tide.
import { hash } from '../../../nature/kit.js';
import { footing as quayAt, stand } from '../../harbour/footing.js';
import { kindOf, layout } from '../../harbour/plan.js';
import { diving, working } from '../calendar.js';
import { drawsOf, walkway } from '../ground.js';
import { person } from '../tasks.js';

const { PI } = Math;
const MENDING = 1 / 3;
const WALK = 3.2;

/** A person on the quay: the height is that of the things there */
function onQuay(env, foot, u, v) {
  const [x, z] = foot.at(u, v);
  const y = stand(env, x, z, .4);
  return y === null ? null : { x, y: y - .02, z };
}

function menders(spot, kind) {
  return {
    key: `nets:${spot.x},${spot.z}`, x: spot.x, z: spot.z, r: 20,
    state: (clock, sun) => drawsOf(spot.x, spot.z, clock.day).daily(1) < MENDING && working(clock, sun, hash(spot.x, spot.z, 181)),
    * place(put, env, { day, hour }) {
      const foot = quayAt(spot, env);
      if (!foot) return;
      yield;
      const { seed, daily } = drawsOf(spot.x, spot.z, day);
      const nets = layout(spot, kind, day, hour).filter(p => p.shape === 'heap' || p.shape === 'hung');
      let left = 1 + Math.round(daily(2));
      for (const [k, p] of nets.entries()) {
        if (!left) return;
        // on the side of the land, with a view of the sea over the net
        const at = onQuay(env, foot, p.u + .4 * (daily(3 + k) - .5), p.v - 1.75);
        yield;
        if (!at) continue;
        left--;
        put(person('mender', at, foot.yaw + .5 * (daily(6 + k) - .5), seed + k));
      }
    },
  };
}

function divers(spot) {
  return {
    key: `divers:${spot.x},${spot.z}`, x: spot.x, z: spot.z, r: 14,
    state: (clock, sun) => drawsOf(spot.x, spot.z, clock.day).daily(1) < diving(clock, sun),
    * place(put, env, { day, hour }) {
      const foot = quayAt(spot, env);
      if (!foot) return;
      yield;
      const { seed, daily } = drawsOf(spot.x, spot.z, day);
      const floats = layout(spot, 'bulteok', day, hour).filter(p => p.shape === 'tewak');
      const side = Math.sign(floats[0].u);
      const n = 1 + Math.round(daily(2));
      for (let k = 0; k < n; k++) {
        // along the edge of the shore, each on a line of her own
        const way = walkway(env, foot.at(side * (5.4 - k * 1.2), -1.3 - k * 1.1), foot.yaw - side * PI / 2, WALK);
        if (way) put(person('diver', way, foot.yaw - side * PI / 2, seed + k, { way: WALK, speed: .55 }));
        yield;
      }
      for (const [k, p] of floats.entries()) {
        const at = onQuay(env, foot, p.u + .2, p.v - 1.3);
        if (at) put(person('sorter', at, foot.yaw + .8 * (daily(5 + k) - .5), seed + 5 + k));
        yield;
      }
    },
  };
}

export function onQuays(env, spots) {
  const known = new Map(); // place and day -> plan or null
  return (x, z, r, { day }) => {
    const out = [];
    for (const spot of spots?.near(x, z, r + 14) || []) {
      const key = `${spot.x},${spot.z},${day}`;
      if (!known.has(key)) {
        const kind = kindOf(spot, day);
        known.set(key, kind === 'bulteok' ? divers(spot) : ['gear', 'landing'].includes(kind) ? menders(spot, kind) : null);
      }
      if (known.get(key)) out.push(known.get(key));
    }
    if (known.size > 200) known.clear();
    return out;
  };
}
