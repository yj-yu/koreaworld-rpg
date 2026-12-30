// What the tests of the moving grounds share: baked rows, a stand-in for the still mesh that keeps to the rules of public/nature/index.js with its own functions, the sums of the shader
// turned into JavaScript, and where the corners of a machine are at a moment.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import * as SHIPPED from '../../src/three-ns.js';
import { TILE, decodeTile, tileName } from '../../public/grounds/format.js';
import { createStore } from '../../public/grounds/store.js';
import * as buildingSky from '../../public/grounds/construction/skyline.js';
import * as building from '../../public/grounds/construction/theme.js';
import * as farmsSky from '../../public/grounds/farms/skyline.js';
import * as pits from '../../public/grounds/pits/theme.js';
import * as ridesSky from '../../public/grounds/rides/skyline.js';
import * as rides from '../../public/grounds/rides/theme.js';
import * as shoreSky from '../../public/grounds/shore/skyline.js';
import * as shore from '../../public/grounds/shore/theme.js';
import * as standing from '../../public/grounds/standing/theme.js';
import * as training from '../../public/grounds/training/theme.js';
import { store as buildingStore } from '../../public/grounds/construction/real.js';
import { store as farmsStore } from '../../public/grounds/farms/real.js';
import { store as pitsStore } from '../../public/grounds/pits/real.js';
import { store as ridesStore } from '../../public/grounds/rides/real.js';
import { store as shoreStore } from '../../public/grounds/shore/real.js';
import { store as standingStore } from '../../public/grounds/standing/real.js';
import { store as trainingStore } from '../../public/grounds/training/real.js';
import { decode as buildingRow } from '../../public/grounds/construction/format.js';
import { unpack as farmsRow } from '../../public/grounds/farms/format.js';
import { unpack as pitsRow } from '../../public/grounds/pits/format.js';
import { unpack as ridesRow } from '../../public/grounds/rides/format.js';
import { decode as shoreRow } from '../../public/grounds/shore/format.js';
import { decodeThing as standingRow } from '../../public/grounds/standing/format.js';
import { unpack as trainingRow } from '../../public/grounds/training/format.js';
import { createMotion } from '../../public/grounds/motion/index.js';
import { MOVE } from '../../public/grounds/motion/shader.js';
import { WIDE } from '../../public/grounds/motion/table.js';
import { inWorld, where } from '../../public/grounds/motion/plan.js';
import { at } from '../../public/grounds/motion/poses.js';
import { CAP, appendSite, naturePool } from '../../public/nature/kit.js';
import { beginSite, needsBuild, siteJob, siteReadiness } from '../../public/nature/index.js';
import { testEnv } from './countryside.mjs';

export const MODULES = [buildingSky, building, pits, ridesSky, rides, shoreSky, shore, standing, training, farmsSky];
const DATA = new URL('../../public/data/grounds/', import.meta.url);
const GROUPS = {
  construction: [buildingStore, buildingRow], pits: [pitsStore, pitsRow], rides: [ridesStore, ridesRow],
  shore: [shoreStore, shoreRow], standing: [standingStore, standingRow], training: [trainingStore, trainingRow], farms: [farmsStore, farmsRow],
};
const file = name => readFileSync(new URL(name, DATA));
const index = JSON.parse(file('index.json')).groups;

/** Stores that read the files of the repository */
for (const [group, [store, decode]] of Object.entries(GROUPS)) {
  Object.assign(store, createStore(group, decode, { get: async name => (name.endsWith('.json') ? JSON.parse(file(name)) : new Uint8Array(file(name))) }));
}
export const stores = Object.fromEntries(Object.entries(GROUPS).map(([k, [store]]) => [k, store]));

/** Every baked thing of a group */
export function rowsOf(group) {
  const tiles = index[group];
  const [, decode] = GROUPS[group];
  const out = [];
  for (let i = 0; i < tiles.length; i += 2) {
    decodeTile(new Uint8Array(file(tileName(group, tiles[i], tiles[i + 1])))).forEach((row, k) => out.push(decode(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10, k)));
  }
  return out;
}

/** Waits until all tiles round a place have come */
export async function arrive(x, z) {
  for (let i = 0; i < 3; i++) {
    for (const [store] of Object.values(GROUPS)) store.near(x, z, 10);
    await new Promise(r => setTimeout(r, 4));
  }
}

