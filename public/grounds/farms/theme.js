// What stands round the greenhouses, sheds and ponds of skyline.js. The second site module of the group: only what is small. The third one is bays.js.
//   gear.js between greenhouses    yard.js in a farmyard    fish.js at a pond
import { frame } from '../../countryside/hill/frame.js';
import { TALL } from './format.js';
import { feedhut, pump } from './fish.js';
import { PICKING, crates, heater, rolls, stall, tank } from './gear.js';
import { store } from './real.js';
import { stood } from './skyline.js';
import { bales, bin, drying, kennel, mixer, silage, tractor } from './yard.js';

export const id = 'farms';
export const R = 95;
export const FINE = 20;

const BUILD = { tank, heater, crates, rolls, stall, bin, bales, silage, mixer, tractor, kennel, feedhut, pump };

export const load = () => store;
export const away = () => {
  store.clear();
  return [];
};

export function sites(_, x, z, r, env) {
  return store.near(x, z, r).filter(s => {
    if (TALL.has(s.kind)) return false;
    if (s.kind === 'bales') s.version = Math.floor(env.day / 12);
    else if (s.kind === 'stall') s.version = PICKING(env.day) && env.hour >= 9 && env.hour < 18;
    else if (s.kind === 'drying') s.version = `${Math.floor(env.day / 8)}${env.hour >= 8 && env.hour < 18.5}`;
    return true;
  });
}

export function* build(site, env, out) {
  if (site.kind === 'drying') yield* drying(site, frame(site, env), env, out);
  else yield* stood(site, env, out, BUILD[site.kind]);
}
