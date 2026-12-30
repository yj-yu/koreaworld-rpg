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
import { gardenState, patch, persimmon } from './garden.js';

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
let plans, calendar;

export function away() {
  plans = calendar = null;
}

const cargo = (day, draw) => day > 270 && day < 320 && draw < .5 ? 'sacks'
  : day > 150 && day < 270 && draw < .4 ? 'crates' : null;

// The layout order and each draw are fixed for this yard. Only compare
// inputs used by its own shapes. Do this once per calendar change.
function versionOf(things, region, time) {
  const { day, winter } = time;
  const state = [];
  for (const t of things) {
    switch (t.kind) {
      case 'frame': state.push(hangs(day, region, t.draw)); break;
      case 'wood': state.push(firewood(day)); break;
      case 'tap': state.push(+winter, +kimjang(day, region, t.draw)); break;
      case 'tiller': state.push(cargo(day, t.draw)); break;
      case 'patch': case 'tree': gardenState(state, t, region, time); break;
    }
  }
  return state.join('/') || '-';
}

function plan(y, town, r, time, region) {
  const things = layYard(y, town, region);
  const seed = seedOf(y);
  const k = `${Math.round(y.x)},${Math.round(y.z)}`;
  const version = versionOf(things, region, time);
  const yard = { k, x: y.x, z: y.z, r, yard: y, town, seed, things, time, version };
  const line = things.find(t => t.kind === 'line');
  const mat = things.find(t => t.kind === 'mat');
  return { yard, line, mat, sun: null, stamp: time.stamp };
}

export function sites(_, x, z, r, env) {
  const out = [];
  const { day, hour } = env;
  const sun = sunny(day, hour) && !falling();
  let time;
  for (const v of env.villages.near(x, z, r)) {
    plans ||= new WeakMap();
    let list = plans.get(v), town, region;
    for (let i = 0; i < v.yards.length; i++) {
      const y = v.yards[i];
      const radius = y.half * 1.42 + .4; // a tree in the corner reaches over the edge
      const reach = r + radius;
      const dx = Math.abs(y.x - x), dz = Math.abs(y.z - z);
      // The inner diamond always fits. Only the corners need a circle test.
      if (dx > reach || dz > reach || (dx + dz >= reach && Math.hypot(dx, dz) > reach)) continue;
      if (!time) {
        const winter = !!env.winter, bare = !!env.bare;
        const stamp = day * 4 + 2 * winter + bare;
        if (calendar?.stamp !== stamp) calendar = { day, winter, bare, stamp };
        time = calendar;
      }
      let s = list?.[i];
      if (s === undefined) {
        if (!list) plans.set(v, list = new Array(v.yards.length));
        // Leave the village entrance clear.
        if (Math.hypot(y.x - v.gate.x, y.z - v.gate.z) <= y.half + 6) {
          list[i] = null;
          continue;
        }
        town ??= env.villages.town(v);
        region ??= regionOf(town);
        s = list[i] = plan(y, town, radius, time, region);
      }
      if (!s) continue;
      if (s.stamp !== time.stamp) {
        // An older plan may predate the arrival of the village names.
        if (s.yard.town) region ??= regionOf(s.yard.town);
        const version = versionOf(s.yard.things, s.yard.town ? region : regionOf(null), time);
        // A generator for the previous version may still be running.
        if (version !== s.yard.version) s.yard = { ...s.yard, time, version };
        s.stamp = time.stamp;
      }
      out.push(s.yard);
      if (!sun || !(s.line || s.mat)) continue;
      const wash = s.line && washing(day, s.yard.seed);
      const load = s.mat && spread(day, s.mat.draw);
      if (wash || load) {
        if (s.sun?.time.day !== day) {
          // The clothes are drawn from the day and seed. The mat only
          // changes with its crop. Both keep the original support key.
          const version = wash ? day + '/' + (load || '') : load;
          s.sun = { ...s.yard, k: follows + s.yard.k, time, version };
        }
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
    cargo: cargo(day, t.draw),
  };
}

export function* build(site, env, out) {
  const { yard, town, seed, things, time = env } = site;
  if (slopeAt(env, yard.x, yard.z, yard.half).rise > STEEP) return;
  const region = regionOf(town);
  const sun = site.k.startsWith(follows);
  for (const t of things) {
    const put = sun ? t.kind === 'line' || t.kind === 'mat' : SHAPES[t.kind];
    const at = put && settle(env, yard, t);
    if (!at || !clear(env, at, t)) continue;
    if (!sun) SHAPES[t.kind](out, at, t, today(t, region, time));
    else if (t.kind === 'mat') {
      const load = spread(time.day, t.draw);
      if (load) mat(out, at, t, { load });
    } else if (washing(time.day, seed)) {
      // The permanent yard owns the posts. The seasonal layer may be much
      // smaller, but laundry cannot be drawn in midair without those posts.
      out.requires = id + ':' + site.k.slice(follows.length);
      clothes(out, at, t, { seed, day: time.day });
    }
    yield;
  }
}

