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

const plans = new WeakMap(); // village -> its sites, as long as its tile is kept

function sitesOf(v, env) {
  let list = plans.get(v);
  if (list) return list;
  const town = env.villages.town(v);
  list = v.yards
    // the entrance of the village keeps its room
    .filter(y => Math.hypot(y.x - v.gate.x, y.z - v.gate.z) > y.half + 6)
    .map(y => {
      const things = layYard(y, town);
      const seed = seedOf(y);
      const k = `${Math.round(y.x)},${Math.round(y.z)}`;
      // a tree in the corner reaches over the edge
      const own = { x: y.x, z: y.z, r: y.half * 1.42 + .4, yard: y, town, seed, things };
      const out = kind => things.find(t => t.kind === kind);
      return { yard: { k, ...own }, sun: { k: follows + k, ...own }, line: out('line'), mat: out('mat') };
    });
  plans.set(v, list);
  return list;
}

/** What is out in the sun in a yard now: { wash, load } */
function outside(s, day) {
  return { wash: !!s.line && washing(day, s.yard.seed), load: s.mat ? spread(day, s.mat.draw) : null };
}

export function sites(_, x, z, r, env) {
  const out = [];
  const { day, hour } = env;
  const sun = sunny(day, hour) && !falling();
  for (const v of env.villages.near(x, z, r)) {
    for (const s of sitesOf(v, env)) {
      if (Math.hypot(s.yard.x - x, s.yard.z - z) > r + s.yard.r) continue;
      out.push(s.yard);
      if (!sun) continue;
      const { wash, load } = outside(s, day);
      if (wash || load) out.push(s.sun);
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

