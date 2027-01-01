// Machines of every kind for the tests: some of each from the baked rows, with the place that the build of their still site hands over
import { register } from './grounds-motion-sites.mjs';
import { aerator } from '../../public/grounds/motion/machines/aerators.js';
import { arm } from '../../public/grounds/motion/machines/arm.js';
import { crane } from '../../public/grounds/motion/machines/crane.js';
import { dump, excavator, rig } from '../../public/grounds/motion/machines/diggers.js';
import { slide } from '../../public/grounds/motion/machines/downhill.js';
import { belt, cannon, loader } from '../../public/grounds/motion/machines/quarry.js';
import { carousel, cups, swing } from '../../public/grounds/motion/machines/rounds.js';
import { signal } from '../../public/grounds/motion/machines/signals.js';
import { drop, parktrain, ship } from '../../public/grounds/motion/machines/tall.js';
import { boat, fountain, pontoon } from '../../public/grounds/motion/machines/water.js';
import { cabins, wheel } from '../../public/grounds/motion/machines/wheel.js';
import { clockNow } from '../../public/grounds/motion/hours.js';
import { MODULES, rowsOf } from './grounds-motion.mjs';

// group, kind of the row, module that builds it, how it moves; part: of a wheel
const LIST = {
  crane: ['construction', 'crane', 'construction-skyline', crane],
  rig: ['construction', 'rig', 'construction-skyline', rig],
  excavator: ['construction', 'excavator', 'construction', excavator],
  dump: ['construction', 'dump', 'construction', dump],
  wheel: ['rides', 'wheel', 'rides-skyline', wheel, 'frame'],
  cabins: ['rides', 'wheel', 'rides-skyline', cabins, 'cabins'],
  drop: ['rides', 'drop', 'rides-skyline', drop],
  ship: ['rides', 'ship', 'rides-skyline', ship],
  swing: ['rides', 'swing', 'rides-skyline', swing],
  carousel: ['rides', 'carousel', 'rides', carousel],
  cups: ['rides', 'cups', 'rides', cups],
  train: ['rides', 'train', 'rides', parktrain],
  slide: ['rides', 'slide', null, slide],
  belt: ['pits', 'belt', null, belt],
  loader: ['pits', 'loader', 'pits', loader],
  cannon: ['pits', 'cannon', null, cannon],
  arm: ['standing', 'arm', 'standing', arm],
  basin: ['standing', 'basin', 'standing', fountain],
  pavement: ['standing', 'pavement', 'standing', fountain],
  boat: ['shore', 'boat', 'shore', boat],
  pontoon: ['shore', 'float', 'shore-skyline', pontoon],
  signal: ['training', 'signal', 'training', signal],
  aerator: ['farms', 'pond', 'farms-skyline', aerator],
};
export const kinds = Object.keys(LIST);

export function finish(made) {
  if (typeof made.next !== 'function') return made;
  let r;
  do r = made.next(); while (!r.done);
  return r.value;
}

/** [{ kind, name, site, plan, cost }], up to `count` of each kind */
export function plansOf(env, count = 6) {
  const clock = clockNow({ hour: env.hour, weather: { mode: 'clear' } });
  const out = [];
  for (const [name, [group, kind, module, move, part]] of Object.entries(LIST)) {
    const rows = rowsOf(group).filter(s => s.kind === kind);
    let n = 0;
    for (let i = 0; i < rows.length && n < count; i += Math.max(1, Math.floor(rows.length / count / 3))) {
      const site = part ? { ...rows[i], part, k: rows[i].k + part } : rows[i];
      const mode = move.mode(site, clock, [site.x, site.z]);
      if (mode === null) continue;
      const place = module ? register(MODULES.find(m => m.id === module), site, env) : null;
      if (module && !place) continue;
      n++;
      out.push({ kind: name, name: `${name} ${site.k}`, site, place, cost: move.cost, plan: finish(move.plan(site, mode, place, env)) });
    }
  }
  return out;
}
