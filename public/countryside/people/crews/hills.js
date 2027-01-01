// Families at their graves in the weeks before Chuseok: one goes to and fro with the grass cutter, others rake up what has fallen. The graves and the day on
// which the grass of each is cut are those of ../../hill. The walled graves of Jeju are left out, for there is no room to swing a cutter inside the walls.
// ESTIMATED: two or three people at a grave.
import { hash } from '../../../nature/kit.js';
import { frame } from '../../field/ground.js';
import { graves, layPlot } from '../../hill/graves-plan.js';
import { createArrival } from '../../hill/index.js';
import { grass } from '../../hill/seasons.js';
import { on, tending } from '../calendar.js';
import { footing, walkway } from '../ground.js';
import { person } from '../tasks.js';

const { max, PI } = Math;
const LOOKS = 2; // new cells of the land in one look

/** The first day of late summer on which the grass of a family's grave is short, or null */
export function cutDay(seed) {
  const family = hash(seed, 2);
  for (let day = on(8, 1); day < on(11, 1); day++) if (grass(day, family) < .06) return day;
  return null;
}

function family(site) {
  const cut = cutDay(site.seed);
  return {
    key: 'grave:' + site.k, x: site.x, z: site.z, r: site.r,
    state: (clock, sun) => tending(clock, sun, cut),
    * place(put, env) {
      const f = frame(site.x, site.z, site.yaw);
      const { mounds, half } = layPlot(site.style, site.seed);
      const front = max(0, ...mounds.map(m => m.v + m.r)) + 2.5; // beyond the table and its flowers
      const mower = walkway(env, f.at(0, front), site.yaw + PI / 2, 2.2);
      if (mower) put(person('mower', mower, site.yaw + PI / 2, site.seed, { way: 2.2, speed: .16 }));
      yield;
      for (const side of [-1, 1]) {
        if (side > 0 && hash(site.seed, 3, 171) < .5) continue;
        const at = footing(env, f.at(side * (half + 1.1), .4), { uneven: .3 });
        if (at) put(person('raker', at, site.yaw - side * 1.2, site.seed + 5 + side));
        yield;
      }
    },
  };
}

export function onHills(env) {
  const arrived = createArrival();
  const known = new Map(); // key of a grave -> its family
  return (x, z, r, { chuseok }) => {
    const ready = arrived(x, z, env);
    if (!ready || chuseok > 40) return [];
    const out = [];
    for (const s of graves.near(x, z, r, env, LOOKS)) {
      if (s.style === 'jeju') continue;
      if (!known.has(s.k)) known.set(s.k, family(s));
      out.push(known.get(s.k));
    }
    if (known.size > 120) known.clear();
    return out;
  };
}
