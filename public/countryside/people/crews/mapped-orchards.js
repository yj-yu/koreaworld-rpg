// The picking in the orchards of the map (public/grounds/orchards): the same people at the trees that stand there, on the days its calendar gives for this orchard.
// ESTIMATED: one patch of trees in nine has pickers on a day of its harvest, one to three of them; which fruit is knocked down with a pole.
import { hash } from '../../../nature/kit.js';
import { orchardOn } from '../../../grounds/orchards/calendar.js';
import { treesOf } from '../../../grounds/orchards/format.js';
import { FRUITS } from '../../../grounds/orchards/fruits.js';
import { store } from '../../../grounds/orchards/real.js';
import { working } from '../calendar.js';
import { drawsOf } from '../ground.js';
import { gather } from './orchards.js';

const SHARE = 1 / 9;
const POLE = new Set(['persimmon', 'chestnut', 'jujube']);
const LADDER = new Set(['apple', 'pear', 'yuja']);
const ROOM = .55; // metres between a picker and the leaves

/** Who picks a fruit, and how far from the trunk: [role, metres] */
export function pickerAt(fruit, draw) {
  const { name, form, wide, pitch } = FRUITS[fruit];
  if (POLE.has(name)) return ['poler', 1.9];
  if (form === 'trellis') return ['plucker', 1.15]; // the fruit hangs over their heads
  const beside = form === 'spindle' || form === 'round' ? wide / 2 + ROOM : 1.15;
  return LADDER.has(name) && draw < .4 ? ['climber', Math.min(beside + .25, pitch * .46)] : ['plucker', beside];
}

function crew(site, day) {
  const { seed, daily } = drawsOf(site.x, site.z, day);
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  return {
    key: `mapped-orchard:${site.k}`, x: site.x, z: site.z, r: site.r,
    state: (clock, sun) => clock.day === day && working(clock, sun, daily(4)),
    * place(put, env) {
      const trees = site.rows.flatMap(row => treesOf(site, row, FRUITS[site.fruit].step).map(u => ({ x: site.x + c * u + s * row.v, z: site.z - s * u + c * row.v })));
      yield;
      yield* gather(put, env, { trees: trees.map((t, k) => ({ ...t, draw: hash(seed, k, 161) })), n: 1 + Math.floor(daily(5) * 2.6), angle: site.yaw, seed, roleOf: draw => pickerAt(site.fruit, draw) });
    },
  };
}

/** near: what answers the patches round a place */
export function inMapped(near = (x, z, r) => store.near(x, z, r)) {
  const known = new Map(); // patch -> its plan or null, for one day
  let today;
  return (x, z, r, day) => {
    if (day !== today || known.size > 900) known.clear();
    today = day;
    const out = [];
    for (const site of near(x, z, r)) {
      if (site.kind !== 'rows') continue;
      if (!known.has(site.k)) known.set(site.k, hash(site.seed, day, 163) < SHARE && FRUITS[site.fruit].form !== 'roofed' && orchardOn(site.fruit, site.look, day, site.z).picking ? crew(site, day) : null);
      const plan = known.get(site.k);
      if (plan) out.push(plan);
    }
    return out;
  };
}
