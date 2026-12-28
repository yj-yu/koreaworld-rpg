// Farmyards in the villages outside Seoul, drawn by the shared mesh of public/nature (see public/countryside/index.js). A yard keeps its things all year
// (layout.js), what hangs, dries, grows and is stacked there follows the day of the year and the province (seasons.js, regions.js).
// Two kinds of site: the yard itself, and what is out in the sun just now ('sun:'), which is taken in at night and when it rains or snows.
// The places are from public/data/country. Sources and what is ESTIMATED: head comments of regions.js, seasons.js and the shapes.
import { slopeAt } from '../grid.js';
import { regionOf } from './regions.js';
import { firewood, hangs, kimjang, spread, sunny, washing } from './seasons.js';
import { layYard, seedOf } from './layout.js';
import { clear, settle } from './ground.js';
import { terrace } from './jars.js';
import { frame, mat } from './drying.js';
import { clothes, posts } from './laundry.js';
import { handcart, tiller, wheelbarrow } from './machines.js';
import { boiler, gas, kennel, tap, woodpile } from './stores.js';
import { patch, persimmon } from './garden.js';

export const id = 'yard';
export const R = 120;
export const FINE = 42;
export const follows = 'sun:';

const STEEP = .25; // metres per metre: no yard on such a slope
const FALL = ['rain', 'snow', 'storm'];
const falling = () => FALL.includes(globalThis.__game?.weather?.mode);

const SHAPES = {
  jars: terrace, wood: woodpile, dog: kennel, cart: handcart, barrow: wheelbarrow, line: posts, tree: persimmon,
  frame, boiler, gas, tap, tiller, patch,
};

// Keep the original yard order, but only lay out a yard once its own
// circle enters view. A village can be hundreds of metres across.
let plans;

export function away() {
  plans = null;
}

function plan(y, town, r) {
  const things = layYard(y, town);
  const seed = seedOf(y);
  const k = `${Math.round(y.x)},${Math.round(y.z)}`;
  const yard = { k, x: y.x, z: y.z, r, yard: y, town, seed, things };
  const line = things.find(t => t.kind === 'line');
  const mat = things.find(t => t.kind === 'mat');
  return { yard, line, mat, sun: null };
}

export function sites(_, x, z, r, env) {
  const out = [];
  const { day, hour } = env;
  const sun = sunny(day, hour) && !falling();
  for (const v of env.villages.near(x, z, r)) {
    plans ||= new WeakMap();
    let list = plans.get(v);
    for (let i = 0; i < v.yards.length; i++) {
      const y = v.yards[i];
      const radius = y.half * 1.42 + .4; // a tree in the corner reaches over the edge
      const reach = r + radius;
      if (Math.abs(y.x - x) > reach || Math.abs(y.z - z) > reach ||
          Math.hypot(y.x - x, y.z - z) > reach) continue;
      let s = list?.[i];
      if (s === undefined) {
        if (!list) plans.set(v, list = new Array(v.yards.length));
        // Leave the village entrance clear.
        s = list[i] = Math.hypot(y.x - v.gate.x, y.z - v.gate.z) > y.half + 6
          ? plan(y, env.villages.town(v), radius) : null;
      }
      if (!s) continue;
      out.push(s.yard);
      if (sun && (s.line && washing(day, s.yard.seed) || s.mat && spread(day, s.mat.draw))) {
        s.sun ||= { ...s.yard, k: follows + s.yard.k };
        out.push(s.sun);
      }
    }
  }
  return out;
}

/** What the shapes have to know about this yard today */
function today(t, region, env) {
  const { day } = env;
  return {
    region,
    day,
    bare: env.bare,
    winter: env.winter,
    load: t.kind === 'frame' ? hangs(day, region, t.draw) : null,
    full: firewood(day),
    heap: kimjang(day, region, t.draw),
    cargo: day > 270 && day < 320 && t.draw < .5 ? 'sacks' : day > 150 && day < 270 && t.draw < .4 ? 'crates' : null,
  };
}

export function* build(site, env, out) {
  const { yard, town, seed, things } = site;
  if (slopeAt(env, yard.x, yard.z, yard.half).rise > STEEP) return;
  const region = regionOf(town);
  const sun = site.k.startsWith(follows);
  for (const t of things) {
    const put = sun ? t.kind === 'line' || t.kind === 'mat' : SHAPES[t.kind];
    const at = put && settle(env, yard, t);
    if (!at || !clear(env, at, t)) continue;
    if (!sun) SHAPES[t.kind](out, at, t, today(t, region, env));
    else if (t.kind === 'mat') {
      const load = spread(env.day, t.draw);
      if (load) mat(out, at, t, { load });
    } else if (washing(env.day, seed)) clothes(out, at, t, { seed, day: env.day });
    yield;
  }
}

