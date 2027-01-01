// Building sites outside Seoul, from the ground: hoarding and gate, wheel wash, offices, material, machines, pits and foundations. A site module of
// public/countryside. What towers over them, cranes and the buildings themselves, is another one with a longer reach: skyline.js.
//   Which and where: public/data/grounds/construction_*.bin, scripts/bake-grounds-construction.mjs. The bare earth is part of the ground of the game:
//   scripts/paint-construction-ground.mjs. Sizes and rules: rules.js. Everything is a site of its own, so the nearest things are drawn first.
//   hoarding.js hoarding, gate, barriers    gateway.js wheel wash, offices    material.js stacks and heaps    surface.js pit, raft, piles in the ground
//   machines.js excavator, dump truck, pile driver
// MEASURED (OpenStreetMap through Overture, ODbL): the outline. ESTIMATED: everything that stands in it, see the bake.
import { frame } from '../../countryside/hill/frame.js';
import { versionOf } from '../motion/claims.js';
import { TALL } from './format.js';
import { office, wash } from './gateway.js';
import { barrier, gate, hoarding } from './hoarding.js';
import { dump, excavator } from './machines.js';
import { forms, heap, piles, pipes, rebar } from './material.js';
import { store } from './real.js';
import { heads, pit, raft } from './surface.js';

export const id = 'construction';
export const R = 210;
export const FINE = 28;

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};
export const low = list => list.filter(s => {
  if (TALL.has(s.kind)) return false;
  s.version = versionOf(s);
  return true;
});
export const sites = (_, x, z, r) => low(store.near(x, z, r));

const LINE = { hoarding, barrier };
const BUILD = { gate, wash, office, rebar, forms, piles, pipes, heap, excavator, dump, heads, pit, raft };

export function* build(site, env, out) {
  if (LINE[site.kind]) yield* LINE[site.kind](site, env, out);
  else yield* BUILD[site.kind](site, frame(site, env), env, out);
}