export const DAY = (m, d) => Math.round((Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);

/** The time that everything here goes by: seconds of the world, the date, the hour and the weather of the game */
export const time = { now: 1.8e9, hour: 11 };
let real = Date.parse('2026-10-14T03:00:00Z'); // a Wednesday
Date.now = () => real;
export function setTime(when, hour, mode = 'clear') {
  real = Date.parse(`${when}T03:00:00Z`);
  time.hour = hour;
  time.mode = mode;
  if (globalThis.__game) Object.assign(globalThis.__game, { hour, weather: { mode } });
}
globalThis.document ??= { baseURI: 'http://localhost/' };

/**
 * The still mesh and the moving one at a place. over: parts of the env. low(): whether the device is weak.
 * look(): what happens twice a second. The still sites are built between two looks, `slow`: one a look, so that states between can be seen
 */
export async function world({ over = {}, slow = false, only = null } = {}) {
  const scene = new THREE.Scene();
  globalThis.__game = { hour: time.hour, weather: { mode: time.mode || 'clear' }, scene, st: { pos: { x: 0, y: 0, z: 0 } } };
  const shown = new Set();
  const env = await testEnv({ THREE: SHIPPED, H: () => 30, ...over });
  Object.defineProperties(env, { shown: { value: shown }, low: { get: () => w.low }, hour: { get: () => time.hour }, day: { get: () => { const d = new Date(real); return DAY(d.getUTCMonth() + 1, d.getUTCDate()); } } });
  const pool = naturePool(THREE, scene);
  const built = new Map();
  const jobs = [];
  const wait = siteReadiness();
  const motion = createMotion(env, scene, { clock: () => time.now });
  const w = { env, scene, pool, built, motion, low: false, city: false, at: [0, 0], cap: CAP };
  function work(j) {
    beginSite(j, env);
    for (const _ of j.gen);
    const [ax, az] = [Math.round(j.s.x), Math.round(j.s.z)];
    built.set(j.k, { version: j.version, given: j.out.given, x: j.s.x, z: j.s.z, r: j.s.r || 0, R: j.m.R, F: j.m.FINE, far: j.out.far.done(ax, az), near: j.out.near.done(ax, az), coll: j.out.coll, site: j.s });
  }
  w.look = async (seconds = .5) => {
    time.now += seconds;
    const [x, z] = w.at;
    for (let i = slow ? 1 : jobs.length; i > 0 && jobs.length; i--) work(jobs.shift());
    wait.begin();
    for (const m of w.city ? [] : only || MODULES) { // in the city no theme of the countryside is asked
      for (const s of m.sites(m.load ? stores[m.id.split('-')[0]] : null, x, z, m.R + 40, env)) {
        const k = `${m.id}:${s.k}`;
        if (needsBuild(k, s, built, jobs, () => true, wait)) jobs.push(siteJob(m, s, k));
      }
    }
    if (w.city) motion.leave();
    else motion.tick(x, z, 0);
    const away = b => Math.hypot(b.x - x, b.z - z) - b.r;
    for (const [k, b] of built) if (away(b) > b.R + 160) built.delete(k);
    const parts = [];
    for (const [k, b] of built) appendSite(parts, parts, k, b, away(b), w.low);
    pool.show(parts.sort((a, b) => a.d - b.d), w.cap);
    for (const f of shown) f(built, pool.drawn);
    await new Promise(r => setTimeout(r, 0));
    return motion.stats;
  };
  w.rest = async n => { for (let i = 0; i < n; i++) { await w.look(); await new Promise(r => setTimeout(r, 30)); } return motion.stats; };
  return w;
}

// ---- the sums of the shader ----

const js = MOVE.replace(/^(float \w+; ?)+$/m, l => 'let ' + l.replaceAll('float ', '').replace(/;\s*(?=\w)/g, ', '))
  .replace(/(?:float|void) (\w+)\(([^)]*)\) \{/g, (_, name, args) => `function ${name}(${args.replaceAll('float ', '')}) {`)
  .replace(/\b(?:float|vec4) (?=\w+ =)/g, 'let ');
const compiled = new Function('gmKey', `const { sin, cos, max, min, floor, sqrt } = Math; const clamp = (v, a, b) => min(b, max(a, v)); const fract = a => a - floor(a); const step = (a, b) => (b < a ? 0 : 1);
${js}
return (p, n, row, now) => { [gmPx, gmPy, gmPz] = p; [gmNx, gmNy, gmNz] = n; gmMove(row, now); return { p: [gmPx, gmPy, gmPz], n: [gmNx, gmNy, gmNz] }; };`);

/** Where the shader puts a corner: f(place, normal, number of its part, seconds since the table was written) */
export const shaderOf = data => compiled(i => {
  const k = Math.round(i) * 4;
  if (!(k >= 0 && k < WIDE * 128 * 4)) throw Error(`texel ${i}`);
  return { x: data[k], y: data[k + 1], z: data[k + 2], w: data[k + 3] };
});

// ---- corners of a machine ----

const picked = new WeakMap();
/** Some corners of a part, those that reach farthest among them */
function some(part, every) {
  if (!picked.has(part.far)) picked.set(part.far, new Map());
  const known = picked.get(part.far);
  if (!known.has(every)) {
    const { p } = part.far;
    const out = [];
    for (let i = 0; i < p.length; i += 3 * every) out.push([p[i], p[i + 1], p[i + 2]]);
    known.set(every, out);
  }
  return known.get(every);
}

/** Corners of all parts in the world at a moment: [{ part, k (its number), hidden, points }] */
export const cornersAt = (plan, T, every = 1, begin, until) => plan.parts.map((part, k) => {
  const own = where(plan, part, T, begin, until);
  const p = inWorld(plan, own);
  return { part, k, hidden: own.s < 0, pose: p, points: own.s < 0 ? [] : some(part, every).map(c => at(p, c)) };
});
export { THREE };
