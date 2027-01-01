// The picking in the orchards of public/nature/farmland.js: apples, pears and peaches by hand and from a step ladder, persimmons with a net on a long pole.
// Trees and days of the fruit are those of farmland-plan.js. Two thirds of the fruit farmers are 65 or older (64.2 % in 2024, khan.co.kr/article/202604132019015).
// Those in the orchards of the map: mapped-orchards.js.
// ESTIMATED: an orchard in three has pickers on one of the days, two or three of them.
import { hash } from '../../../nature/kit.js';
import { CELL, PLANTING, ripe, treesNear } from '../../../nature/farmland-plan.js';
import { working } from '../calendar.js';
import { drawsOf, footing } from '../ground.js';
import { person } from '../tasks.js';
import { inMapped } from './mapped-orchards.js';

const { cos, floor, hypot, PI, sin } = Math;
const SHARE = 1 / 3;
const PERSIMMON = 3;
const CLIMB = [0, 1]; // apples and pears hang higher than an arm reaches

/** Who picks a fruit, and how far from the trunk: [role, metres] */
export function pickerOf(fruit, draw) {
  if (fruit === PERSIMMON) return ['poler', 1.9];
  return CLIMB.includes(fruit) && draw < .4 ? ['climber', 1.55] : ['plucker', 1.15];
}

/** Puts n people at trees [{ x, z, draw }] of rows in the direction angle, no two at one tree. roleOf(draw): [role, metres from the trunk] */
export function* gather(put, env, { trees, n, angle, seed, roleOf }) {
  const taken = [];
  for (const t of [...trees].sort((a, b) => a.draw - b.draw)) {
    if (taken.length >= n) break;
    if (taken.some(q => hypot(q.x - t.x, q.z - t.z) < 3.5)) continue;
    const [role, off] = roleOf(hash(seed, taken.length, 162));
    const side = t.draw * 97 % 1 < .5 ? -1 : 1;
    const at = footing(env, [t.x + side * off * sin(angle), t.z + side * off * cos(angle)], { r: .5 });
    yield;
    if (!at) continue;
    taken.push(at);
    put(person(role, at, angle + (side > 0 ? PI : 0), seed + taken.length));
  }
}

function crew(block, day) {
  const { i, j, fruit, angle } = block;
  const { seed, daily } = drawsOf(i * 50, j * 50, day);
  const x = (i + .5) * CELL + 90 * (daily(2) - .5);
  const z = (j + .5) * CELL + 90 * (daily(3) - .5);
  return {
    key: `orchard:${i},${j}`, x, z, r: 14, block,
    state: (clock, sun) => clock.day === day && working(clock, sun, daily(4)),
    * place(put, env) {
      const trees = treesNear(i, j, fruit, angle, x, z, 13).map((t, k) => ({ ...t, draw: hash(seed, k, 161) }));
      yield;
      yield* gather(put, env, { trees, n: 2 + floor(daily(5) * 1.7), angle, seed, roleOf: draw => pickerOf(fruit, draw) });
    },
  };
}

export function inOrchards() {
  const known = new WeakMap(); // current layout -> last day and plan
  const mapped = inMapped();
  return (x, z, r, { day }) => {
    const out = mapped(x, z, r, day);
    for (const block of globalThis.__game?.scene?.userData?.farms?.blocks.values() || []) {
      if (block.farm !== 'orchard' || !PLANTING[block.fruit][1] || !ripe(day, block.fruit)) continue; // grapes grow under low roofs of film
      if (hypot((block.i + .5) * CELL - x, (block.j + .5) * CELL - z) > r + CELL) continue;
      let entry = known.get(block);
      if (entry?.day !== day) {
        entry = { day, plan: hash(block.i * 7 + block.j, day, 163) < SHARE ? crew(block, day) : null };
        known.set(block, entry);
      }
      if (entry.plan) out.push(entry.plan);
    }
    return out;
  };
}
